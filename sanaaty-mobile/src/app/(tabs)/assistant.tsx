import { Ionicons } from '@expo/vector-icons';
import { useRouter, type Href } from 'expo-router';
import { useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { ArtisanCard } from '@/components/catalog/ArtisanCard';
import { ProductCard } from '@/components/catalog/ProductCard';
import { ProximityPanel } from '@/components/catalog/ProximityPanel';
import { ShopCard } from '@/components/catalog/ShopCard';
import { Card, PageHeader, Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Chip, EmptyState, NoticeBox } from '@/components/ui/States';
import { TextField, type TextFieldRef } from '@/components/ui/TextField';
import { colors, radius, spacing } from '@/constants/theme';
import { ApiError, buildQuery } from '@/lib/api';
import {
  ASSISTANT_FALLBACK_REASON_LABELS,
  ASSISTANT_MAX_CITY_LENGTH,
  ASSISTANT_MAX_QUERY_LENGTH,
  CLASSIC_FALLBACK_MESSAGE,
  NO_RESULTS_MESSAGE,
  OUT_OF_SCOPE_MESSAGE,
  searchAssistant,
  type AssistantSearchOutcome,
} from '@/lib/assistant';
import { useProximity } from '@/providers/ProximityProvider';

const EXAMPLES = [
  {
    label: 'Perceuse d’occasion à Tunis',
    query: 'Je cherche une perceuse d’occasion à moins de 250 DT à Tunis',
    city: 'Tunis',
  },
  {
    label: 'Plombier à Sfax',
    query: 'Je cherche un plombier à Sfax',
    city: 'Sfax',
  },
  {
    label: 'Tapis artisanal',
    query: 'Je cherche un tapis artisanal',
    city: '',
  },
] as const;

function ResultSection({
  title,
  count,
  children,
}: {
  title: string;
  count: number;
  children: ReactNode;
}) {
  if (count === 0) {
    return null;
  }
  return (
    <View style={styles.section}>
      <AppText variant="h2">
        {title} <AppText variant="h2" tone="muted">({count})</AppText>
      </AppText>
      <View style={styles.list}>{children}</View>
    </View>
  );
}

export default function AssistantScreen() {
  const router = useRouter();
  const proximity = useProximity();
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<AssistantSearchOutcome | null>(null);
  const queryInputRef = useRef<TextFieldRef | null>(null);

  async function performSearch(rawQuery: string, rawCity: string) {
    const trimmedQuery = rawQuery.trim();
    const trimmedCity = rawCity.trim();

    setError(null);
    if (trimmedQuery.length === 0) {
      setError('Décrivez votre recherche en quelques mots.');
      setOutcome(null);
      return;
    }
    if (trimmedQuery.length > ASSISTANT_MAX_QUERY_LENGTH) {
      setError(`Votre demande ne doit pas dépasser ${ASSISTANT_MAX_QUERY_LENGTH} caractères.`);
      setOutcome(null);
      return;
    }
    if (trimmedCity.length > ASSISTANT_MAX_CITY_LENGTH) {
      setError(`La ville ne doit pas dépasser ${ASSISTANT_MAX_CITY_LENGTH} caractères.`);
      setOutcome(null);
      return;
    }

    setLoading(true);
    setOutcome(null);
    try {
      const result = await searchAssistant({
        query: trimmedQuery,
        city: proximity.active ? '' : trimmedCity,
        proximity: {
          active: proximity.active,
          coordinates: proximity.coordinates,
          radiusKm: proximity.radiusKm,
        },
      });
      setOutcome(result);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'L’assistant est momentanément injoignable. Réessayez plus tard.',
      );
    } finally {
      setLoading(false);
    }
  }

  function submit() {
    void performSearch(query, city);
  }

  function handleExample(exampleQuery: string, exampleCity: string) {
    const nextCity = proximity.active ? '' : exampleCity;
    setQuery(exampleQuery);
    setCity(nextCity);
    void performSearch(exampleQuery, nextCity);
  }

  const response = outcome?.response ?? null;
  const clarificationQuestion =
    response?.intent === 'ASK_CLARIFICATION'
      ? (response.clarificationQuestion ??
        'Pouvez-vous préciser votre recherche (produit, service, ville ou budget) ?')
      : null;
  const outOfScopeMessage =
    response?.intent === 'OUT_OF_SCOPE' ? (response.message ?? OUT_OF_SCOPE_MESSAGE) : null;

  const products = response?.products ?? [];
  const shops = response?.shops ?? [];
  const artisans = response?.artisans ?? [];
  const services = response?.services ?? [];
  const totalResults = products.length + shops.length + artisans.length + services.length;

  const fallbackReasonLabel = response?.fallbackReason
    ? ASSISTANT_FALLBACK_REASON_LABELS[response.fallbackReason]
    : null;
  const degradedMessage =
    response?.degraded
      ? `${response.message ?? CLASSIC_FALLBACK_MESSAGE}${
          fallbackReasonLabel ? ` Cause : ${fallbackReasonLabel}.` : ''
        }`
      : null;

  const classicQuery = outcome
    ? buildQuery({
        keyword: outcome.searchedQuery.slice(0, 100),
        ...(outcome.searchedCity ? { city: outcome.searchedCity } : {}),
      })
    : '';

  return (
    <Screen>
      <PageHeader
        title="Assistant Sana3ty"
        subtitle="Décrivez votre besoin en langage naturel : l’assistant cherche uniquement des résultats réels."
      />

      <Card>
        <TextField
          label="Que recherchez-vous ?"
          value={query}
          onChangeText={setQuery}
          multiline
          maxLength={ASSISTANT_MAX_QUERY_LENGTH}
          placeholder="Ex. : Je cherche un plombier à Sfax ou une perceuse d’occasion à Tunis"
          editable={!loading}
          inputRef={queryInputRef}
          helperText="Décrivez librement votre besoin : l’assistant affiche uniquement des résultats réels Sana3ty."
          testID="assistant-query"
        />

        <ProximityPanel
          city={city}
          onCityChange={setCity}
          showCityField
          embedded
          cityLabel="Ville (optionnel)"
          cityPlaceholder="Ex. : Tunis, Sfax, Sousse"
        />

        <Button
          label={loading ? 'Recherche en cours…' : 'Lancer la recherche'}
          icon="sparkles-outline"
          loading={loading}
          disabled={loading}
          onPress={submit}
          testID="assistant-submit"
          fullWidth
        />
      </Card>

      {loading ? (
        <NoticeBox
          kind="info"
          message="L’assistant analyse votre demande et recherche les résultats réels…"
        />
      ) : null}

      {error ? <NoticeBox kind="error" message={error} /> : null}

      {!outcome && !loading && !error ? (
        <Card>
          <AppText variant="h3">Exemples de demandes</AppText>
          <View style={styles.chips}>
            {EXAMPLES.map((example, index) => (
              <Chip
                key={example.label}
                label={example.label}
                onPress={() => handleExample(example.query, example.city)}
                testID={`assistant-example-${index}`}
              />
            ))}
          </View>
          <AppText variant="caption">
            L’assistant interprète votre demande puis interroge les produits, boutiques, artisans et
            services Sana3ty. Il n’invente aucune annonce et ne transmet aucune donnée privée.
          </AppText>
        </Card>
      ) : null}

      {response ? (
        <View style={styles.results}>
          {degradedMessage ? <NoticeBox kind="info" message={degradedMessage} /> : null}

          {clarificationQuestion ? (
            <View style={styles.clarification}>
              <AppText variant="label" tone="violet">
                Précision nécessaire
              </AppText>
              <AppText variant="h3" tone="primary">
                {clarificationQuestion}
              </AppText>
              <AppText variant="small" tone="muted">
                Ajoutez un produit, un service, une ville ou un budget pour obtenir des résultats
                réels.
              </AppText>
              <Button
                label="Préciser ma demande"
                variant="outline"
                onPress={() => queryInputRef.current?.focus()}
                testID="assistant-refine"
              />
            </View>
          ) : null}

          {outOfScopeMessage ? (
            <Card>
              <View style={styles.outOfScopeRow}>
                <Ionicons name="information-circle-outline" size={22} color={colors.primary} />
                <AppText variant="small" style={styles.flex}>
                  {outOfScopeMessage}
                </AppText>
              </View>
              <View style={styles.linkButtons}>
                <Button
                  label="Explorer le marketplace"
                  variant="outline"
                  onPress={() => router.push('/marketplace' as Href)}
                />
                <Button
                  label="Explorer les boutiques"
                  variant="outline"
                  onPress={() => router.push('/boutiques' as Href)}
                />
                <Button
                  label="Explorer les artisans"
                  variant="outline"
                  onPress={() => router.push('/artisans' as Href)}
                />
                <Button
                  label="Voir les métiers et services"
                  variant="outline"
                  onPress={() => router.push('/services' as Href)}
                />
              </View>
            </Card>
          ) : null}

          {!clarificationQuestion && !outOfScopeMessage ? (
            totalResults === 0 ? (
              <EmptyState
                title="Aucun résultat trouvé"
                description={
                  response.degraded
                    ? NO_RESULTS_MESSAGE
                    : (response.message ?? NO_RESULTS_MESSAGE)
                }
              >
                <Button
                  label="Rechercher dans le marketplace"
                  variant="outline"
                  onPress={() => router.push(`/marketplace${classicQuery}` as Href)}
                />
                <Button
                  label="Rechercher dans les artisans"
                  variant="outline"
                  onPress={() => router.push(`/artisans${classicQuery}` as Href)}
                />
                <Button
                  label="Rechercher dans les boutiques"
                  variant="outline"
                  onPress={() => router.push(`/boutiques${classicQuery}` as Href)}
                />
              </EmptyState>
            ) : (
              <>
                <View style={styles.summary}>
                  <AppText variant="small" tone="muted">
                    Résultats réels pour « {outcome?.searchedQuery} »
                    {outcome?.searchedCity ? ` à ${outcome.searchedCity}` : ''} :{' '}
                    <AppText variant="small" style={styles.bold}>
                      {totalResults}
                    </AppText>{' '}
                    {totalResults > 1 ? 'résultats' : 'résultat'}.
                  </AppText>
                  <View style={styles.badges}>
                    {products.length > 0 ? (
                      <Badge label={`Produits : ${products.length}`} />
                    ) : null}
                    {shops.length > 0 ? (
                      <Badge label={`Boutiques : ${shops.length}`} />
                    ) : null}
                    {artisans.length > 0 ? (
                      <Badge label={`Artisans : ${artisans.length}`} />
                    ) : null}
                    {services.length > 0 ? (
                      <Badge label={`Services : ${services.length}`} />
                    ) : null}
                    {outcome?.proximityParams.radiusKm !== undefined ? (
                      <Badge label={`Rayon ${outcome.proximityParams.radiusKm} km`} tone="info" />
                    ) : null}
                  </View>
                </View>

                <ResultSection title="Produits" count={products.length}>
                  {products.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </ResultSection>
                {products.length > 0 ? (
                  <Button
                    label="Voir plus de produits dans le marketplace"
                    variant="ghost"
                    onPress={() => router.push(`/marketplace${classicQuery}` as Href)}
                  />
                ) : null}

                <ResultSection title="Boutiques" count={shops.length}>
                  {shops.map((shop) => (
                    <ShopCard key={shop.id} shop={shop} />
                  ))}
                </ResultSection>
                {shops.length > 0 ? (
                  <Button
                    label="Voir plus de boutiques"
                    variant="ghost"
                    onPress={() => router.push(`/boutiques${classicQuery}` as Href)}
                  />
                ) : null}

                <ResultSection title="Artisans" count={artisans.length}>
                  {artisans.map((artisan) => (
                    <ArtisanCard key={artisan.id} artisan={artisan} />
                  ))}
                </ResultSection>
                {artisans.length > 0 ? (
                  <Button
                    label="Voir plus d’artisans"
                    variant="ghost"
                    onPress={() => router.push(`/artisans${classicQuery}` as Href)}
                  />
                ) : null}

                <ResultSection title="Services et artisans correspondants" count={services.length}>
                  {services.map((service) => (
                    <ArtisanCard key={`service-${service.id}`} artisan={service} />
                  ))}
                </ResultSection>
              </>
            )
          ) : null}
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  results: {
    gap: spacing.lg,
  },
  clarification: {
    gap: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.violet,
    backgroundColor: colors.surface,
    padding: spacing.lg,
  },
  outOfScopeRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  flex: {
    flex: 1,
  },
  linkButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  summary: {
    gap: spacing.sm,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  bold: {
    fontWeight: '600',
  },
  section: {
    gap: spacing.sm,
  },
  list: {
    gap: spacing.md,
  },
});
