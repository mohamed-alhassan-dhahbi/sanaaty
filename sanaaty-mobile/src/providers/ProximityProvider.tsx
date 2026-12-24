import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  approximateCoordinates,
  buildProximityParams,
  clampRadiusKm,
  DEFAULT_RADIUS_KM,
  isValidCoordinatePair,
  type Coordinates,
  type ProximityParams,
} from '@/lib/validation';

export type ProximityStatus = 'idle' | 'requesting' | 'active' | 'denied' | 'unavailable';

interface ProximityContextValue {
  status: ProximityStatus;
  active: boolean;
  coordinates: Coordinates | null;
  radiusKm: number;
  message: string | null;
  proximityParams: ProximityParams;
  enable: () => Promise<boolean>;
  disable: () => void;
  setRadiusKm: (value: number) => void;
}

const ProximityContext = createContext<ProximityContextValue | null>(null);

const LOCATION_TIMEOUT_MS = 15000;

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error('LOCATION_TIMEOUT'));
    }, timeoutMs);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

export function ProximityProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<ProximityStatus>('idle');
  const [coordinates, setCoordinates] = useState<Coordinates | null>(null);
  const [radiusKm, setRadiusState] = useState<number>(DEFAULT_RADIUS_KM);
  const [message, setMessage] = useState<string | null>(null);

  const enable = useCallback(async (): Promise<boolean> => {
    if (status === 'active' && coordinates) {
      return true;
    }
    setStatus('requesting');
    setMessage(null);

    try {
      const Location = await import('expo-location');
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') {
        setCoordinates(null);
        setStatus('denied');
        setMessage(
          permission.canAskAgain
            ? 'Localisation refusée. Vous pouvez saisir votre ville manuellement.'
            : 'Localisation refusée. Saisissez votre ville manuellement ou autorisez la localisation dans les réglages de l’appareil.',
        );
        return false;
      }

      const position = await withTimeout(
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
        LOCATION_TIMEOUT_MS,
      );
      const latitude = position.coords.latitude;
      const longitude = position.coords.longitude;
      if (!isValidCoordinatePair(latitude, longitude)) {
        setCoordinates(null);
        setStatus('unavailable');
        setMessage(
          'Position indisponible pour le moment. Saisissez votre ville manuellement.',
        );
        return false;
      }

      const approximate = approximateCoordinates({ latitude, longitude });
      if (!approximate) {
        setCoordinates(null);
        setStatus('unavailable');
        setMessage(
          'Position indisponible pour le moment. Saisissez votre ville manuellement.',
        );
        return false;
      }

      setCoordinates(approximate);
      setStatus('active');
      setMessage(null);
      return true;
    } catch {
      setCoordinates(null);
      setStatus('unavailable');
      setMessage(
        'Position indisponible pour le moment. Saisissez votre ville manuellement.',
      );
      return false;
    }
  }, [coordinates, status]);

  const disable = useCallback(() => {
    setCoordinates(null);
    setStatus('idle');
    setMessage(null);
  }, []);

  const setRadiusKm = useCallback((value: number) => {
    setRadiusState(clampRadiusKm(value));
  }, []);

  const active = status === 'active' && coordinates !== null;
  const proximityParams = useMemo(
    () => buildProximityParams(active, coordinates, radiusKm),
    [active, coordinates, radiusKm],
  );

  const value = useMemo<ProximityContextValue>(
    () => ({
      status,
      active,
      coordinates,
      radiusKm,
      message,
      proximityParams,
      enable,
      disable,
      setRadiusKm,
    }),
    [status, active, coordinates, radiusKm, message, proximityParams, enable, disable, setRadiusKm],
  );

  return <ProximityContext.Provider value={value}>{children}</ProximityContext.Provider>;
}

export function useProximity(): ProximityContextValue {
  const context = useContext(ProximityContext);
  if (!context) {
    throw new Error('useProximity doit être utilisé dans ProximityProvider.');
  }
  return context;
}
