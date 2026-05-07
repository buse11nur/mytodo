import { MaterialCommunityIcons } from '@expo/vector-icons';
import { HeaderUtilityBar } from '@/components/HeaderUtilityBar';
import { TopSectionNav } from '@/components/TopSectionNav';
import { t } from '@/constants/i18n';
import { getCategoryLabel, getPriorityLabel } from '@/constants/taskMeta';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useScreenTracking } from '@/hooks/use-screen-tracking';
import { useSettingsStore } from '@/store/useSettingsStore';
import { useTaskStore } from '@/store/useTaskStore';
import React from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function ArchiveScreen() {
  const { language } = useSettingsStore();
  const { isDark, theme, toggleThemeMode } = useAppTheme();
  const { archivedTasks, restoreArchivedTask, deleteArchivedTask } = useTaskStore();
  useScreenTracking('archive_screen');

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} testID="archive-screen">
      <View style={styles.pad}>
        <TopSectionNav theme={theme} />
        <HeaderUtilityBar isDark={isDark} onToggleTheme={toggleThemeMode} theme={theme} />
        <Text style={[styles.title, { color: theme.colors.text }]}>{t(language, 'archiveTitle')}</Text>

        <FlatList
          data={archivedTasks}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <Text style={[styles.empty, { color: theme.colors.textSecondary }]}>{t(language, 'noArchive')}</Text>
          }
          renderItem={({ item }) => (
            <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
              <Text style={[styles.cardTitle, { color: theme.colors.text }]}>{item.title}</Text>

              <View style={styles.metaRow}>
                <MaterialCommunityIcons name="tag-outline" size={13} color={theme.colors.textSecondary} />
                <Text style={[styles.meta, { color: theme.colors.textSecondary }]}>
                  {getCategoryLabel(language, item.category)} - {getPriorityLabel(language, item.priority)}
                </Text>
              </View>

              <View style={styles.metaRow}>
                <MaterialCommunityIcons name="archive-clock-outline" size={13} color={theme.colors.textSecondary} />
                <Text style={[styles.meta, { color: theme.colors.textSecondary }]}>
                  {language === 'tr' ? 'Arsivlenme' : 'Archived'}:{' '}
                  {new Date(item.archivedAt).toLocaleString(language === 'tr' ? 'tr-TR' : 'en-US')}
                </Text>
              </View>

              <View style={styles.actions}>
                <Pressable
                  onPress={() => restoreArchivedTask(item.id)}
                  style={[styles.actionBtn, { backgroundColor: theme.colors.success }]}
                  testID={`archive-restore-${item.id}`}
                  accessibilityRole="button"
                  accessibilityLabel={language === 'tr' ? `${item.title} gorevini geri al` : `Restore task ${item.title}`}
                  hitSlop={8}
                >
                  <MaterialCommunityIcons name="restore" size={14} color="#ffffff" />
                  <Text style={styles.btnText}>{t(language, 'restore')}</Text>
                </Pressable>
                <Pressable
                  onPress={() => deleteArchivedTask(item.id)}
                  style={[styles.actionBtn, { backgroundColor: theme.colors.danger }]}
                  testID={`archive-delete-${item.id}`}
                  accessibilityRole="button"
                  accessibilityLabel={language === 'tr' ? `${item.title} arsiv kaydini sil` : `Delete archived task ${item.title}`}
                  hitSlop={8}
                >
                  <MaterialCommunityIcons name="trash-can-outline" size={14} color="#ffffff" />
                  <Text style={styles.btnText}>{t(language, 'delete')}</Text>
                </Pressable>
              </View>
            </View>
          )}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  pad: { flex: 1, paddingHorizontal: 14, paddingTop: 8 },
  title: { fontSize: 24, fontWeight: '800', marginTop: 12, marginBottom: 12 },
  list: { paddingBottom: 30, gap: 10 },
  empty: { textAlign: 'center', marginTop: 40, fontWeight: '600' },
  card: { borderRadius: 8, padding: 12, borderWidth: 1 },
  cardTitle: { fontSize: 15, fontWeight: '700' },
  metaRow: { marginTop: 5, flexDirection: 'row', alignItems: 'center', gap: 5 },
  meta: { fontWeight: '600', fontSize: 12 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 10 },
  actionBtn: {
    flex: 1,
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 5,
  },
  btnText: { color: '#ffffff', fontWeight: '800', fontSize: 12 },
});
