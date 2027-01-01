import { Ionicons } from '@expo/vector-icons';
import { useRouter, type Href } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Card, Screen, SectionTitle } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { ThemeToggleButton } from '@/components/ui/ThemeToggleButton';
import { colors, radius, spacing } from '@/constants/theme';
import { useSession } from '@/providers/SessionProvider';

interface QuickLink {
  label: string;
  caption: string;
  icon: ComponentProps<typeof Ionicons>['name'];
  href: Href;
  testID: string;
}

const STEPS = [
  {
    title: 'Cherchez librement',
    text: 'Parcourez le marketplace, les boutiques et les artisans sans créer de compte.',
  },
  {
    title: 'Activez la proximité si vous le souhaitez',
    text: 'La géolocalisation est optionnelle et expliquée avant toute demande d’autorisation. La saisie manuelle d’une ville reste toujours disponible.',
  },
  {
    title: 'Connectez-vous pour contacter',
    text: 'Les coordonnées privées ne sont jamais publiques. Elles sont affichées uniquement aux comptes connectés.',
  },
  {
    title: 'Demandez un service',
    text: 'Avec un compte client, envoyez une demande à un artisan et suivez son traitement dans votre espace.',
  },
];

export default function HomeScreen() {
  const router = useRouter();
  const { user, ready } = useSession();

  const quickLinks: QuickLink[] = [
    {
      label: 'Boutiques',
      caption: 'Découvrir les commerces',
      icon: 'business-outline',
      href: '/boutiques' as Href,
      testID: 'home-boutiques',
    },
    {
      label: 'Services',
      caption: 'Métiers et spécialités',
      icon: 'hammer-outline',
      href: '/services' as Href,
      testID: 'home-services',
    },
    {
      label: 'Assistant IA',
      caption: 'Recherche guidée',
      icon: 'sparkles-outline',
      href: '/assistant' as Href,
      testID: 'home-assistant',
    },
    {
      label: user ? 'Mon espace' : 'Connexion',
      caption: user ? 'Profil, favoris, demandes' : 'Accéder à votre compte',
      icon: user ? 'person-circle-outline' : 'log-in-outline',
      href: (user ? '/espace' : '/connexion') as Href,
      testID: 'home-espace',
    },
  ];

  return (
    <Screen>
      <View style={styles.hero}>
        <View style={styles.glowViolet} />
        <View style={styles.glowCyan} />
        <View style={[styles.brandRow, { justifyContent: 'space-between' }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            <View style={styles.brandDot} />
            <AppText variant="label" tone="white" style={styles.brandText}>
              Sana3ty
            </AppText>
          </View>
          <ThemeToggleButton onHero />
        </View>
        <AppText variant="hero">L’artisanat et le commerce de proximité, réunis.</AppText>
        <AppText variant="body" style={styles.heroText}>
          Trouvez des produits, des boutiques et des artisans près de vous, et contactez-les en
          toute confiance.
        </AppText>
        <View style={styles.heroActions}>
          <Button
            label="Explorer le marketplace"
            variant="onPrimary"
            icon="storefront-outline"
            onPress={() => router.push('/marketplace' as Href)}
            fullWidth
            testID="home-marketplace"
          />
          <Button
            label="Trouver un artisan"
            variant="outline"
            icon="construct-outline"
            onPress={() => router.push('/artisans' as Href)}
            fullWidth
            testID="home-artisans"
          />
        </View>
      </View>

      <View style={styles.quickGrid}>
        {quickLinks.map((link) => (
          <Pressable
            key={link.label}
            accessibilityRole="link"
            accessibilityLabel={`${link.label} — ${link.caption}`}
            onPress={() => router.push(link.href)}
            testID={link.testID}
            style={({ pressed }) => [styles.quickCard, pressed && styles.pressed]}
          >
            <View style={styles.quickIcon}>
              <Ionicons name={link.icon} size={20} color={colors.primary} />
            </View>
            <AppText variant="h3" style={styles.quickTitle}>
              {link.label}
            </AppText>
            <AppText variant="caption">{link.caption}</AppText>
          </Pressable>
        ))}
      </View>

      <SectionTitle title="Comment ça marche" />
      <Card>
        {STEPS.map((step, index) => (
          <View key={step.title} style={styles.stepRow}>
            <View style={styles.stepIndex}>
              <AppText variant="badge" tone="white">
                {index + 1}
              </AppText>
            </View>
            <View style={styles.stepText}>
              <AppText variant="small" style={styles.stepTitle}>
                {step.title}
              </AppText>
              <AppText variant="caption">{step.text}</AppText>
            </View>
          </View>
        ))}
      </Card>

      {ready && user ? (
        <AppText variant="caption" style={styles.centerText}>
          Connecté en tant que {user.firstName} {user.lastName}.
        </AppText>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: colors.primary,
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.md,
    overflow: 'hidden',
  },
  glowViolet: {
    position: 'absolute',
    width: 190,
    height: 190,
    borderRadius: radius.pill,
    backgroundColor: colors.violet,
    opacity: 0.45,
    right: -70,
    top: -80,
  },
  glowCyan: {
    position: 'absolute',
    width: 130,
    height: 130,
    borderRadius: radius.pill,
    backgroundColor: colors.cyan,
    opacity: 0.22,
    left: -50,
    bottom: -70,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  brandDot: {
    width: 10,
    height: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.cyan,
  },
  brandText: {
    letterSpacing: 2,
  },
  heroText: {
    color: 'rgba(255,255,255,0.88)',
  },
  heroActions: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  quickCard: {
    flexGrow: 1,
    flexBasis: '46%',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  pressed: {
    opacity: 0.85,
  },
  quickIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  quickTitle: {
    fontSize: 16,
  },
  stepRow: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'flex-start',
  },
  stepIndex: {
    width: 26,
    height: 26,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  stepText: {
    flex: 1,
    gap: 2,
  },
  stepTitle: {
    fontWeight: '600',
  },
  centerText: {
    textAlign: 'center',
  },
});
