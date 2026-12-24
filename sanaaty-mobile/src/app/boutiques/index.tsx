import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { ShopCard } from '@/components/catalog/ShopCard';
import { ProximityPanel } from '@/components/catalog/ProximityPanel';
import { Card, PageHeader, Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  EmptyState,
  ErrorNotice,
  LoadingState,
  PaginationControls,
} from '@/components/ui/States';
import { TextField } from '@/components/ui/TextField';
import { spacing } from '@/constants/theme';
import { ApiError, apiRequest } from '@/lib/api';
import type { PageResponse, ShopPublic } from '@/lib/types';
import { RADIUS_CHOICES_KM } from '@/lib/validation';
import { useProximity } from '@/providers/ProximityProvider';

const PAGE_SIZE = 10;

export default function ShopsScreen() {
  const proximity = useProximity();
  const rawParams = useLocalSearchParams<{
    keyword?: string | string[];
    city?: string | string[];
  }>();
  const paramKeyword = Array.isArray(rawParams.keyword)
    ? rawParams.keyword[0]
    : (rawParams.keyword ?? '');
  const paramCity = Array.isArray(rawParams.city) ? rawParams.city[0] : (rawParams.city ?? '');
  const paramKey = `${paramKeyword}|${paramCity}`;

  const [keyword, setKeyword] = useState(paramKeyword);
  const [city, setCity] = useState(paramCity);
  const [page, setPage] = useState(0);
  const [query, setQuery] = useState({
    keyword: paramKeyword.trim(),
    city: paramCity.trim(),
    page: 0,
  });

  const [shops, setShops] = useState<ShopPublic[]>([]);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const draftRef = useRef({ keyword, city });
  useEffect(() => {
    draftRef.current = { keyword, city };
  }, [keyword, city]);

  const lastParamKey = useRef(paramKey);
  useEffect(() => {
    if (lastParamKey.current === paramKey) {
      return;
    }
    lastParamKey.current = paramKey;
    setKeyword(paramKeyword);
    setCity(paramCity);
    setQuery({ keyword: paramKeyword.trim(), city: paramCity.trim(), page: 0 });
    setPage(0);
  }, [paramKey, paramKeyword, paramCity]);

  const proximityKey = `${proximity.status}|${
    proximity.active
      ? `${proximity.proximityParams.latitude},${proximity.proximityParams.longitude}`
      : ''
  }|${proximity.radiusKm}`;
  const lastProximityKey = useRef(proximityKey);
  useEffect(() => {
    if (lastProximityKey.current === proximityKey) {
      return;
    }
    lastProximityKey.current = proximityKey;
    const draft = draftRef.current;
    setQuery({ keyword: draft.keyword.trim(), city: draft.city.trim(), page: 0 });
    setPage(0);
  }, [proximityKey]);

  const geoLatitude = proximity.active ? proximity.proximityParams.latitude : undefined;
  const geoLongitude = proximity.active ? proximity.proximityParams.longitude : undefined;

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const response = await apiRequest<PageResponse<ShopPublic>>('/api/shops', {
          params: {
            keyword: query.keyword || undefined,
            city: !proximity.active ? query.city || undefined : undefined,
            ...(proximity.active ? proximity.proximityParams : {}),
            page: query.page,
            size: PAGE_SIZE,
          },
        });
        if (cancelled) {
          return;
        }
        setShops(response.content ?? []);
        setTotalElements(response.totalElements ?? 0);
        setTotalPages(response.totalPages ?? 0);
        setHasNext(Boolean(response.hasNext));
      } catch (err) {
        if (cancelled) {
          return;
        }
        setShops([]);
        setTotalElements(0);
        setTotalPages(0);
        setHasNext(false);
        setError(
          err instanceof ApiError
            ? err.message
            : 'Impossible de charger les boutiques pour le moment.',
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
  }, [query, proximity.active, proximity.proximityParams, geoLatitude, geoLongitude, reloadKey]);

  function applyFilters() {
    setPage(0);
    setQuery({ keyword: keyword.trim(), city: city.trim(), page: 0 });
  }

  function resetFilters() {
    setKeyword('');
    setCity('');
    setPage(0);
    setQuery({ keyword: '', city: '', page: 0 });
  }

  function changePage(nextPage: number) {
    setPage(nextPage);
    setQuery((previous) => ({ ...previous, page: nextPage }));
  }

  const nextRadius = RADIUS_CHOICES_KM.find((choice) => choice > proximity.radiusKm);

  return (
    <Screen>
      <PageHeader
        title="Boutiques"
        subtitle="Parcourez les boutiques et les artisans Sana3ty, avec ou sans géolocalisation."
        showBack
        fallbackPath="/"
      />

      <Card>
        <TextField
          label="Rechercher une boutique"
          value={keyword}
          onChangeText={setKeyword}
          placeholder="Nom, activité, spécialité…"
          maxLength={100}
          autoCapitalize="none"
          returnKeyType="search"
          onSubmitEditing={applyFilters}
          testID="boutiques-keyword"
        />

        <ProximityPanel
          city={city}
          onCityChange={setCity}
          showCityField
          embedded
          cityLabel="Ville (recherche manuelle)"
        />

        <View style={styles.actions}>
          <Button
            label="Rechercher"
            icon="search-outline"
            onPress={applyFilters}
            testID="boutiques-search"
            style={styles.actionButton}
          />
          <Button
            label="Réinitialiser"
            variant="outline"
            onPress={resetFilters}
            testID="boutiques-reset"
            style={styles.actionButton}
          />
        </View>
      </Card>

      <View style={styles.summary}>
        <AppText variant="small" tone="muted">
          {totalElements} {totalElements > 1 ? 'boutiques trouvées' : 'boutique trouvée'}
        </AppText>
        <View style={styles.badges}>
          {proximity.active ? (
            <Badge label={`Rayon ${proximity.radiusKm} km`} tone="info" />
          ) : query.city ? (
            <Badge label={`Ville : ${query.city}`} tone="info" />
          ) : null}
          {query.keyword ? <Badge label={`Recherche : ${query.keyword}`} /> : null}
        </View>
      </View>

      {loading ? (
        <LoadingState message="Chargement des boutiques…" />
      ) : error ? (
        <ErrorNotice
          message={error}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      ) : shops.length === 0 ? (
        <EmptyState
          title="Aucune boutique trouvée"
          description={
            proximity.active
              ? 'Élargissez le rayon de recherche ou désactivez la proximité pour saisir une ville.'
              : 'Modifiez votre recherche ou saisissez une autre ville.'
          }
        >
          {proximity.active && nextRadius !== undefined ? (
            <Button
              label={`Élargir à ${nextRadius} km`}
              variant="outline"
              icon="locate-outline"
              onPress={() => proximity.setRadiusKm(nextRadius)}
              testID="boutiques-widen"
            />
          ) : null}
        </EmptyState>
      ) : (
        <>
          <View style={styles.list}>
            {shops.map((shop) => (
              <ShopCard key={shop.id} shop={shop} />
            ))}
          </View>
          <PaginationControls
            page={page}
            totalPages={totalPages}
            hasNext={hasNext}
            loading={loading}
            onPageChange={changePage}
          />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  actionButton: {
    flexGrow: 1,
  },
  summary: {
    gap: spacing.xs,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  list: {
    gap: spacing.md,
  },
});
