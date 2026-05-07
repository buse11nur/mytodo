import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AppTheme } from '@/constants/appTheme';
import { t } from '@/constants/i18n';
import { useSettingsStore } from '@/store/useSettingsStore';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

export function HeaderUtilityBar({
  isDark,
  onToggleTheme,
  theme,
}: {
  isDark: boolean;
  onToggleTheme: () => void;
  theme: AppTheme;
}) {
  const { language, setLanguage } = useSettingsStore();
  const themeToggleLabel = language === 'tr' ? 'Tema modunu degistir' : 'Toggle theme mode';
  const themeToggleHint =
    language === 'tr'
      ? 'Acik, koyu ve sistem temasi arasinda gecis yapar'
      : 'Switches between light, dark, and system theme';

  return (
    <View style={styles.row}>
      <Pressable
        style={[styles.themeBtn, { borderColor: theme.colors.border, backgroundColor: theme.colors.surface }]}
        onPress={onToggleTheme}
        testID="utility-theme-toggle"
        accessibilityRole="button"
        accessibilityLabel={themeToggleLabel}
        accessibilityHint={themeToggleHint}
        hitSlop={8}
      >
        <View style={[styles.iconBubble, { backgroundColor: theme.colors.accentSoft }]}>
          <MaterialCommunityIcons
            name={isDark ? 'weather-night' : 'weather-sunny'}
            size={16}
            color={theme.colors.accent}
          />
        </View>
        <Text style={[styles.themeText, { color: theme.colors.text }]}>
          {isDark ? t(language, 'darkMode') : t(language, 'lightMode')}
        </Text>
      </Pressable>

      <View style={[styles.langSwitch, { borderColor: theme.colors.border, backgroundColor: theme.colors.surface }]}>
        <Pressable
          style={[
            styles.langBtn,
            language === 'tr' && { backgroundColor: theme.colors.accent, borderColor: theme.colors.accent },
          ]}
          onPress={() => setLanguage('tr')}
          testID="utility-language-tr"
          accessibilityRole="button"
          accessibilityLabel={language === 'tr' ? 'Turkce secili' : 'Switch language to Turkish'}
          accessibilityState={{ selected: language === 'tr' }}
          hitSlop={8}
        >
          <Text style={[styles.langText, { color: language === 'tr' ? '#ffffff' : theme.colors.textSecondary }]}>
            TR
          </Text>
        </Pressable>
        <Pressable
          style={[
            styles.langBtn,
            language === 'en' && { backgroundColor: theme.colors.accent, borderColor: theme.colors.accent },
          ]}
          onPress={() => setLanguage('en')}
          testID="utility-language-en"
          accessibilityRole="button"
          accessibilityLabel={language === 'tr' ? 'Ingilizce sec' : 'Switch language to English'}
          accessibilityState={{ selected: language === 'en' }}
          hitSlop={8}
        >
          <Text style={[styles.langText, { color: language === 'en' ? '#ffffff' : theme.colors.textSecondary }]}>
            EN
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    marginTop: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  themeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  iconBubble: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeText: { fontSize: 13, fontWeight: '700' },
  langSwitch: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 12,
    padding: 3,
    gap: 4,
  },
  langBtn: {
    borderRadius: 9,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  langText: { fontSize: 12, fontWeight: '700' },
});
