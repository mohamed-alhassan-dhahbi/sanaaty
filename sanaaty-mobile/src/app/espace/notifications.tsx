import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Card, PageHeader, Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState, LoadingState, NoticeBox } from '@/components/ui/States';
import { spacing } from '@/constants/theme';
import { useProtectedRoute } from '@/hooks/useProtectedRoute';
import { ApiError, apiRequest } from '@/lib/api';
import { formatDateTime } from '@/lib/labels';
import type { NotificationItem, NotificationPage } from '@/lib/types';
import { useSession } from '@/providers/SessionProvider';

export default function NotificationsScreen() {
  const { ready, authorized } = useProtectedRoute('/espace/notifications');
  const { token, user } = useSession();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadNotifications = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<NotificationPage>('/api/notifications?page=0&size=30', {
        token,
      });
      setItems(data.items);
      setUnreadCount(data.unreadCount);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Impossible de charger vos notifications.',
      );
    } finally {
      setLoading(false);
    }
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      if (ready && authorized && token && user) {
        void loadNotifications();
      }
    }, [ready, authorized, token, user, loadNotifications]),
  );

  async function markOneRead(id: string) {
    if (!token || busyId) return;
    setBusyId(id);
    try {
      const updated = await apiRequest<NotificationItem>(`/api/notifications/${id}/read`, {
        method: 'PATCH',
        token,
      });
      setItems((prev) => prev.map((item) => (item.id === id ? updated : item)));
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } finally {
      setBusyId(null);
    }
  }

  async function markAllRead() {
    if (!token || busyId) return;
    setBusyId('all');
    try {
      await apiRequest('/api/notifications/read-all', {
        method: 'POST',
        token,
      });
      setItems((prev) => prev.map((item) => ({ ...item, read: true })));
      setUnreadCount(0);
    } finally {
      setBusyId(null);
    }
  }

  if (!ready || !authorized || !user) {
    return (
      <Screen>
        <LoadingState message="Vérification de votre session…" />
      </Screen>
    );
  }

  return (
    <Screen>
      <PageHeader
        title="Notifications"
        subtitle={
          unreadCount > 0
            ? `${unreadCount} non lue${unreadCount > 1 ? 's' : ''}`
            : 'Toutes vos notifications sont lues.'
        }
        showBack
        fallbackPath="/espace"
      />

      {unreadCount > 0 ? (
        <Button
          label={busyId === 'all' ? 'Mise à jour…' : 'Tout marquer comme lu'}
          variant="outline"
          disabled={busyId !== null}
          onPress={() => void markAllRead()}
          fullWidth
        />
      ) : null}

      {loading ? (
        <LoadingState message="Chargement des notifications…" />
      ) : error ? (
        <Card>
          <NoticeBox kind="warning" message={error} />
          <Button label="Réessayer" variant="outline" onPress={() => void loadNotifications()} />
        </Card>
      ) : items.length === 0 ? (
        <EmptyState
          title="Aucune notification"
          description="Vous recevrez ici les alertes concernant vos demandes et votre activité."
        />
      ) : (
        <View style={styles.list}>
          {items.map((item) => (
            <Card key={item.id}>
              <View style={styles.headerRow}>
                <AppText variant="h3" style={styles.flexOne}>
                  {item.title}
                </AppText>
                {!item.read ? <Badge label="Nouveau" tone="primary" /> : null}
              </View>
              <AppText variant="small" tone="muted">
                {item.message}
              </AppText>
              <View style={styles.footerRow}>
                <AppText variant="caption">{formatDateTime(item.createdAt)}</AppText>
                {!item.read ? (
                  <Button
                    label={busyId === item.id ? '…' : 'Marquer comme lu'}
                    variant="subtle"
                    disabled={busyId !== null}
                    onPress={() => void markOneRead(item.id)}
                  />
                ) : null}
              </View>
            </Card>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  flexOne: {
    flex: 1,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
});
