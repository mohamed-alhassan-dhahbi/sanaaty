import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { ArtisanCard } from '@/components/catalog/ArtisanCard';
import { ProximityPanel } from '@/components/catalog/ProximityPanel';
import { Card, PageHeader, Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  Chip,
  EmptyState,
  ErrorNotice,
  LoadingState,
  PaginationControls,
} from '@/components/ui/States';
import { TextField } from '@/components/ui/TextField';
import { spacing } from '@/constants/theme';
import { ApiError, apiRequest } from '@/lib/api';
import type {
  ArtisanPublic,
  PageResponse,
  Specialty,
  Trade,
} from '@/lib/types';
import { RADIUS_CHOICES_KM } from '@/lib/validation';
import { useProximity } from '@/providers/ProximityProvider';

const PAGE_SIZE = 10;

interface ArtisanQuery {
  keyword: string;
  city: string;
  tradeId: string;
  specialtyId: string;
  page: number;
}

export default function ArtisansScreen() {
  const params = useLocalSearchParams<{
    keyword?: string;
    city?: string;
    tradeId?: string;
    specialtyId?: string;
  }>();
  const initialKeyword = typeof params.keyword === 'string' ? params.keyword : '';
  const initialCity = typeof params.city === 'string' ? params.city : '';
  const initialTradeId = typeof params.tradeId === 'string' ? params.tradeId : '';
  const initialSpecialtyId = typeof params.specialtyId === 'string' ? params.specialtyId : '';
  const proximity = useProximity();

  const [keyword, setKeyword] = useState(initialKeyword);
  const [city, setCity] = useState(initialCity);
  const [tradeId, setTradeId] = useState(initialTradeId);
  const [specialtyId, setSpecialtyId] = useState(initialSpecialtyId);
  const [query, setQuery] = useState<ArtisanQuery>({
    keyword: initialKeyword,
    city: initialCity,
    tradeId: initialTradeId,
    specialtyId: initialSpecialtyId,
    page: 0,
  });

  const [trades, setTrades] = useState<Trade[]>([]);
  const [specialties, setSpecialties] = useState<Specialty[]>([]);
  const [data, setData] = useState<PageResponse<ArtisanPublic> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestSequence = useRef(0);

  const draftRef = useRef({ keyword, city, tradeId, specialtyId });
  useEffect(() => {
    draftRef.current = { keyword, city, tradeId, specialtyId };
  });

  const paramKey = `${initialKeyword}|${initialCity}|${initialTradeId}|${initialSpecialtyId}`;
  const lastParamKey = useRef(paramKey);
  useEffect(() => {
    if (lastParamKey.current === paramKey) {
      return;
    }
    lastParamKey.current = paramKey;
    setKeyword(initialKeyword);
    setCity(initialCity);
    setTradeId(initialTradeId);
    setSpecialtyId(initialSpecialtyId);
    setQuery((previous) => ({
      ...previous,
      keyword: initialKeyword,
      city: initialCity,
      tradeId: initialTradeId,
      specialtyId: initialSpecialtyId,
      page: 0,
    }));
  }, [paramKey, initialKeyword, initialCity, initialTradeId, initialSpecialtyId]);

  const proximityKey = `${proximity.active}|${proximity.proximityParams.latitude ?? ''}|${proximity.proximityParams.longitude ?? ''}|${proximity.proximityParams.radiusKm ?? ''}`;
  const lastProximityKey = useRef(proximityKey);
  useEffect(() => {
    if (lastProximityKey.current === proximityKey) {
      return;
    }
    lastProximityKey.current = proximityKey;
    setQuery({ ...draftRef.current, page: 0 });
  }, [proximityKey]);

  useEffect(() => {
    let cancelled = false;
    apiRequest<Trade[]>('/api/trades')
      .then((list) => {
        if (!cancelled) {
          setTrades(Array.isArray(list) ? list.filter((trade) => trade.active) : []);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setTrades([]);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!tradeId) {
        setSpecialties([]);
        return;
      }
      try {
        const list = await apiRequest<Specialty[]>(`/api/trades/${tradeId}/specialties`);
        if (!cancelled) {
          setSpecialties(Array.isArray(list) ? list.filter((item) => item.active) : []);
        }
      } catch {
        if (!cancelled) {
          setSpecialties([]);
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [tradeId]);

  useEffect(() => {
    let cancelled = false;
    const currentSequence = ++requestSequence.current;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const response = await apiRequest<PageResponse<ArtisanPublic>>('/api/artisans', {
          params: {
            keyword: query.keyword || undefined,
            tradeId: query.tradeId || undefined,
            specialtyId: query.specialtyId || undefined,
            ...(proximity.active ? {} : { city: query.city || undefined }),
            ...proximity.proximityParams,
            page: query.page,
            size: PAGE_SIZE,
          },
        });
        if (cancelled || currentSequence !== requestSequence.current) {
          return;
        }
        setData(response);
      } catch (err) {
        if (cancelled || currentSequence !== requestSequence.current) {
          return;
        }
        setData(null);
        setError(
          err instanceof ApiError
            ? err.message
            : 'Impossible de charger les artisans pour le moment.',
        );
      } finally {
        if (!cancelled && currentSequence === requestSequence.current) {
          setLoading(false);
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [query, proximity.active, proximity.proximityParams]);

  const nextRadius = proximity.active
    ? (RADIUS_CHOICES_KM.find((choice) => choice > proximity.radiusKm) ?? null)
    : null;

  function submit() {
    setQuery({
      keyword: keyword.trim(),
      city: city.trim(),
      tradeId,
      specialtyId,
      page: 0,
    });
  }

  function resetFilters() {
    setKeyword('');
    setCity('');
    setTradeId('');
    setSpecialtyId('');
    setQuery({ keyword: '', city: '', tradeId: '', specialtyId: '', page: 0 });
  }

  function selectTrade(nextTradeId: string) {
    setTradeId(nextTradeId);
    setSpecialtyId('');
  }

  return (
    <Screen>
      <PageHeader
        title="Artisans"
        subtitle="Trouvez un artisan qualifié par métier, spécialité ou zone d’intervention."
      />

      <Card>
        <TextField
          label="Recherche"
          value={keyword}
          onChangeText={setKeyword}
          placeholder="Ex. : plombier, menuisier, électricien…"
          maxLength={100}
          returnKeyType="search"
          onSubmitEditing={submit}
          testID="artisans-keyword"
        />

        <ProximityPanel
          city={city}
          onCityChange={setCity}
          showCityField
          embedded
          cityLabel="Ville (recherche manuelle)"
        />

        <View style={styles.filterGroup}>
          <AppText variant="label" tone="default">
            Métier
          </AppText>
          <View style={styles.chips}>
            <Chip
              label="Tous"
              selected={tradeId === ''}
              onPress={() => selectTrade('')}
              testID="trade-all"
            />
            {trades.map((trade) => (
              <Chip
                key={trade.id}
                label={trade.name}
                selected={tradeId === trade.id}
                onPress={() => selectTrade(trade.id)}
                testID={`trade-${trade.id}`}
              />
            ))}
          </View>
        </View>

        {tradeId && specialties.length > 0 ? (
          <View style={styles.filterGroup}>
            <AppText variant="label" tone="default">
              Spécialité
            </AppText>
            <View style={styles.chips}>
              <Chip
                label="Toutes"
                selected={specialtyId === ''}
                onPress={() => setSpecialtyId('')}
                testID="specialty-all"
              />
              {specialties.map((specialty) => (
                <Chip
                  key={specialty.id}
                  label={specialty.name}
                  selected={specialtyId === specialty.id}
                  onPress={() => setSpecialtyId(specialty.id)}
                  testID={`specialty-${specialty.id}`}
                />
              ))}
            </View>
          </View>
        ) : null}

        <View style={styles.actions}>
          <Button
            label="Rechercher"
            icon="search-outline"
            onPress={submit}
            testID="artisans-search"
            style={styles.grow}
          />
          <Button
            label="Réinitialiser"
            variant="ghost"
            onPress={resetFilters}
            testID="artisans-reset"
          />
        </View>
      </Card>

      {loading ? (
        <LoadingState message="Chargement des artisans…" />
      ) : error ? (
        <ErrorNotice
          message={error}
          onRetry={() => setQuery((previous) => ({ ...previous }))}
        />
      ) : data && data.content.length === 0 ? (
        <EmptyState
          title="Aucun artisan trouvé"
          description={
            proximity.active
              ? `Aucun artisan ne correspond à ces critères dans un rayon de ${proximity.radiusKm} km. Élargissez le rayon ou modifiez vos filtres.`
              : 'Essayez de changer de métier, de mot-clé ou de ville.'
          }
        >
          {nextRadius ? (
            <Button
              label={`Élargir à ${nextRadius} km`}
              variant="outline"
              onPress={() => proximity.setRadiusKm(nextRadius)}
              testID="artisans-widen"
            />
          ) : null}
          <Button label="Réinitialiser les filtres" variant="ghost" onPress={resetFilters} />
        </EmptyState>
      ) : data ? (
        <>
          <View style={styles.resultHeader}>
            <AppText variant="small" tone="muted">
              {data.totalElements} artisan{data.totalElements > 1 ? 's' : ''}
            </AppText>
            {proximity.active ? (
              <Badge label={`Rayon ${proximity.radiusKm} km`} tone="info" />
            ) : query.city ? (
              <Badge label={query.city} />
            ) : null}
          </View>
          <View style={styles.list}>
            {data.content.map((artisan) => (
              <ArtisanCard key={artisan.id} artisan={artisan} />
            ))}
          </View>
          <PaginationControls
            page={data.page}
            totalPages={data.totalPages}
            hasNext={data.hasNext}
            loading={loading}
            onPageChange={(nextPage) =>
              setQuery((previous) => ({ ...previous, page: nextPage }))
            }
          />
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  filterGroup: {
    gap: spacing.sm,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.sm,
  },
  grow: {
    flexGrow: 1,
  },
  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  list: {
    gap: spacing.md,
  },
});
