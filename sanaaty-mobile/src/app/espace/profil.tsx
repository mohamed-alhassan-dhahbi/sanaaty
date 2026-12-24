import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { Card, PageHeader, Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ErrorNotice, LoadingState, NoticeBox } from '@/components/ui/States';
import { TextField } from '@/components/ui/TextField';
import { colors, spacing } from '@/constants/theme';
import { useProtectedRoute } from '@/hooks/useProtectedRoute';
import { ApiError, apiRequest } from '@/lib/api';
import { formatDate, ROLE_LABELS, USER_STATUS_LABELS } from '@/lib/labels';
import type { UserProfile } from '@/lib/types';
import { useSession } from '@/providers/SessionProvider';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?[0-9]{8,15}$/;

export default function ProfileScreen() {
  const router = useRouter();
  const { ready, authorized } = useProtectedRoute('/espace/profil');
  const { token, user, logout, updateUser } = useSession();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [reauthRequired, setReauthRequired] = useState(false);

  const [verifyCode, setVerifyCode] = useState('');
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [verifySuccess, setVerifySuccess] = useState<string | null>(null);
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [resendBusy, setResendBusy] = useState(false);

  const [confirmDeactivate, setConfirmDeactivate] = useState(false);
  const [deactivateBusy, setDeactivateBusy] = useState(false);
  const [accountError, setAccountError] = useState<string | null>(null);

  useEffect(() => {
    if (!authorized || !token) {
      return;
    }
    let cancelled = false;

    async function load() {
      setLoading(true);
      setLoadError(null);
      try {
        const response = await apiRequest<UserProfile>('/api/users/me', { token });
        if (cancelled) {
          return;
        }
        setProfile(response);
        setFirstName(response.firstName ?? '');
        setLastName(response.lastName ?? '');
        setEmail(response.email ?? '');
        setPhone(response.phone ?? '');
      } catch (err) {
        if (cancelled) {
          return;
        }
        if (err instanceof ApiError && err.status === 401) {
          await logout();
          router.replace(
            `/connexion?next=${encodeURIComponent('/espace/profil')}` as Href,
          );
          return;
        }
        setLoadError(
          err instanceof ApiError
            ? err.message
            : 'Impossible de charger votre profil pour le moment.',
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

  async function handleSave() {
    if (!profile || !user || !token || saving) {
      return;
    }
    const nextErrors: Record<string, string> = {};
    const trimmedFirstName = firstName.trim();
    const trimmedLastName = lastName.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();

    if (trimmedFirstName.length < 2 || trimmedFirstName.length > 100) {
      nextErrors.firstName = 'Le prénom doit contenir entre 2 et 100 caractères.';
    }
    if (trimmedLastName.length < 2 || trimmedLastName.length > 100) {
      nextErrors.lastName = 'Le nom doit contenir entre 2 et 100 caractères.';
    }
    if (!EMAIL_PATTERN.test(trimmedEmail) || trimmedEmail.length > 150) {
      nextErrors.email = 'Saisissez une adresse e-mail valide.';
    }
    if (!PHONE_PATTERN.test(trimmedPhone)) {
      nextErrors.phone = 'Saisissez un numéro de téléphone valide (8 à 15 chiffres).';
    }
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSaving(true);
    setFormError(null);
    setNotice(null);
    try {
      const updated = await apiRequest<UserProfile>('/api/users/me', {
        method: 'PATCH',
        token,
        body: {
          firstName: trimmedFirstName,
          lastName: trimmedLastName,
          email: trimmedEmail,
          phone: trimmedPhone,
        },
        errorMessages: {
          400: 'Les informations saisies sont invalides ou aucune modification n’a été détectée.',
          401: 'Votre session a expiré. Reconnectez-vous.',
          409: 'Cette adresse e-mail ou ce numéro de téléphone est déjà utilisé.',
          429: 'Trop de tentatives. Réessayez dans quelques minutes.',
        },
      });
      const phoneChanged = trimmedPhone !== profile.phone;
      const emailChanged = trimmedEmail !== profile.email;
      setProfile(updated);
      setFirstName(updated.firstName ?? trimmedFirstName);
      setLastName(updated.lastName ?? trimmedLastName);
      setEmail(updated.email ?? trimmedEmail);
      setPhone(updated.phone ?? trimmedPhone);
      await updateUser({
        ...user,
        firstName: updated.firstName ?? trimmedFirstName,
        lastName: updated.lastName ?? trimmedLastName,
      });
      if (phoneChanged) {
        setReauthRequired(true);
        setNotice(
          'Vos informations ont été enregistrées. Votre numéro de téléphone ayant changé, reconnectez-vous pour continuer.',
        );
      } else if (emailChanged) {
        setVerifyCode('');
        setVerifyError(null);
        setVerifySuccess(null);
        setNotice('Un code de vérification à 8 chiffres a été envoyé à votre nouvelle adresse e-mail.');
      } else {
        setNotice('Vos informations ont été mises à jour.');
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        await logout();
        router.replace(`/connexion?next=${encodeURIComponent('/espace/profil')}` as Href);
      } else {
        setFormError(
          err instanceof ApiError
            ? err.message
            : 'Impossible d’enregistrer vos informations pour le moment.',
        );
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleVerifyEmail() {
    if (!profile || !user || verifyBusy) {
      return;
    }
    const trimmedCode = verifyCode.trim();
    if (!/^\d{8}$/.test(trimmedCode)) {
      setVerifyError('Saisissez le code à 8 chiffres reçu par e-mail.');
      return;
    }
    setVerifyBusy(true);
    setVerifyError(null);
    setVerifySuccess(null);
    try {
      await apiRequest<unknown>('/api/auth/email/verify', {
        method: 'POST',
        body: { accountType: user.role, email: profile.email, code: trimmedCode },
        errorMessages: {
          400: 'Code invalide ou expiré.',
          429: 'Trop de tentatives. Réessayez dans quelques minutes.',
        },
      });
      setProfile((previous) =>
        previous ? { ...previous, emailVerified: true } : previous,
      );
      setVerifyCode('');
      setVerifySuccess('Votre adresse e-mail a été vérifiée.');
    } catch (err) {
      setVerifyError(
        err instanceof ApiError
          ? err.message
          : 'Impossible de vérifier le code pour le moment.',
      );
    } finally {
      setVerifyBusy(false);
    }
  }

  async function handleResendEmail() {
    if (!profile || resendBusy) {
      return;
    }
    setResendBusy(true);
    setVerifyError(null);
    setVerifySuccess(null);
    try {
      await apiRequest<unknown>('/api/auth/email/resend', {
        method: 'POST',
        body: { email: profile.email },
        errorMessages: {
          400: 'Adresse e-mail invalide.',
          429: 'Trop de tentatives. Réessayez dans quelques minutes.',
        },
      });
      setVerifySuccess(
        'Si un compte non vérifié correspond à cette adresse, un nouveau code a été envoyé.',
      );
    } catch (err) {
      setVerifyError(
        err instanceof ApiError
          ? err.message
          : 'Impossible d’envoyer un nouveau code pour le moment.',
      );
    } finally {
      setResendBusy(false);
    }
  }

  async function handleReconnect() {
    await logout();
    router.replace(`/connexion?next=${encodeURIComponent('/espace/profil')}` as Href);
  }

  async function handleDeactivate() {
    if (!token || deactivateBusy) {
      return;
    }
    setDeactivateBusy(true);
    setAccountError(null);
    try {
      await apiRequest<void>('/api/users/me/deactivate', { method: 'PATCH', token });
      await logout();
      router.replace('/' as Href);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        await logout();
        router.replace(`/connexion?next=${encodeURIComponent('/espace/profil')}` as Href);
      } else {
        setAccountError(
          err instanceof ApiError
            ? err.message
            : 'Impossible de désactiver votre compte pour le moment.',
        );
      }
    } finally {
      setDeactivateBusy(false);
    }
  }

  if (!ready || !authorized || loading) {
    return (
      <Screen>
        <PageHeader title="Mon profil" showBack fallbackPath="/espace" />
        <LoadingState message="Chargement de votre profil…" />
      </Screen>
    );
  }

  if (loadError || !profile || !user) {
    return (
      <Screen>
        <PageHeader title="Mon profil" showBack fallbackPath="/espace" />
        <ErrorNotice
          message={loadError ?? 'Impossible de charger votre profil pour le moment.'}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      </Screen>
    );
  }

  const emailChanged =
    email.trim() !== '' && email.trim() !== profile.email && !reauthRequired;
  const showVerifyCard =
    !reauthRequired &&
    (!profile.emailVerified || emailChanged) &&
    profile.email.trim() !== '';

  return (
    <Screen>
      <PageHeader
        title="Mon profil"
        subtitle="Gérez vos informations personnelles et la sécurité de votre compte."
        showBack
        fallbackPath="/espace"
      />

      <Card>
        <View style={styles.identityRow}>
          <View style={styles.avatar}>
            <AppText variant="h2" tone="primary">
              {`${profile.firstName.charAt(0)}${profile.lastName.charAt(0)}`.toUpperCase()}
            </AppText>
          </View>
          <View style={styles.identityText}>
            <AppText variant="h3">
              {profile.firstName} {profile.lastName}
            </AppText>
            <View style={styles.badges}>
              <Badge label={ROLE_LABELS[user.role]} />
              {profile.emailVerified ? (
                <Badge label="E-mail vérifié" tone="success" />
              ) : (
                <Badge label="E-mail à vérifier" tone="warning" />
              )}
              <Badge label={USER_STATUS_LABELS[profile.status]} />
            </View>
          </View>
        </View>
        <AppText variant="caption">
          {profile.email} · {profile.phone}
        </AppText>
        <AppText variant="caption">Compte créé le {formatDate(profile.createdAt)}</AppText>
      </Card>

      {reauthRequired ? (
        <NoticeBox kind="warning" message={notice ?? 'Reconnectez-vous pour continuer.'}>
          <Button
            label="Se reconnecter"
            variant="outline"
            icon="log-in-outline"
            onPress={() => {
              void handleReconnect();
            }}
            testID="profile-reconnect"
            fullWidth
          />
        </NoticeBox>
      ) : null}

      <Card>
        <AppText variant="h3">Informations personnelles</AppText>
        {!reauthRequired && notice ? (
          <NoticeBox kind="success" message={notice} />
        ) : null}
        {formError ? <NoticeBox kind="error" message={formError} /> : null}

        <TextField
          label="Prénom"
          value={firstName}
          onChangeText={setFirstName}
          autoCapitalize="words"
          maxLength={100}
          editable={!saving && !reauthRequired}
          error={fieldErrors.firstName}
          testID="profile-firstName"
        />
        <TextField
          label="Nom"
          value={lastName}
          onChangeText={setLastName}
          autoCapitalize="words"
          maxLength={100}
          editable={!saving && !reauthRequired}
          error={fieldErrors.lastName}
          testID="profile-lastName"
        />
        <TextField
          label="Adresse e-mail"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
          maxLength={150}
          editable={!saving && !reauthRequired}
          error={fieldErrors.email}
          helperText="Toute modification d’e-mail nécessite une vérification par code."
          testID="profile-email"
        />
        <TextField
          label="Téléphone"
          value={phone}
          onChangeText={setPhone}
          autoCapitalize="none"
          keyboardType="phone-pad"
          maxLength={16}
          editable={!saving && !reauthRequired}
          error={fieldErrors.phone}
          helperText="8 à 15 chiffres, avec ou sans indicatif (+216…)."
          testID="profile-phone"
        />

        <Button
          label={saving ? 'Enregistrement…' : 'Enregistrer les modifications'}
          icon="save-outline"
          loading={saving}
          disabled={saving || reauthRequired}
          onPress={() => {
            void handleSave();
          }}
          testID="profile-save"
          fullWidth
        />
      </Card>

      {showVerifyCard ? (
        <Card>
          <AppText variant="h3">Vérification de l’adresse e-mail</AppText>
          <AppText variant="small" tone="muted">
            Saisissez le code à 8 chiffres envoyé à {profile.email}.
          </AppText>
          {verifySuccess ? <NoticeBox kind="success" message={verifySuccess} /> : null}
          {verifyError ? <NoticeBox kind="error" message={verifyError} /> : null}
          <TextField
            label="Code de vérification"
            value={verifyCode}
            onChangeText={setVerifyCode}
            autoCapitalize="none"
            keyboardType="number-pad"
            maxLength={8}
            editable={!verifyBusy && !resendBusy}
            testID="profile-email-code"
          />
          <Button
            label={verifyBusy ? 'Vérification…' : 'Vérifier l’e-mail'}
            icon="mail-open-outline"
            loading={verifyBusy}
            disabled={verifyBusy || resendBusy}
            onPress={() => {
              void handleVerifyEmail();
            }}
            testID="profile-email-verify"
            fullWidth
          />
          <Button
            label={resendBusy ? 'Envoi…' : 'Renvoyer le code'}
            variant="outline"
            loading={resendBusy}
            disabled={verifyBusy || resendBusy}
            onPress={() => {
              void handleResendEmail();
            }}
            testID="profile-email-resend"
            fullWidth
          />
        </Card>
      ) : null}

      {user.role !== 'ADMIN' ? (
        <Card>
          <AppText variant="h3">Désactivation du compte</AppText>
          <AppText variant="small" tone="muted">
            La désactivation rend votre compte inactif et vous déconnecte. Vos données ne sont pas
            supprimées.
          </AppText>
          {accountError ? <NoticeBox kind="error" message={accountError} /> : null}
          {!confirmDeactivate ? (
            <Button
              label="Désactiver mon compte"
              variant="outline"
              icon="warning-outline"
              disabled={deactivateBusy}
              onPress={() => setConfirmDeactivate(true)}
              testID="profile-deactivate"
              fullWidth
            />
          ) : (
            <NoticeBox
              kind="warning"
              message="Confirmez-vous la désactivation de votre compte ? Vous serez immédiatement déconnecté."
            >
              <Button
                label={deactivateBusy ? 'Désactivation…' : 'Confirmer la désactivation'}
                variant="danger"
                loading={deactivateBusy}
                disabled={deactivateBusy}
                onPress={() => {
                  void handleDeactivate();
                }}
                testID="profile-deactivate-confirm"
                fullWidth
              />
              <Button
                label="Annuler"
                variant="ghost"
                disabled={deactivateBusy}
                onPress={() => setConfirmDeactivate(false)}
                fullWidth
              />
            </NoticeBox>
          )}
        </Card>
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
    width: 56,
    height: 56,
    borderRadius: 28,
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
});
