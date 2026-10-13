import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Screen } from '../../components/common/Screen';
import { AppHeader } from '../../components/common/AppHeader';
import { EmptyState } from '../../components/feedback/EmptyState';
import { ErrorState } from '../../components/feedback/ErrorState';
import { Skeleton } from '../../components/feedback/Skeleton';
import { IconChip } from '../../components/cards/IconChip';
import { Icon } from '../../components/icons/Icon';
import { OutlineButton } from '../../components/buttons/OutlineButton';
import { colors, weight, shadows } from '../../theme';
import { useUI } from '../../hooks/useUI';
import { notificationApi } from '../../services/api/notificationApi';
import { ApiError } from '../../services/api/client';
import type { AppNotification } from '../../types';

const PAGE_SIZE = 20;

export const NotificationsScreen: React.FC = () => {
  const { toast } = useUI();
  const [items, setItems] = useState<AppNotification[] | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

  const loadFirst = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await notificationApi.listPage(1, PAGE_SIZE);
      setItems(res.items);
      setHasMore(res.hasMore);
      setPage(1);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFirst();
  }, [loadFirst]);

  const loadMore = async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const next = page + 1;
      const res = await notificationApi.listPage(next, PAGE_SIZE);
      setItems(prev => {
        const seen = new Set((prev ?? []).map(n => n.id));
        return [...(prev ?? []), ...res.items.filter(n => !seen.has(n.id))];
      });
      setHasMore(res.hasMore);
      setPage(next);
    } catch (e) {
      toast(e instanceof ApiError ? e.message : 'Could not load more notifications');
    } finally {
      setLoadingMore(false);
    }
  };

  const markRead = (n: AppNotification) => {
    if (n.read) return;
    setItems(prev => prev?.map(x => (x.id === n.id ? { ...x, read: true } : x)) ?? prev);
    notificationApi.markRead(n.id).catch(() => {
      setItems(prev => prev?.map(x => (x.id === n.id ? { ...x, read: false } : x)) ?? prev);
    });
  };

  const unreadCount = (items ?? []).filter(n => !n.read).length;

  const markAllRead = async () => {
    if (markingAll || !unreadCount) return;
    setMarkingAll(true);
    const snapshot = items;
    setItems(prev => prev?.map(x => ({ ...x, read: true })) ?? prev);
    try {
      await notificationApi.markAllRead();
      toast('All notifications marked as read');
    } catch (e) {
      setItems(snapshot);
      toast(e instanceof ApiError ? e.message : 'Could not mark notifications as read');
    } finally {
      setMarkingAll(false);
    }
  };

  const list = items ?? [];

  return (
    <Screen scroll edges={['top']}>
      <AppHeader
        title="Notifications"
        right={
          unreadCount > 0 ? (
            <Pressable
              onPress={() => { void markAllRead(); }}
              disabled={markingAll}
              hitSlop={10}
              style={styles.markAllBtn}
              accessibilityRole="button"
              accessibilityLabel="Mark all as read">
              {markingAll ? (
                <ActivityIndicator size="small" color={colors.primaryText} />
              ) : (
                <Icon name="check" size={20} color={colors.primaryText} strokeWidth={2.4} />
              )}
            </Pressable>
          ) : null
        }
      />
      {loading && !items && (
        <View style={styles.body}>
          <Skeleton height={72} style={styles.mb10} />
          <Skeleton height={72} style={styles.mb10} />
          <Skeleton height={72} />
        </View>
      )}
      {error && !items && <ErrorState title="Couldn't load notifications" onRetry={() => { void loadFirst(); }} />}
      {items && !list.length ? (
        <EmptyState icon="bell" title="You're all caught up" subtitle="No new notifications" />
      ) : null}
      {list.length > 0 && (
        <View style={styles.body}>
          {list.map(n => (
            <Pressable
              key={n.id}
              style={[styles.row, !n.read && styles.rowUnread]}
              onPress={() => markRead(n)}
              accessibilityRole="button"
              accessibilityState={{ selected: !n.read }}
              accessibilityLabel={`${n.read ? '' : 'Unread. '}${n.title}`}>
              <IconChip name={n.icon} color={n.color} bg={n.bg} />
              <View style={styles.flex1}>
                <Text style={[styles.title, weight(n.read ? 700 : 800)]}>{n.title}</Text>
                <Text style={styles.text}>{n.body}</Text>
                <Text style={styles.time}>{n.time}</Text>
              </View>
              {!n.read ? <View style={styles.unreadDot} /> : null}
            </Pressable>
          ))}
          {hasMore ? (
            <OutlineButton
              label={loadingMore ? 'Loading…' : 'Load more'}
              onPress={() => { void loadMore(); }}
              disabled={loadingMore}
              height={46}
            />
          ) : null}
        </View>
      )}
    </Screen>
  );
};

const styles = StyleSheet.create({
  body: { padding: 16, paddingBottom: 28 },
  mb10: { marginBottom: 10 },
  flex1: { flex: 1 },
  row: { flexDirection: 'row', gap: 13, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 15, marginBottom: 10, ...shadows.card },
  rowUnread: { borderColor: colors.primary, backgroundColor: colors.primarySoftBg },
  title: { fontSize: 14, marginBottom: 2 },
  text: { fontSize: 12.5, color: colors.inkSecondary, lineHeight: 18 },
  time: { fontSize: 11, color: colors.inkMuted2, marginTop: 6 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary, marginTop: 4 },
  markAllBtn: { padding: 8 },
});
