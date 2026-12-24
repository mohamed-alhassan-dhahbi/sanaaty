import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { ServiceRequestActions } from '@/components/espace/ServiceRequestActions';
import { Card, PageHeader, Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Badge, type BadgeTone } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  EmptyState,
  ErrorNotice,
  LoadingState,
  PaginationControls,
} from '@/components/ui/States';
import { spacing } from '@/constants/theme';
import { useProtectedRoute } from '@/hooks/useProtectedRoute';
import { ApiError, apiRequest } from '@/lib/api';
import {
  formatDate,
  formatLocalDate,
  REQUEST_STATUS_LABELS,
} from '@/lib/labels';
import type { PageResponse, ServiceRequest, UserRole } from '@/lib/types';
import { useSession } from '@/providers/SessionProvider';

const MEMBER_ROLES: UserRole[] = ['CUSTOMER', 'ARTISAN'];
const PAGE_SIZE = 10;

const STATUS_TONES: Record<ServiceRequest['status'], BadgeTone> = {
  NEW: 'primary',
  CONSULTED: 'info',
  ACCEPTED: 'success',
  REFUSED: 'danger',
  CLOSED: 'neutral',
  CANCELLED: 'warning',
};

export default function ServiceRequestsScreen() {
  const router = useRouter();
  const { ready, authorized } = useProtectedRoute('/espace/demandes', MEMBER_ROLES);
  const { token, user, logout } = useSession();
  const role = user?.role === 'ARTISAN' ? 'ARTISAN' : 'CUSTOMER';

  const [page, setPage] = useState(0);
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!authorized || !token) {
      return;
    }
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      const endpoint =
        role === 'ARTISAN' ? '/api/artisans/me/service-requests' : '/api/service-requests/me';
      try {
        const response = await apiRequest<PageResponse<ServiceRequest>>(endpoint, {
          token,
          params: { page, size: PAGE_SIZE },
        });
        if (cancelled) {
          return;
        }
        const content = response.content ?? [];
        if (content.length === 0 && page > 0 && (response.totalPages ?? 0) > 0) {
          setPage(page - 1);
          return;
        }
        setRequests(content);
        setTotalPages(response.totalPages ?? 0);
        setHasNext(Boolean(response.hasNext));
      } catch (err) {
        if (cancelled) {
          return;
        }
        if (err instanceof ApiError && err.status === 401) {
          await logout();
          router.replace(
            `/connexion?next=${encodeURIComponent('/espace/demandes')}` as Href,
          );
          return;
        }
        if (err instanceof ApiError && err.status === 403) {
          await logout();
          router.replace('/espace' as Href);
          return;
        }
        setRequests([]);
        setTotalPages(0);
        setHasNext(false);
        setError(
          err instanceof ApiError
            ? err.message
            : role === 'ARTISAN'
              ? 'Impossible de charger les demandes reçues pour le moment.'
              : 'Impossible de charger vos demandes pour le moment.',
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
  }, [authorized, token, role, page, reloadKey, logout, router]);

  if (!ready || !authorized || !user) {
    return (
      <Screen>
        <PageHeader title="Mes demandes" showBack fallbackPath="/espace" />
        <LoadingState message="Chargement des demandes…" />
      </Screen>
    );
  }

  const isArtisan = role === 'ARTISAN';

  return (
    <Screen>
      <PageHeader
        title={isArtisan ? 'Demandes reçues' : 'Mes demandes de service'}
        subtitle={
          isArtisan
            ? 'Consultez les demandes des clients, acceptez-les, refusez-les ou clôturez-les.'
            : 'Suivez l’état de vos demandes envoyées aux artisans.'
        }
        showBack
        fallbackPath="/espace"
      />

      {loading ? (
        <LoadingState message="Chargement des demandes…" />
      ) : error ? (
        <ErrorNotice
          message={error}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      ) : requests.length === 0 ? (
        <EmptyState
          title="Aucune demande de service"
          description={
            isArtisan
              ? 'Les demandes envoyées par les clients apparaîtront ici.'
              : 'Envoyez une demande depuis la fiche d’un artisan pour la suivre ici.'
          }
        >
          {!isArtisan ? (
            <Button
              label="Trouver un artisan"
              variant="outline"
              icon="construct-outline"
              onPress={() => router.push('/artisans' as Href)}
            />
          ) : null}
        </EmptyState>
      ) : (
        <>
          <View style={styles.list}>
            {requests.map((request) => (
              <Card key={request.id}>
                <View style={styles.topRow}>
                  <AppText variant="h3" style={styles.flex}>
                    {request.title?.trim() ? request.title : 'Demande de service'}
                  </AppText>
                  <Badge
                    label={REQUEST_STATUS_LABELS[request.status]}
                    tone={STATUS_TONES[request.status]}
                  />
                </View>
                <AppText variant="caption">
                  Envoyée le {formatDate(request.createdAt)}
                </AppText>
                <AppText variant="body">{request.description}</AppText>
                <AppText variant="small" tone="muted">
                  Lieu : {request.locationCity} · {request.locationArea}
                </AppText>
                {request.locationDirections ? (
                  <AppText variant="caption">
                    Indications : {request.locationDirections}
                  </AppText>
                ) : null}
                {request.preferredStartDate || request.preferredEndDate ? (
                  <AppText variant="caption">
                    Dates souhaitées :{' '}
                    {[
                      request.preferredStartDate
                        ? formatLocalDate(request.preferredStartDate)
                        : null,
                      request.preferredEndDate
                        ? formatLocalDate(request.preferredEndDate)
                        : null,
                    ]
                      .filter(Boolean)
                      .join(' → ')}
                  </AppText>
                ) : null}
                <ServiceRequestActions
                  requestId={request.id}
                  status={request.status}
                  role={role}
                  onUpdated={() => setReloadKey((key) => key + 1)}
                />
              </Card>
            ))}
          </View>
          <PaginationControls
            page={page}
            totalPages={totalPages}
            hasNext={hasNext}
            loading={loading}
            onPageChange={setPage}
          />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  flex: {
    flex: 1,
  },
});
