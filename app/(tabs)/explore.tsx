import { HeaderUtilityBar } from '@/components/HeaderUtilityBar';
import { TopSectionNav } from '@/components/TopSectionNav';
import { t } from '@/constants/i18n';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useScreenTracking } from '@/hooks/use-screen-tracking';
import { useSettingsStore } from '@/store/useSettingsStore';
import { useTaskStore } from '@/store/useTaskStore';
import {
  AnalyticsEvent,
  FunnelSnapshot,
  clearAnalyticsEvents,
  getFunnelSnapshot,
  getRecentAnalyticsEvents,
} from '@/utils/analytics';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

const formatEventLine = (event: AnalyticsEvent) => {
  const payloadEntries = Object.entries(event.payload ?? {});
  if (payloadEntries.length === 0) return event.name;
  const payloadText = payloadEntries
    .slice(0, 3)
    .map(([key, value]) => `${key}:${String(value)}`)
    .join(' | ');
  return `${event.name} (${payloadText})`;
};

export default function StatsScreen() {
  const { language } = useSettingsStore();
  const { isDark, theme, toggleThemeMode } = useAppTheme();
  const { tasks, archivedTasks } = useTaskStore();
  useScreenTracking('stats_screen');

  const [funnel, setFunnel] = useState<FunnelSnapshot | null>(null);
  const [recentEvents, setRecentEvents] = useState<AnalyticsEvent[]>([]);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  const metrics = useMemo(() => {
    const now = new Date();
    const dayStart = startOfDay(now);
    const weekStart = dayStart - 6 * 24 * 60 * 60 * 1000;
    const completedTasks = tasks.filter((task) => task.isCompleted).length;

    return {
      totalTasks: tasks.length,
      activeTasks: tasks.length - completedTasks,
      completedTasks,
      archivedTasks: archivedTasks.length,
      completedToday: tasks.filter((task) => task.completedAt && task.completedAt >= dayStart).length,
      completedWeek: tasks.filter((task) => task.completedAt && task.completedAt >= weekStart).length,
      focusMinutes: tasks.reduce((total, task) => total + task.focusMinutes, 0),
    };
  }, [archivedTasks.length, tasks]);

  const completionRate =
    metrics.totalTasks === 0 ? 0 : Math.round((metrics.completedTasks / metrics.totalTasks) * 100);

  const loadAnalytics = useCallback(async () => {
    setAnalyticsLoading(true);
    try {
      const [snapshot, events] = await Promise.all([getFunnelSnapshot(24), getRecentAnalyticsEvents(20)]);
      setFunnel(snapshot);
      setRecentEvents(events);
    } finally {
      setAnalyticsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadAnalytics();
      return () => undefined;
    }, [loadAnalytics])
  );

  const locale = language === 'tr' ? 'tr-TR' : 'en-US';

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} testID="stats-screen">
      <View style={styles.pad}>
        <TopSectionNav theme={theme} />
        <HeaderUtilityBar isDark={isDark} onToggleTheme={toggleThemeMode} theme={theme} />
        <Text style={[styles.title, { color: theme.colors.text }]}>{t(language, 'statsTitle')}</Text>

        <ScrollView contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false}>
          <StatCard
            label={language === 'tr' ? 'Toplam Gorev' : 'Total Tasks'}
            value={String(metrics.totalTasks)}
            themeText={theme.colors.text}
            themeSub={theme.colors.textSecondary}
            borderColor={theme.colors.border}
            surfaceColor={theme.colors.surface}
          />
          <StatCard
            label={language === 'tr' ? 'Aktif Gorev' : 'Active Tasks'}
            value={String(metrics.activeTasks)}
            themeText={theme.colors.text}
            themeSub={theme.colors.textSecondary}
            borderColor={theme.colors.border}
            surfaceColor={theme.colors.surface}
          />
          <StatCard
            label={language === 'tr' ? 'Tamamlama Orani' : 'Completion Rate'}
            value={`${completionRate}%`}
            themeText={theme.colors.accent}
            themeSub={theme.colors.textSecondary}
            borderColor={theme.colors.border}
            surfaceColor={theme.colors.surface}
          />
          <StatCard
            label={language === 'tr' ? 'Arsivlenen' : 'Archived'}
            value={String(metrics.archivedTasks)}
            themeText={theme.colors.text}
            themeSub={theme.colors.textSecondary}
            borderColor={theme.colors.border}
            surfaceColor={theme.colors.surface}
          />
          <StatCard
            label={language === 'tr' ? 'Bugun Tamamlanan' : 'Completed Today'}
            value={String(metrics.completedToday)}
            themeText={theme.colors.success}
            themeSub={theme.colors.textSecondary}
            borderColor={theme.colors.border}
            surfaceColor={theme.colors.surface}
          />
          <StatCard
            label={language === 'tr' ? 'Son 7 Gun' : 'Last 7 Days'}
            value={String(metrics.completedWeek)}
            themeText={theme.colors.success}
            themeSub={theme.colors.textSecondary}
            borderColor={theme.colors.border}
            surfaceColor={theme.colors.surface}
          />
          <StatCard
            label={language === 'tr' ? 'Toplam Odak Dakikasi' : 'Total Focus Minutes'}
            value={String(metrics.focusMinutes)}
            themeText={theme.colors.warning}
            themeSub={theme.colors.textSecondary}
            borderColor={theme.colors.border}
            surfaceColor={theme.colors.surface}
          />

          <View style={[styles.analyticsCard, { borderColor: theme.colors.border, backgroundColor: theme.colors.surface }]}>
            <View style={styles.analyticsHeader}>
              <Text style={[styles.analyticsTitle, { color: theme.colors.text }]}>
                {language === 'tr' ? 'Analytics Funnel (24 saat)' : 'Analytics Funnel (24h)'}
              </Text>
              <View style={styles.analyticsActions}>
                <Pressable
                  onPress={() => void loadAnalytics()}
                  style={[styles.analyticsBtn, { borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceMuted }]}
                >
                  <Text style={[styles.analyticsBtnText, { color: theme.colors.textSecondary }]}>
                    {analyticsLoading ? (language === 'tr' ? 'Yukleniyor' : 'Loading') : language === 'tr' ? 'Yenile' : 'Refresh'}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={async () => {
                    await clearAnalyticsEvents();
                    await loadAnalytics();
                  }}
                  style={[styles.analyticsBtn, { borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceMuted }]}
                >
                  <Text style={[styles.analyticsBtnText, { color: theme.colors.danger }]}>
                    {language === 'tr' ? 'Temizle' : 'Clear'}
                  </Text>
                </Pressable>
              </View>
            </View>

            <View style={styles.funnelGrid}>
              <FunnelItem
                label={language === 'tr' ? 'Ekran' : 'Screens'}
                value={String(funnel?.screensVisited ?? 0)}
                color={theme.colors.accent}
              />
              <FunnelItem
                label={language === 'tr' ? 'Olusan Gorev' : 'Tasks Created'}
                value={String(funnel?.taskCreated ?? 0)}
                color={theme.colors.success}
              />
              <FunnelItem
                label={language === 'tr' ? 'Biten Gorev' : 'Tasks Completed'}
                value={String(funnel?.taskCompleted ?? 0)}
                color={theme.colors.success}
              />
              <FunnelItem
                label={language === 'tr' ? 'Pomodoro Baslatma' : 'Pomodoro Starts'}
                value={String(funnel?.pomodoroStarted ?? 0)}
                color={theme.colors.warning}
              />
              <FunnelItem
                label={language === 'tr' ? 'Pomodoro Log' : 'Pomodoro Logged'}
                value={String(funnel?.pomodoroSessionLogged ?? 0)}
                color={theme.colors.warning}
              />
            </View>

            <Text style={[styles.eventsTitle, { color: theme.colors.text }]}>
              {language === 'tr' ? 'Son Eventler' : 'Recent Events'}
            </Text>
            <View style={styles.eventsList}>
              {recentEvents.length === 0 ? (
                <Text style={[styles.emptyEvents, { color: theme.colors.textSecondary }]}>
                  {language === 'tr' ? 'Event bulunamadi.' : 'No events found.'}
                </Text>
              ) : (
                recentEvents.map((event, index) => (
                  <View key={`${event.timestamp}-${event.name}-${index}`} style={[styles.eventRow, { borderColor: theme.colors.border }]}>
                    <Text style={[styles.eventName, { color: theme.colors.text }]} numberOfLines={1}>
                      {formatEventLine(event)}
                    </Text>
                    <Text style={[styles.eventTime, { color: theme.colors.textSecondary }]}>
                      {new Date(event.timestamp).toLocaleTimeString(locale, {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </Text>
                  </View>
                ))
              )}
            </View>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

function StatCard({
  label,
  value,
  themeText,
  themeSub,
  borderColor,
  surfaceColor,
}: {
  label: string;
  value: string;
  themeText: string;
  themeSub: string;
  borderColor: string;
  surfaceColor: string;
}) {
  return (
    <View style={[styles.card, { borderColor, backgroundColor: surfaceColor }]}>
      <Text style={[styles.cardLabel, { color: themeSub }]}>{label}</Text>
      <Text style={[styles.cardValue, { color: themeText }]}>{value}</Text>
    </View>
  );
}

function FunnelItem({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View style={styles.funnelItem}>
      <Text style={[styles.funnelLabel, { color }]}>{label}</Text>
      <Text style={[styles.funnelValue, { color }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  pad: { flex: 1, paddingHorizontal: 14, paddingTop: 8 },
  title: { fontSize: 24, fontWeight: '800', marginTop: 12, marginBottom: 12 },
  grid: { gap: 10, paddingBottom: 24 },
  card: { borderRadius: 8, borderWidth: 1, padding: 14 },
  cardLabel: { fontWeight: '700', fontSize: 12 },
  cardValue: { fontSize: 24, fontWeight: '800', marginTop: 4 },
  analyticsCard: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  analyticsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  analyticsTitle: {
    fontSize: 14,
    fontWeight: '800',
    flex: 1,
  },
  analyticsActions: {
    flexDirection: 'row',
    gap: 6,
  },
  analyticsBtn: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  analyticsBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
  funnelGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  funnelItem: {
    minWidth: '30%',
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 8,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  funnelLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
  funnelValue: {
    fontSize: 18,
    fontWeight: '800',
    marginTop: 2,
  },
  eventsTitle: {
    fontSize: 13,
    fontWeight: '800',
    marginTop: 2,
  },
  eventsList: {
    gap: 6,
  },
  eventRow: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 7,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  eventName: {
    flex: 1,
    fontSize: 11,
    fontWeight: '700',
  },
  eventTime: {
    fontSize: 10,
    fontWeight: '600',
  },
  emptyEvents: {
    fontSize: 12,
    fontWeight: '600',
  },
});
