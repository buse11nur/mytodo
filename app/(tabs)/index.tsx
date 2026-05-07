import { MaterialCommunityIcons } from '@expo/vector-icons';
import { FilterPill } from '@/components/tasks/FilterPill';
import { FilterSection } from '@/components/tasks/FilterSection';
import { HeaderUtilityBar } from '@/components/HeaderUtilityBar';
import { PomodoroTimer } from '@/components/PomodoroTimer';
import { TaskItem } from '@/components/TaskItem';
import { TaskStats } from '@/components/TaskStats';
import { TopSectionNav } from '@/components/TopSectionNav';
import { t } from '@/constants/i18n';
import { CATEGORY_ORDER, getCategoryLabel, getPriorityLabel, PRIORITY_ORDER } from '@/constants/taskMeta';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useScreenTracking } from '@/hooks/use-screen-tracking';
import { applyTaskFilters, applyTaskSorting, FilterType, SortType } from '@/store/taskSelectors';
import { useSettingsStore } from '@/store/useSettingsStore';
import { useTaskStore } from '@/store/useTaskStore';
import { CategoryType, PriorityType, TaskRecurrence } from '@/types/task';
import { trackEvent } from '@/utils/analytics';
import {
  buildAutoSchedule,
  getTaskRisk,
  MeetingTaskDraft,
  parseMeetingNotesToTasks,
  RiskLevel,
} from '@/utils/aiPlanning';
import { isDateInputValid, parseDateInput, toDateInput, toScheduleText } from '@/utils/taskDateInput';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import DraggableFlatList, { RenderItemParams, ScaleDecorator } from 'react-native-draggable-flatlist';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';

const SORT_OPTIONS: SortType[] = ['manual', 'newest', 'oldest', 'az', 'priority'];
const RECURRENCE_OPTIONS: TaskRecurrence[] = ['none', 'daily', 'weekly', 'monthly'];

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

const riskLabelByLevel = (language: 'tr' | 'en', level: RiskLevel) => {
  if (level === 'critical') return t(language, 'riskCritical');
  if (level === 'high') return t(language, 'riskHigh');
  if (level === 'medium') return t(language, 'riskMedium');
  return t(language, 'riskLow');
};

