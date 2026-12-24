import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ProductCard } from '@/components/catalog/ProductCard';
import { ContactSection } from '@/components/espace/ContactSection';
import { FavoriteButton } from '@/components/espace/FavoriteButton';
import { Card, PageHeader, Screen, SectionTitle } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Badge, type BadgeTone } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  EmptyState,
  ErrorNotice,
  LoadingState,
  PaginationControls,
} from '@/components/ui/States';
import { colors, spacing } from '@/constants/theme';
import { ApiError, apiRequest } from '@/lib/api';
import {
  formatDate,
  formatDistanceKm,
  SELLER_TYPE_LABELS,
  SHOP_VERIFICATION_STATUS_LABELS,
} from '@/lib/labels';
import type { PageResponse, ProductSummary, ShopPublic } from '@/lib/types';
import { useProximity } from '@/providers/ProximityProvider';

const PRODUCTS_PAGE_SIZE = 6;

export default function ShopDetailScreen() {
  const router = useRouter();
  const proximity = useProximity();
  const params = useLocalSearchParams<{
    shopId?: string | string[];
    contact?: string | string[];
  }>();
  const shopId = Array.isArray(params.shopId) ? params.shopId[0] : params.shopId;
  const autoContact =
    (Array.isArray(params.contact) ? params.contact[0] : params.contact) === '1';

  const [shop, setShop] = useState<ShopPublic | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [productPage, setProductPage] = useState(0);
  const [products, setProducts] = useState<ProductSummary[]>([]);
  const [productsTotalPages, setProductsTotalPages] = useState(0);
  const [productsHasNext, setProductsHasNext] = useState(false);
  const [productsLoading, setProductsLoading] = useState(false);
  const [productsError, setProductsError] = useState<string | null>(null);
  const [productsReloadKey, setProductsReloadKey] = useState(0);

  const geoLatitude = proximity.active ? proximity.proximityParams.latitude : undefined;
  const geoLongitude = proximity.active ? proximity.proximityParams.longitude : undefined;

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!shopId) {
        setShop(null);
        setLoading(false);
        setError('Boutique introuvable.');
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const response = await apiRequest<ShopPublic>(`/api/shops/${shopId}`, {
          params: { latitude: geoLatitude, longitude: geoLongitude },
          errorMessages: { 404: 'Cette boutique est introuvable ou n’est plus visible.' },
        });
        if (!cancelled) {
          setShop(response);
        }
      } catch (err) {
        if (!cancelled) {
          setShop(null);
          setError(
            err instanceof ApiError
              ? err.message
              : 'Impossible de charger cette boutique pour le moment.',
          );
        }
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
  }, [shopId, geoLatitude, geoLongitude, reloadKey]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!shopId) {
        setProducts([]);
        setProductsLoading(false);
        return;
      }
      setProductsLoading(true);
      setProductsError(null);
      try {
        const response = await apiRequest<PageResponse<ProductSummary>>('/api/products', {
          params: {
            shopId,
            ...(proximity.active ? proximity.proximityParams : {}),
            page: productPage,
            size: PRODUCTS_PAGE_SIZE,
          },
        });
        if (cancelled) {
          return;
        }
        setProducts(response.content ?? []);
        setProductsTotalPages(response.totalPages ?? 0);
        setProductsHasNext(Boolean(response.hasNext));
      } catch (err) {
        if (cancelled) {
          return;
        }
        setProducts([]);
        setProductsTotalPages(0);
        setProductsHasNext(false);
        setProductsError(
          err instanceof ApiError
            ? err.message
            : 'Impossible de charger les produits de cette boutique.',
        );
      } finally {
        if (!cancelled) {
          setProductsLoading(false);
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [
    shopId,
    productPage,
    proximity.active,
    proximity.proximityParams,
    geoLatitude,
    geoLongitude,
    productsReloadKey,
  ]);

  const fallbackPath = '/boutiques';

  if (loading) {
    return (
      <Screen>
        <PageHeader title="Boutique" showBack fallbackPath={fallbackPath} />
        <LoadingState message="Chargement de la boutique…" />
      </Screen>
    );
  }

  if (error || !shop) {
    return (
      <Screen>
        <PageHeader title="Boutique" showBack fallbackPath={fallbackPath} />
        <ErrorNotice
          message={error ?? 'Cette boutique est introuvable ou n’est plus visible.'}
          onRetry={shopId ? () => setReloadKey((key) => key + 1) : undefined}
        />
        <Button
          label="Retour aux boutiques"
          variant="outline"
          onPress={() => router.replace(fallbackPath as Href)}
          fullWidth
        />
      </Screen>
    );
  }

  const detailPath = `/boutiques/${shop.id}`;
  const contactNextPath = `${detailPath}?contact=1`;
  const verificationTone: BadgeTone =
    shop.verificationStatus === 'VERIFIED'
      ? 'success'
      : shop.verificationStatus === 'SUSPENDED' || shop.verificationStatus === 'REJECTED'
        ? 'danger'
        : 'warning';

  return (
    <Screen>
      <PageHeader title={shop.tradeName} showBack fallbackPath={fallbackPath} />

      <Card>
        <View style={styles.topRow}>
          <View style={styles.iconBox}>
            <Ionicons name="storefront-outline" size={26} color={colors.primary} />
          </View>
          <View style={styles.titleBlock}>
            <AppText variant="h2">{shop.tradeName}</AppText>
            <View style={styles.badges}>
              <Badge label={SELLER_TYPE_LABELS[shop.sellerType]} />
              {shop.verified || shop.verificationStatus === 'VERIFIED' ? (
                <Badge label="Boutique vérifiée" tone="success" />
              ) : shop.verificationStatus !== 'UNVERIFIED' ? (
                <Badge
                  label={SHOP_VERIFICATION_STATUS_LABELS[shop.verificationStatus]}
                  tone={verificationTone}
                />
              ) : null}
            </View>
          </View>
        </View>

        {shop.distanceKm !== null ? (
          <AppText variant="small" tone="info">
            Distance : {formatDistanceKm(shop.distanceKm)} (position approximative)
          </AppText>
        ) : null}

        <AppText variant="body">
          {shop.description?.trim()
            ? shop.description
            : 'Cette boutique n’a pas encore renseigné de description.'}
        </AppText>

        <View style={styles.infoRow}>
          <Ionicons name="location-outline" size={18} color={colors.primary} />
          <AppText variant="small" style={styles.flex}>
            {[shop.publicAddress, shop.city].filter(Boolean).join(' · ') ||
              'Localisation non renseignée'}
          </AppText>
        </View>

        <AppText variant="caption">Boutique créée le {formatDate(shop.createdAt)}</AppText>
      </Card>

      <FavoriteButton targetType="SHOP" targetId={shop.id} nextPath={detailPath} />

      <ContactSection
        contactPath={`/api/shops/${shop.id}/contact`}
        nextPath={contactNextPath}
        autoLoad={autoContact}
        ctaLabel="Contacter la boutique"
        caption="Les coordonnées privées de la boutique sont réservées aux comptes connectés et ne sont jamais publiques."
      />

      <SectionTitle title="Produits" subtitle="Les annonces publiées par cette boutique." />

      {productsLoading ? (
        <LoadingState message="Chargement des produits…" />
      ) : productsError ? (
        <ErrorNotice
          message={productsError}
          onRetry={() => setProductsReloadKey((key) => key + 1)}
        />
      ) : products.length === 0 ? (
        <EmptyState
          title="Aucun produit publié"
          description="Cette boutique n’a pas encore de produit disponible."
        />
      ) : (
        <>
          <View style={styles.list}>
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </View>
          <PaginationControls
            page={productPage}
            totalPages={productsTotalPages}
            hasNext={productsHasNext}
            loading={productsLoading}
            onPageChange={setProductPage}
          />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  iconBox: {
    width: 56,
    height: 56,
    borderRadius: 14,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBlock: {
    flex: 1,
    gap: spacing.xs,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  flex: {
    flex: 1,
  },
  list: {
    gap: spacing.md,
  },
});
