import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { spacing } from '@/constants/theme';
import { ApiError, apiRequest } from '@/lib/api';
import type { Favorite, FavoriteTargetType } from '@/lib/types';
import { useSession } from '@/providers/SessionProvider';

interface FavoriteButtonProps {
  targetType: FavoriteTargetType;
  targetId: string;
  nextPath: string;
}

export function FavoriteButton({ targetType, targetId, nextPath }: FavoriteButtonProps) {
  const router = useRouter();
  const { ready, token, user, logout } = useSession();
  const canFavorite = user?.role === 'CUSTOMER' || user?.role === 'ARTISAN';

  const [favoriteId, setFavoriteId] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!canFavorite || !token) {
        setFavoriteId(null);
        setChecking(false);
        return;
      }
      setChecking(true);
      setError(null);
      try {
        const favorites = await apiRequest<Favorite[]>('/api/favorites', { token });
        if (cancelled) {
          return;
        }
        const found = favorites.find(
          (favorite) => favorite.targetType === targetType && favorite.targetId === targetId,
        );
        setFavoriteId(found?.id ?? null);
      } catch (err) {
        if (cancelled) {
          return;
        }
        if (err instanceof ApiError && err.status === 401) {
          setError('Votre session a expiré. Reconnectez-vous.');
          await logout();
        } else if (err instanceof ApiError && err.status === 403) {
          setError('Les favoris sont réservés aux comptes client et artisan.');
        } else {
          setError('Impossible de vérifier vos favoris pour le moment.');
        }
      } finally {
        if (!cancelled) {
          setChecking(false);
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [canFavorite, token, targetType, targetId, logout]);

  const loginHref = `/connexion?next=${encodeURIComponent(nextPath)}`;

  if (!ready) {
    return null;
  }

  if (!canFavorite) {
    if (user?.role === 'ADMIN') {
      return null;
    }
    return (
      <View style={styles.wrapper}>
        <Button
          label="Connectez-vous pour ajouter aux favoris"
          variant="outline"
          icon="star-outline"
          onPress={() => router.push(loginHref as Href)}
          testID="favorite-login"
        />
        {error ? (
          <AppText variant="caption" tone="danger">
            {error}
          </AppText>
        ) : null}
      </View>
    );
  }

  async function toggleFavorite() {
    if (!token || busy) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      if (favoriteId) {
        await apiRequest<unknown>(`/api/favorites/${favoriteId}`, {
          method: 'DELETE',
          token,
        });
        setFavoriteId(null);
      } else {
        const created = await apiRequest<Favorite>('/api/favorites', {
          method: 'POST',
          token,
          body: { targetType, targetId },
        });
        setFavoriteId(created.id);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setError('Votre session a expiré. Reconnectez-vous.');
        await logout();
      } else if (err instanceof ApiError && err.status === 403) {
        setError('Les favoris sont réservés aux comptes client et artisan.');
      } else {
        setError(
          err instanceof ApiError
            ? err.message
            : 'Impossible de modifier vos favoris pour le moment.',
        );
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.wrapper}>
      <Button
        label={
          checking
            ? 'Vérification…'
            : busy
              ? 'Enregistrement…'
              : favoriteId
                ? 'Retirer des favoris'
                : 'Ajouter aux favoris'
        }
        variant={favoriteId ? 'primary' : 'outline'}
        icon={favoriteId ? 'star' : 'star-outline'}
        loading={checking || busy}
        disabled={checking || busy}
        onPress={() => {
          void toggleFavorite();
        }}
        testID="favorite-toggle"
        accessibilityLabel={favoriteId ? 'Retirer des favoris' : 'Ajouter aux favoris'}
      />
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
});