export default function HomeScreen() {
  const { language } = useSettingsStore();
  const { isDark, theme, toggleThemeMode } = useAppTheme();
  useScreenTracking('tasks_screen');
  const { width } = useWindowDimensions();
  const isWideWebLayout = Platform.OS === 'web' && width >= 1280;
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<FilterType>('all');
  const [sort, setSort] = useState<SortType>('manual');
  const [categoryFilter, setCategoryFilter] = useState<'all' | CategoryType>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | PriorityType>('all');
  const [inputValue, setInputValue] = useState('');
  const [newTaskCategory, setNewTaskCategory] = useState<CategoryType>('work');
  const [newTaskPriority, setNewTaskPriority] = useState<PriorityType>('medium');
  const [newTaskEstimate, setNewTaskEstimate] = useState('30');
  const [newTaskDueInput, setNewTaskDueInput] = useState('');
  const [newTaskReminderInput, setNewTaskReminderInput] = useState('');
  const [newTaskNotes, setNewTaskNotes] = useState('');
  const [newTaskRecurrence, setNewTaskRecurrence] = useState<TaskRecurrence>('none');
  const [newTaskPinned, setNewTaskPinned] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState<CategoryType>('work');
  const [editPriority, setEditPriority] = useState<PriorityType>('medium');
  const [editEstimate, setEditEstimate] = useState('30');
  const [editDueInput, setEditDueInput] = useState('');
  const [editReminderInput, setEditReminderInput] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editRecurrence, setEditRecurrence] = useState<TaskRecurrence>('none');
  const [editPinned, setEditPinned] = useState(false);
  const [editSubtaskInput, setEditSubtaskInput] = useState('');
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Record<string, true>>({});
  const [undoState, setUndoState] = useState<
    | null
    | { kind: 'delete'; task: any }
    | { kind: 'archive'; task: any }
    | { kind: 'clearCompleted'; tasks: any[] }
  >(null);
  const [focusTaskId, setFocusTaskId] = useState<string | null>(null);
  const [scheduleAnchor, setScheduleAnchor] = useState(() => Date.now());
  const [meetingModalVisible, setMeetingModalVisible] = useState(false);
  const [meetingNotes, setMeetingNotes] = useState('');
  const [meetingDrafts, setMeetingDrafts] = useState<MeetingTaskDraft[]>([]);
  const [editSnapshot, setEditSnapshot] = useState<{
    title: string;
    category: CategoryType;
    priority: PriorityType;
    estimate: number;
    dueAt: number | null;
    reminderAt: number | null;
    notes: string;
    isPinned: boolean;
    recurrence: TaskRecurrence;
  } | null>(null);

  const {
    tasks,
    addTask,
    insertTask,
    insertTasks,
    toggleTask,
    deleteTask,
    archiveTask,
    clearCompleted,
    updateTask,
    reorderTasks,
    addFocusMinutes,
    addSubtask,
    toggleSubtask,
    removeSubtask,
    togglePinTask,
  } = useTaskStore();

  const filteredTasks = useMemo(() => {
    const first = applyTaskFilters(tasks, statusFilter, searchQuery, categoryFilter);
    const second = priorityFilter === 'all' ? first : first.filter((task) => task.priority === priorityFilter);
    return applyTaskSorting(second, sort);
  }, [tasks, statusFilter, searchQuery, categoryFilter, priorityFilter, sort]);

  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((task) => task.isCompleted).length;
    return { total, pending: total - completed, completed };
  }, [tasks]);

  const focusTask = useMemo(
    () => tasks.find((task) => task.id === focusTaskId && !task.isCompleted) ?? null,
    [focusTaskId, tasks]
  );

  useEffect(() => {
    if (!focusTaskId) return;
    const taskExists = tasks.some((task) => task.id === focusTaskId && !task.isCompleted);
    if (!taskExists) setFocusTaskId(null);
  }, [focusTaskId, tasks]);

  useEffect(() => {
    if (!undoState) return;
    const timeout = setTimeout(() => setUndoState(null), 6000);
    return () => clearTimeout(timeout);
  }, [undoState]);

  const selectedCount = useMemo(() => Object.keys(selectedIds).length, [selectedIds]);
  const selectedTasks = useMemo(() => tasks.filter((task) => Boolean(selectedIds[task.id])), [selectedIds, tasks]);

  const toggleSelected = (taskId: string) => {
    setSelectedIds((prev) => {
      if (prev[taskId]) {
        const { [taskId]: _removed, ...rest } = prev;
        return rest;
      }
      return { ...prev, [taskId]: true };
    });
  };

  const exitSelectionMode = () => {
    setSelectionMode(false);
    setSelectedIds({});
  };

  const handleBulkArchive = () => {
    if (selectedTasks.length === 0) return;
    selectedTasks.forEach((task) => {
      archiveTask(task.id);
    });
    trackEvent('bulk_archive', { count: selectedTasks.length } as any);
    exitSelectionMode();
  };

  const handleBulkDelete = () => {
    if (selectedTasks.length === 0) return;
    selectedTasks.forEach((task) => {
      deleteTask(task.id);
    });
    trackEvent('bulk_delete', { count: selectedTasks.length } as any);
    exitSelectionMode();
  };

  const handleBulkComplete = () => {
    if (selectedTasks.length === 0) return;
    selectedTasks.forEach((task) => {
      if (!task.isCompleted) toggleTask(task.id);
    });
    trackEvent('bulk_complete', { count: selectedTasks.length } as any);
    exitSelectionMode();
  };

  const handleDeleteWithUndo = (id: string) => {
    const task = tasks.find((current) => current.id === id);
    if (task) setUndoState({ kind: 'delete', task });
    deleteTask(id);
  };

  const handleArchiveWithUndo = (id: string) => {
    const task = tasks.find((current) => current.id === id);
    if (task) setUndoState({ kind: 'archive', task });
    archiveTask(id);
  };

  const handleClearCompletedWithUndo = () => {
    const removed = tasks.filter((task) => task.isCompleted);
    if (removed.length === 0) return;
    setUndoState({ kind: 'clearCompleted', tasks: removed });
    clearCompleted();
  };

  const handleUndo = () => {
    const snapshot = undoState;
    if (!snapshot) return;
    if (snapshot.kind === 'delete') {
      insertTask(snapshot.task);
    } else if (snapshot.kind === 'archive') {
      // restoreArchivedTask handles moving it back from archive list
      // but if user deleted archive entry quickly, fall back to reinserting to tasks.
      const archivedStillExists = useTaskStore.getState().archivedTasks.some((t) => t.id === snapshot.task.id);
      if (archivedStillExists) {
        useTaskStore.getState().restoreArchivedTask(snapshot.task.id);
      } else {
        insertTask(snapshot.task);
      }
    } else if (snapshot.kind === 'clearCompleted') {
      insertTasks(snapshot.tasks);
    }
    trackEvent('undo_action', { kind: snapshot.kind } as any);
    setUndoState(null);
  };

  const suggestedTask = useMemo(() => {
    const activeTasks = tasks.filter((task) => !task.isCompleted);
    if (activeTasks.length === 0) return null;
    const ranked = [...activeTasks].sort((a, b) => getTaskRisk(b).score - getTaskRisk(a).score);
    return ranked[0] ?? null;
  }, [tasks]);

  const canReorder =
    sort === 'manual' &&
    statusFilter === 'all' &&
    categoryFilter === 'all' &&
    priorityFilter === 'all' &&
    !searchQuery.trim();

  const riskByTaskId = useMemo(() => {
    const map = new Map<string, ReturnType<typeof getTaskRisk>>();
    tasks.forEach((task) => {
      map.set(task.id, getTaskRisk(task));
    });
    return map;
  }, [tasks]);

  const topRiskTasks = useMemo(
    () =>
      tasks
        .filter((task) => !task.isCompleted)
        .map((task) => ({ task, risk: riskByTaskId.get(task.id)! }))
        .sort((a, b) => b.risk.score - a.risk.score)
        .slice(0, 5),
    [tasks, riskByTaskId]
  );

  const autoSchedule = useMemo(() => buildAutoSchedule(tasks, new Date(scheduleAnchor)), [tasks, scheduleAnchor]);

  const handleAddTask = () => {
    const title = inputValue.trim();
    if (!title) return;
    if (!isDateInputValid(newTaskDueInput) || !isDateInputValid(newTaskReminderInput)) return;
    const estimatedMinutes = clamp(Number(newTaskEstimate) || 30, 5, 480);
    const dueAt = parseDateInput(newTaskDueInput);
    const reminderAt = parseDateInput(newTaskReminderInput);

    addTask(title, newTaskCategory, newTaskPriority, {
      estimatedMinutes,
      dueAt,
      reminderAt,
      source: 'manual',
      notes: newTaskNotes.trim(),
      isPinned: newTaskPinned,
      recurrence: newTaskRecurrence,
    });
    setInputValue('');
    setNewTaskEstimate('30');
    setNewTaskDueInput('');
    setNewTaskReminderInput('');
    setNewTaskNotes('');
    setNewTaskPinned(false);
    setNewTaskRecurrence('none');
    Keyboard.dismiss();
  };

  const clearCompletedDisabled = stats.completed === 0;
  const isNewDueInputValid = isDateInputValid(newTaskDueInput);
  const isNewReminderInputValid = isDateInputValid(newTaskReminderInput);
  const isEditDueInputValid = isDateInputValid(editDueInput);
  const isEditReminderInputValid = isDateInputValid(editReminderInput);
  const canSubmitNewTaskDates = isNewDueInputValid && isNewReminderInputValid;
  const canSaveEditTaskDates = isEditDueInputValid && isEditReminderInputValid;

  const handleExtractFromMeeting = () => {
    const drafts = parseMeetingNotesToTasks(meetingNotes, new Date());
    setMeetingDrafts(drafts);
    trackEvent('meeting_tasks_extracted', { extractedCount: drafts.length });
  };

  const handleAddMeetingDrafts = () => {
    if (meetingDrafts.length === 0) return;
    trackEvent('meeting_tasks_added', { taskCount: meetingDrafts.length });
    meetingDrafts.forEach((draft) => {
      addTask(draft.title, draft.category, draft.priority, {
        estimatedMinutes: draft.estimatedMinutes,
        dueAt: draft.dueAt,
        reminderAt: draft.dueAt,
        source: 'meeting',
      });
    });
    setMeetingDrafts([]);
    setMeetingNotes('');
    dismissMeetingModal();
  };

  const hasEditUnsavedChanges = useMemo(() => {
    if (!editingTaskId || !editSnapshot) return false;
    const currentEstimate = clamp(Number(editEstimate) || 30, 5, 480);
    const currentDueAt = parseDateInput(editDueInput);
    const currentReminderAt = parseDateInput(editReminderInput);

    return (
      editTitle.trim() !== editSnapshot.title ||
      editCategory !== editSnapshot.category ||
      editPriority !== editSnapshot.priority ||
      currentEstimate !== editSnapshot.estimate ||
      currentDueAt !== editSnapshot.dueAt ||
      currentReminderAt !== editSnapshot.reminderAt ||
      editNotes.trim() !== editSnapshot.notes ||
      editPinned !== editSnapshot.isPinned ||
      editRecurrence !== editSnapshot.recurrence
    );
  }, [
    editCategory,
    editDueInput,
    editEstimate,
    editNotes,
    editPinned,
    editPriority,
    editRecurrence,
    editReminderInput,
    editSnapshot,
    editTitle,
    editingTaskId,
  ]);

  const hasMeetingUnsavedChanges = useMemo(
    () => meetingNotes.trim().length > 0 || meetingDrafts.length > 0,
    [meetingDrafts.length, meetingNotes]
  );

  const dismissEditModal = () => {
    setEditingTaskId(null);
    setEditSnapshot(null);
    setEditSubtaskInput('');
  };

  const requestCloseEditModal = () => {
    if (!hasEditUnsavedChanges) {
      dismissEditModal();
      return;
    }

    Alert.alert(t(language, 'unsavedChangesTitle'), t(language, 'unsavedChangesMessage'), [
      { text: t(language, 'keepEditing'), style: 'cancel' },
      {
        text: t(language, 'discard'),
        style: 'destructive',
        onPress: dismissEditModal,
      },
    ]);
  };

  const dismissMeetingModal = () => {
    setMeetingModalVisible(false);
    setMeetingNotes('');
    setMeetingDrafts([]);
  };

  const requestCloseMeetingModal = () => {
    if (!hasMeetingUnsavedChanges) {
      dismissMeetingModal();
      return;
    }

    Alert.alert(t(language, 'unsavedChangesTitle'), t(language, 'unsavedChangesMessage'), [
      { text: t(language, 'keepEditing'), style: 'cancel' },
      {
        text: t(language, 'discard'),
        style: 'destructive',
        onPress: dismissMeetingModal,
      },
    ]);
  };

  const renderInsightsPanel = () => (
    <>
      <View style={[styles.featureCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
        <View style={styles.featureHeader}>
          <View style={styles.featureHeaderLeft}>
            <MaterialCommunityIcons name="calendar-clock-outline" size={16} color={theme.colors.accent} />
            <Text style={[styles.featureTitle, { color: theme.colors.text }]}>{t(language, 'aiAutoSchedule')}</Text>
          </View>
          <Pressable
            style={({ pressed }) => [
              styles.smallActionBtn,
              { borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceMuted },
              pressed && styles.pressableMicro,
            ]}
            onPress={() => setScheduleAnchor(Date.now())}
          >
            <Text style={[styles.smallActionText, { color: theme.colors.textSecondary }]}>{t(language, 'refreshPlan')}</Text>
          </Pressable>
        </View>
        <Text style={[styles.featureSub, { color: theme.colors.textSecondary }]}>{t(language, 'todayPlan')}</Text>
        {autoSchedule.length === 0 ? (
          <Text style={[styles.helperText, { color: theme.colors.textSecondary }]}>{t(language, 'noPlan')}</Text>
        ) : (
          <View style={styles.planList}>
            {autoSchedule.map((entry) => (
              <View
                key={`${entry.taskId}-${entry.startAt}`}
                style={[styles.planRow, { borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceMuted }]}
              >
                <Text style={[styles.planTime, { color: theme.colors.accent }]}>
                  {toScheduleText(entry.startAt, language)} - {toScheduleText(entry.endAt, language)}
                </Text>
                <Text style={[styles.planTitle, { color: theme.colors.text }]} numberOfLines={1}>
                  {entry.title}
                </Text>
                <Text style={[styles.planRisk, { color: theme.colors.textSecondary }]}>
                  {t(language, 'riskScore')}: {entry.riskScore}
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>

      <View style={[styles.featureCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
        <View style={styles.featureHeaderLeft}>
          <MaterialCommunityIcons name="alert-decagram-outline" size={16} color={theme.colors.warning} />
          <Text style={[styles.featureTitle, { color: theme.colors.text }]}>{t(language, 'riskScore')}</Text>
        </View>
        {topRiskTasks.length === 0 ? (
          <Text style={[styles.helperText, { color: theme.colors.textSecondary }]}>{t(language, 'noPlan')}</Text>
        ) : (
          <View style={styles.planList}>
            {topRiskTasks.map(({ task, risk }) => (
              <View key={task.id} style={[styles.riskRow, { borderColor: theme.colors.border }]}>
                <Text style={[styles.riskTaskName, { color: theme.colors.text }]} numberOfLines={1}>
                  {task.title}
                </Text>
                <Text style={[styles.riskTaskMeta, { color: theme.colors.textSecondary }]}>
                  {risk.score} - {riskLabelByLevel(language, risk.level)}
                </Text>
                <View style={[styles.heatTrack, { backgroundColor: theme.colors.track }]}>
                  <View
                    style={[
                      styles.heatFill,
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
              </View>
            ))}
          </View>
        )}
      </View>

      <View style={[styles.featureCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
        <View style={styles.featureHeader}>
          <View style={styles.featureHeaderLeft}>
            <MaterialCommunityIcons name="text-box-check-outline" size={16} color={theme.colors.accent} />
            <Text style={[styles.featureTitle, { color: theme.colors.text }]}>{t(language, 'meetingParser')}</Text>
          </View>
          <Pressable
            style={({ pressed }) => [
              styles.smallActionBtn,
              { borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceMuted },
              pressed && styles.pressableMicro,
            ]}
            onPress={() => setMeetingModalVisible(true)}
            testID="meeting-open-parser"
            accessibilityRole="button"
            accessibilityLabel={t(language, 'openParser')}
            hitSlop={8}
          >
            <Text style={[styles.smallActionText, { color: theme.colors.textSecondary }]}>{t(language, 'openParser')}</Text>
          </Pressable>
        </View>
        <Text style={[styles.featureSub, { color: theme.colors.textSecondary }]}>{t(language, 'parseMeetingDesc')}</Text>
        <Text style={[styles.helperText, { color: theme.colors.textSecondary }]}>
          {t(language, 'extractedTasks')}: {meetingDrafts.length}
        </Text>
        {meetingDrafts.length > 0 ? (
          <Pressable
            style={({ pressed }) => [
              styles.primaryInlineBtn,
              { backgroundColor: theme.colors.accent },
              pressed && styles.pressableMicro,
            ]}
            onPress={handleAddMeetingDrafts}
          >
            <Text style={styles.primaryInlineBtnText}>{t(language, 'addExtractedTasks')}</Text>
          </Pressable>
        ) : null}
      </View>
    </>
  );

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaView
        style={[styles.container, { backgroundColor: theme.colors.background }]}
        testID="tasks-screen"
      >
        <LinearGradient
          colors={isDark ? ['#1c1324', '#2a1932', '#1b1222'] : ['#fff6fc', '#ffeef8', '#fdf3ff']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

        {isWideWebLayout ? (
          <View pointerEvents="box-none" style={styles.webInsightsContainer}>
            <View
              style={[
                styles.webInsightsPanel,
                { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
              ]}
            >
              <ScrollView
                contentContainerStyle={styles.webInsightsContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                {renderInsightsPanel()}
              </ScrollView>
            </View>
          </View>
        ) : null}

        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <DraggableFlatList
            data={filteredTasks}
            keyExtractor={(item) => item.id}
            keyboardShouldPersistTaps="handled"
            onDragEnd={({ data }) => canReorder && reorderTasks(data)}
            activationDistance={10}
            renderItem={({ item, drag, isActive }: RenderItemParams<(typeof filteredTasks)[number]>) => (
              <ScaleDecorator>
                <TaskItem
                  item={item}
                  isDark={isDark}
                  isDragging={isActive}
                  isFocusTarget={focusTaskId === item.id}
                  selectionMode={selectionMode}
                  selected={Boolean(selectedIds[item.id])}
                  risk={riskByTaskId.get(item.id)}
                  onToggle={toggleTask}
                  onDelete={handleDeleteWithUndo}
                  onArchive={handleArchiveWithUndo}
                  onTogglePin={togglePinTask}
                  onSelectToggle={toggleSelected}
                  onLongPress={() => {
                    if (selectionMode) {
                      toggleSelected(item.id);
                      return;
                    }
                    if (canReorder) {
                      drag();
                      return;
                    }
                    setSelectionMode(true);
                    setSelectedIds({ [item.id]: true });
                  }}
                  onStartFocus={(task) => {
                    trackEvent('focus_task_selected', { taskId: task.id, source: 'task_item' });
                    setFocusTaskId(task.id);
                  }}
                  onEdit={(task) => {
                    setEditingTaskId(task.id);
                    setEditTitle(task.title);
                    setEditCategory(task.category);
                    setEditPriority(task.priority);
                    setEditEstimate(String(task.estimatedMinutes));
                    setEditDueInput(toDateInput(task.dueAt));
                    setEditReminderInput(toDateInput(task.reminderAt));
                    setEditNotes(task.notes ?? '');
                    setEditPinned(Boolean(task.isPinned));
                    setEditRecurrence(task.recurrence ?? 'none');
                    setEditSnapshot({
                      title: task.title.trim(),
                      category: task.category,
                      priority: task.priority,
                      estimate: task.estimatedMinutes,
                      dueAt: task.dueAt,
                      reminderAt: task.reminderAt,
                      notes: task.notes ?? '',
                      isPinned: Boolean(task.isPinned),
                      recurrence: task.recurrence ?? 'none',
                    });
                  }}
                />
              </ScaleDecorator>
            )}
            contentContainerStyle={[styles.listContent, isWideWebLayout && styles.listContentWithSidebar]}
            ListHeaderComponent={
              <View style={styles.pagePad}>
                <TopSectionNav theme={theme} />
                <HeaderUtilityBar isDark={isDark} onToggleTheme={toggleThemeMode} theme={theme} />

                <LinearGradient
                  colors={
                    isDark
                      ? ['rgba(64,36,82,0.88)', 'rgba(43,28,53,0.92)']
                      : ['rgba(255,255,255,0.95)', 'rgba(255,239,249,0.92)']
                  }
                  style={[styles.smartBlock, { borderColor: theme.colors.border }]}
                >
                  <View style={styles.smartHeader}>
                    <View style={styles.smartTitleRow}>
                      <MaterialCommunityIcons name="target" size={16} color={theme.colors.accent} />
                      <Text style={[styles.smartTitle, { color: theme.colors.text }]}>{t(language, 'focusAssistant')}</Text>
                    </View>
                    {suggestedTask ? (
                      <Pressable
                        onPress={() => {
                          trackEvent('focus_task_selected', { taskId: suggestedTask.id, source: 'smart_next' });
                          setFocusTaskId(suggestedTask.id);
                        }}
                        style={[styles.smartBtn, { backgroundColor: theme.colors.accent }]}
                      >
                        <Text style={styles.smartBtnText}>{t(language, 'startFocusSession')}</Text>
                      </Pressable>
                    ) : null}
                  </View>
                  <Text style={[styles.smartText, { color: theme.colors.textSecondary }]}>
                    {suggestedTask ? `${t(language, 'smartNext')}: ${suggestedTask.title}` : t(language, 'noTaskForFocus')}
                  </Text>
                </LinearGradient>

                {!isWideWebLayout ? renderInsightsPanel() : null}

                <View style={[styles.pomodoroWrap, { borderColor: theme.colors.border, backgroundColor: theme.colors.surface }]}>
                  <PomodoroTimer
                    isDark={isDark}
                    theme={theme}
                    focusTask={focusTask}
                    onSessionLogged={(minutes) => {
                      if (!focusTaskId) return;
                      addFocusMinutes(focusTaskId, minutes);
                    }}
                  />
                </View>

                <View style={[styles.searchWrap, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
                  <MaterialCommunityIcons name="magnify" size={16} color={theme.colors.textSecondary} />
                  <TextInput
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    placeholder={t(language, 'searchPlaceholder')}
                    placeholderTextColor={theme.colors.textSecondary}
                    style={[styles.searchInput, { color: theme.colors.text }]}
                    testID="tasks-search-input"
                    accessibilityLabel={language === 'tr' ? 'Gorev ara' : 'Search tasks'}
                  />
                </View>

                <View style={[styles.filterPanel, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
                  <FilterSection title={t(language, 'status')} icon="checkbox-marked-circle-outline" theme={theme}>
                    {(['all', 'active', 'completed'] as FilterType[]).map((item) => (
                      <FilterPill
                        key={item}
                        active={statusFilter === item}
                        label={
                          item === 'all'
                            ? t(language, 'all')
                            : item === 'active'
                              ? t(language, 'active')
                              : t(language, 'completed')
                        }
                        onPress={() => setStatusFilter(item)}
                        theme={theme}
                      />
                    ))}
                  </FilterSection>

                  <View style={[styles.sectionDivider, { backgroundColor: theme.colors.border }]} />

                  <FilterSection title={t(language, 'category')} icon="shape-outline" theme={theme}>
                    <FilterPill
                      active={categoryFilter === 'all'}
                      label={t(language, 'all')}
                      onPress={() => setCategoryFilter('all')}
                      theme={theme}
                    />
                    {CATEGORY_ORDER.map((item) => (
                      <FilterPill
                        key={item}
                        active={categoryFilter === item}
                        label={getCategoryLabel(language, item)}
                        onPress={() => setCategoryFilter(item)}
                        theme={theme}
                      />
                    ))}
                  </FilterSection>

                  <View style={[styles.sectionDivider, { backgroundColor: theme.colors.border }]} />

                  <FilterSection title={t(language, 'priority')} icon="flag-outline" theme={theme}>
                    <FilterPill
                      active={priorityFilter === 'all'}
                      label={t(language, 'all')}
                      onPress={() => setPriorityFilter('all')}
                      theme={theme}
                    />
                    {PRIORITY_ORDER.map((item) => (
                      <FilterPill
                        key={item}
                        active={priorityFilter === item}
                        label={getPriorityLabel(language, item)}
                        onPress={() => setPriorityFilter(item)}
                        theme={theme}
                      />
                    ))}
                  </FilterSection>

                  <View style={[styles.sectionDivider, { backgroundColor: theme.colors.border }]} />

                  <FilterSection title={t(language, 'sort')} icon="sort-variant" theme={theme}>
                    {SORT_OPTIONS.map((item) => (
                      <FilterPill
                        key={item}
                        active={sort === item}
                        label={
                          item === 'manual'
                            ? t(language, 'manual')
                            : item === 'newest'
                              ? t(language, 'newest')
                              : item === 'oldest'
                                ? t(language, 'oldest')
                                : item === 'az'
                                  ? t(language, 'az')
                                  : t(language, 'prioritySort')
                        }
                        onPress={() => setSort(item)}
                        theme={theme}
                      />
                    ))}
                  </FilterSection>
                </View>

                <TaskStats tasks={tasks} theme={theme} />

                <View style={styles.headerRow}>
                  <View>
                    <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>{t(language, 'taskList')}</Text>
                    <Text style={[styles.pendingText, { color: theme.colors.textSecondary }]}>
                      {stats.pending} {t(language, 'waitingCount')}
                    </Text>
                  </View>
                  <View style={styles.headerActions}>
                    <Pressable
                      style={[styles.clearBtn, { borderColor: theme.colors.border, backgroundColor: theme.colors.surface }]}
                      onPress={() => {
                        if (selectionMode) {
                          exitSelectionMode();
                          return;
                        }
                        setSelectionMode(true);
                      }}
                      testID="tasks-selection-toggle"
                      accessibilityRole="button"
                      accessibilityLabel={selectionMode ? t(language, 'done') : t(language, 'select')}
                      hitSlop={8}
                    >
                      <MaterialCommunityIcons
                        name={selectionMode ? 'check' : 'checkbox-multiple-marked-outline'}
                        size={14}
                        color={theme.colors.textSecondary}
                      />
                      <Text style={[styles.clearText, { color: theme.colors.textSecondary }]}>
                        {selectionMode ? t(language, 'done') : t(language, 'select')}
                      </Text>
                    </Pressable>
                    <Pressable
                      disabled={clearCompletedDisabled}
                      style={[
                        styles.clearBtn,
                        { borderColor: theme.colors.border, backgroundColor: theme.colors.surface },
                        clearCompletedDisabled && { opacity: 0.5 },
                      ]}
                      onPress={handleClearCompletedWithUndo}
                      testID="tasks-clear-completed"
                      accessibilityRole="button"
                      accessibilityLabel={t(language, 'clearCompleted')}
                      accessibilityState={{ disabled: clearCompletedDisabled }}
                      hitSlop={8}
                    >
                      <MaterialCommunityIcons name="broom" size={14} color={theme.colors.textSecondary} />
                      <Text style={[styles.clearText, { color: theme.colors.textSecondary }]}>
                        {t(language, 'clearCompleted')}
                      </Text>
                    </Pressable>
                  </View>
                </View>

                {selectionMode ? (
                  <View
                    style={[
                      styles.selectionBar,
                      { borderColor: theme.colors.border, backgroundColor: theme.colors.surface },
                    ]}
                  >
                    <Text style={[styles.selectionText, { color: theme.colors.text }]}>
                      {t(language, 'selectedCount')}: {selectedCount}
                    </Text>
                    <View style={styles.selectionActions}>
                      <Pressable
                        disabled={selectedCount === 0}
                        style={[
                          styles.selectionBtn,
                          { backgroundColor: theme.colors.success },
                          selectedCount === 0 && styles.disabledAction,
                        ]}
                        onPress={handleBulkComplete}
                        testID="bulk-complete"
                      >
                        <Text style={styles.selectionBtnText}>{t(language, 'markDone')}</Text>
                      </Pressable>
                      <Pressable
                        disabled={selectedCount === 0}
                        style={[
                          styles.selectionBtn,
                          { backgroundColor: theme.colors.accent },
                          selectedCount === 0 && styles.disabledAction,
                        ]}
                        onPress={handleBulkArchive}
                        testID="bulk-archive"
                      >
                        <Text style={styles.selectionBtnText}>{t(language, 'archive')}</Text>
                      </Pressable>
                      <Pressable
                        disabled={selectedCount === 0}
                        style={[
                          styles.selectionBtn,
                          { backgroundColor: theme.colors.danger },
                          selectedCount === 0 && styles.disabledAction,
                        ]}
                        onPress={handleBulkDelete}
                        testID="bulk-delete"
                      >
                        <Text style={styles.selectionBtnText}>{t(language, 'delete')}</Text>
                      </Pressable>
                    </View>
                  </View>
                ) : null}

                <View style={[styles.addBlock, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
                  <TextInput
                    value={inputValue}
                    onChangeText={setInputValue}
                    placeholder={t(language, 'addPlaceholder')}
                    placeholderTextColor={theme.colors.textSecondary}
                    style={[
                      styles.addInput,
                      {
                        color: theme.colors.text,
                        borderColor: theme.colors.border,
                        backgroundColor: theme.colors.surfaceMuted,
                      },
                    ]}
                    testID="tasks-add-title-input"
                    accessibilityLabel={language === 'tr' ? 'Yeni gorev basligi' : 'New task title'}
                  />
                  <View style={styles.metaInputRow}>
                    <TextInput
                      value={newTaskEstimate}
                      onChangeText={setNewTaskEstimate}
                      placeholder={t(language, 'estimatedMinutes')}
                      placeholderTextColor={theme.colors.textSecondary}
                      keyboardType="numeric"
                      style={[
                        styles.metaInput,
                        {
                          color: theme.colors.text,
                          borderColor: theme.colors.border,
                          backgroundColor: theme.colors.surfaceMuted,
                        },
                      ]}
                      testID="tasks-add-estimate-input"
                      accessibilityLabel={language === 'tr' ? 'Tahmini dakika' : 'Estimated minutes'}
                    />
                    <TextInput
                      value={newTaskDueInput}
                      onChangeText={setNewTaskDueInput}
                      placeholder={t(language, 'dateHint')}
                      placeholderTextColor={theme.colors.textSecondary}
                      style={[
                        styles.metaInput,
                        !isNewDueInputValid && styles.inputInvalid,
                        {
                          color: theme.colors.text,
                          borderColor: theme.colors.border,
                          backgroundColor: theme.colors.surfaceMuted,
                        },
                      ]}
                      testID="tasks-add-due-input"
                      accessibilityLabel={language === 'tr' ? 'Son tarih girisi' : 'Due date input'}
                    />
                  </View>
                  <View style={styles.metaInputRow}>
                    <TextInput
                      value={newTaskReminderInput}
                      onChangeText={setNewTaskReminderInput}
                      placeholder={t(language, 'reminderHint')}
                      placeholderTextColor={theme.colors.textSecondary}
                      style={[
                        styles.metaInput,
                        !isNewReminderInputValid && styles.inputInvalid,
                        {
                          flex: 1,
                          color: theme.colors.text,
                          borderColor: theme.colors.border,
                          backgroundColor: theme.colors.surfaceMuted,
                        },
                      ]}
                      testID="tasks-add-reminder-input"
                      accessibilityLabel={language === 'tr' ? 'Hatirlatma tarihi girisi' : 'Reminder date input'}
                    />
                  </View>
                  {!canSubmitNewTaskDates ? (
                    <Text style={[styles.validationText, { color: theme.colors.danger }]}>
                      {t(language, 'invalidDateFormat')}
                    </Text>
                  ) : null}

                  <View style={styles.metaToggleRow}>
                    <Pressable
                      style={[
                        styles.pinToggle,
                        {
                          borderColor: theme.colors.border,
                          backgroundColor: newTaskPinned ? theme.colors.accentSoft : theme.colors.surfaceMuted,
                        },
                      ]}
                      onPress={() => setNewTaskPinned((prev) => !prev)}
                      testID="new-task-pin-toggle"
                      accessibilityRole="button"
                      accessibilityLabel={t(language, 'pin')}
                      accessibilityState={{ selected: newTaskPinned }}
                    >
                      <MaterialCommunityIcons name={newTaskPinned ? 'pin' : 'pin-outline'} size={14} color={theme.colors.accent} />
                      <Text style={[styles.pinToggleText, { color: theme.colors.text }]}>{t(language, 'pin')}</Text>
                    </Pressable>
                  </View>

                  <Text style={[styles.groupLabel, { color: theme.colors.textSecondary }]}>{t(language, 'repeat')}</Text>
                  <View style={styles.chipWrap}>
                    {RECURRENCE_OPTIONS.map((item) => (
                      <FilterPill
                        key={item}
                        active={newTaskRecurrence === item}
                        label={
                          item === 'none'
                            ? t(language, 'repeatNone')
                            : item === 'daily'
                              ? t(language, 'repeatDaily')
                              : item === 'weekly'
                                ? t(language, 'repeatWeekly')
                                : t(language, 'repeatMonthly')
                        }
                        onPress={() => setNewTaskRecurrence(item)}
                        theme={theme}
                      />
                    ))}
                  </View>

                  <Text style={[styles.groupLabel, { color: theme.colors.textSecondary }]}>{t(language, 'notes')}</Text>
                  <TextInput
                    value={newTaskNotes}
                    onChangeText={setNewTaskNotes}
                    placeholder={t(language, 'notesPlaceholder')}
                    placeholderTextColor={theme.colors.textSecondary}
                    multiline
                    textAlignVertical="top"
                    style={[
                      styles.notesInput,
                      {
                        color: theme.colors.text,
                        borderColor: theme.colors.border,
                        backgroundColor: theme.colors.surfaceMuted,
                      },
                    ]}
                    testID="tasks-add-notes-input"
                  />

                  <Text style={[styles.groupLabel, { color: theme.colors.textSecondary }]}>{t(language, 'category')}</Text>
                  <View style={styles.chipWrap}>
                    {CATEGORY_ORDER.map((item) => (
                      <FilterPill
                        key={item}
                        active={newTaskCategory === item}
                        label={getCategoryLabel(language, item)}
                        onPress={() => setNewTaskCategory(item)}
                        theme={theme}
                      />
                    ))}
                  </View>
                  <Text style={[styles.groupLabel, { color: theme.colors.textSecondary }]}>{t(language, 'priority')}</Text>
                  <View style={styles.chipWrap}>
                    {PRIORITY_ORDER.map((item) => (
                      <FilterPill
                        key={item}
                        active={newTaskPriority === item}
                        label={getPriorityLabel(language, item)}
                        onPress={() => setNewTaskPriority(item)}
                        theme={theme}
                      />
                    ))}
                  </View>
                  <Pressable
                    disabled={!canSubmitNewTaskDates}
                    style={[
                      styles.addBtn,
                      { backgroundColor: theme.colors.accent },
                      !canSubmitNewTaskDates && styles.disabledAction,
                    ]}
                    onPress={handleAddTask}
                    testID="tasks-add-submit"
                    accessibilityRole="button"
                    accessibilityLabel={t(language, 'addButton')}
                    accessibilityState={{ disabled: !canSubmitNewTaskDates }}
                    hitSlop={8}
                  >
                    <Text style={styles.addBtnText}>{t(language, 'addButton')}</Text>
                  </Pressable>
                </View>
              </View>
            }
          />
        </KeyboardAvoidingView>

        <Modal visible={Boolean(editingTaskId)} transparent animationType="slide" onRequestClose={requestCloseEditModal}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 18 : 0}
            style={styles.modalKeyboardWrap}
          >
            <View style={[styles.modalBackdrop, { backgroundColor: theme.colors.overlay }]}>
              <Pressable style={styles.backdropTouchArea} onPress={requestCloseEditModal} />
              <View style={[styles.modalCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
                <View style={styles.modalTopBar}>
                  <Pressable
                    style={styles.modalTopAction}
                    onPress={requestCloseEditModal}
                    accessibilityRole="button"
                    accessibilityLabel={language === 'tr' ? 'Duzenleme ekranindan geri don' : 'Go back from edit modal'}
                    hitSlop={8}
                  >
                    <MaterialCommunityIcons name="arrow-left" size={16} color={theme.colors.textSecondary} />
                    <Text style={[styles.modalTopActionText, { color: theme.colors.textSecondary }]}>{t(language, 'back')}</Text>
                  </Pressable>
                  <Pressable
                    style={styles.modalTopIconBtn}
                    onPress={requestCloseEditModal}
                    accessibilityRole="button"
                    accessibilityLabel={language === 'tr' ? 'Duzenleme ekranini kapat' : 'Close edit modal'}
                    hitSlop={8}
                  >
                    <MaterialCommunityIcons name="close" size={18} color={theme.colors.textSecondary} />
                  </Pressable>
                </View>

                <ScrollView
                  style={styles.modalScroll}
                  contentContainerStyle={styles.modalScrollContent}
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                >
                  <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>{t(language, 'editTask')}</Text>
                  <TextInput
                    value={editTitle}
                    onChangeText={setEditTitle}
                    placeholder={t(language, 'addPlaceholder')}
                    placeholderTextColor={theme.colors.textSecondary}
                    style={[
                      styles.addInput,
                      {
                        color: theme.colors.text,
                        borderColor: theme.colors.border,
                        backgroundColor: theme.colors.surfaceMuted,
                      },
                    ]}
                  />
                  <View style={styles.metaInputRow}>
                    <TextInput
                      value={editEstimate}
                      onChangeText={setEditEstimate}
                      placeholder={t(language, 'estimatedMinutes')}
                      placeholderTextColor={theme.colors.textSecondary}
                      keyboardType="numeric"
                      style={[
                        styles.metaInput,
                        {
                          color: theme.colors.text,
                          borderColor: theme.colors.border,
                          backgroundColor: theme.colors.surfaceMuted,
                        },
                      ]}
                    />
                    <TextInput
                      value={editDueInput}
                      onChangeText={setEditDueInput}
                      placeholder={t(language, 'dateHint')}
                      placeholderTextColor={theme.colors.textSecondary}
                      style={[
                        styles.metaInput,
                        !isEditDueInputValid && styles.inputInvalid,
                        {
                          color: theme.colors.text,
                          borderColor: theme.colors.border,
                          backgroundColor: theme.colors.surfaceMuted,
                        },
                      ]}
                    />
                  </View>
                  <View style={styles.metaInputRow}>
                    <TextInput
                      value={editReminderInput}
                      onChangeText={setEditReminderInput}
                      placeholder={t(language, 'reminderHint')}
                      placeholderTextColor={theme.colors.textSecondary}
                      style={[
                        styles.metaInput,
                        !isEditReminderInputValid && styles.inputInvalid,
                        {
                          flex: 1,
                          color: theme.colors.text,
                          borderColor: theme.colors.border,
                          backgroundColor: theme.colors.surfaceMuted,
                        },
                      ]}
                    />
                  </View>
                  {!canSaveEditTaskDates ? (
                    <Text style={[styles.validationText, { color: theme.colors.danger }]}>
                      {t(language, 'invalidDateFormat')}
                    </Text>
                  ) : null}

                  <View style={styles.metaToggleRow}>
                    <Pressable
                      style={[
                        styles.pinToggle,
                        {
                          borderColor: theme.colors.border,
                          backgroundColor: editPinned ? theme.colors.accentSoft : theme.colors.surfaceMuted,
                        },
                      ]}
                      onPress={() => setEditPinned((prev) => !prev)}
                      testID="edit-task-pin-toggle"
                      accessibilityRole="button"
                      accessibilityLabel={t(language, 'pin')}
                      accessibilityState={{ selected: editPinned }}
                    >
                      <MaterialCommunityIcons name={editPinned ? 'pin' : 'pin-outline'} size={14} color={theme.colors.accent} />
                      <Text style={[styles.pinToggleText, { color: theme.colors.text }]}>{t(language, 'pin')}</Text>
                    </Pressable>
                  </View>

                  <Text style={[styles.groupLabel, { color: theme.colors.textSecondary }]}>{t(language, 'repeat')}</Text>
                  <View style={styles.chipWrap}>
                    {RECURRENCE_OPTIONS.map((item) => (
                      <FilterPill
                        key={item}
                        active={editRecurrence === item}
                        label={
                          item === 'none'
                            ? t(language, 'repeatNone')
                            : item === 'daily'
                              ? t(language, 'repeatDaily')
                              : item === 'weekly'
                                ? t(language, 'repeatWeekly')
                                : t(language, 'repeatMonthly')
                        }
                        onPress={() => setEditRecurrence(item)}
                        theme={theme}
                      />
                    ))}
                  </View>

                  <Text style={[styles.groupLabel, { color: theme.colors.textSecondary }]}>{t(language, 'notes')}</Text>
                  <TextInput
                    value={editNotes}
                    onChangeText={setEditNotes}
                    placeholder={t(language, 'notesPlaceholder')}
                    placeholderTextColor={theme.colors.textSecondary}
                    multiline
                    textAlignVertical="top"
                    style={[
                      styles.notesInput,
                      {
                        color: theme.colors.text,
                        borderColor: theme.colors.border,
                        backgroundColor: theme.colors.surfaceMuted,
                      },
                    ]}
                    testID="tasks-edit-notes-input"
                  />

                  <Text style={[styles.groupLabel, { color: theme.colors.textSecondary }]}>{t(language, 'subtasks')}</Text>
                  <View style={styles.subtaskInputRow}>
                    <TextInput
                      value={editSubtaskInput}
                      onChangeText={setEditSubtaskInput}
                      placeholder={t(language, 'addSubtaskPlaceholder')}
                      placeholderTextColor={theme.colors.textSecondary}
                      style={[
                        styles.subtaskInput,
                        {
                          color: theme.colors.text,
                          borderColor: theme.colors.border,
                          backgroundColor: theme.colors.surfaceMuted,
                        },
                      ]}
                    />
                    <Pressable
                      style={[styles.subtaskAddBtn, { backgroundColor: theme.colors.accent }]}
                      onPress={() => {
                        if (!editingTaskId) return;
                        const title = editSubtaskInput.trim();
                        if (!title) return;
                        addSubtask(editingTaskId, title);
                        setEditSubtaskInput('');
                      }}
                      testID="edit-add-subtask"
                    >
                      <MaterialCommunityIcons name="plus" size={16} color="#ffffff" />
                    </Pressable>
                  </View>

                  <View style={styles.subtaskList}>
                    {editingTaskId
                      ? tasks
                          .find((task) => task.id === editingTaskId)
                          ?.subtasks.map((subtask) => (
                            <View
                              key={subtask.id}
                              style={[
                                styles.subtaskRow,
                                { borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceMuted },
                              ]}
                            >
                              <Pressable
                                style={styles.subtaskLeft}
                                onPress={() => toggleSubtask(editingTaskId, subtask.id)}
                                accessibilityRole="checkbox"
                                accessibilityState={{ checked: subtask.isCompleted }}
                              >
                                <MaterialCommunityIcons
                                  name={subtask.isCompleted ? 'checkbox-marked' : 'checkbox-blank-outline'}
                                  size={18}
                                  color={subtask.isCompleted ? theme.colors.success : theme.colors.textSecondary}
                                />
                                <Text
                                  style={[
                                    styles.subtaskText,
                                    { color: theme.colors.text },
                                    subtask.isCompleted && styles.subtaskTextDone,
                                  ]}
                                  numberOfLines={1}
                                >
                                  {subtask.title}
                                </Text>
                              </Pressable>
                              <Pressable
                                onPress={() => removeSubtask(editingTaskId, subtask.id)}
                                style={styles.subtaskDelete}
                                accessibilityRole="button"
                                accessibilityLabel={t(language, 'delete')}
                                hitSlop={8}
                              >
                                <MaterialCommunityIcons name="trash-can-outline" size={16} color={theme.colors.danger} />
                              </Pressable>
                            </View>
                          ))
                      : null}
                  </View>
                  <Text style={[styles.groupLabel, { color: theme.colors.textSecondary }]}>{t(language, 'category')}</Text>
                  <View style={styles.chipWrap}>
                    {CATEGORY_ORDER.map((item) => (
                      <FilterPill
                        key={item}
                        active={editCategory === item}
                        label={getCategoryLabel(language, item)}
                        onPress={() => setEditCategory(item)}
                        theme={theme}
                      />
                    ))}
                  </View>
                  <Text style={[styles.groupLabel, { color: theme.colors.textSecondary }]}>{t(language, 'priority')}</Text>
                  <View style={styles.chipWrap}>
                    {PRIORITY_ORDER.map((item) => (
                      <FilterPill
                        key={item}
                        active={editPriority === item}
                        label={getPriorityLabel(language, item)}
                        onPress={() => setEditPriority(item)}
                        theme={theme}
                      />
                    ))}
                  </View>
                </ScrollView>
                <View style={[styles.modalStickyBar, { borderTopColor: theme.colors.border }]}>
                  <View style={styles.modalActions}>
                    <Pressable
                      style={[styles.modalBtn, { backgroundColor: theme.colors.textSecondary }]}
                      onPress={requestCloseEditModal}
                      testID="edit-modal-cancel"
                      accessibilityRole="button"
                      accessibilityLabel={t(language, 'cancel')}
                      hitSlop={8}
                    >
                      <Text style={styles.modalBtnText}>{t(language, 'cancel')}</Text>
                    </Pressable>
                    <Pressable
                      disabled={!canSaveEditTaskDates}
                      style={[
                        styles.modalBtn,
                        { backgroundColor: theme.colors.accent },
                        !canSaveEditTaskDates && styles.disabledAction,
                      ]}
                      onPress={() => {
                        if (!editingTaskId || !editTitle.trim()) return;
                        updateTask(editingTaskId, {
                          title: editTitle.trim(),
                          category: editCategory,
                          priority: editPriority,
                          estimatedMinutes: clamp(Number(editEstimate) || 30, 5, 480),
                          dueAt: parseDateInput(editDueInput),
                          reminderAt: parseDateInput(editReminderInput),
                          notes: editNotes.trim(),
                          isPinned: editPinned,
                          recurrence: editRecurrence,
                        });
                        dismissEditModal();
                      }}
                      testID="edit-modal-save"
                      accessibilityRole="button"
                      accessibilityLabel={t(language, 'save')}
                      accessibilityState={{ disabled: !canSaveEditTaskDates }}
                      hitSlop={8}
                    >
                      <Text style={styles.modalBtnText}>{t(language, 'save')}</Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            </View>
          </KeyboardAvoidingView>
        </Modal>

        <Modal visible={meetingModalVisible} transparent animationType="slide" onRequestClose={requestCloseMeetingModal}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 18 : 0}
            style={styles.modalKeyboardWrap}
          >
            <View style={[styles.modalBackdrop, { backgroundColor: theme.colors.overlay }]}>
              <Pressable style={styles.backdropTouchArea} onPress={requestCloseMeetingModal} />
              <View style={[styles.modalCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
                <View style={styles.modalTopBar}>
                  <Pressable
                    style={styles.modalTopAction}
                    onPress={requestCloseMeetingModal}
                    accessibilityRole="button"
                    accessibilityLabel={language === 'tr' ? 'Toplanti ekranindan geri don' : 'Go back from meeting modal'}
                    hitSlop={8}
                  >
                    <MaterialCommunityIcons name="arrow-left" size={16} color={theme.colors.textSecondary} />
                    <Text style={[styles.modalTopActionText, { color: theme.colors.textSecondary }]}>{t(language, 'back')}</Text>
                  </Pressable>
                  <Pressable
                    style={styles.modalTopIconBtn}
                    onPress={requestCloseMeetingModal}
                    accessibilityRole="button"
                    accessibilityLabel={language === 'tr' ? 'Toplanti ekranini kapat' : 'Close meeting modal'}
                    hitSlop={8}
                  >
                    <MaterialCommunityIcons name="close" size={18} color={theme.colors.textSecondary} />
                  </Pressable>
                </View>

                <ScrollView
                  style={styles.modalScroll}
                  contentContainerStyle={styles.modalScrollContent}
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                >
                  <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>{t(language, 'meetingParser')}</Text>
                  <TextInput
                    value={meetingNotes}
                    onChangeText={setMeetingNotes}
                    multiline
                    textAlignVertical="top"
                    placeholder={t(language, 'meetingNotesPlaceholder')}
                    placeholderTextColor={theme.colors.textSecondary}
                    style={[
                      styles.meetingInput,
                      {
                        color: theme.colors.text,
                        borderColor: theme.colors.border,
                        backgroundColor: theme.colors.surfaceMuted,
                      },
                    ]}
                  />

                  <Text style={[styles.groupLabel, { color: theme.colors.textSecondary }]}>
                    {t(language, 'extractedTasks')}: {meetingDrafts.length}
                  </Text>
                  <View style={styles.extractedList}>
                    {meetingDrafts.length === 0 ? (
                      <Text style={[styles.helperText, { color: theme.colors.textSecondary }]}>{t(language, 'noExtractedTasks')}</Text>
                    ) : (
                      meetingDrafts.slice(0, 6).map((draft, index) => (
                        <View key={`${draft.title}-${index}`} style={[styles.extractRow, { borderColor: theme.colors.border }]}>
                          <Text style={[styles.extractTitle, { color: theme.colors.text }]} numberOfLines={1}>
                            {draft.title}
                          </Text>
                          <Text style={[styles.extractMeta, { color: theme.colors.textSecondary }]}>
                            {getCategoryLabel(language, draft.category)} | {getPriorityLabel(language, draft.priority)} |{' '}
                            {draft.estimatedMinutes}m
                          </Text>
                        </View>
                      ))
                    )}
                  </View>

                </ScrollView>
                <View style={[styles.modalStickyBar, { borderTopColor: theme.colors.border }]}>
                  <View style={styles.modalActions}>
                    <Pressable
                      style={[
                        styles.modalBtn,
                        {
                          backgroundColor: theme.colors.surfaceMuted,
                          borderColor: theme.colors.border,
                          borderWidth: 1,
                        },
                      ]}
                      onPress={handleExtractFromMeeting}
                      testID="meeting-extract-tasks"
                      accessibilityRole="button"
                      accessibilityLabel={t(language, 'extractTasks')}
                      hitSlop={8}
                    >
                      <Text style={[styles.modalBtnText, { color: theme.colors.text }]}>{t(language, 'extractTasks')}</Text>
                    </Pressable>
                    <Pressable
                      disabled={meetingDrafts.length === 0}
                      style={[
                        styles.modalBtn,
                        { backgroundColor: theme.colors.accent },
                        meetingDrafts.length === 0 && styles.disabledAction,
                      ]}
                      onPress={handleAddMeetingDrafts}
                      testID="meeting-add-extracted"
                      accessibilityRole="button"
                      accessibilityLabel={t(language, 'addExtractedTasks')}
                      accessibilityState={{ disabled: meetingDrafts.length === 0 }}
                      hitSlop={8}
                    >
                      <Text style={styles.modalBtnText}>{t(language, 'addExtractedTasks')}</Text>
                    </Pressable>
                  </View>
                  <Pressable
                    style={[styles.modalCloseBtn, { borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceMuted }]}
                    onPress={requestCloseMeetingModal}
                    testID="meeting-close-modal"
                    accessibilityRole="button"
                    accessibilityLabel={t(language, 'close')}
                    hitSlop={8}
                  >
                    <Text style={[styles.modalCloseText, { color: theme.colors.textSecondary }]}>{t(language, 'close')}</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          </KeyboardAvoidingView>
        </Modal>

        {undoState ? (
          <View style={[styles.undoBar, { backgroundColor: theme.colors.text }]}>
            <Text style={[styles.undoText, { color: theme.colors.background }]}>
              {undoState.kind === 'delete'
                ? t(language, 'undoDeleted')
                : undoState.kind === 'archive'
                  ? t(language, 'undoArchived')
                  : t(language, 'undoCleared')}
            </Text>
            <Pressable onPress={handleUndo} style={styles.undoBtn} testID="undo-action">
              <Text style={[styles.undoBtnText, { color: theme.colors.background }]}>{t(language, 'undo')}</Text>
            </Pressable>
          </View>
        ) : null}
      </SafeAreaView>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  pagePad: { paddingHorizontal: 14, paddingTop: 8 },
  smartBlock: {
    marginTop: 12,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
  },
  smartHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  smartTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  smartTitle: { fontSize: 15, fontWeight: '800' },
  smartText: { marginTop: 8, fontSize: 12, fontWeight: '600' },
  smartBtn: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  smartBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 12 },
  featureCard: {
    marginTop: 12,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
  },
  featureHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  featureHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  featureTitle: { fontSize: 14, fontWeight: '800' },
  featureSub: { fontSize: 12, fontWeight: '600', marginTop: 6 },
  helperText: { fontSize: 12, fontWeight: '600', marginTop: 8 },
  pressableMicro: {
    transform: [{ scale: 0.98 }],
    opacity: 0.92,
  },
  smallActionBtn: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  smallActionText: { fontSize: 11, fontWeight: '700' },
  primaryInlineBtn: {
    marginTop: 10,
    borderRadius: 9,
    alignItems: 'center',
    paddingVertical: 9,
  },
  primaryInlineBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 12 },
  planList: { marginTop: 8, gap: 8 },
  planRow: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 8,
  },
  planTime: { fontSize: 11, fontWeight: '700' },
  planTitle: { fontSize: 13, fontWeight: '700', marginTop: 2 },
  planRisk: { fontSize: 11, fontWeight: '600', marginTop: 4 },
  riskRow: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 8,
  },
  riskTaskName: { fontSize: 13, fontWeight: '700' },
  riskTaskMeta: { fontSize: 11, fontWeight: '600', marginTop: 2 },
  heatTrack: {
    marginTop: 6,
    height: 6,
    borderRadius: 999,
    overflow: 'hidden',
  },
  heatFill: {
    height: '100%',
    borderRadius: 999,
  },
  pomodoroWrap: { marginTop: 12, borderWidth: 1, borderRadius: 14, padding: 8 },
  searchWrap: {
    borderWidth: 1,
    borderRadius: 14,
    marginTop: 12,
    marginBottom: 10,
    paddingHorizontal: 12,
    height: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: { flex: 1, height: 42, fontSize: 14, fontWeight: '500' },
  filterPanel: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
  },
  sectionDivider: {
    height: 1,
    marginVertical: 10,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  headerRow: {
    marginTop: 6,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionTitle: { fontSize: 18, fontWeight: '800' },
  pendingText: { fontSize: 12, fontWeight: '700' },
  clearBtn: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    flexDirection: 'row',
    gap: 5,
    alignItems: 'center',
  },
  clearText: { fontSize: 12, fontWeight: '700' },
  selectionBar: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 10,
    marginBottom: 12,
    gap: 10,
  },
  selectionText: { fontSize: 12, fontWeight: '800' },
  selectionActions: { flexDirection: 'row', gap: 8 },
  selectionBtn: { flex: 1, borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  selectionBtnText: { color: '#ffffff', fontWeight: '800', fontSize: 12 },
  addBlock: { borderWidth: 1, borderRadius: 14, padding: 12, marginBottom: 10 },
  groupLabel: { fontSize: 12, fontWeight: '700', marginBottom: 7, marginTop: 8 },
  addInput: {
    height: 44,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 10,
    marginBottom: 8,
    fontSize: 14,
    fontWeight: '500',
  },
  metaInputRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 2,
  },
  metaInput: {
    flex: 1,
    height: 42,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    fontSize: 12,
    fontWeight: '500',
  },
  inputInvalid: {
    borderColor: '#dc2626',
  },
  validationText: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 4,
  },
  metaToggleRow: { flexDirection: 'row', gap: 8, marginTop: 6 },
  pinToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  pinToggleText: { fontSize: 12, fontWeight: '800' },
  notesInput: {
    borderWidth: 1,
    borderRadius: 12,
    minHeight: 70,
    paddingHorizontal: 10,
    paddingVertical: 10,
    fontSize: 12,
    fontWeight: '500',
  },
  subtaskInputRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  subtaskInput: {
    flex: 1,
    height: 42,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    fontSize: 12,
    fontWeight: '500',
  },
  subtaskAddBtn: { width: 42, height: 42, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  subtaskList: { gap: 8, marginTop: 8 },
  subtaskRow: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 10, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'space-between' },
  subtaskLeft: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  subtaskText: { fontSize: 12, fontWeight: '700', flex: 1 },
  subtaskTextDone: { textDecorationLine: 'line-through', opacity: 0.75 },
  subtaskDelete: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  addBtn: { borderRadius: 12, alignItems: 'center', paddingVertical: 12, marginTop: 8 },
  addBtnText: { color: '#ffffff', fontWeight: '800', fontSize: 14 },
  disabledAction: {
    opacity: 0.5,
  },
  listContent: { paddingBottom: 120 },
  listContentWithSidebar: {
    paddingRight: 390,
  },
  webInsightsContainer: {
    position: 'absolute',
    top: 92,
    right: 14,
    bottom: 14,
    width: 360,
    zIndex: 10,
  },
  webInsightsPanel: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 16,
    overflow: 'hidden',
  },
  webInsightsContent: {
    padding: 10,
    paddingBottom: 18,
  },
  modalKeyboardWrap: { flex: 1 },
  modalBackdrop: { flex: 1, justifyContent: 'flex-end' },
  backdropTouchArea: {
    ...StyleSheet.absoluteFillObject,
  },
  modalCard: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 12,
    maxHeight: '86%',
  },
  modalTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  modalTopAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 4,
    paddingHorizontal: 2,
  },
  modalTopActionText: {
    fontSize: 12,
    fontWeight: '700',
  },
  modalTopIconBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalScroll: {
    flex: 1,
  },
  modalScrollContent: {
    paddingBottom: 8,
  },
  modalStickyBar: {
    borderTopWidth: 1,
    marginTop: 6,
    paddingTop: 10,
    paddingBottom: 2,
    gap: 8,
  },
  modalActions: { flexDirection: 'row', gap: 8 },
  modalBtn: { flex: 1, borderRadius: 10, paddingVertical: 11, alignItems: 'center' },
  modalBtnText: { color: '#ffffff', fontWeight: '800' },
  modalCloseBtn: {
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  modalCloseText: {
    fontSize: 12,
    fontWeight: '700',
  },
  meetingInput: {
    borderWidth: 1,
    borderRadius: 12,
    minHeight: 120,
    paddingHorizontal: 10,
    paddingVertical: 10,
    fontSize: 12,
    fontWeight: '500',
    marginVertical: 8,
  },
  extractedList: {
    marginTop: 4,
    gap: 6,
  },
  extractRow: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 8,
  },
  extractTitle: {
    fontSize: 12,
    fontWeight: '700',
  },
  extractMeta: {
    marginTop: 3,
    fontSize: 11,
    fontWeight: '600',
  },
  undoBar: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 14,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  undoText: { flex: 1, fontSize: 12, fontWeight: '800' },
  undoBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' },
  undoBtnText: { fontSize: 12, fontWeight: '900' },
});
