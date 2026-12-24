import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Card, PageHeader, Screen, SectionTitle } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import {
  Chip,
  EmptyState,
  ErrorNotice,
  LoadingState,
} from '@/components/ui/States';
import { colors, radius, spacing } from '@/constants/theme';
import { ApiError, apiRequest, buildQuery } from '@/lib/api';
import type { Specialty, Trade } from '@/lib/types';

export default function ServicesScreen() {
  const router = useRouter();
  const [trades, setTrades] = useState<Trade[]>([]);
  const [tradesLoading, setTradesLoading] = useState(true);
  const [tradesError, setTradesError] = useState<string | null>(null);
  const [tradesReloadKey, setTradesReloadKey] = useState(0);
  const [selectedTradeId, setSelectedTradeId] = useState('');

  const [specialties, setSpecialties] = useState<Specialty[]>([]);
  const [specialtiesLoading, setSpecialtiesLoading] = useState(false);
  const [specialtiesError, setSpecialtiesError] = useState<string | null>(null);
  const [specialtiesReloadKey, setSpecialtiesReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setTradesLoading(true);
      setTradesError(null);
      try {
        const list = await apiRequest<Trade[]>('/api/trades');
        if (cancelled) {
          return;
        }
        const activeTrades = Array.isArray(list) ? list.filter((trade) => trade.active) : [];
        setTrades(activeTrades);
        setSelectedTradeId((previous) => {
          if (previous && activeTrades.some((trade) => trade.id === previous)) {
            return previous;
          }
          return activeTrades[0]?.id ?? '';
        });
      } catch (err) {
        if (cancelled) {
          return;
        }
        setTrades([]);
        setTradesError(
          err instanceof ApiError
            ? err.message
            : 'Impossible de charger les métiers pour le moment.',
        );
      } finally {
        if (!cancelled) {
          setTradesLoading(false);
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [tradesReloadKey]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!selectedTradeId) {
        setSpecialties([]);
        setSpecialtiesError(null);
        setSpecialtiesLoading(false);
        return;
      }
      setSpecialtiesLoading(true);
      setSpecialtiesError(null);
      try {
        const list = await apiRequest<Specialty[]>(
          `/api/trades/${selectedTradeId}/specialties`,
        );
        if (!cancelled) {
          setSpecialties(Array.isArray(list) ? list.filter((item) => item.active) : []);
        }
      } catch (err) {
        if (!cancelled) {
          setSpecialties([]);
          setSpecialtiesError(
            err instanceof ApiError
              ? err.message
              : 'Impossible de charger les spécialités pour le moment.',
          );
        }
      } finally {
        if (!cancelled) {
          setSpecialtiesLoading(false);
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [selectedTradeId, specialtiesReloadKey]);

  const selectedTrade = trades.find((trade) => trade.id === selectedTradeId) ?? null;

  return (
    <Screen>
      <PageHeader
        title="Métiers et services"
        subtitle="Explorez les métiers artisanaux, leurs spécialités et trouvez les artisans correspondants."
        showBack
        fallbackPath="/"
      />

      {tradesLoading ? (
        <LoadingState message="Chargement des métiers…" />
      ) : tradesError ? (
        <ErrorNotice
          message={tradesError}
          onRetry={() => setTradesReloadKey((key) => key + 1)}
        />
      ) : trades.length === 0 ? (
        <EmptyState
          title="Aucun métier disponible"
          description="Les métiers et services seront affichés ici dès qu’ils seront publiés."
        />
      ) : (
        <>
          <Card>
            <AppText variant="label" tone="default">
              Choisissez un métier
            </AppText>
            <View style={styles.chips}>
              {trades.map((trade) => (
                <Chip
                  key={trade.id}
                  label={trade.name}
                  selected={selectedTradeId === trade.id}
                  onPress={() => setSelectedTradeId(trade.id)}
                  testID={`trade-${trade.id}`}
                />
              ))}
            </View>
            {selectedTrade ? (
              <View style={styles.tradeInfo}>
                <AppText variant="h3">{selectedTrade.name}</AppText>
                {selectedTrade.description ? (
                  <AppText variant="small" tone="muted">
                    {selectedTrade.description}
                  </AppText>
                ) : null}
                <Button
                  label={`Voir les artisans — ${selectedTrade.name}`}
                  icon="construct-outline"
                  onPress={() =>
                    router.push(
                      `/artisans${buildQuery({ tradeId: selectedTrade.id })}` as Href,
                    )
                  }
                  testID="trade-artisans"
                  fullWidth
                />
              </View>
            ) : null}
          </Card>

          <SectionTitle
            title="Spécialités"
            subtitle={
              selectedTrade
                ? `Spécialités disponibles pour « ${selectedTrade.name} ».`
                : undefined
            }
          />

          {specialtiesLoading ? (
            <LoadingState message="Chargement des spécialités…" />
          ) : specialtiesError ? (
            <ErrorNotice
              message={specialtiesError}
              onRetry={() => setSpecialtiesReloadKey((key) => key + 1)}
            />
          ) : specialties.length === 0 ? (
            <EmptyState
              title="Aucune spécialité renseignée"
              description="Vous pouvez tout de même consulter tous les artisans de ce métier."
            />
          ) : (
            <View style={styles.list}>
              {specialties.map((specialty) => (
                <Pressable
                  key={specialty.id}
                  accessibilityRole="link"
                  accessibilityLabel={`Voir les artisans spécialité ${specialty.name}`}
                  onPress={() =>
                    router.push(
                      `/artisans${buildQuery({
                        tradeId: specialty.tradeId,
                        specialtyId: specialty.id,
                      })}` as Href,
                    )
                  }
                  testID={`specialty-${specialty.id}`}
                  style={({ pressed }) => [styles.specialtyCard, pressed && styles.pressed]}
                >
                  <View style={styles.specialtyIcon}>
                    <Ionicons name="ribbon-outline" size={20} color={colors.primary} />
                  </View>
                  <AppText variant="h3" style={styles.flex}>
                    {specialty.name}
                  </AppText>
                  <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
                </Pressable>
              ))}
            </View>
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  tradeInfo: {
    gap: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  list: {
    gap: spacing.sm,
  },
  specialtyCard: {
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
  specialtyIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: {
    flex: 1,
  },
});
