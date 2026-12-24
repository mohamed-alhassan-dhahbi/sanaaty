import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { FavoriteButton } from '@/components/espace/FavoriteButton';
import { ContactSection } from '@/components/espace/ContactSection';
import { Card, PageHeader, Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Badge, type BadgeTone } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ErrorNotice, LoadingState } from '@/components/ui/States';
import { colors, radius, spacing } from '@/constants/theme';
import { ApiError, apiRequest, mediaUrl } from '@/lib/api';
import {
  AVAILABILITY_LABELS,
  CONDITION_LABELS,
  formatDate,
  formatDistanceKm,
  formatPrice,
  PUBLICATION_STATUS_LABELS,
  SELLER_TYPE_LABELS,
} from '@/lib/labels';
import type { ProductDetail } from '@/lib/types';
import { useProximity } from '@/providers/ProximityProvider';

export default function ProductDetailScreen() {
  const router = useRouter();
  const proximity = useProximity();
  const params = useLocalSearchParams<{
    productId?: string | string[];
    contact?: string | string[];
  }>();
  const productId = Array.isArray(params.productId) ? params.productId[0] : params.productId;
  const autoContact =
    (Array.isArray(params.contact) ? params.contact[0] : params.contact) === '1';

  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [imageIndex, setImageIndex] = useState(0);

  const geoLatitude = proximity.active ? proximity.proximityParams.latitude : undefined;
  const geoLongitude = proximity.active ? proximity.proximityParams.longitude : undefined;

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!productId) {
        setProduct(null);
        setLoading(false);
        setError('Produit introuvable.');
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const response = await apiRequest<ProductDetail>(`/api/products/${productId}`, {
          params: { latitude: geoLatitude, longitude: geoLongitude },
          errorMessages: { 404: 'Ce produit est introuvable ou n’est plus disponible.' },
        });
        if (!cancelled) {
          setProduct(response);
          setImageIndex(0);
        }
      } catch (err) {
        if (!cancelled) {
          setProduct(null);
          setError(
            err instanceof ApiError
              ? err.message
              : 'Impossible de charger ce produit pour le moment.',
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
  }, [productId, geoLatitude, geoLongitude, reloadKey]);

  const fallbackPath = '/marketplace';

  if (loading) {
    return (
      <Screen>
        <PageHeader title="Produit" showBack fallbackPath={fallbackPath} />
        <LoadingState message="Chargement du produit…" />
      </Screen>
    );
  }

  if (error || !product) {
    return (
      <Screen>
        <PageHeader title="Produit" showBack fallbackPath={fallbackPath} />
        <ErrorNotice
          message={error ?? 'Ce produit est introuvable ou n’est plus disponible.'}
          onRetry={productId ? () => setReloadKey((key) => key + 1) : undefined}
        />
        <Button
          label="Retour au marketplace"
          variant="outline"
          onPress={() => router.replace(fallbackPath as Href)}
          fullWidth
        />
      </Screen>
    );
  }

  const detailPath = `/produits/${product.id}`;
  const contactNextPath = `${detailPath}?contact=1`;
  const activeImage =
    product.images.length > 0
      ? mediaUrl(product.images[Math.min(imageIndex, product.images.length - 1)]?.url)
      : null;
  const publicationTone: BadgeTone =
    product.publicationStatus === 'PAUSED'
      ? 'warning'
      : product.publicationStatus === 'HIDDEN' || product.publicationStatus === 'DELETED'
        ? 'danger'
        : 'neutral';

  return (
    <Screen>
      <PageHeader title={product.name} showBack fallbackPath={fallbackPath} />

      <Card>
        {activeImage ? (
          <Image source={{ uri: activeImage }} style={styles.mainImage} contentFit="cover" />
        ) : (
          <View style={[styles.mainImage, styles.imagePlaceholder]}>
            <Ionicons name="image-outline" size={36} color={colors.textMuted} />
          </View>
        )}

        {product.images.length > 1 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.thumbnails}>
              {product.images.map((image, index) => {
                const selected = index === imageIndex;
                return (
                  <Button
                    key={image.id}
                    label={`Photo ${index + 1}`}
                    variant={selected ? 'primary' : 'outline'}
                    onPress={() => setImageIndex(index)}
                    accessibilityLabel={`Afficher la photo ${index + 1}`}
                    testID={`product-photo-${index}`}
                    style={styles.thumbButton}
                  />
                );
              })}
            </View>
          </ScrollView>
        ) : null}

        <View style={styles.badges}>
          <Badge label={CONDITION_LABELS[product.condition]} />
          <Badge
            label={AVAILABILITY_LABELS[product.availabilityStatus]}
            tone={product.available ? 'info' : 'warning'}
          />
          {product.sponsored ? <Badge label="Sponsorisé" tone="primary" /> : null}
          {product.publicationStatus !== 'ACTIVE' ? (
            <Badge
              label={PUBLICATION_STATUS_LABELS[product.publicationStatus]}
              tone={publicationTone}
            />
          ) : null}
        </View>

        <AppText variant="h2" tone="primary">
          {formatPrice(product.price)}
        </AppText>

        <AppText variant="caption">
          Catégorie : {product.categoryName}
          {product.brand ? ` · Marque : ${product.brand}` : ''}
        </AppText>

        {product.distanceKm !== null ? (
          <AppText variant="small" tone="info">
            Distance : {formatDistanceKm(product.distanceKm)} (position approximative)
          </AppText>
        ) : null}

        <AppText variant="body">
          {product.description?.trim() ? product.description : 'Aucune description fournie.'}
        </AppText>

        <View style={styles.sellerBox}>
          <AppText variant="label" tone="default">
            Vendeur
          </AppText>
          <AppText variant="h3">{product.seller.tradeName}</AppText>
          <View style={styles.badges}>
            <Badge label={SELLER_TYPE_LABELS[product.seller.sellerType]} />
            {product.seller.verified || product.seller.verificationStatus === 'VERIFIED' ? (
              <Badge label="Boutique vérifiée" tone="success" />
            ) : null}
          </View>
          <AppText variant="caption">
            {[product.seller.publicAddress, product.seller.city].filter(Boolean).join(' · ') ||
              'Localisation non renseignée'}
          </AppText>
          <Button
            label="Voir la boutique"
            variant="outline"
            icon="storefront-outline"
            onPress={() => router.push(`/boutiques/${product.seller.id}` as Href)}
            fullWidth
          />
        </View>

        <AppText variant="caption">Publié le {formatDate(product.createdAt)}</AppText>
      </Card>

      <FavoriteButton targetType="PRODUCT" targetId={product.id} nextPath={detailPath} />

      <ContactSection
        contactPath={`/api/products/${product.id}/contact`}
        nextPath={contactNextPath}
        autoLoad={autoContact}
        ctaLabel="Contacter le vendeur"
        caption="Les coordonnées privées du vendeur sont réservées aux comptes connectés et ne sont jamais publiques."
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  mainImage: {
    width: '100%',
    height: 230,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceAlt,
  },
  imagePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbnails: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  thumbButton: {
    paddingHorizontal: spacing.md,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  sellerBox: {
    gap: spacing.sm,
    backgroundColor: colors.background,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
});
