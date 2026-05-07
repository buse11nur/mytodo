import { AppTheme } from '@/constants/appTheme';
import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

interface FilterPillProps {
  label: string;
  active: boolean;
  onPress: () => void;
  theme: AppTheme;
  testID?: string;
}

export function FilterPill({ label, active, onPress, theme, testID }: FilterPillProps) {
  return (
    <Pressable
      onPress={onPress}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      hitSlop={8}
      style={({ pressed }) => [
        styles.pill,
        { borderColor: theme.colors.border, backgroundColor: theme.colors.surface },
        active && { borderColor: theme.colors.accent, backgroundColor: theme.colors.accentSoft },
        pressed && styles.pillPressed,
      ]}
    >
      <Text style={[styles.pillText, { color: active ? theme.colors.accent : theme.colors.textSecondary }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    borderWidth: 1,
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 12,
    minHeight: 36,
    justifyContent: 'center',
  },
  pillPressed: {
    transform: [{ scale: 0.98 }],
    opacity: 0.9,
  },
  pillText: { fontSize: 12, fontWeight: '700' },
});
