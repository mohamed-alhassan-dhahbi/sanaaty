import { useEffect } from 'react';
import { useRouter, type Href } from 'expo-router';
import { useSession } from '@/providers/SessionProvider';
import type { UserRole } from '@/lib/types';

export function useProtectedRoute(nextPath: string, allowedRoles?: UserRole[]) {
  const router = useRouter();
  const { ready, token, user } = useSession();

  useEffect(() => {
    if (!ready) {
      return;
    }
    if (!token) {
      router.replace(`/connexion?next=${encodeURIComponent(nextPath)}` as Href);
      return;
    }
    if (allowedRoles && user && !allowedRoles.includes(user.role)) {
      router.replace('/espace' as Href);
    }
  }, [ready, token, user, nextPath, allowedRoles, router]);

  const authorized =
    ready &&
    token !== null &&
    (!allowedRoles || (user !== null && allowedRoles.includes(user.role)));

  return { ready, authorized };
}
