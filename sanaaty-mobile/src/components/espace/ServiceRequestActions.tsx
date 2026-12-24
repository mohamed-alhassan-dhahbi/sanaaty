import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { NoticeBox } from '@/components/ui/States';
import { spacing } from '@/constants/theme';
import { ApiError, apiRequest } from '@/lib/api';
import {
  actionsFor,
  serviceRequestActionPath,
  type ServiceRequestAction,
} from '@/lib/serviceRequests';
import type { ServiceRequestStatus } from '@/lib/types';
import { useSession } from '@/providers/SessionProvider';

interface ServiceRequestActionsProps {
  requestId: string;
  status: ServiceRequestStatus;
  role: 'CUSTOMER' | 'ARTISAN';
  onUpdated: () => void;
}

export function ServiceRequestActions({
  requestId,
  status,
  role,
  onUpdated,
}: ServiceRequestActionsProps) {
  const router = useRouter();
  const { token, logout } = useSession();
  const [busy, setBusy] = useState<ServiceRequestAction | null>(null);
  const [confirming, setConfirming] = useState<ServiceRequestAction | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);

  const options = actionsFor(role, status);

  if (expired) {
    return (
      <NoticeBox
        kind="warning"
        message="Votre session a expiré. Reconnectez-vous pour gérer vos demandes."
      >
        <Button
          label="Se reconnecter"
          variant="outline"
          onPress={() =>
            router.push(
              `/connexion?next=${encodeURIComponent('/espace/demandes')}` as Href,
            )
          }
        />
      </NoticeBox>
    );
  }

  if (options.length === 0) {
    return null;
  }

  async function run(action: ServiceRequestAction) {
    if (!token || busy) {
      return;
    }
    setBusy(action);
    setError(null);
    try {
      await apiRequest<unknown>(serviceRequestActionPath(role, requestId, action), {
        method: 'PATCH',
        token,
      });
      setConfirming(null);
      onUpdated();
    } catch (err) {
      setConfirming(null);
      if (err instanceof ApiError && err.status === 401) {
        setExpired(true);
        await logout();
      } else {
        setError(
          err instanceof ApiError
            ? err.message
            : 'Impossible de mettre à jour cette demande pour le moment.',
        );
      }
    } finally {
      setBusy(null);
    }
  }

  return (
    <View style={styles.wrapper}>
      <View style={styles.actions}>
        {options.map((option) => {
          if (confirming === option.action) {
            return (
              <View key={option.action} style={styles.confirmBox}>
                <AppText variant="caption">Confirmer : {option.label.toLowerCase()} ?</AppText>
                <View style={styles.confirmActions}>
                  <Button
                    label={busy === option.action ? 'Traitement…' : 'Oui'}
                    variant={option.danger ? 'danger' : 'primary'}
                    loading={busy === option.action}
                    disabled={busy !== null}
                    onPress={() => {
                      void run(option.action);
                    }}
                    testID={`request-confirm-${option.action}`}
                  />
                  <Button
                    label="Non"
                    variant="ghost"
                    disabled={busy !== null}
                    onPress={() => setConfirming(null)}
                  />
                </View>
              </View>
            );
          }
          return (
            <Button
              key={option.action}
              label={option.label}
              variant={option.danger ? 'outline' : 'primary'}
              loading={busy === option.action}
              disabled={busy !== null}
              onPress={() => {
                if (option.confirm) {
                  setConfirming(option.action);
                } else {
                  void run(option.action);
                }
              }}
              testID={`request-action-${option.action}`}
            />
          );
        })}
      </View>
      {error ? (
        <AppText variant="caption" tone="danger" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: spacing.xs,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  confirmBox: {
    gap: spacing.sm,
    width: '100%',
  },
  confirmActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
});
