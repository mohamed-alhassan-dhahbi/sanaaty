import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { ProximityPanel } from '@/components/catalog/ProximityPanel';
import { ProductCard } from '@/components/catalog/ProductCard';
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
import { CONDITION_LABELS, SORT_OPTIONS } from '@/lib/labels';
import type {
  PageResponse,
  ProductCatalogSort,
  ProductCategory,
  ProductCondition,
  ProductSummary,
} from '@/lib/types';
import { RADIUS_CHOICES_KM } from '@/lib/validation';
import { useProximity } from '@/providers/ProximityProvider';

const PAGE_SIZE = 10;

interface MarketplaceQuery {
  keyword: string;
  city: string;
  categoryId: string;
  condition: '' | ProductCondition;
  sort: '' | ProductCatalogSort;
  page: number;
}

function orderCategories(categories: ProductCategory[]): ProductCategory[] {
  const roots = categories.filter((category) => category.parentId === null);
  const children = categories.filter((category) => category.parentId !== null);
  const ordered: ProductCategory[] = [];
  for (const root of roots) {
    ordered.push(root);
    ordered.push(...children.filter((child) => child.parentId === root.id));
  }
  for (const child of children) {
    if (!ordered.some((category) => category.id === child.id)) {
      ordered.push(child);
    }
  }
  return ordered;
}

