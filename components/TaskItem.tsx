import { MaterialCommunityIcons } from '@expo/vector-icons';
import { t } from '@/constants/i18n';
import { CATEGORY_META, getCategoryLabel, getPriorityLabel, PRIORITY_META } from '@/constants/taskMeta';
import { useSettingsStore } from '@/store/useSettingsStore';
import { RiskLevel } from '@/utils/aiPlanning';
import React from 'react';
import { Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, { FadeInLeft, FadeOutRight, Layout } from 'react-native-reanimated';
import { ITask } from '../types/task';

interface Props {
  item: ITask;
  isDark: boolean;
  isDragging?: boolean;
  isFocusTarget?: boolean;
  selectionMode?: boolean;
  selected?: boolean;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onArchive: (id: string) => void;
  onEdit: (task: ITask) => void;
  onLongPress: () => void;
  onStartFocus: (task: ITask) => void;
  onTogglePin: (id: string) => void;
  onSelectToggle?: (id: string) => void;
  risk?: { score: number; level: RiskLevel };
}

export const TaskItem = React.memo(
  ({
    item,
    isDark,
    isDragging = false,
    isFocusTarget = false,
    selectionMode = false,
    selected = false,
    onToggle,
    onDelete,
    onArchive,
    onEdit,
    onLongPress,
    onStartFocus,
    onTogglePin,
    onSelectToggle,
    risk,
  }: Props) => {
    const { language } = useSettingsStore();
    const categoryColor = CATEGORY_META[item.category].color;
    const completedSubtasks = item.subtasks.filter((subtask) => subtask.isCompleted).length;

    const theme = {
      card: isDark ? '#111a2b' : '#ffffff',
      text: isDark ? '#e5edf9' : '#0f172a',
      sub: isDark ? '#9aa9c2' : '#51627c',
      panel: isDark ? '#152037' : '#f8fafc',
      border: isDark ? '#22314f' : '#dbe4f0',
      accent: isDark ? '#38bdf8' : '#0284c7',
      danger: isDark ? '#ef4444' : '#dc2626',
      success: isDark ? '#22c55e' : '#16a34a',
    };

    const reminderText = item.reminderAt
      ? new Date(item.reminderAt).toLocaleString(language === 'tr' ? 'tr-TR' : 'en-US')
      : null;
    const dueText = item.dueAt
      ? new Date(item.dueAt).toLocaleString(language === 'tr' ? 'tr-TR' : 'en-US', {
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
        })
      : null;

    const riskText =
      risk?.level === 'critical'
        ? t(language, 'riskCritical')
        : risk?.level === 'high'
          ? t(language, 'riskHigh')
          : risk?.level === 'medium'
            ? t(language, 'riskMedium')
            : t(language, 'riskLow');
    const taskA11yLabel =
      language === 'tr'
        ? `${item.title}. Durum: ${item.isCompleted ? 'tamamlandi' : 'aktif'}`
        : `${item.title}. Status: ${item.isCompleted ? 'completed' : 'active'}`;

    return (
      <Animated.View
        entering={FadeInLeft}
        exiting={FadeOutRight}
        layout={Layout.springify()}
        style={[
          styles.card,
          {
            backgroundColor: theme.card,
            borderColor: selected ? theme.accent : isFocusTarget ? theme.accent : theme.border,
          },
          item.isCompleted && { opacity: 0.65 },
          isDragging && styles.cardDragging,
        ]}
      >
        <TouchableOpacity
          style={styles.content}
          onPress={() => {
            if (selectionMode) {
              onSelectToggle?.(item.id);
              return;
            }
            onToggle(item.id);
          }}
          onLongPress={() => {
            if (selectionMode) {
              onSelectToggle?.(item.id);
              return;
            }
            onLongPress();
          }}
          delayLongPress={170}
          activeOpacity={0.82}
          testID={`task-item-toggle-${item.id}`}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: item.isCompleted }}
          accessibilityLabel={taskA11yLabel}
          accessibilityHint={
            language === 'tr'
              ? 'Gorev durumunu tamamlandi veya aktif olarak degistirir'
              : 'Toggles task state between completed and active'
          }
        >
          <View
            style={[
              styles.checkCircle,
              { borderColor: categoryColor, backgroundColor: item.isCompleted ? categoryColor : 'transparent' },
            ]}
          >
            {item.isCompleted ? <MaterialCommunityIcons name="check" size={12} color="#ffffff" /> : null}
          </View>

          <View style={styles.body}>
            <Text style={[styles.text, { color: theme.text }, item.isCompleted && styles.completedText]}>
              {item.title}
            </Text>
            {item.isPinned ? (
              <View style={styles.pinRow}>
                <MaterialCommunityIcons name="pin" size={12} color={theme.accent} />
                <Text style={[styles.pinText, { color: theme.accent }]}>
                  {language === 'tr' ? 'Sabit' : 'Pinned'}
                </Text>
              </View>
            ) : null}

            <View style={styles.metaRow}>
              <View style={[styles.metaBadge, { backgroundColor: `${categoryColor}22`, borderColor: `${categoryColor}44` }]}>
                <MaterialCommunityIcons
                  name={CATEGORY_META[item.category].icon as any}
                  size={12}
                  color={categoryColor}
                />
                <Text style={[styles.metaText, { color: categoryColor }]}>
                  {getCategoryLabel(language, item.category)}
                </Text>
              </View>
              <View style={[styles.metaBadge, { borderColor: PRIORITY_META[item.priority].color }]}>
                <Text style={[styles.metaText, { color: PRIORITY_META[item.priority].color }]}>
                  {getPriorityLabel(language, item.priority)}
                </Text>
              </View>
            </View>

            <View style={styles.infoRow}>
              <Text style={[styles.infoText, { color: theme.sub }]}>
                {t(language, 'subtasks')}: {completedSubtasks}/{item.subtasks.length}
              </Text>
              <Text style={[styles.infoText, { color: theme.sub }]}>
                {t(language, 'focusLogged')}: {item.focusMinutes}
              </Text>
              <Text style={[styles.infoText, { color: theme.sub }]}>
                {t(language, 'estimatedMinutes')}: {item.estimatedMinutes}
              </Text>
            </View>

            {reminderText ? (
              <Text style={[styles.infoText, { color: theme.sub }]}>
                {t(language, 'reminder')}: {reminderText}
              </Text>
            ) : null}

            <View style={styles.infoRow}>
              {dueText ? (
                <Text style={[styles.infoText, { color: theme.sub }]}>
                  {t(language, 'dueDate')}: {dueText}
                </Text>
              ) : null}
              {risk ? (
                <View
                  style={[
                    styles.riskBadge,
                    {
                      backgroundColor:
                        risk.level === 'critical'
                          ? '#fee2e2'
                          : risk.level === 'high'
                            ? '#ffedd5'
                            : risk.level === 'medium'
                              ? '#fef3c7'
                              : '#dcfce7',
                      borderColor:
                        risk.level === 'critical'
                          ? '#dc2626'
                          : risk.level === 'high'
                            ? '#ea580c'
                            : risk.level === 'medium'
                              ? '#d97706'
                              : '#16a34a',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.riskText,
                      {
                        color:
                          risk.level === 'critical'
                            ? '#b91c1c'
                            : risk.level === 'high'
                              ? '#c2410c'
                              : risk.level === 'medium'
                                ? '#b45309'
                                : '#166534',
                      },
                    ]}
                  >
                    {t(language, 'riskScore')}: {risk.score} ({riskText})
                  </Text>
                </View>
              ) : null}
            </View>

            {risk ? (
              <View style={[styles.riskHeatTrack, { backgroundColor: isDark ? '#22314f' : '#e2e8f0' }]}>
                <View
                  style={[
                    styles.riskHeatFill,
                    {
                      width: `${risk.score}%`,
                      backgroundColor:
                        risk.level === 'critical'
                          ? '#dc2626'
                          : risk.level === 'high'
                            ? '#f97316'
                            : risk.level === 'medium'
                              ? '#eab308'
                              : '#22c55e',
                    },
                  ]}
                />
              </View>
            ) : null}

            {item.source === 'meeting' ? (
              <Text style={[styles.infoText, { color: theme.sub }]}>{t(language, 'meetingSource')}</Text>
            ) : null}
            {item.notes ? (
              <Text style={[styles.infoText, { color: theme.sub }]} numberOfLines={2}>
                {t(language, 'notes')}: {item.notes}
              </Text>
            ) : null}
          </View>
        </TouchableOpacity>

        <View style={styles.actionsCol}>
          <Pressable
            onPress={() => onTogglePin(item.id)}
            style={({ pressed }) => [
              styles.actionBtn,
              { backgroundColor: theme.panel },
              pressed && styles.actionBtnPressed,
            ]}
            testID={`task-item-pin-${item.id}`}
            accessibilityRole="button"
            accessibilityLabel={language === 'tr' ? `${item.title} gorevini sabitle` : `Pin task ${item.title}`}
            hitSlop={8}
          >
            <MaterialCommunityIcons name={item.isPinned ? 'pin' : 'pin-outline'} size={15} color={theme.sub} />
          </Pressable>
          <Pressable
            onPress={() => onStartFocus(item)}
            style={({ pressed }) => [
              styles.actionBtn,
              { backgroundColor: isFocusTarget ? theme.accent : theme.panel },
              pressed && styles.actionBtnPressed,
            ]}
            testID={`task-item-focus-${item.id}`}
            accessibilityRole="button"
            accessibilityLabel={
              language === 'tr' ? `${item.title} gorevi icin odak sec` : `Set focus task to ${item.title}`
            }
            accessibilityState={{ selected: isFocusTarget }}
            hitSlop={8}
          >
            <MaterialCommunityIcons name="target" size={15} color={isFocusTarget ? '#ffffff' : theme.success} />
          </Pressable>
          <Pressable
            onPress={() => onEdit(item)}
            style={({ pressed }) => [
              styles.actionBtn,
              { backgroundColor: theme.panel },
              pressed && styles.actionBtnPressed,
            ]}
            testID={`task-item-edit-${item.id}`}
            accessibilityRole="button"
            accessibilityLabel={language === 'tr' ? `${item.title} gorevini duzenle` : `Edit task ${item.title}`}
            hitSlop={8}
          >
            <MaterialCommunityIcons name="pencil-outline" size={15} color={theme.sub} />
          </Pressable>
          <Pressable
            onPress={() => onArchive(item.id)}
            style={({ pressed }) => [
              styles.actionBtn,
              { backgroundColor: theme.panel },
              pressed && styles.actionBtnPressed,
            ]}
            testID={`task-item-archive-${item.id}`}
            accessibilityRole="button"
            accessibilityLabel={language === 'tr' ? `${item.title} gorevini arsivle` : `Archive task ${item.title}`}
            hitSlop={8}
          >
            <MaterialCommunityIcons name="archive-outline" size={15} color={theme.sub} />
          </Pressable>
          <Pressable
            onPress={() => onDelete(item.id)}
            style={({ pressed }) => [
              styles.actionBtn,
              { backgroundColor: theme.panel },
              pressed && styles.actionBtnPressed,
            ]}
            testID={`task-item-delete-${item.id}`}
            accessibilityRole="button"
            accessibilityLabel={language === 'tr' ? `${item.title} gorevini sil` : `Delete task ${item.title}`}
            hitSlop={8}
          >
            <MaterialCommunityIcons name="trash-can-outline" size={15} color={theme.danger} />
          </Pressable>
          <View style={[styles.dragHandle, { backgroundColor: theme.panel }]}>
            <MaterialCommunityIcons name="drag-vertical" size={14} color={theme.sub} />
          </View>
        </View>
      </Animated.View>
    );
  }
);

