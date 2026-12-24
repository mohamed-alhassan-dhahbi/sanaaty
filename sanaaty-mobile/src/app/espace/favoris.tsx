import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { Card, PageHeader, Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorNotice, LoadingState, NoticeBox } from '@/components/ui/States';
import { spacing } from '@/constants/theme';
import { useProtectedRoute } from '@/hooks/useProtectedRoute';
import { ApiError, apiRequest } from '@/lib/api';
import {
  CONDITION_LABELS,
  FAVORITE_TARGET_LABELS,
  formatDate,
  formatPrice,
  SELLER_TYPE_LABELS,
} from '@/lib/labels';
import type {
  ArtisanPublic,
  Favorite,
  ProductDetail,
  ShopPublic,
  UserRole,
} from '@/lib/types';
import { useSession } from '@/providers/SessionProvider';

const MEMBER_ROLES: UserRole[] = ['CUSTOMER', 'ARTISAN'];

interface ResolvedFavorite {
  favorite: Favorite;
  product: ProductDetail | null;
  shop: ShopPublic | null;
  artisan: ArtisanPublic | null;
}

export default function FavoritesScreen() {
  const router = useRouter();
  const { ready, authorized } = useProtectedRoute('/espace/favoris', MEMBER_ROLES);
  const { token, logout } = useSession();

  const [items, setItems] = useState<ResolvedFavorite[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (!authorized || !token) {
      return;
    }
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const favorites = await apiRequest<Favorite[]>('/api/favorites', { token });
        const list = Array.isArray(favorites) ? favorites : [];
        const resolved = await Promise.all(
          list.map(async (favorite): Promise<ResolvedFavorite> => {
            try {
              if (favorite.targetType === 'PRODUCT') {
                const product = await apiRequest<ProductDetail>(
                  `/api/products/${favorite.targetId}`,
                );
                return { favorite, product, shop: null, artisan: null };
              }
              if (favorite.targetType === 'SHOP') {
                const shop = await apiRequest<ShopPublic>(`/api/shops/${favorite.targetId}`);
                return { favorite, product: null, shop, artisan: null };
              }
              if (favorite.targetType === 'ARTISAN') {
                const artisan = await apiRequest<ArtisanPublic>(
                  `/api/artisans/${favorite.targetId}`,
                );
                return { favorite, product: null, shop: null, artisan };
              }
            } catch {
              // L'élément n'est plus disponible publiquement.
            }
            return { favorite, product: null, shop: null, artisan: null };
          }),
        );
        if (!cancelled) {
          setItems(resolved);
        }
      } catch (err) {
        if (cancelled) {
          return;
        }
        if (err instanceof ApiError && err.status === 401) {
          await logout();
          router.replace(
            `/connexion?next=${encodeURIComponent('/espace/favoris')}` as Href,
          );
          return;
        }
        if (err instanceof ApiError && err.status === 403) {
          await logout();
          router.replace('/espace' as Href);
          return;
        }
        setItems([]);
        setError(
          err instanceof ApiError
            ? err.message
            : 'Impossible de charger vos favoris pour le moment.',
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [authorized, token, reloadKey, logout, router]);

  async function handleRemove(favoriteId: string) {
    if (!token || removingId) {
      return;
    }
    setRemovingId(favoriteId);
    setActionError(null);
    try {
      await apiRequest<void>(`/api/favorites/${favoriteId}`, {
        method: 'DELETE',
        token,
      });
      setItems((previous) => previous.filter((item) => item.favorite.id !== favoriteId));
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        await logout();
        router.replace(`/connexion?next=${encodeURIComponent('/espace/favoris')}` as Href);
      } else {
        setActionError(
          err instanceof ApiError
            ? err.message
            : 'Impossible de retirer ce favori pour le moment.',
        );
      }
    } finally {
      setRemovingId(null);
    }
  }

  if (!ready || !authorized) {
    return (
      <Screen>
        <PageHeader title="Mes favoris" showBack fallbackPath="/espace" />
        <LoadingState message="Chargement de vos favoris…" />
      </Screen>
    );
  }

  return (
    <Screen>
      <PageHeader
        title="Mes favoris"
        subtitle="Retrouvez les produits, boutiques et artisans que vous avez enregistrés."
        showBack
        fallbackPath="/espace"
      />

      {actionError ? <NoticeBox kind="error" message={actionError} /> : null}

      {loading ? (
        <LoadingState message="Chargement de vos favoris…" />
      ) : error ? (
        <ErrorNotice
          message={error}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      ) : items.length === 0 ? (
        <EmptyState
          title="Aucun favori pour le moment"
          description="Ajoutez des produits, boutiques ou artisans à vos favoris depuis leurs fiches pour les retrouver ici."
        >
          <Button
            label="Explorer le marketplace"
            variant="outline"
            onPress={() => router.push('/marketplace' as Href)}
          />
          <Button
            label="Trouver un artisan"
            variant="outline"
            onPress={() => router.push('/artisans' as Href)}
          />
        </EmptyState>
      ) : (
        <View style={styles.list}>
          {items.map(({ favorite, product, shop, artisan }) => {
            const removing = removingId === favorite.id;
            const available = Boolean(product || shop || artisan);
            const targetPath = product
              ? `/produits/${product.id}`
              : shop
                ? `/boutiques/${shop.id}`
                : artisan
                  ? `/artisans/${artisan.id}`
                  : null;
            return (
              <Card key={favorite.id}>
                <View style={styles.topRow}>
                  <Badge label={FAVORITE_TARGET_LABELS[favorite.targetType]} />
                  <AppText variant="caption">Ajouté le {formatDate(favorite.createdAt)}</AppText>
                </View>

                {product ? (
                  <>
                    <AppText variant="h3">{product.name}</AppText>
                    <AppText variant="h3" tone="primary">
                      {formatPrice(product.price)}
                    </AppText>
                    <View style={styles.badges}>
                      <Badge label={CONDITION_LABELS[product.condition]} />
                      <Badge label={product.seller.tradeName} />
                    </View>
                  </>
                ) : null}

                {shop ? (
                  <>
                    <AppText variant="h3">{shop.tradeName}</AppText>
                    <View style={styles.badges}>
                      <Badge label={SELLER_TYPE_LABELS[shop.sellerType]} />
                      {shop.verified || shop.verificationStatus === 'VERIFIED' ? (
                        <Badge label="Boutique vérifiée" tone="success" />
                      ) : null}
                    </View>
                    {shop.city ? (
                      <AppText variant="caption">Ville : {shop.city}</AppText>
                    ) : null}
                  </>
                ) : null}

                {artisan ? (
                  <>
                    <AppText variant="h3">
                      {artisan.firstName} {artisan.lastName}
                    </AppText>
                    <View style={styles.badges}>
                      {artisan.trade ? <Badge label={artisan.trade.name} /> : null}
                      {artisan.verificationStatus === 'APPROVED' ? (
                        <Badge label="Artisan vérifié" tone="success" />
                      ) : null}
                    </View>
                  </>
                ) : null}

                {!available ? (
                  <AppText variant="small" tone="muted">
                    Cet élément n’est plus disponible publiquement (supprimé, en pause ou retiré du
                    catalogue).
                  </AppText>
                ) : null}

                <View style={styles.actions}>
                  {available && targetPath ? (
                    <Button
                      label="Voir"
                      variant="outline"
                      icon="arrow-forward-outline"
                      onPress={() => router.push(targetPath as Href)}
                      testID={`favorite-view-${favorite.id}`}
                      style={styles.actionButton}
                    />
                  ) : null}
                  <Button
                    label={removing ? 'Retrait…' : 'Retirer'}
                    variant="ghost"
                    icon="trash-outline"
                    loading={removing}
                    disabled={removingId !== null}
                    onPress={() => {
                      void handleRemove(favorite.id);
                    }}
                    testID={`favorite-remove-${favorite.id}`}
                    style={styles.actionButton}
                  />
                </View>
              </Card>
            );
          })}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  actionButton: {
    flexGrow: 1,
  },
});
