import { useRouter, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { colors, radius, spacing } from '@/constants/theme';
import {
  formatDistanceKm,
  SELLER_TYPE_LABELS,
  SHOP_VERIFICATION_STATUS_LABELS,
} from '@/lib/labels';
import type { ShopPublic } from '@/lib/types';

export function ShopCard({ shop }: { shop: ShopPublic }) {
  const router = useRouter();
  const verificationTone =
    shop.verificationStatus === 'VERIFIED'
      ? 'success'
      : shop.verificationStatus === 'SUSPENDED' || shop.verificationStatus === 'REJECTED'
        ? 'danger'
        : 'warning';

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`Voir la boutique ${shop.tradeName}`}
      onPress={() => router.push(`/boutiques/${shop.id}` as Href)}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.topRow}>
        <AppText variant="h3" style={styles.title} numberOfLines={2}>
          {shop.tradeName}
        </AppText>
        <Badge label={SELLER_TYPE_LABELS[shop.sellerType]} />
      </View>
      <View style={styles.badges}>
        {shop.verified || shop.verificationStatus === 'VERIFIED' ? (
          <Badge label="Boutique vérifiée" tone="success" />
        ) : shop.verificationStatus !== 'UNVERIFIED' ? (
          <Badge
            label={SHOP_VERIFICATION_STATUS_LABELS[shop.verificationStatus]}
            tone={verificationTone}
          />
        ) : null}
      </View>
      {shop.description ? (
        <AppText variant="small" tone="muted" numberOfLines={2}>
          {shop.description}
        </AppText>
      ) : null}
      <View style={styles.footer}>
        {shop.city || shop.publicAddress ? (
          <AppText variant="caption" numberOfLines={1} style={styles.flex}>
            {[shop.publicAddress, shop.city].filter(Boolean).join(' · ')}
          </AppText>
        ) : (
          <View style={styles.flex} />
        )}
        {shop.distanceKm !== null ? (
          <AppText variant="caption" tone="info">
            À {formatDistanceKm(shop.distanceKm)}
          </AppText>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  pressed: {
    opacity: 0.85,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  title: {
    flex: 1,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  flex: {
    flex: 1,
  },
});
