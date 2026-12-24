import { Platform } from 'react-native';
import type { SessionUser } from '@/lib/types';

const SESSION_KEY = 'sanaaty.session.v1';

export interface StoredSession {
  token: string;
  user: SessionUser;
}

let volatileSession: StoredSession | null = null;

function isSessionUser(value: unknown): value is SessionUser {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    candidate.id.length > 0 &&
    typeof candidate.firstName === 'string' &&
    typeof candidate.lastName === 'string' &&
    (candidate.role === 'CUSTOMER' ||
      candidate.role === 'ARTISAN' ||
      candidate.role === 'ADMIN')
  );
}

function parseSession(raw: string | null): StoredSession | null {
  if (!raw) {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) {
      return null;
    }
    const candidate = parsed as Record<string, unknown>;
    if (typeof candidate.token !== 'string' || candidate.token.length === 0) {
      return null;
    }
    if (!isSessionUser(candidate.user)) {
      return null;
    }
    return { token: candidate.token, user: candidate.user };
  } catch {
    return null;
  }
}

async function getSecureStore() {
  return import('expo-secure-store');
}

export async function loadStoredSession(): Promise<StoredSession | null> {
  if (Platform.OS === 'web') {
    return volatileSession;
  }
  try {
    const SecureStore = await getSecureStore();
    const raw = await SecureStore.getItemAsync(SESSION_KEY);
    const parsed = parseSession(raw);
    if (parsed) {
      volatileSession = parsed;
      return parsed;
    }
    return volatileSession;
  } catch {
    return volatileSession;
  }
}

export async function saveStoredSession(session: StoredSession | null): Promise<void> {
  volatileSession = session;
  if (Platform.OS === 'web') {
    return;
  }
  try {
    const SecureStore = await getSecureStore();
    if (session) {
      await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(session), {
        keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      });
    } else {
      await SecureStore.deleteItemAsync(SESSION_KEY);
    }
  } catch {
    // En cas d'échec du stockage sécurisé, la session reste uniquement en mémoire.
  }
}

export async function clearStoredSession(): Promise<void> {
  await saveStoredSession(null);
}
