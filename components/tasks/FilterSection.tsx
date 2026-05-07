import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AppTheme } from '@/constants/appTheme';
import React, { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

interface FilterSectionProps {
  title: string;
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  theme: AppTheme;
  children: ReactNode;
}

export function FilterSection({ title, icon, theme, children }: FilterSectionProps) {
  return (
    <View style={styles.filterSection}>
      <View style={styles.filterHeader}>
        <MaterialCommunityIcons name={icon} size={14} color={theme.colors.textSecondary} />
        <Text style={[styles.filterTitle, { color: theme.colors.textSecondary }]}>{title}</Text>
      </View>
      <View style={styles.chipWrap}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  filterSection: {
    gap: 8,
  },
  filterHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  filterTitle: {
    fontSize: 12,
    fontWeight: '700',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});
