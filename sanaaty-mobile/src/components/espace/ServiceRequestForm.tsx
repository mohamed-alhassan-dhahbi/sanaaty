import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { Card } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { NoticeBox } from '@/components/ui/States';
import { TextField } from '@/components/ui/TextField';
import { spacing } from '@/constants/theme';
import { ApiError, apiRequest } from '@/lib/api';
import type { ServiceRequest } from '@/lib/types';
import { useSession } from '@/providers/SessionProvider';

interface FieldErrors {
  title?: string;
  description?: string;
  locationCity?: string;
  locationArea?: string;
  locationDirections?: string;
  preferredStartDate?: string;
  preferredEndDate?: string;
}

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function isValidDateInput(value: string): boolean {
  const match = DATE_PATTERN.exec(value);
  if (!match) {
    return false;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function ServiceRequestForm({ artisanId }: { artisanId: string }) {
  const router = useRouter();
  const { token, logout } = useSession();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [locationCity, setLocationCity] = useState('');
  const [locationArea, setLocationArea] = useState('');
  const [locationDirections, setLocationDirections] = useState('');
  const [preferredStartDate, setPreferredStartDate] = useState('');
  const [preferredEndDate, setPreferredEndDate] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function validate(): FieldErrors {
    const next: FieldErrors = {};
    if (title.trim().length > 200) {
      next.title = 'Le titre ne doit pas dépasser 200 caractères.';
    }
    if (!description.trim()) {
      next.description = 'La description de votre besoin est obligatoire.';
    } else if (description.trim().length > 5000) {
      next.description = 'La description ne doit pas dépasser 5000 caractères.';
    }
    if (!locationCity.trim()) {
      next.locationCity = 'La ville est obligatoire.';
    } else if (locationCity.trim().length > 100) {
      next.locationCity = 'La ville ne doit pas dépasser 100 caractères.';
    }
    if (!locationArea.trim()) {
      next.locationArea = 'La zone est obligatoire.';
    } else if (locationArea.trim().length > 150) {
      next.locationArea = 'La zone ne doit pas dépasser 150 caractères.';
    }
    if (locationDirections.trim().length > 500) {
      next.locationDirections = 'Les indications ne doivent pas dépasser 500 caractères.';
    }
    if (preferredStartDate.trim() && !isValidDateInput(preferredStartDate.trim())) {
      next.preferredStartDate = 'Utilisez le format AAAA-MM-JJ.';
    }
    if (preferredEndDate.trim() && !isValidDateInput(preferredEndDate.trim())) {
      next.preferredEndDate = 'Utilisez le format AAAA-MM-JJ.';
    }
    if (
      !next.preferredStartDate &&
      !next.preferredEndDate &&
      preferredStartDate.trim() &&
      preferredEndDate.trim() &&
      preferredStartDate.trim() > preferredEndDate.trim()
    ) {
      next.preferredEndDate = 'La date de fin doit être postérieure ou égale à la date de début.';
    }
    return next;
  }

  async function submit() {
    if (!token || submitting) {
      return;
    }
    setNotice(null);
    setFormError(null);
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest<ServiceRequest>('/api/service-requests', {
        method: 'POST',
        token,
        body: {
          artisanId,
          title: title.trim() || null,
          description: description.trim(),
          locationCity: locationCity.trim(),
          locationArea: locationArea.trim(),
          locationDirections: locationDirections.trim() || null,
          preferredStartDate: preferredStartDate.trim() || null,
          preferredEndDate: preferredEndDate.trim() || null,
        },
        timeoutMs: 15000,
      });
      setTitle('');
      setDescription('');
      setLocationCity('');
      setLocationArea('');
      setLocationDirections('');
      setPreferredStartDate('');
      setPreferredEndDate('');
      setErrors({});
      setNotice('Votre demande de service a été envoyée à l’artisan.');
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setFormError('Votre session a expiré. Reconnectez-vous.');
        await logout();
      } else if (error instanceof ApiError && error.status === 403) {
        setNotice(null);
        setFormError('Seuls les comptes client peuvent envoyer une demande de service.');
      } else if (error instanceof ApiError && error.status === 404) {
        setNotice(null);
        setFormError('Cet artisan n’est plus disponible.');
      } else {
        setNotice(null);
        setFormError(
          error instanceof ApiError
            ? error.message
            : 'Impossible d’envoyer la demande de service pour le moment.',
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <AppText variant="h3">Demander un service</AppText>
      <AppText variant="caption">
        Décrivez votre besoin et la zone d’intervention. L’artisan recevra votre demande dans son
        espace.
      </AppText>

      {notice ? (
        <NoticeBox kind="success" message={notice}>
          <Button
            label="Voir mes demandes"
            variant="outline"
            onPress={() => router.push('/espace/demandes' as Href)}
          />
        </NoticeBox>
      ) : null}
      {formError ? <NoticeBox kind="error" message={formError} /> : null}

      <TextField
        label="Titre (optionnel)"
        value={title}
        onChangeText={setTitle}
        maxLength={200}
        placeholder="Ex. : Réparation d’une porte"
        editable={!submitting}
        error={errors.title}
        testID="request-title"
      />
      <TextField
        label="Description de votre besoin"
        value={description}
        onChangeText={setDescription}
        multiline
        maxLength={5000}
        placeholder="Expliquez la prestation souhaitée, les contraintes et le budget éventuel."
        editable={!submitting}
        error={errors.description}
        testID="request-description"
      />
      <TextField
        label="Ville"
        value={locationCity}
        onChangeText={setLocationCity}
        maxLength={100}
        placeholder="Ex. : Tunis"
        editable={!submitting}
        error={errors.locationCity}
        testID="request-city"
      />
      <TextField
        label="Zone"
        value={locationArea}
        onChangeText={setLocationArea}
        maxLength={150}
        placeholder="Ex. : El Menzah, quartier"
        editable={!submitting}
        error={errors.locationArea}
        testID="request-area"
      />
      <TextField
        label="Indications d’accès (optionnel)"
        value={locationDirections}
        onChangeText={setLocationDirections}
        multiline
        maxLength={500}
        placeholder="Repères, étage, horaires d’accès…"
        editable={!submitting}
        error={errors.locationDirections}
        testID="request-directions"
      />
      <TextField
        label="Date de début souhaitée (optionnel)"
        value={preferredStartDate}
        onChangeText={setPreferredStartDate}
        maxLength={10}
        placeholder="AAAA-MM-JJ"
        editable={!submitting}
        error={errors.preferredStartDate}
        testID="request-start"
      />
      <TextField
        label="Date de fin souhaitée (optionnel)"
        value={preferredEndDate}
        onChangeText={setPreferredEndDate}
        maxLength={10}
        placeholder="AAAA-MM-JJ"
        editable={!submitting}
        error={errors.preferredEndDate}
        testID="request-end"
      />

      <View style={styles.actions}>
        <Button
          label={submitting ? 'Envoi en cours…' : 'Envoyer la demande'}
          loading={submitting}
          disabled={submitting}
          onPress={() => {
            void submit();
          }}
          testID="request-submit"
          fullWidth
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  actions: {
    marginTop: spacing.xs,
  },
});
