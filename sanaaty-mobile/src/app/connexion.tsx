import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Card, PageHeader, Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Chip, LoadingState, NoticeBox } from '@/components/ui/States';
import { TextField } from '@/components/ui/TextField';
import { colors, radius, spacing } from '@/constants/theme';
import { ApiError, apiRequest } from '@/lib/api';
import { DAY_LABELS, ROLE_LABELS } from '@/lib/labels';
import type {
  AccountType,
  AuthOperationResponse,
  DayOfWeek,
  Specialty,
  Trade,
  UserRole,
} from '@/lib/types';
import { sanitizeNextPath } from '@/lib/validation';
import { useSession } from '@/providers/SessionProvider';

type Mode = 'login' | 'register' | 'verify' | 'forgot';
type ForgotStep = 'request' | 'reset';
type BusyAction = 'login' | 'register' | 'verify' | 'resend' | 'forgot' | 'reset' | null;
type FieldErrors = Record<string, string | undefined>;

interface Notice {
  kind: 'success' | 'info' | 'warning';
  message: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const REGISTER_PHONE_PATTERN = /^(\+216)?[0-9]{8}$/;
const CODE_PATTERN = /^\d{8}$/;
const TIME_PATTERN = /^\d{2}:\d{2}$/;
const DAYS_OF_WEEK: DayOfWeek[] = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
  'SUNDAY',
];

interface ServiceRow {
  name: string;
  description: string;
}

interface AreaRow {
  city: string;
  area: string;
}

interface DaySchedule {
  enabled: boolean;
  opensAt: string;
  closesAt: string;
}

function createInitialSchedules(): Record<DayOfWeek, DaySchedule> {
  const schedules = {} as Record<DayOfWeek, DaySchedule>;
  for (const day of DAYS_OF_WEEK) {
    schedules[day] = { enabled: false, opensAt: '08:00', closesAt: '17:00' };
  }
  return schedules;
}

const MODE_OPTIONS: { value: Mode; label: string }[] = [
  { value: 'login', label: 'Connexion' },
  { value: 'register', label: 'Inscription' },
  { value: 'verify', label: 'Vérifier e-mail' },
];

function AccountTypeSelector({
  value,
  onChange,
  disabled = false,
}: {
  value: AccountType;
  onChange: (value: AccountType) => void;
  disabled?: boolean;
}) {
  return (
    <View style={styles.fieldGroup}>
      <AppText variant="label" tone="default">
        Type de compte
      </AppText>
      <View style={styles.chips}>
        <Chip
          label="Client"
          selected={value === 'CUSTOMER'}
          onPress={() => onChange('CUSTOMER')}
          disabled={disabled}
          testID="account-CUSTOMER"
        />
        <Chip
          label="Artisan"
          selected={value === 'ARTISAN'}
          onPress={() => onChange('ARTISAN')}
          disabled={disabled}
          testID="account-ARTISAN"
        />
      </View>
    </View>
  );
}

function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.formSection}>
      <AppText variant="h3">{title}</AppText>
      {children}
    </View>
  );
}

