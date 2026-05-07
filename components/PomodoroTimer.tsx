import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AppTheme } from '@/constants/appTheme';
import { t } from '@/constants/i18n';
import { useSettingsStore } from '@/store/useSettingsStore';
import { ITask } from '@/types/task';
import { trackEvent } from '@/utils/analytics';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

type Mode = 'focus' | 'short' | 'long';

const MODE_SECONDS: Record<Mode, number> = {
  focus: 25 * 60,
  short: 5 * 60,
  long: 15 * 60,
};

export const PomodoroTimer = ({
  isDark,
  theme,
  focusTask,
  onSessionLogged,
}: {
  isDark: boolean;
  theme: AppTheme;
  focusTask: ITask | null;
  onSessionLogged: (minutes: number) => void;
}) => {
  const { language } = useSettingsStore();
  const [mode, setMode] = useState<Mode>('focus');
  const [seconds, setSeconds] = useState(MODE_SECONDS.focus);
  const [isActive, setIsActive] = useState(false);

  const modeOptions = useMemo(
    () =>
      [
        { key: 'focus' as const, label: t(language, 'focus') },
        { key: 'short' as const, label: t(language, 'shortBreak') },
        { key: 'long' as const, label: t(language, 'longBreak') },
      ] as const,
    [language]
  );

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    if (isActive && seconds > 0) {
      interval = setInterval(() => setSeconds((prevSeconds) => prevSeconds - 1), 1000);
    }
    return () => clearInterval(interval);
  }, [isActive, seconds]);

  useEffect(() => {
    if (seconds !== 0 || !isActive) return;
    setIsActive(false);

    if (mode === 'focus' && focusTask) {
      onSessionLogged(Math.floor(MODE_SECONDS.focus / 60));
      trackEvent('pomodoro_session_logged', { taskId: focusTask.id, minutes: Math.floor(MODE_SECONDS.focus / 60) });
    }
  }, [focusTask, isActive, mode, onSessionLogged, seconds]);

  useEffect(() => {
    if (mode !== 'focus') return;
    if (focusTask || !isActive) return;
    setIsActive(false);
  }, [focusTask, isActive, mode]);

  const formatTime = (value: number) => `${Math.floor(value / 60)}:${String(value % 60).padStart(2, '0')}`;
  const progress = ((MODE_SECONDS[mode] - seconds) / MODE_SECONDS[mode]) * 100;
  const focusBlocked = mode === 'focus' && !focusTask;

  return (
    <LinearGradient
      colors={isDark ? ['#3a2347', '#2b1c35'] : ['#fffaff', '#ffeef8']}
      style={[styles.container, { borderColor: theme.colors.border }]}
    >
      <View style={styles.header}>
        <Text style={[styles.label, { color: theme.colors.textSecondary }]}>{t(language, 'pomodoro')}</Text>
        <Text style={[styles.linkedTask, { color: focusTask ? theme.colors.text : theme.colors.textSecondary }]}>
          {t(language, 'linkedTask')}: {focusTask ? focusTask.title : '-'}
        </Text>
      </View>

      <Text style={[styles.timerText, { color: theme.colors.text }]}>{formatTime(seconds)}</Text>

      <View style={styles.modeRow}>
        {modeOptions.map((item) => (
          <Pressable
            key={item.key}
            onPress={() => {
              setMode(item.key);
              setIsActive(false);
              setSeconds(MODE_SECONDS[item.key]);
            }}
            style={[
              styles.modeBtn,
              { backgroundColor: theme.colors.surfaceMuted, borderColor: theme.colors.border },
              mode === item.key && { backgroundColor: theme.colors.accent, borderColor: theme.colors.accent },
            ]}
            testID={`pomodoro-mode-${item.key}`}
            accessibilityRole="button"
            accessibilityLabel={
              language === 'tr' ? `${item.label} modu` : `${item.label} mode`
            }
            accessibilityState={{ selected: mode === item.key }}
            hitSlop={8}
          >
            <Text style={[styles.modeBtnText, { color: mode === item.key ? '#ffffff' : theme.colors.textSecondary }]}>
              {item.label}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={[styles.progressBg, { backgroundColor: theme.colors.track }]}>
        <View style={[styles.progressFill, { width: `${progress}%`, backgroundColor: theme.colors.accent }]} />
      </View>

      <View style={styles.controls}>
        <Pressable
          disabled={focusBlocked}
          onPress={() =>
            setIsActive((prev) => {
              const next = !prev;
              trackEvent(next ? 'pomodoro_started' : 'pomodoro_stopped', {
                mode,
                taskId: focusTask?.id ?? null,
              });
              return next;
            })
          }
          style={[
            styles.btn,
            { backgroundColor: isActive ? theme.colors.danger : theme.colors.accent },
            focusBlocked && { opacity: 0.5 },
          ]}
          testID="pomodoro-start-stop"
          accessibilityRole="button"
          accessibilityLabel={
            isActive
              ? language === 'tr'
                ? 'Pomodoroyu durdur'
                : 'Stop pomodoro'
              : language === 'tr'
                ? 'Pomodoroyu baslat'
                : 'Start pomodoro'
          }
          accessibilityState={{ disabled: focusBlocked }}
          hitSlop={8}
        >
          <MaterialCommunityIcons
            name={isActive ? 'stop-circle-outline' : 'play-circle-outline'}
            size={15}
            color="#ffffff"
          />
          <Text style={styles.btnText}>{isActive ? t(language, 'stop') : t(language, 'start')}</Text>
        </Pressable>

        <Pressable
          onPress={() => {
            setIsActive(false);
            setSeconds(MODE_SECONDS[mode]);
          }}
          style={[styles.resetBtn, { borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceMuted }]}
          testID="pomodoro-reset"
          accessibilityRole="button"
          accessibilityLabel={language === 'tr' ? 'Pomodoro sayacini sifirla' : 'Reset pomodoro timer'}
          hitSlop={8}
        >
          <MaterialCommunityIcons name="restore" size={14} color={theme.colors.textSecondary} />
          <Text style={[styles.resetText, { color: theme.colors.textSecondary }]}>{t(language, 'reset')}</Text>
        </Pressable>
      </View>

      {focusBlocked ? (
        <Text style={[styles.hintText, { color: theme.colors.textSecondary }]}>{t(language, 'pickTaskHint')}</Text>
      ) : null}
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 14,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  label: { fontSize: 11, fontWeight: '800' },
  linkedTask: { flex: 1, textAlign: 'right', fontSize: 11, fontWeight: '700' },
  timerText: { fontSize: 42, fontWeight: '300', marginTop: 4, marginBottom: 10, textAlign: 'center' },
  modeRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  modeBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
  },
  modeBtnText: { fontSize: 11, fontWeight: '700' },
  progressBg: {
    width: '100%',
    height: 7,
    borderRadius: 999,
    overflow: 'hidden',
    marginBottom: 12,
  },
  progressFill: { height: '100%', borderRadius: 999 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  btn: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 10,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 4,
  },
  btnText: { color: '#ffffff', fontWeight: '700', fontSize: 12 },
  resetBtn: {
    borderRadius: 10,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  resetText: { fontWeight: '700', fontSize: 12 },
  hintText: { marginTop: 10, fontSize: 11, fontWeight: '600' },
});
