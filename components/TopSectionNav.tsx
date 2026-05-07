import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AppTheme } from '@/constants/appTheme';
import { t } from '@/constants/i18n';
import { useSettingsStore } from '@/store/useSettingsStore';
import { usePathname, useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

const ITEMS = [
  { key: 'navTasks' as const, route: '/(tabs)', icon: 'format-list-checks' as const, testID: 'nav-tasks' },
  { key: 'navStats' as const, route: '/(tabs)/explore', icon: 'chart-donut' as const, testID: 'nav-stats' },
  { key: 'navArchive' as const, route: '/(tabs)/archive', icon: 'archive-outline' as const, testID: 'nav-archive' },
];

export function TopSectionNav({ theme }: { theme: AppTheme }) {
  const router = useRouter();
  const pathname = usePathname();
  const { language } = useSettingsStore();

  return (
    <View style={[styles.wrap, { borderColor: theme.colors.border, backgroundColor: theme.colors.surface }]}>
      {ITEMS.map((item, index) => {
        const active =
          item.route === '/(tabs)'
            ? pathname === '/(tabs)' || pathname === '/(tabs)/'
            : pathname === item.route;

        return (
          <React.Fragment key={item.route}>
            <Pressable
              onPress={() => router.replace(item.route as never)}
              style={[
                styles.btn,
                active && { backgroundColor: theme.colors.accentSoft, borderColor: theme.colors.accent },
              ]}
              testID={item.testID}
              accessibilityRole="button"
              accessibilityLabel={t(language, item.key)}
              accessibilityHint={
                language === 'tr'
                  ? `${t(language, item.key)} sekmesine gider`
                  : `Navigates to ${t(language, item.key)} tab`
              }
              accessibilityState={{ selected: active }}
              hitSlop={8}
            >
              <MaterialCommunityIcons
                name={item.icon}
                size={15}
                color={active ? theme.colors.accent : theme.colors.textSecondary}
              />
              <Text style={[styles.text, { color: active ? theme.colors.accent : theme.colors.textSecondary }]}>
                {t(language, item.key)}
              </Text>
            </Pressable>
            {index < ITEMS.length - 1 ? (
              <View style={[styles.separator, { backgroundColor: theme.colors.border }]} />
            ) : null}
          </React.Fragment>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    overflow: 'hidden',
    paddingVertical: 4,
  },
  btn: {
    flex: 1,
    marginHorizontal: 4,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: 'transparent',
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  separator: {
    width: 1,
    height: 22,
  },
  text: {
    fontSize: 12,
    fontWeight: '700',
  },
});
