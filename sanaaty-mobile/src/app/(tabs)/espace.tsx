import { Ionicons } from '@expo/vector-icons';
import { useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Card, PageHeader, Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { LoadingState, NoticeBox } from '@/components/ui/States';
import { colors, radius, spacing } from '@/constants/theme';
import { ROLE_LABELS } from '@/lib/labels';
import { useSession } from '@/providers/SessionProvider';

const MENU_ITEMS = [
  {
    key: 'profil',
    title: 'Profil et sécurité',
    caption: 'Modifier vos informations, vérifier votre e-mail, désactiver votre compte.',
    icon: 'person-outline' as const,
    href: '/espace/profil' as Href,
  },
  {
    key: 'favoris',
    title: 'Mes favoris',
    caption: 'Retrouver vos produits, boutiques et artisans enregistrés.',
    icon: 'star-outline' as const,
    href: '/espace/favoris' as Href,
  },
  {
    key: 'demandes',
    title: 'Mes demandes de service',
    caption: 'Envoyer, suivre ou traiter vos demandes de service.',
    icon: 'document-text-outline' as const,
    href: '/espace/demandes' as Href,
  },
  {
    key: 'notifications',
    title: 'Notifications',
    caption: 'Consulter vos alertes et mises à jour de statut.',
    icon: 'notifications-outline' as const,
    href: '/espace/notifications' as Href,
  },
];

export default function EspaceScreen() {
  const router = useRouter();
  const { ready, user, logout } = useSession();
  const [loggingOut, setLoggingOut] = useState(false);

  if (!ready) {
    return (
      <Screen>
        <LoadingState message="Chargement de votre espace…" />
      </Screen>
    );
  }

  if (!user) {
    return (
      <Screen>
        <PageHeader
          title="Mon espace"
          subtitle="Retrouvez votre profil, vos favoris et vos demandes de service."
        />
        <Card>
          <AppText variant="h3">Connectez-vous pour continuer</AppText>
          <AppText variant="small" tone="muted">
            Un compte Sana3ty vous permet d’enregistrer vos favoris, de contacter les
            professionnels et de suivre vos demandes de service.
          </AppText>
          <AppText variant="caption">
            Les coordonnées privées des professionnels ne sont jamais publiques : elles sont
            affichées uniquement aux comptes connectés.
          </AppText>
          <Button
            label="Se connecter"
            icon="log-in-outline"
            onPress={() =>
              router.push(`/connexion?next=${encodeURIComponent('/espace')}` as Href)
            }
            testID="espace-login"
            fullWidth
          />
          <Button
            label="Créer un compte"
            variant="outline"
            icon="person-add-outline"
            onPress={() =>
              router.push(
                `/connexion?mode=register&next=${encodeURIComponent('/espace')}` as Href,
              )
            }
            testID="espace-register"
            fullWidth
          />
        </Card>
        <Card>
          <AppText variant="h3">Découvrir Sana3ty</AppText>
          <Button
            label="Explorer le marketplace"
            variant="subtle"
            icon="storefront-outline"
            onPress={() => router.push('/marketplace' as Href)}
            fullWidth
          />
          <Button
            label="Trouver un artisan"
            variant="subtle"
            icon="construct-outline"
            onPress={() => router.push('/artisans' as Href)}
            fullWidth
          />
        </Card>
      </Screen>
    );
  }

  const isAdmin = user.role === 'ADMIN';
  const initials = `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();
  const visibleMenu = isAdmin
    ? MENU_ITEMS.filter((item) => item.key === 'profil' || item.key === 'notifications')
    : MENU_ITEMS;

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <Screen>
      <PageHeader
        title="Mon espace"
        subtitle={`Bonjour ${user.firstName}, retrouvez ici vos informations et actions.`}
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
            <Badge
              label={ROLE_LABELS[user.role]}
              tone={user.role === 'ADMIN' ? 'violet' : 'primary'}
            />
          </View>
        </View>
      </Card>

      {isAdmin ? (
        <NoticeBox
          kind="info"
          message="Les outils d’administration (utilisateurs, contenus, signalements, campagnes et journal) sont disponibles sur la version web Sana3ty."
        />
      ) : null}

      <View style={styles.menu}>
        {visibleMenu.map((item) => (
          <Pressable
            key={item.key}
            accessibilityRole="link"
            accessibilityLabel={`${item.title} — ${item.caption}`}
            onPress={() => router.push(item.href)}
            testID={`espace-${item.key}`}
            style={({ pressed }) => [styles.menuItem, pressed && styles.pressed]}
          >
            <View style={styles.menuIcon}>
              <Ionicons name={item.icon} size={22} color={colors.primary} />
            </View>
            <View style={styles.menuText}>
              <AppText variant="h3" style={styles.menuTitle}>
                {item.title}
              </AppText>
              <AppText variant="caption">{item.caption}</AppText>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
          </Pressable>
        ))}
      </View>

      {user.role === 'ARTISAN' ? (
        <NoticeBox
          kind="info"
          message="La gestion de votre boutique, de vos annonces et de vos campagnes est disponible sur la version web Sana3ty."
        />
      ) : null}

      <Button
        label={loggingOut ? 'Déconnexion…' : 'Se déconnecter'}
        variant="outline"
        icon="log-out-outline"
        loading={loggingOut}
        disabled={loggingOut}
        onPress={() => {
          void handleLogout();
        }}
        testID="espace-logout"
        fullWidth
      />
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
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  identityText: {
    flex: 1,
    gap: spacing.xs,
  },
  menu: {
    gap: spacing.md,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  pressed: {
    opacity: 0.85,
  },
  menuIcon: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuText: {
    flex: 1,
    gap: 2,
  },
  menuTitle: {
    fontSize: 16,
  },
});