export default function MarketplaceScreen() {
  const params = useLocalSearchParams<{ keyword?: string; city?: string }>();
  const initialKeyword = typeof params.keyword === 'string' ? params.keyword : '';
  const initialCity = typeof params.city === 'string' ? params.city : '';
  const proximity = useProximity();

  const [keyword, setKeyword] = useState(initialKeyword);
  const [city, setCity] = useState(initialCity);
  const [categoryId, setCategoryId] = useState('');
  const [condition, setCondition] = useState<'' | ProductCondition>('');
  const [sort, setSort] = useState<'' | ProductCatalogSort>('');
  const [query, setQuery] = useState<MarketplaceQuery>({
    keyword: initialKeyword,
    city: initialCity,
    categoryId: '',
    condition: '',
    sort: '',
    page: 0,
  });

  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [data, setData] = useState<PageResponse<ProductSummary> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestSequence = useRef(0);

  const draftRef = useRef({ keyword, city, categoryId, condition, sort });
  useEffect(() => {
    draftRef.current = { keyword, city, categoryId, condition, sort };
  });

  const paramKey = `${initialKeyword}|${initialCity}`;
  const lastParamKey = useRef(paramKey);
  useEffect(() => {
    if (lastParamKey.current === paramKey) {
      return;
    }
    lastParamKey.current = paramKey;
    setKeyword(initialKeyword);
    setCity(initialCity);
    setQuery((previous) => ({
      ...previous,
      keyword: initialKeyword,
      city: initialCity,
      page: 0,
    }));
  }, [paramKey, initialKeyword, initialCity]);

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
    apiRequest<ProductCategory[]>('/api/product-categories')
      .then((list) => {
        if (!cancelled) {
          setCategories(Array.isArray(list) ? list.filter((item) => item.active) : []);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setCategories([]);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const currentSequence = ++requestSequence.current;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const response = await apiRequest<PageResponse<ProductSummary>>('/api/products', {
          params: {
            keyword: query.keyword || undefined,
            categoryId: query.categoryId || undefined,
            condition: query.condition || undefined,
            sort: query.sort || undefined,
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
            : 'Impossible de charger les produits pour le moment.',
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

  const orderedCategories = useMemo(() => orderCategories(categories), [categories]);

  const nextRadius = proximity.active
    ? (RADIUS_CHOICES_KM.find((choice) => choice > proximity.radiusKm) ?? null)
    : null;

  function submit() {
    setQuery({
      keyword: keyword.trim(),
      city: city.trim(),
      categoryId,
      condition,
      sort,
      page: 0,
    });
  }

  function resetFilters() {
    setKeyword('');
    setCity('');
    setCategoryId('');
    setCondition('');
    setSort('');
    setQuery({
      keyword: '',
      city: '',
      categoryId: '',
      condition: '',
      sort: '',
      page: 0,
    });
  }

  return (
    <Screen>
      <PageHeader
        title="Marketplace"
        subtitle="Trouvez des produits proposés par des artisans et des boutiques."
      />

      <Card>
        <TextField
          label="Recherche"
          value={keyword}
          onChangeText={setKeyword}
          placeholder="Ex. : perceuse, tapis, poterie…"
          maxLength={100}
          returnKeyType="search"
          onSubmitEditing={submit}
          testID="marketplace-keyword"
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
            Catégorie
          </AppText>
          <View style={styles.chips}> 
            <Chip
              label="Toutes"
              selected={categoryId === ''}
              onPress={() => setCategoryId('')}
              testID="category-all"
            />
            {orderedCategories.map((category) => (
              <Chip
                key={category.id}
                label={category.parentId ? `— ${category.name}` : category.name}
                selected={categoryId === category.id}
                onPress={() => setCategoryId(category.id)}
                testID={`category-${category.id}`}
              />
            ))}
          </View>
        </View>

        <View style={styles.filterGroup}>
          <AppText variant="label" tone="default">
            État
          </AppText>
          <View style={styles.chips}>
            <Chip
              label="Tous"
              selected={condition === ''}
              onPress={() => setCondition('')}
              testID="condition-all"
            />
            {(['NEUF', 'OCCASION'] as ProductCondition[]).map((value) => (
              <Chip
                key={value}
                label={CONDITION_LABELS[value]}
                selected={condition === value}
                onPress={() => setCondition(value)}
                testID={`condition-${value}`}
              />
            ))}
          </View>
        </View>

        <View style={styles.filterGroup}>
          <AppText variant="label" tone="default">
            Tri
          </AppText>
          <View style={styles.chips}>
            <Chip
              label="Par défaut"
              selected={sort === ''}
              onPress={() => setSort('')}
              testID="sort-default"
            />
            {SORT_OPTIONS.map((option) => (
              <Chip
                key={option.value}
                label={option.label}
                selected={sort === option.value}
                onPress={() => setSort(option.value)}
                testID={`sort-${option.value}`}
              />
            ))}
          </View>
        </View>

        <View style={styles.actions}>
          <Button
            label="Rechercher"
            icon="search-outline"
            onPress={submit}
            testID="marketplace-search"
            style={styles.grow}
          />
          <Button
            label="Réinitialiser"
            variant="ghost"
            onPress={resetFilters}
            testID="marketplace-reset"
          />
        </View>
      </Card>

      {loading ? (
        <LoadingState message="Chargement des produits…" />
      ) : error ? (
        <ErrorNotice
          message={error}
          onRetry={() => setQuery((previous) => ({ ...previous }))}
        />
      ) : data && data.content.length === 0 ? (
        <EmptyState
          title="Aucun produit trouvé"
          description={
            proximity.active
              ? `Aucun produit ne correspond à ces critères dans un rayon de ${proximity.radiusKm} km. Élargissez le rayon ou modifiez vos filtres.`
              : 'Essayez de modifier votre recherche, votre ville ou vos filtres.'
          }
        >
          {nextRadius ? (
            <Button
              label={`Élargir à ${nextRadius} km`}
              variant="outline"
              onPress={() => proximity.setRadiusKm(nextRadius)}
              testID="marketplace-widen"
            />
          ) : null}
          <Button label="Réinitialiser les filtres" variant="ghost" onPress={resetFilters} />
        </EmptyState>
      ) : data ? (
        <>
          <View style={styles.resultHeader}>
            <AppText variant="small" tone="muted">
              {data.totalElements} produit{data.totalElements > 1 ? 's' : ''}
            </AppText>
            {proximity.active ? (
              <Badge label={`Rayon ${proximity.radiusKm} km`} tone="info" />
            ) : query.city ? (
              <Badge label={query.city} />
            ) : null}
          </View>
          <View style={styles.list}>
            {data.content.map((product) => (
              <ProductCard key={product.id} product={product} />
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
