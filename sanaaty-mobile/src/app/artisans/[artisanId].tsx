import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ContactSection } from '@/components/espace/ContactSection';
import { FavoriteButton } from '@/components/espace/FavoriteButton';
import { ServiceRequestForm } from '@/components/espace/ServiceRequestForm';
import { Card, PageHeader, Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Badge, type BadgeTone } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ErrorNotice, LoadingState, NoticeBox } from '@/components/ui/States';
import { colors, radius, spacing } from '@/constants/theme';
import { ApiError, apiRequest } from '@/lib/api';
import {
  ARTISAN_VERIFICATION_LABELS,
  DAY_LABELS,
  formatDate,
  formatDistanceKm,
} from '@/lib/labels';
import type { ArtisanPublic, DayOfWeek } from '@/lib/types';
import { useProximity } from '@/providers/ProximityProvider';
import { useSession } from '@/providers/SessionProvider';

const DAY_ORDER: DayOfWeek[] = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
  'SUNDAY',
];

function formatTime(value: string): string {
  const [hours, minutes] = value.split(':');
  if (hours === undefined || minutes === undefined) {
    return value;
  }
  return `${hours.padStart(2, '0')}:${minutes.padStart(2, '0')}`;
}

export default function ArtisanDetailScreen() {
  const router = useRouter();
  const proximity = useProximity();
  const { ready, user } = useSession();
  const params = useLocalSearchParams<{
    artisanId?: string | string[];
    contact?: string | string[];
  }>();
  const artisanId = Array.isArray(params.artisanId) ? params.artisanId[0] : params.artisanId;
  const autoContact =
    (Array.isArray(params.contact) ? params.contact[0] : params.contact) === '1';

  const [artisan, setArtisan] = useState<ArtisanPublic | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const geoLatitude = proximity.active ? proximity.proximityParams.latitude : undefined;
  const geoLongitude = proximity.active ? proximity.proximityParams.longitude : undefined;

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!artisanId) {
        setArtisan(null);
        setLoading(false);
        setError('Artisan introuvable.');
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const response = await apiRequest<ArtisanPublic>(`/api/artisans/${artisanId}`, {
          params: { latitude: geoLatitude, longitude: geoLongitude },
          errorMessages: { 404: 'Cet artisan est introuvable ou n’est plus visible.' },
        });
        if (!cancelled) {
          setArtisan(response);
        }
      } catch (err) {
        if (!cancelled) {
          setArtisan(null);
          setError(
            err instanceof ApiError
              ? err.message
              : 'Impossible de charger cet artisan pour le moment.',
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
  }, [artisanId, geoLatitude, geoLongitude, reloadKey]);

  const fallbackPath = '/artisans';

  if (loading) {
    return (
      <Screen>
        <PageHeader title="Artisan" showBack fallbackPath={fallbackPath} />
        <LoadingState message="Chargement de l’artisan…" />
      </Screen>
    );
  }

  if (error || !artisan) {
    return (
      <Screen>
        <PageHeader title="Artisan" showBack fallbackPath={fallbackPath} />
        <ErrorNotice
          message={error ?? 'Cet artisan est introuvable ou n’est plus visible.'}
          onRetry={artisanId ? () => setReloadKey((key) => key + 1) : undefined}
        />
        <Button
          label="Retour aux artisans"
          variant="outline"
          onPress={() => router.replace(fallbackPath as Href)}
          fullWidth
        />
      </Screen>
    );
  }

  const fullName = `${artisan.firstName} ${artisan.lastName}`.trim();
  const initials = `${artisan.firstName.charAt(0)}${artisan.lastName.charAt(0)}`.toUpperCase();
  const detailPath = `/artisans/${artisan.id}`;
  const contactNextPath = `${detailPath}?contact=1`;
  const requestNextPath = `${detailPath}?request=1`;
  const verificationTone: BadgeTone =
    artisan.verificationStatus === 'APPROVED'
      ? 'success'
      : artisan.verificationStatus === 'PENDING'
        ? 'warning'
        : 'danger';
  const sortedHours = [...artisan.openingHours].sort(
    (a, b) => DAY_ORDER.indexOf(a.dayOfWeek) - DAY_ORDER.indexOf(b.dayOfWeek),
  );

  return (
    <Screen>
      <PageHeader title={fullName} showBack fallbackPath={fallbackPath} />

      <Card>
        <View style={styles.identityRow}>
          <View style={styles.avatar}>
            <AppText variant="h2" tone="primary">
              {initials}
            </AppText>
          </View>
          <View style={styles.identityText}>
            <AppText variant="h2">{fullName}</AppText>
            {artisan.trade ? <AppText variant="h3">{artisan.trade.name}</AppText> : null}
            <View style={styles.badges}>
              {artisan.verificationStatus === 'APPROVED' ? (
                <Badge label="Artisan vérifié" tone="success" />
              ) : (
                <Badge
                  label={ARTISAN_VERIFICATION_LABELS[artisan.verificationStatus]}
                  tone={verificationTone}
                />
              )}
              {artisan.experience !== null ? (
                <Badge
                  label={`${artisan.experience} ${artisan.experience > 1 ? 'ans' : 'an'} d’expérience`}
                  tone="info"
                />
              ) : null}
            </View>
          </View>
        </View>

        {artisan.distanceKm !== null ? (
          <AppText variant="small" tone="info">
            Distance : {formatDistanceKm(artisan.distanceKm)} (position approximative)
          </AppText>
        ) : null}

        <AppText variant="body">
          {artisan.description?.trim()
            ? artisan.description
            : 'Cet artisan n’a pas encore renseigné de description.'}
        </AppText>

        {artisan.specialties.length > 0 ? (
          <View style={styles.block}>
            <AppText variant="label" tone="default">
              Spécialités
            </AppText>
            <View style={styles.badges}>
              {artisan.specialties.map((specialty) => (
                <Badge key={specialty.id} label={specialty.name} tone="primary" />
              ))}
            </View>
          </View>
        ) : null}

        {artisan.services.length > 0 ? (
          <View style={styles.block}>
            <AppText variant="label" tone="default">
              Services proposés
            </AppText>
            <View style={styles.list}>
              {artisan.services.map((service) => (
                <View key={service.id} style={styles.listItem}>
                  <Ionicons name="construct-outline" size={18} color={colors.primary} />
                  <View style={styles.flex}>
                    <AppText variant="body">{service.name}</AppText>
                    {service.description ? (
                      <AppText variant="caption">{service.description}</AppText>
                    ) : null}
                  </View>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {artisan.serviceAreas.length > 0 ? (
          <View style={styles.block}>
            <AppText variant="label" tone="default">
              Zones d’intervention
            </AppText>
            <View style={styles.list}>
              {artisan.serviceAreas.map((area) => (
                <View key={area.id} style={styles.listItem}>
                  <Ionicons name="location-outline" size={18} color={colors.primary} />
                  <AppText variant="body" style={styles.flex}>
                    {area.city}
                    {area.area ? ` — ${area.area}` : ''}
                  </AppText>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {sortedHours.length > 0 ? (
          <View style={styles.block}>
            <AppText variant="label" tone="default">
              Horaires
            </AppText>
            <View style={styles.list}>
              {sortedHours.map((hour) => (
                <View key={hour.id} style={styles.hourRow}>
                  <AppText variant="small" style={styles.hourDay}>
                    {DAY_LABELS[hour.dayOfWeek]}
                  </AppText>
                  <AppText variant="small" tone="muted">
                    {formatTime(hour.opensAt)} - {formatTime(hour.closesAt)}
                  </AppText>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        <AppText variant="caption">Inscrit depuis le {formatDate(artisan.createdAt)}</AppText>
      </Card>

      <FavoriteButton targetType="ARTISAN" targetId={artisan.id} nextPath={detailPath} />

      <ContactSection
        contactPath={`/api/artisans/${artisan.id}/contact`}
        nextPath={contactNextPath}
        autoLoad={autoContact}
        ctaLabel="Contacter l’artisan"
        caption="Les coordonnées privées de l’artisan sont réservées aux comptes connectés et ne sont jamais publiques."
      />

      {ready ? (
        user?.role === 'CUSTOMER' ? (
          <ServiceRequestForm artisanId={artisan.id} />
        ) : user ? (
          <NoticeBox
            kind="info"
            message="Seuls les comptes clients peuvent envoyer une demande de service à un artisan."
          />
        ) : (
          <Card>
            <AppText variant="h3">Demander un service</AppText>
            <AppText variant="small" tone="muted">
              Connectez-vous avec un compte client pour envoyer une demande de service à cet
              artisan et suivre son traitement.
            </AppText>
            <Button
              label="Se connecter"
              icon="log-in-outline"
              onPress={() =>
                router.push(
                  `/connexion?next=${encodeURIComponent(requestNextPath)}` as Href,
                )
              }
              testID="artisan-request-login"
              fullWidth
            />
            <Button
              label="Créer un compte client"
              variant="outline"
              icon="person-add-outline"
              onPress={() =>
                router.push(
                  `/connexion?mode=register&next=${encodeURIComponent(requestNextPath)}` as Href,
                )
              }
              testID="artisan-request-register"
              fullWidth
            />
          </Card>
        )
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  identityText: {
    flex: 1,
    gap: spacing.xs,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  block: {
    gap: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  list: {
    gap: spacing.sm,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  hourRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  hourDay: {
    fontFamily: 'Poppins_500Medium',
  },
  flex: {
    flex: 1,
  },
});
