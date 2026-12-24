import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { Card } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Chip, NoticeBox } from '@/components/ui/States';
import { TextField } from '@/components/ui/TextField';
import { colors, radius, spacing } from '@/constants/theme';
import { RADIUS_CHOICES_KM } from '@/lib/validation';
import { useProximity } from '@/providers/ProximityProvider';

interface ProximityPanelProps {
  city?: string;
  onCityChange?: (value: string) => void;
  showCityField?: boolean;
  cityLabel?: string;
  cityPlaceholder?: string;
  embedded?: boolean;
}

export function ProximityPanel({
  city = '',
  onCityChange,
  showCityField = false,
  cityLabel = 'Ville (recherche manuelle)',
  cityPlaceholder = 'Ex. : Tunis, Sfax, Sousse',
  embedded = false,
}: ProximityPanelProps) {
  const { status, active, radiusKm, message, enable, disable, setRadiusKm } = useProximity();
  const requesting = status === 'requesting';
  const failed = status === 'denied' || status === 'unavailable';

  const content = (
    <>
      <View style={styles.headerRow}>
        <Ionicons name="location-outline" size={22} color={colors.primary} />
        <AppText variant="h3">Recherche à proximité</AppText>
      </View>
      <AppText variant="caption">
        La géolocalisation est optionnelle. Elle sert uniquement à filtrer et trier les résultats
        proches de vous. Votre position est arrondie avant l’envoi et n’est jamais communiquée aux
        artisans ou boutiques.
      </AppText>

      {active ? (
        <>
          <NoticeBox
            kind="success"
            message="Proximité activée : seules des coordonnées approximatives sont utilisées pour cette recherche."
          />
          <View style={styles.radiusBlock}>
            <AppText variant="label" tone="default">
              Rayon de recherche
            </AppText>
            <View style={styles.chipsRow}>
              {RADIUS_CHOICES_KM.map((choice) => (
                <Chip
                  key={choice}
                  label={`${choice} km`}
                  selected={Math.abs(radiusKm - choice) < 0.05}
                  onPress={() => setRadiusKm(choice)}
                  testID={`radius-${choice}`}
                />
              ))}
            </View>
            <AppText variant="caption">
              Élargissez le rayon si peu de résultats sont affichés.
            </AppText>
          </View>
          <Button
            label="Désactiver la proximité"
            variant="outline"
            icon="close-outline"
            onPress={disable}
            testID="proximity-disable"
            fullWidth
          />
        </>
      ) : (
        <>
          {failed ? (
            <NoticeBox
              kind="warning"
              message={
                message ??
                'Position indisponible pour le moment. Saisissez votre ville manuellement.'
              }
            />
          ) : null}
          {requesting ? (
            <NoticeBox
              kind="info"
              message="Demande d’autorisation et recherche de votre position…"
            />
          ) : null}
          <Button
            label={failed ? 'Réessayer la localisation' : 'Activer la proximité'}
            variant={failed ? 'outline' : 'primary'}
            icon="location-outline"
            loading={requesting}
            onPress={() => {
              void enable();
            }}
            testID="proximity-enable"
            fullWidth
          />
        </>
      )}

      {showCityField && onCityChange ? (
        <TextField
          label={cityLabel}
          value={city}
          onChangeText={onCityChange}
          placeholder={cityPlaceholder}
          maxLength={100}
          editable={!active && !requesting}
          autoCapitalize="words"
          helperText={
            active
              ? 'Proximité active : la ville n’est pas utilisée. Désactivez la proximité pour filtrer par ville.'
              : 'La saisie manuelle reste toujours disponible, même sans géolocalisation.'
          }
          testID="city-input"
        />
      ) : null}
    </>
  );

  if (embedded) {
    return <View style={styles.embedded}>{content}</View>;
  }

  return <Card>{content}</Card>;
}

const styles = StyleSheet.create({
  embedded: {
    backgroundColor: colors.background,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  radiusBlock: {
    gap: spacing.sm,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
});