TaskItem.displayName = 'TaskItem';

const styles = StyleSheet.create({
  card: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    marginBottom: 10,
    alignItems: 'center',
  },
  cardDragging: {
    transform: [{ scale: 1.01 }],
  },
  content: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  checkCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    marginTop: 2,
    marginRight: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  body: {
    flex: 1,
  },
  text: {
    fontSize: 15,
    fontWeight: '700',
  },
  pinRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  pinText: { fontSize: 10, fontWeight: '800' },
  completedText: {
    textDecorationLine: 'line-through',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
    gap: 6,
  },
  metaBadge: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 10,
    fontWeight: '700',
  },
  infoRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
    flexWrap: 'wrap',
  },
  infoText: {
    fontSize: 11,
    fontWeight: '600',
  },
  riskBadge: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  riskText: {
    fontSize: 10,
    fontWeight: '700',
  },
  riskHeatTrack: {
    width: '100%',
    height: 5,
    borderRadius: 999,
    marginTop: 6,
    overflow: 'hidden',
  },
  riskHeatFill: {
    height: '100%',
    borderRadius: 999,
  },
  actionsCol: {
    marginLeft: 8,
    gap: 6,
  },
  actionBtn: {
    width: 36,
    height: 36,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionBtnPressed: {
    transform: [{ scale: 0.96 }],
    opacity: 0.9,
  },
  dragHandle: {
    width: 32,
    height: 24,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
