import { useRouter, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { colors, radius, spacing } from '@/constants/theme';
import { formatDistanceKm } from '@/lib/labels';
import type { ArtisanPublic } from '@/lib/types';

function initials(firstName: string, lastName: string): string {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
}

export function ArtisanCard({ artisan }: { artisan: ArtisanPublic }) {
  const router = useRouter();
  const fullName = `${artisan.firstName} ${artisan.lastName}`.trim();
  const cities = Array.from(new Set(artisan.serviceAreas.map((area) => area.city))).slice(0, 2);

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`Voir l’artisan ${fullName}`}
      onPress={() => router.push(`/artisans/${artisan.id}` as Href)}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.topRow}>
        <View style={styles.avatar}>
          <AppText variant="h3" tone="primary">
            {initials(artisan.firstName, artisan.lastName)}
          </AppText>
        </View>
        <View style={styles.identity}>
          <AppText variant="h3" numberOfLines={1}>
            {fullName}
          </AppText>
          <AppText variant="small" tone="muted" numberOfLines={1}>
            {artisan.trade?.name ?? 'Métier non renseigné'}
          </AppText>
        </View>
      </View>
      <View style={styles.badges}>
        {artisan.verificationStatus === 'APPROVED' ? (
          <Badge label="Artisan vérifié" tone="success" />
        ) : null}
        {artisan.specialties.slice(0, 3).map((specialty) => (
          <Badge key={specialty.id} label={specialty.name} />
        ))}
      </View>
      {artisan.description ? (
        <AppText variant="small" tone="muted" numberOfLines={2}>
          {artisan.description}
        </AppText>
      ) : null}
      {cities.length > 0 || artisan.distanceKm !== null ? (
        <View style={styles.footer}>
          {cities.length > 0 ? (
            <AppText variant="caption" numberOfLines={1} style={styles.flex}>
              Zone : {cities.join(' · ')}
            </AppText>
          ) : (
            <View style={styles.flex} />
          )}
          {artisan.distanceKm !== null ? (
            <AppText variant="caption" tone="info">
              À {formatDistanceKm(artisan.distanceKm)}
            </AppText>
          ) : null}
        </View>
      ) : null}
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
    alignItems: 'center',
    gap: spacing.md,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  identity: {
    flex: 1,
    gap: 2,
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
