import { AppTheme } from '@/constants/appTheme';
import { t } from '@/constants/i18n';
import {
  CATEGORY_META,
  CATEGORY_ORDER,
  getCategoryLabel,
  getPriorityLabel,
  PRIORITY_META,
  PRIORITY_ORDER,
} from '@/constants/taskMeta';
import { useSettingsStore } from '@/store/useSettingsStore';
import React, { useMemo } from 'react';
import { DimensionValue, StyleSheet, Text, View } from 'react-native';
import { ITask } from '../types/task';

export const TaskStats = ({
  tasks = [],
  theme,
}: {
  tasks: ITask[];
  theme: AppTheme;
}) => {
  const { language } = useSettingsStore();
  const total = tasks.length;
  const completed = tasks.filter((task) => task.isCompleted).length;
  const totalFocusMinutes = tasks.reduce((sum, task) => sum + task.focusMinutes, 0);
  const completionRate = total === 0 ? 0 : Math.round((completed / total) * 100);

  const categoryCounts = useMemo(
    () =>
      CATEGORY_ORDER.map((category) => ({
        category,
        count: tasks.filter((task) => task.category === category).length,
      })),
    [tasks]
  );

  const priorityCounts = useMemo(
    () =>
      PRIORITY_ORDER.map((priority) => ({
        priority,
        count: tasks.filter((task) => task.priority === priority).length,
      })),
    [tasks]
  );

  const getBarWidth = (count: number): DimensionValue => (total === 0 ? '0%' : `${(count / total) * 100}%`);

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
      <View style={styles.topRow}>
        <Text style={[styles.title, { color: theme.colors.text }]}>{t(language, 'productivity')}</Text>
        <Text style={[styles.summary, { color: theme.colors.textSecondary }]}>
          {completionRate}% {t(language, 'completed')}
        </Text>
      </View>

      <View style={styles.kpiRow}>
        <Kpi
          label={t(language, 'taskList')}
          value={`${total}`}
          color={theme.colors.text}
          subColor={theme.colors.textSecondary}
          borderColor={theme.colors.border}
        />
        <Kpi
          label={t(language, 'completed')}
          value={`${completed}`}
          color={theme.colors.success}
          subColor={theme.colors.textSecondary}
          borderColor={theme.colors.border}
        />
        <Kpi
          label={t(language, 'totalFocus')}
          value={`${totalFocusMinutes}`}
          color={theme.colors.accent}
          subColor={theme.colors.textSecondary}
          borderColor={theme.colors.border}
        />
      </View>

      {total === 0 ? (
        <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>{t(language, 'noData')}</Text>
      ) : (
        <>
          <View style={styles.chartArea}>
            {categoryCounts.map(({ category, count }) => (
              <View key={category} style={styles.statRow}>
                <View style={styles.labelRow}>
                  <Text style={[styles.catName, { color: theme.colors.text }]}>
                    {getCategoryLabel(language, category)}
                  </Text>
                  <Text style={[styles.catValue, { color: theme.colors.textSecondary }]}>{count}</Text>
                </View>
                <View style={[styles.barBg, { backgroundColor: theme.colors.track }]}>
                  <View
                    style={[
                      styles.barFill,
                      { width: getBarWidth(count), backgroundColor: CATEGORY_META[category].color },
                    ]}
                  />
                </View>
              </View>
            ))}
          </View>

          <View style={styles.priorityRow}>
            {priorityCounts.map(({ priority, count }) => (
              <View key={priority} style={[styles.priorityCard, { borderColor: PRIORITY_META[priority].color }]}>
                <Text style={[styles.priorityLabel, { color: PRIORITY_META[priority].color }]}>
                  {getPriorityLabel(language, priority)}
                </Text>
                <Text style={[styles.priorityCount, { color: theme.colors.text }]}>{count}</Text>
              </View>
            ))}
          </View>
        </>
      )}
    </View>
  );
};

function Kpi({
  label,
  value,
  color,
  subColor,
  borderColor,
}: {
  label: string;
  value: string;
  color: string;
  subColor: string;
  borderColor: string;
}) {
  return (
    <View style={[styles.kpiCard, { borderColor }]}>
      <Text style={[styles.kpiLabel, { color: subColor }]} numberOfLines={1}>
        {label}
      </Text>
      <Text style={[styles.kpiValue, { color }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 14,
    borderRadius: 8,
    marginBottom: 14,
    borderWidth: 1,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: 10,
  },
  title: { fontSize: 15, fontWeight: '800' },
  summary: { fontSize: 12, fontWeight: '700' },
  kpiRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
    marginBottom: 12,
  },
  kpiCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    padding: 8,
  },
  kpiLabel: {
    fontSize: 10,
    fontWeight: '700',
  },
  kpiValue: {
    fontSize: 18,
    fontWeight: '800',
    marginTop: 2,
  },
  emptyText: {
    textAlign: 'center',
    paddingVertical: 12,
    fontWeight: '600',
  },
  chartArea: {},
  statRow: { marginBottom: 10 },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 },
  catName: { fontSize: 12, fontWeight: '700' },
  catValue: { fontSize: 12, fontWeight: '700' },
  barBg: { height: 7, borderRadius: 999, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 999 },
  priorityRow: { flexDirection: 'row', gap: 8, marginTop: 2 },
  priorityCard: { flex: 1, borderWidth: 1, borderRadius: 8, padding: 8, alignItems: 'center' },
  priorityLabel: { fontSize: 10, fontWeight: '800' },
  priorityCount: { fontSize: 16, fontWeight: '800', marginTop: 2 },
});
