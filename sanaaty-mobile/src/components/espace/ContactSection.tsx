import { useCallback, useEffect, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { Card } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { ErrorNotice, NoticeBox } from '@/components/ui/States';
import { colors, spacing } from '@/constants/theme';
import { ApiError, apiRequest } from '@/lib/api';
import type { ContactResponse } from '@/lib/types';
import { useSession } from '@/providers/SessionProvider';

type ContactStatus =
  | 'idle'
  | 'loading'
  | 'loaded'
  | 'restricted'
  | 'unavailable'
  | 'error'
  | 'expired';

interface ContactSectionProps {
  contactPath: string;
  nextPath: string;
  ctaLabel?: string;
  caption?: string;
  autoLoad?: boolean;
}

export function ContactSection({
  contactPath,
  nextPath,
  ctaLabel = 'Afficher les coordonnées',
  caption = 'Les coordonnées privées sont réservées aux comptes connectés et ne sont jamais publiques.',
  autoLoad = false,
}: ContactSectionProps) {
  const router = useRouter();
  const { token, ready, logout } = useSession();
  const [status, setStatus] = useState<ContactStatus>('idle');
  const [contact, setContact] = useState<ContactResponse | null>(null);
  const [attempted, setAttempted] = useState(false);

  const loginHref = `/connexion?next=${encodeURIComponent(nextPath)}`;

  const load = useCallback(async () => {
    if (!token) {
      return;
    }
    setStatus('loading');
    try {
      const data = await apiRequest<ContactResponse>(contactPath, { token });
      setContact(data);
      setStatus('loaded');
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setStatus('expired');
        await logout();
        return;
      }
      if (error instanceof ApiError && error.status === 403) {
        setStatus('restricted');
        return;
      }
      if (error instanceof ApiError && error.status === 404) {
        setStatus('unavailable');
        return;
      }
      setStatus('error');
    }
  }, [contactPath, token, logout]);

  useEffect(() => {
    async function reset() {
      setContact(null);
      setStatus('idle');
      setAttempted(false);
    }
    void reset();
  }, [contactPath]);

  useEffect(() => {
    async function syncToken() {
      if (!token) {
        setAttempted(false);
        if (status !== 'expired') {
          setStatus('idle');
        }
      }
    }
    void syncToken();
  }, [token, status]);

  useEffect(() => {
    async function maybeAutoLoad() {
      if (autoLoad && ready && token && status === 'idle' && !attempted) {
        setAttempted(true);
        await load();
      }
    }
    void maybeAutoLoad();
  }, [autoLoad, ready, token, status, attempted, load]);

  if (status === 'expired') {
    return (
      <NoticeBox
        kind="warning"
        message="Votre session a expiré. Reconnectez-vous pour afficher les coordonnées privées."
      >
        <Button
          label="Se reconnecter"
          variant="outline"
          onPress={() => router.push(loginHref as Href)}
        />
      </NoticeBox>
    );
  }

  if (!ready) {
    return null;
  }

  if (!token) {
    return (
      <Card>
        <AppText variant="h3">Contacter</AppText>
        <AppText variant="caption">{caption}</AppText>
        <Button
          label={ctaLabel}
          icon="chatbubble-ellipses-outline"
          onPress={() => router.push(loginHref as Href)}
          testID="contact-login"
          fullWidth
        />
      </Card>
    );
  }

  if (status === 'restricted') {
    return (
      <NoticeBox
        kind="info"
        message="Les coordonnées privées sont réservées aux comptes client et artisan."
      />
    );
  }

  if (status === 'unavailable') {
    return (
      <NoticeBox
        kind="info"
        message="Les coordonnées privées de ce professionnel ne sont pas disponibles."
      />
    );
  }

  if (status === 'error') {
    return (
      <ErrorNotice
        message="Impossible de charger les coordonnées privées pour le moment."
        onRetry={() => {
          void load();
        }}
      />
    );
  }

  if (status === 'loaded' && contact) {
    const phoneHref = contact.phone ? contact.phone.replace(/[^\d+]/g, '') : null;
    const safeWhatsapp =
      contact.whatsappUrl && /^https?:\/\//i.test(contact.whatsappUrl)
        ? contact.whatsappUrl
        : null;

    return (
      <Card style={styles.contactCard}>
        <AppText variant="h3" tone="primary">
          Coordonnées privées
        </AppText>
        {contact.phone ? (
          <AppText variant="body">
            Téléphone : <AppText variant="body" tone="primary">{contact.phone}</AppText>
          </AppText>
        ) : (
          <AppText variant="small" tone="muted">
            Aucun numéro de téléphone n’est renseigné.
          </AppText>
        )}
        <View style={styles.actions}>
          {phoneHref ? (
            <Button
              label="Appeler"
              icon="call-outline"
              onPress={() => {
                void Linking.openURL(`tel:${phoneHref}`);
              }}
            />
          ) : null}
          {safeWhatsapp ? (
            <Button
              label="Ouvrir WhatsApp"
              variant="outline"
              icon="logo-whatsapp"
              onPress={() => {
                void Linking.openURL(safeWhatsapp);
              }}
            />
          ) : null}
        </View>
        <AppText variant="caption">
          Ces coordonnées sont fournies par le professionnel et ne doivent pas être diffusées
          publiquement.
        </AppText>
      </Card>
    );
  }

  return (
    <Card>
      <AppText variant="h3">Contacter</AppText>
      <AppText variant="caption">{caption}</AppText>
      <Button
        label={ctaLabel}
        icon="chatbubble-ellipses-outline"
        loading={status === 'loading'}
        onPress={() => {
          void load();
        }}
        testID="contact-load"
        fullWidth
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  contactCard: {
    borderColor: colors.cyan,
    backgroundColor: colors.infoSoft,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
});
