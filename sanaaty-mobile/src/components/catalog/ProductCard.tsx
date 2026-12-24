import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useRouter, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { colors, radius, spacing } from '@/constants/theme';
import { mediaUrl } from '@/lib/api';
import {
  AVAILABILITY_LABELS,
  CONDITION_LABELS,
  formatDistanceKm,
  formatPrice,
  SELLER_TYPE_LABELS,
} from '@/lib/labels';
import type { ProductSummary } from '@/lib/types';

export function ProductCard({ product }: { product: ProductSummary }) {
  const router = useRouter();
  const imageUri = mediaUrl(product.images?.[0]?.url);

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`Voir ${product.name}, ${formatPrice(product.price)}`}
      onPress={() => router.push(`/produits/${product.id}` as Href)}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      {imageUri ? (
        <Image source={{ uri: imageUri }} style={styles.image} contentFit="cover" />
      ) : (
        <View style={[styles.image, styles.placeholder]}>
          <Ionicons name="image-outline" size={28} color={colors.textMuted} />
        </View>
      )}
      <View style={styles.body}>
        <AppText variant="h3" numberOfLines={2}>
          {product.name}
        </AppText>
        <AppText variant="h3" tone="primary">
          {formatPrice(product.price)}
        </AppText>
        <View style={styles.badges}>
          <Badge label={CONDITION_LABELS[product.condition]} />
          <Badge
            label={AVAILABILITY_LABELS[product.availabilityStatus]}
            tone={product.available ? 'info' : 'warning'}
          />
          {product.sponsored ? <Badge label="Sponsorisé" tone="primary" /> : null}
          {product.sellerVerified ? <Badge label="Vendeur vérifié" tone="success" /> : null}
        </View>
        <AppText variant="caption" numberOfLines={1}>
          {SELLER_TYPE_LABELS[product.sellerType]} · {product.sellerName}
          {product.city ? ` · ${product.city}` : ''}
        </AppText>
        {product.distanceKm !== null ? (
          <AppText variant="caption" tone="info">
            À {formatDistanceKm(product.distanceKm)}
          </AppText>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  pressed: {
    opacity: 0.85,
  },
  image: {
    width: 112,
    minHeight: 132,
    backgroundColor: colors.surfaceAlt,
  },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    padding: spacing.md,
    gap: spacing.xs + 2,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
});