export default function ConnexionScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    next?: string | string[];
    mode?: string | string[];
  }>();
  const { ready, token, user, login, logout } = useSession();

  const rawNext = Array.isArray(params.next) ? params.next[0] : params.next;
  const nextPath = sanitizeNextPath(rawNext);
  const rawMode = Array.isArray(params.mode) ? params.mode[0] : params.mode;

  const [mode, setMode] = useState<Mode>(rawMode === 'register' ? 'register' : 'login');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busy, setBusy] = useState<BusyAction>(null);

  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [accountType, setAccountType] = useState<AccountType>('CUSTOMER');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [registerEmail, setRegisterEmail] = useState('');
  const [registerPhone, setRegisterPhone] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [artisanDescription, setArtisanDescription] = useState('');
  const [artisanExperience, setArtisanExperience] = useState('');
  const [trades, setTrades] = useState<Trade[]>([]);
  const [tradesLoading, setTradesLoading] = useState(false);
  const [tradeId, setTradeId] = useState('');
  const [specialtyOptions, setSpecialtyOptions] = useState<Specialty[]>([]);
  const [specialtiesLoading, setSpecialtiesLoading] = useState(false);
  const [selectedSpecialtyIds, setSelectedSpecialtyIds] = useState<string[]>([]);
  const [services, setServices] = useState<ServiceRow[]>([]);
  const [serviceAreas, setServiceAreas] = useState<AreaRow[]>([]);
  const [schedules, setSchedules] = useState<Record<DayOfWeek, DaySchedule>>(
    () => createInitialSchedules(),
  );
  const [pendingCredentials, setPendingCredentials] = useState<{
    accountType: AccountType;
    email: string;
    password: string;
  } | null>(null);

  const [verifyAccountType, setVerifyAccountType] = useState<AccountType>('CUSTOMER');
  const [verifyEmail, setVerifyEmail] = useState('');
  const [verifyCode, setVerifyCode] = useState('');

  const [forgotAccountType, setForgotAccountType] = useState<AccountType>('CUSTOMER');
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotCode, setForgotCode] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState('');
  const [forgotStep, setForgotStep] = useState<ForgotStep>('request');

  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    if (mode !== 'register' || accountType !== 'ARTISAN' || trades.length > 0) {
      return;
    }
    let active = true;
    setTradesLoading(true);
    apiRequest<Trade[]>('/api/trades')
      .then((list) => {
        if (active) {
          setTrades(list.filter((item) => item.active));
        }
      })
      .catch(() => {
        if (active) {
          setTrades([]);
        }
      })
      .finally(() => {
        if (active) {
          setTradesLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [mode, accountType, trades.length]);

  useEffect(() => {
    if (!tradeId) {
      setSpecialtyOptions([]);
      setSelectedSpecialtyIds([]);
      return;
    }
    let active = true;
    setSpecialtiesLoading(true);
    setSelectedSpecialtyIds([]);
    apiRequest<Specialty[]>(`/api/trades/${tradeId}/specialties`)
      .then((list) => {
        if (active) {
          setSpecialtyOptions(list.filter((item) => item.active));
        }
      })
      .catch(() => {
        if (active) {
          setSpecialtyOptions([]);
        }
      })
      .finally(() => {
        if (active) {
          setSpecialtiesLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [tradeId]);

  function toggleSpecialty(id: string) {
    setSelectedSpecialtyIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  }

  function updateService(index: number, patch: Partial<ServiceRow>) {
    setServices((rows) => rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  }

  function updateArea(index: number, patch: Partial<AreaRow>) {
    setServiceAreas((rows) => rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  }

  function updateSchedule(day: DayOfWeek, patch: Partial<DaySchedule>) {
    setSchedules((current) => ({
      ...current,
      [day]: { ...current[day], ...patch },
    }));
  }

  function clearFieldError(key: string) {
    setErrors((previous) => {
      if (!previous[key]) {
        return previous;
      }
      const next = { ...previous };
      delete next[key];
      return next;
    });
  }

  const bind = (key: string, setter: (value: string) => void) => (value: string) => {
    setter(value);
    clearFieldError(key);
  };

  function clearFeedback() {
    setError(null);
    setErrors({});
  }

  function changeMode(nextMode: Mode) {
    if (busy) {
      return;
    }
    setMode(nextMode);
    setError(null);
    setErrors({});
    setNotice(null);
  }

  function openForgot() {
    if (busy) {
      return;
    }
    if (loginIdentifier.includes('@')) {
      setForgotEmail(loginIdentifier.trim());
    }
    setForgotStep('request');
    setMode('forgot');
    setError(null);
    setErrors({});
    setNotice(null);
  }

  function validateEmail(value: string, key: string, nextErrors: FieldErrors) {
    const trimmed = value.trim();
    if (!trimmed) {
      nextErrors[key] = 'L’adresse e-mail est obligatoire.';
    } else if (!EMAIL_PATTERN.test(trimmed) || trimmed.length > 254) {
      nextErrors[key] = 'Saisissez une adresse e-mail valide.';
    }
  }

  async function submitLogin() {
    if (busy) {
      return;
    }
    clearFeedback();
    setNotice(null);
    const nextErrors: FieldErrors = {};
    if (!loginIdentifier.trim()) {
      nextErrors.loginIdentifier = 'Saisissez votre téléphone ou votre e-mail.';
    }
    if (!loginPassword) {
      nextErrors.loginPassword = 'Saisissez votre mot de passe.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setBusy('login');
    try {
      await login(loginIdentifier.trim(), loginPassword);
      setLoginPassword('');
      router.replace(nextPath as Href);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Connexion impossible pour le moment. Réessayez.',
      );
    } finally {
      setBusy(null);
    }
  }

  async function submitRegister() {
    if (busy) {
      return;
    }
    clearFeedback();
    setNotice(null);
    const nextErrors: FieldErrors = {};

    if (firstName.trim().length < 2 || firstName.trim().length > 100) {
      nextErrors.firstName = 'Le prénom doit contenir entre 2 et 100 caractères.';
    }
    if (lastName.trim().length < 2 || lastName.trim().length > 100) {
      nextErrors.lastName = 'Le nom doit contenir entre 2 et 100 caractères.';
    }
    const trimmedEmail = registerEmail.trim();
    const trimmedPhone = registerPhone.trim();
    if (!trimmedEmail && !trimmedPhone) {
      nextErrors.registerEmail = 'Renseignez au moins une adresse e-mail ou un téléphone.';
      nextErrors.registerPhone = 'Renseignez au moins une adresse e-mail ou un téléphone.';
    } else {
      if (trimmedEmail) {
        validateEmail(trimmedEmail, 'registerEmail', nextErrors);
      }
      if (trimmedPhone && !REGISTER_PHONE_PATTERN.test(trimmedPhone)) {
        nextErrors.registerPhone = 'Saisissez un numéro tunisien valide (8 chiffres, ex. 12345678 ou +21612345678).';
      }
    }
    if (registerPassword.length < 8 || registerPassword.length > 100) {
      nextErrors.registerPassword = 'Le mot de passe doit contenir entre 8 et 100 caractères.';
    }
    if (confirmPassword !== registerPassword) {
      nextErrors.confirmPassword = 'Les mots de passe ne correspondent pas.';
    }
    if (accountType === 'ARTISAN') {
      if (!tradeId) {
        nextErrors.tradeId = 'Sélectionnez votre métier.';
      }
      if (artisanDescription.trim().length > 150) {
        nextErrors.artisanDescription = 'La description ne doit pas dépasser 150 caractères.';
      }
      const experienceText = artisanExperience.trim();
      if (experienceText) {
        const experience = Number(experienceText);
        if (!/^\d+$/.test(experienceText) || !Number.isInteger(experience) || experience > 70) {
          nextErrors.artisanExperience =
            'L’expérience doit être un nombre entier entre 0 et 70 ans.';
        }
      }
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const cleanedServices: { name: string; description: string | null }[] = [];
    const cleanedAreas: { city: string; area: string }[] = [];
    const openingHours: { dayOfWeek: DayOfWeek; opensAt: string; closesAt: string }[] = [];

    if (accountType === 'ARTISAN') {
      const serviceNames = new Set<string>();
      for (const row of services) {
        const name = row.name.trim();
        const description = row.description.trim();
        if (!name && !description) {
          continue;
        }
        if (!name) {
          setError('Chaque service renseigné doit avoir un nom.');
          return;
        }
        const key = name.toLowerCase();
        if (serviceNames.has(key)) {
          setError('Un même service ne peut apparaître qu’une seule fois.');
          return;
        }
        serviceNames.add(key);
        cleanedServices.push({ name, description: description || null });
      }

      const areaKeys = new Set<string>();
      for (const row of serviceAreas) {
        const city = row.city.trim();
        const area = row.area.trim();
        if (!city && !area) {
          continue;
        }
        if (!city || !area) {
          setError('Renseignez la ville et la zone d’intervention ensemble.');
          return;
        }
        const key = `${city.toLowerCase()}|${area.toLowerCase()}`;
        if (areaKeys.has(key)) {
          setError('Une même zone d’intervention ne peut apparaître qu’une seule fois.');
          return;
        }
        areaKeys.add(key);
        cleanedAreas.push({ city, area });
      }

      for (const day of DAYS_OF_WEEK) {
        const schedule = schedules[day];
        if (!schedule.enabled) {
          continue;
        }
        if (
          !TIME_PATTERN.test(schedule.opensAt.trim()) ||
          !TIME_PATTERN.test(schedule.closesAt.trim())
        ) {
          setError(
            `Renseignez des horaires valides (HH:MM) pour ${DAY_LABELS[day].toLowerCase()}.`,
          );
          return;
        }
        if (schedule.opensAt.trim() >= schedule.closesAt.trim()) {
          setError('L’heure d’ouverture doit précéder l’heure de fermeture.');
          return;
        }
        openingHours.push({
          dayOfWeek: day,
          opensAt: schedule.opensAt.trim(),
          closesAt: schedule.closesAt.trim(),
        });
      }
    }

    setBusy('register');
    try {
      const body: Record<string, unknown> = {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: trimmedEmail || null,
        phone: trimmedPhone || null,
        password: registerPassword,
      };
      if (accountType === 'ARTISAN') {
        if (artisanDescription.trim()) {
          body.description = artisanDescription.trim();
        }
        if (artisanExperience.trim()) {
          body.experience = Number(artisanExperience.trim());
        }
        body.tradeId = tradeId;
        body.specialtyIds = selectedSpecialtyIds;
        body.services = cleanedServices;
        body.serviceAreas = cleanedAreas;
        body.openingHours = openingHours;
      }

      const response = await apiRequest<AuthOperationResponse>(
        `/api/auth/register/${accountType === 'CUSTOMER' ? 'customer' : 'artisan'}`,
        {
          method: 'POST',
          body,
          timeoutMs: 15000,
          errorMessages: {
            400: 'Impossible de créer le compte. Vérifiez les informations saisies ou connectez-vous si vous avez déjà un compte.',
            409: 'Un compte existe déjà avec ces informations. Connectez-vous ou réinitialisez votre mot de passe.',
            429: 'Trop de tentatives. Réessayez dans quelques minutes.',
          },
        },
      );

      if (!trimmedEmail) {
        setLoginIdentifier(trimmedPhone);
        setRegisterPassword('');
        setConfirmPassword('');
        setMode('login');
        setNotice({
          kind: 'success',
          message:
            response.message ||
            (accountType === 'ARTISAN'
              ? 'Compte artisan créé avec succès. Il est en attente de validation par un administrateur.'
              : 'Compte créé avec succès. Vous pouvez maintenant vous connecter.'),
        });
        return;
      }

      setPendingCredentials({
        accountType,
        email: trimmedEmail,
        password: registerPassword,
      });
      setVerifyAccountType(accountType);
      setVerifyEmail(trimmedEmail);
      setVerifyCode('');
      setRegisterPassword('');
      setConfirmPassword('');
      setMode('verify');
      setNotice({
        kind: 'success',
        message: 'Un code de vérification à 8 chiffres a été envoyé à votre adresse e-mail.',
      });
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Impossible de créer le compte pour le moment. Réessayez.',
      );
    } finally {
      setBusy(null);
    }
  }

  async function submitVerify() {
    if (busy) {
      return;
    }
    clearFeedback();
    setNotice(null);
    const nextErrors: FieldErrors = {};
    validateEmail(verifyEmail, 'verifyEmail', nextErrors);
    if (!CODE_PATTERN.test(verifyCode.trim())) {
      nextErrors.verifyCode = 'Saisissez le code à 8 chiffres reçu par e-mail.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const verifiedEmail = verifyEmail.trim();
    setBusy('verify');
    try {
      await apiRequest<AuthOperationResponse>('/api/auth/email/verify', {
        method: 'POST',
        body: {
          accountType: verifyAccountType,
          email: verifiedEmail,
          code: verifyCode.trim(),
        },
        errorMessages: {
          400: 'Code invalide ou expiré.',
          429: 'Trop de tentatives. Réessayez dans quelques minutes.',
        },
      });

      setVerifyCode('');
      setLoginIdentifier(verifiedEmail);
      setLoginPassword('');

      if (verifyAccountType === 'ARTISAN') {
        setPendingCredentials(null);
        setNotice({
          kind: 'success',
          message:
            'Adresse e-mail vérifiée. Votre compte artisan est en attente de validation par un administrateur avant de pouvoir vous connecter.',
        });
        setMode('login');
        return;
      }

      const pending = pendingCredentials;
      if (
        pending &&
        pending.accountType === verifyAccountType &&
        pending.email.toLowerCase() === verifiedEmail.toLowerCase()
      ) {
        setPendingCredentials(null);
        try {
          await login(verifiedEmail, pending.password);
          router.replace(nextPath as Href);
          return;
        } catch {
          setNotice({
            kind: 'success',
            message: 'Adresse e-mail vérifiée. Connectez-vous avec votre mot de passe.',
          });
          setMode('login');
          return;
        }
      }

      setNotice({
        kind: 'success',
        message: 'Adresse e-mail vérifiée. Vous pouvez maintenant vous connecter.',
      });
      setMode('login');
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Vérification impossible pour le moment. Réessayez.',
      );
    } finally {
      setBusy(null);
    }
  }

  async function submitResend() {
    if (busy) {
      return;
    }
    clearFeedback();
    setNotice(null);
    const nextErrors: FieldErrors = {};
    validateEmail(verifyEmail, 'verifyEmail', nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setBusy('resend');
    try {
      await apiRequest<AuthOperationResponse>('/api/auth/email/resend', {
        method: 'POST',
        body: { accountType: verifyAccountType, email: verifyEmail.trim() },
        errorMessages: {
          400: 'Demande de renvoi invalide. Vérifiez l’adresse e-mail et le type de compte.',
          429: 'Trop de tentatives. Réessayez dans quelques minutes.',
        },
      });
      setNotice({
        kind: 'info',
        message:
          'Si un compte non vérifié correspond à cette adresse, un nouveau code a été envoyé.',
      });
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Impossible de renvoyer le code pour le moment. Réessayez.',
      );
    } finally {
      setBusy(null);
    }
  }

  async function submitForgotRequest() {
    if (busy) {
      return;
    }
    clearFeedback();
    setNotice(null);
    const nextErrors: FieldErrors = {};
    validateEmail(forgotEmail, 'forgotEmail', nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setBusy('forgot');
    try {
      await apiRequest<AuthOperationResponse>('/api/auth/password/forgot', {
        method: 'POST',
        body: { accountType: forgotAccountType, email: forgotEmail.trim() },
        errorMessages: {
          400: 'Demande invalide. Vérifiez l’adresse e-mail et le type de compte.',
          429: 'Trop de tentatives. Réessayez dans quelques minutes.',
        },
      });
      setForgotCode('');
      setForgotNewPassword('');
      setForgotConfirmPassword('');
      setForgotStep('reset');
      setNotice({
        kind: 'info',
        message:
          'Si un compte correspond à cette adresse, un code de réinitialisation a été envoyé.',
      });
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Impossible d’envoyer le code pour le moment. Réessayez.',
      );
    } finally {
      setBusy(null);
    }
  }

  async function submitReset() {
    if (busy) {
      return;
    }
    clearFeedback();
    setNotice(null);
    const nextErrors: FieldErrors = {};
    validateEmail(forgotEmail, 'forgotEmail', nextErrors);
    if (!CODE_PATTERN.test(forgotCode.trim())) {
      nextErrors.forgotCode = 'Saisissez le code à 8 chiffres reçu par e-mail.';
    }
    if (forgotNewPassword.length < 8 || forgotNewPassword.length > 100) {
      nextErrors.forgotNewPassword =
        'Le nouveau mot de passe doit contenir entre 8 et 100 caractères.';
    }
    if (forgotConfirmPassword !== forgotNewPassword) {
      nextErrors.forgotConfirmPassword = 'Les mots de passe ne correspondent pas.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const email = forgotEmail.trim();
    setBusy('reset');
    try {
      await apiRequest<AuthOperationResponse>('/api/auth/password/reset', {
        method: 'POST',
        body: {
          accountType: forgotAccountType,
          email,
          code: forgotCode.trim(),
          newPassword: forgotNewPassword,
        },
        errorMessages: {
          400: 'Code invalide ou expiré.',
          429: 'Trop de tentatives. Réessayez dans quelques minutes.',
        },
      });
      setForgotCode('');
      setForgotNewPassword('');
      setForgotConfirmPassword('');
      setForgotStep('request');
      setLoginIdentifier(email);
      setLoginPassword('');
      setMode('login');
      setNotice({
        kind: 'success',
        message: 'Mot de passe réinitialisé. Vous pouvez maintenant vous connecter.',
      });
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Réinitialisation impossible pour le moment. Réessayez.',
      );
    } finally {
      setBusy(null);
    }
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logout();
      setMode('login');
      setLoginPassword('');
      setNotice({ kind: 'info', message: 'Vous êtes déconnecté.' });
    } finally {
      setLoggingOut(false);
    }
  }

  if (!ready) {
    return (
      <Screen>
        <LoadingState message="Vérification de votre session…" />
      </Screen>
    );
  }

  if (token && user) {
    const initials = `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();
    return (
      <Screen>
        <PageHeader
          title="Connexion"
          subtitle="Vous êtes déjà connecté à votre espace Sana3ty."
          showBack
          fallbackPath={nextPath}
        />
        <Card>
          <View style={styles.identityRow}>
            <View style={styles.avatar}>
              <AppText variant="h2" tone="primary">
                {initials}
              </AppText>
            </View>
            <View style={styles.identityText}>
              <AppText variant="h3">
                {user.firstName} {user.lastName}
              </AppText>
              <AppText variant="caption">{ROLE_LABELS[user.role as UserRole]}</AppText>
            </View>
          </View>
          {notice ? <NoticeBox kind={notice.kind} message={notice.message} /> : null}
          <Button
            label="Continuer vers mon espace"
            icon="arrow-forward-outline"
            onPress={() => router.replace(nextPath as Href)}
            testID="auth-continue"
            fullWidth
          />
          <Button
            label={loggingOut ? 'Déconnexion…' : 'Se déconnecter'}
            variant="outline"
            icon="log-out-outline"
            loading={loggingOut}
            disabled={loggingOut}
            onPress={() => {
              void handleLogout();
            }}
            testID="auth-logout"
            fullWidth
          />
        </Card>
      </Screen>
    );
  }

  const anyBusy = busy !== null;
  const formTitle =
    mode === 'login'
      ? 'Connexion'
      : mode === 'register'
        ? 'Créer un compte'
        : mode === 'verify'
          ? 'Vérifier mon e-mail'
          : 'Mot de passe oublié';

  return (
    <Screen keyboardShouldPersistTaps="handled">
      <PageHeader
        title="Connexion"
        subtitle="Connectez-vous ou créez votre compte Sana3ty."
        showBack
        fallbackPath={nextPath}
      />

      <Card>
        <View style={styles.modeChips}>
          {MODE_OPTIONS.map((option) => (
            <Chip
              key={option.value}
              label={option.label}
              selected={mode === option.value}
              disabled={anyBusy}
              onPress={() => changeMode(option.value)}
              testID={`mode-${option.value}`}
            />
          ))}
        </View>

        {notice ? <NoticeBox kind={notice.kind} message={notice.message} /> : null}
        {error ? <NoticeBox kind="error" message={error} /> : null}

        <FormSection title={formTitle}>
          {mode === 'login' ? (
            <>
              <TextField
                label="Téléphone ou e-mail"
                value={loginIdentifier}
                onChangeText={bind('loginIdentifier', setLoginIdentifier)}
                placeholder="Ex. : 12345678 ou vous@exemple.tn"
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                maxLength={254}
                editable={!anyBusy}
                error={errors.loginIdentifier}
                testID="login-identifier"
              />
              <TextField
                label="Mot de passe"
                value={loginPassword}
                onChangeText={bind('loginPassword', setLoginPassword)}
                placeholder="Votre mot de passe"
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={100}
                editable={!anyBusy}
                error={errors.loginPassword}
                testID="login-password"
              />
              <Button
                label={busy === 'login' ? 'Connexion…' : 'Se connecter'}
                icon="log-in-outline"
                loading={busy === 'login'}
                disabled={anyBusy}
                onPress={() => {
                  void submitLogin();
                }}
                testID="login-submit"
                fullWidth
              />
              <Button
                label="Mot de passe oublié ?"
                variant="ghost"
                disabled={anyBusy}
                onPress={openForgot}
                testID="open-forgot"
                fullWidth
              />
            </>
          ) : null}

          {mode === 'register' ? (
            <>
              <AccountTypeSelector
                value={accountType}
                onChange={setAccountType}
                disabled={anyBusy}
              />
              <TextField
                label="Prénom"
                value={firstName}
                onChangeText={bind('firstName', setFirstName)}
                maxLength={100}
                placeholder="Ex. : Amina"
                editable={!anyBusy}
                error={errors.firstName}
                testID="register-firstname"
              />
              <TextField
                label="Nom"
                value={lastName}
                onChangeText={bind('lastName', setLastName)}
                maxLength={100}
                placeholder="Ex. : Ben Salah"
                editable={!anyBusy}
                error={errors.lastName}
                testID="register-lastname"
              />
              <TextField
                label="Adresse e-mail"
                value={registerEmail}
                onChangeText={bind('registerEmail', setRegisterEmail)}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={254}
                placeholder="vous@exemple.tn"
                editable={!anyBusy}
                error={errors.registerEmail}
                testID="register-email"
              />
              <TextField
                label="Téléphone (ou e-mail ci-dessus)"
                value={registerPhone}
                onChangeText={bind('registerPhone', setRegisterPhone)}
                keyboardType="phone-pad"
                maxLength={12}
                placeholder="Ex. : 12345678 ou +21612345678"
                editable={!anyBusy}
                error={errors.registerPhone}
                helperText="Numéro tunisien à 8 chiffres, avec ou sans indicatif +216."
                testID="register-phone"
              />
              <TextField
                label="Mot de passe"
                value={registerPassword}
                onChangeText={bind('registerPassword', setRegisterPassword)}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={100}
                placeholder="Au moins 8 caractères"
                editable={!anyBusy}
                error={errors.registerPassword}
                testID="register-password"
              />
              <TextField
                label="Confirmer le mot de passe"
                value={confirmPassword}
                onChangeText={bind('confirmPassword', setConfirmPassword)}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={100}
                placeholder="Saisissez à nouveau le mot de passe"
                editable={!anyBusy}
                error={errors.confirmPassword}
                testID="register-confirm"
              />
              {accountType === 'ARTISAN' ? (
                <>
                  <View style={styles.fieldGroup}>
                    <AppText variant="label" tone="default">
                      Métier
                    </AppText>
                    {tradesLoading ? (
                      <AppText variant="caption">Chargement des métiers…</AppText>
                    ) : (
                      <View style={styles.chips}>
                        {trades.map((trade) => (
                          <Chip
                            key={trade.id}
                            label={trade.name}
                            selected={tradeId === trade.id}
                            onPress={() => {
                              setTradeId(trade.id);
                              clearFieldError('tradeId');
                            }}
                            disabled={anyBusy}
                          />
                        ))}
                      </View>
                    )}
                    {errors.tradeId ? (
                      <AppText variant="caption" tone="danger">
                        {errors.tradeId}
                      </AppText>
                    ) : null}
                  </View>

                  {tradeId ? (
                    <View style={styles.fieldGroup}>
                      <AppText variant="label" tone="default">
                        Spécialités (facultatif)
                      </AppText>
                      {specialtiesLoading ? (
                        <AppText variant="caption">Chargement des spécialités…</AppText>
                      ) : specialtyOptions.length === 0 ? (
                        <AppText variant="caption">
                          Aucune spécialité disponible pour ce métier.
                        </AppText>
                      ) : (
                        <View style={styles.chips}>
                          {specialtyOptions.map((specialty) => (
                            <Chip
                              key={specialty.id}
                              label={specialty.name}
                              selected={selectedSpecialtyIds.includes(specialty.id)}
                              onPress={() => toggleSpecialty(specialty.id)}
                              disabled={anyBusy}
                            />
                          ))}
                        </View>
                      )}
                    </View>
                  ) : null}

                  <TextField
                    label="Description de votre activité (optionnel)"
                    value={artisanDescription}
                    onChangeText={bind('artisanDescription', setArtisanDescription)}
                    multiline
                    maxLength={150}
                    placeholder="Présentez brièvement votre activité artisanale."
                    editable={!anyBusy}
                    error={errors.artisanDescription}
                    testID="register-description"
                  />
                  <TextField
                    label="Expérience en années (optionnel)"
                    value={artisanExperience}
                    onChangeText={bind('artisanExperience', setArtisanExperience)}
                    keyboardType="number-pad"
                    maxLength={3}
                    placeholder="Ex. : 5"
                    editable={!anyBusy}
                    error={errors.artisanExperience}
                    testID="register-experience"
                  />

                  <View style={styles.fieldGroup}>
                    <AppText variant="label" tone="default">
                      Services proposés (facultatif)
                    </AppText>
                    {services.map((service, index) => (
                      <View key={index} style={styles.subCard}>
                        <TextField
                          label="Nom du service"
                          value={service.name}
                          onChangeText={(value) => updateService(index, { name: value })}
                          maxLength={150}
                          editable={!anyBusy}
                        />
                        <TextField
                          label="Description (facultative)"
                          value={service.description}
                          onChangeText={(value) => updateService(index, { description: value })}
                          maxLength={2000}
                          editable={!anyBusy}
                        />
                        <Button
                          label="Retirer"
                          variant="outline"
                          disabled={anyBusy}
                          onPress={() =>
                            setServices((rows) => rows.filter((_, i) => i !== index))
                          }
                        />
                      </View>
                    ))}
                    <Button
                      label="+ Ajouter un service"
                      variant="outline"
                      disabled={anyBusy}
                      onPress={() =>
                        setServices((rows) => [...rows, { name: '', description: '' }])
                      }
                    />
                  </View>

                  <View style={styles.fieldGroup}>
                    <AppText variant="label" tone="default">
                      Zones d’intervention (facultatif)
                    </AppText>
                    {serviceAreas.map((area, index) => (
                      <View key={index} style={styles.subCard}>
                        <TextField
                          label="Ville"
                          value={area.city}
                          onChangeText={(value) => updateArea(index, { city: value })}
                          maxLength={100}
                          editable={!anyBusy}
                        />
                        <TextField
                          label="Zone"
                          value={area.area}
                          onChangeText={(value) => updateArea(index, { area: value })}
                          maxLength={150}
                          editable={!anyBusy}
                        />
                        <Button
                          label="Retirer"
                          variant="outline"
                          disabled={anyBusy}
                          onPress={() =>
                            setServiceAreas((rows) => rows.filter((_, i) => i !== index))
                          }
                        />
                      </View>
                    ))}
                    <Button
                      label="+ Ajouter une zone"
                      variant="outline"
                      disabled={anyBusy}
                      onPress={() => setServiceAreas((rows) => [...rows, { city: '', area: '' }])}
                    />
                  </View>

                  <View style={styles.fieldGroup}>
                    <AppText variant="label" tone="default">
                      Horaires d’ouverture (facultatif)
                    </AppText>
                    {DAYS_OF_WEEK.map((day) => {
                      const schedule = schedules[day];
                      return (
                        <View key={day} style={styles.subCard}>
                          <Chip
                            label={DAY_LABELS[day]}
                            selected={schedule.enabled}
                            onPress={() => updateSchedule(day, { enabled: !schedule.enabled })}
                            disabled={anyBusy}
                          />
                          {schedule.enabled ? (
                            <View style={styles.rowPair}>
                              <TextField
                                label="Ouvre (HH:MM)"
                                value={schedule.opensAt}
                                onChangeText={(value) => updateSchedule(day, { opensAt: value })}
                                placeholder="08:00"
                                maxLength={5}
                                editable={!anyBusy}
                                containerStyle={styles.flexOne}
                              />
                              <TextField
                                label="Ferme (HH:MM)"
                                value={schedule.closesAt}
                                onChangeText={(value) => updateSchedule(day, { closesAt: value })}
                                placeholder="17:00"
                                maxLength={5}
                                editable={!anyBusy}
                                containerStyle={styles.flexOne}
                              />
                            </View>
                          ) : null}
                        </View>
                      );
                    })}
                  </View>

                </>
              ) : null}
              <AppText variant="caption">
                Si vous indiquez une adresse e-mail, un code de vérification à 8 chiffres vous sera envoyé.
                {accountType === 'ARTISAN'
                  ? ' Votre compte artisan devra ensuite être validé par un administrateur avant votre première connexion.'
                  : ''}
              </AppText>
              <Button
                label={busy === 'register' ? 'Création du compte…' : 'Créer mon compte'}
                icon="person-add-outline"
                loading={busy === 'register'}
                disabled={anyBusy}
                onPress={() => {
                  void submitRegister();
                }}
                testID="register-submit"
                fullWidth
              />
            </>
          ) : null}

          {mode === 'verify' ? (
            <>
              <AppText variant="caption">
                Saisissez le code à 8 chiffres envoyé par e-mail pour activer votre compte.
              </AppText>
              <AccountTypeSelector
                value={verifyAccountType}
                onChange={setVerifyAccountType}
                disabled={anyBusy}
              />
              <TextField
                label="Adresse e-mail"
                value={verifyEmail}
                onChangeText={bind('verifyEmail', setVerifyEmail)}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={254}
                placeholder="vous@exemple.tn"
                editable={!anyBusy}
                error={errors.verifyEmail}
                testID="verify-email"
              />
              <TextField
                label="Code de vérification"
                value={verifyCode}
                onChangeText={bind('verifyCode', setVerifyCode)}
                keyboardType="number-pad"
                maxLength={8}
                placeholder="8 chiffres"
                editable={!anyBusy}
                error={errors.verifyCode}
                testID="verify-code"
              />
              <View style={styles.buttonStack}>
                <Button
                  label={busy === 'verify' ? 'Vérification…' : 'Vérifier mon e-mail'}
                  icon="checkmark-circle-outline"
                  loading={busy === 'verify'}
                  disabled={anyBusy}
                  onPress={() => {
                    void submitVerify();
                  }}
                  testID="verify-submit"
                  fullWidth
                />
                <Button
                  label={busy === 'resend' ? 'Renvoi…' : 'Renvoyer le code'}
                  variant="outline"
                  loading={busy === 'resend'}
                  disabled={anyBusy}
                  onPress={() => {
                    void submitResend();
                  }}
                  testID="verify-resend"
                  fullWidth
                />
              </View>
            </>
          ) : null}

          {mode === 'forgot' ? (
            forgotStep === 'request' ? (
              <>
                <AppText variant="caption">
                  Indiquez votre adresse e-mail : si un compte correspond, un code de
                  réinitialisation à 8 chiffres sera envoyé.
                </AppText>
                <AccountTypeSelector
                  value={forgotAccountType}
                  onChange={setForgotAccountType}
                  disabled={anyBusy}
                />
                <TextField
                  label="Adresse e-mail"
                  value={forgotEmail}
                  onChangeText={bind('forgotEmail', setForgotEmail)}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  maxLength={254}
                  placeholder="vous@exemple.tn"
                  editable={!anyBusy}
                  error={errors.forgotEmail}
                  testID="forgot-email"
                />
                <Button
                  label={busy === 'forgot' ? 'Envoi du code…' : 'Envoyer le code'}
                  icon="mail-outline"
                  loading={busy === 'forgot'}
                  disabled={anyBusy}
                  onPress={() => {
                    void submitForgotRequest();
                  }}
                  testID="forgot-submit"
                  fullWidth
                />
              </>
            ) : (
              <>
                <AppText variant="caption">
                  Saisissez le code reçu par e-mail et choisissez un nouveau mot de passe.
                </AppText>
                <AccountTypeSelector
                  value={forgotAccountType}
                  onChange={setForgotAccountType}
                  disabled={anyBusy}
                />
                <TextField
                  label="Adresse e-mail"
                  value={forgotEmail}
                  onChangeText={bind('forgotEmail', setForgotEmail)}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  maxLength={254}
                  editable={!anyBusy}
                  error={errors.forgotEmail}
                  testID="reset-email"
                />
                <TextField
                  label="Code de réinitialisation"
                  value={forgotCode}
                  onChangeText={bind('forgotCode', setForgotCode)}
                  keyboardType="number-pad"
                  maxLength={8}
                  placeholder="8 chiffres"
                  editable={!anyBusy}
                  error={errors.forgotCode}
                  testID="reset-code"
                />
                <TextField
                  label="Nouveau mot de passe"
                  value={forgotNewPassword}
                  onChangeText={bind('forgotNewPassword', setForgotNewPassword)}
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                  maxLength={100}
                  placeholder="Au moins 8 caractères"
                  editable={!anyBusy}
                  error={errors.forgotNewPassword}
                  testID="reset-password"
                />
                <TextField
                  label="Confirmer le nouveau mot de passe"
                  value={forgotConfirmPassword}
                  onChangeText={bind('forgotConfirmPassword', setForgotConfirmPassword)}
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                  maxLength={100}
                  placeholder="Saisissez à nouveau le mot de passe"
                  editable={!anyBusy}
                  error={errors.forgotConfirmPassword}
                  testID="reset-confirm"
                />
                <View style={styles.buttonStack}>
                  <Button
                    label={
                      busy === 'reset'
                        ? 'Réinitialisation…'
                        : 'Réinitialiser le mot de passe'
                    }
                    icon="key-outline"
                    loading={busy === 'reset'}
                    disabled={anyBusy}
                    onPress={() => {
                      void submitReset();
                    }}
                    testID="reset-submit"
                    fullWidth
                  />
                  <Button
                    label="Recevoir un autre code"
                    variant="ghost"
                    disabled={anyBusy}
                    onPress={() => {
                      setForgotStep('request');
                      setForgotCode('');
                      setForgotNewPassword('');
                      setForgotConfirmPassword('');
                      clearFeedback();
                      setNotice(null);
                    }}
                    testID="reset-back-request"
                    fullWidth
                  />
                </View>
              </>
            )
          ) : null}
        </FormSection>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  modeChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  formSection: {
    gap: spacing.md,
  },
  fieldGroup: {
    gap: spacing.sm,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  buttonStack: {
    gap: spacing.sm,
  },
  identityRow: {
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
  identityText: {
    flex: 1,
    gap: 2,
  },
  subCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.sm,
    gap: spacing.sm,
    backgroundColor: colors.surfaceAlt,
  },
  rowPair: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  flexOne: {
    flex: 1,
  },
});
