import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, { FadeInLeft, FadeOutRight, Layout } from 'react-native-reanimated';
import { ITask } from '../types/task';

interface Props {
  item: ITask;
  isDark: boolean;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}

export const TaskItem = React.memo(({ item, isDark, onToggle, onDelete }: Props) => {
  const getCategoryColor = (cat: string) => {
    switch(cat) {
      case 'İş': return '#6366f1';
      case 'Kişisel': return '#ec4899';
      case 'Alışveriş': return '#f59e0b';
      default: return '#10b981';
    }
  };

  const theme = {
    card: isDark ? '#1e293b' : '#ffffff',
    text: isDark ? '#f8fafc' : '#1e293b',
    sub: isDark ? '#94a3b8' : '#64748b'
  };

  return (
    <Animated.View 
      entering={FadeInLeft} exiting={FadeOutRight} layout={Layout.springify()} 
      style={[styles.card, { backgroundColor: theme.card }, item.isCompleted && { opacity: 0.5 }]}
    >
      <TouchableOpacity style={styles.content} onPress={() => onToggle(item.id)}>
        <View style={[styles.circle, { borderColor: getCategoryColor(item.category) }, item.isCompleted && { backgroundColor: getCategoryColor(item.category) }]} />
        <View style={{ flex: 1 }}>
          <Text style={[styles.text, { color: theme.text }, item.isCompleted && styles.completedText]}>{item.title}</Text>
          <Text style={[styles.categoryLabel, { color: getCategoryColor(item.category) }]}>{item.category}</Text>
        </View>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => onDelete(item.id)}><Text style={styles.deleteBtn}>🗑️</Text></TouchableOpacity>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  card: { padding: 16, borderRadius: 20, flexDirection: 'row', marginBottom: 12, alignItems: 'center', elevation: 4, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 10 },
  content: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  circle: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, marginRight: 15 },
  text: { fontSize: 16, fontWeight: '700' },
  completedText: { textDecorationLine: 'line-through' },
  categoryLabel: { fontSize: 10, fontWeight: '800', marginTop: 2, textTransform: 'uppercase' },
  deleteBtn: { fontSize: 20, marginLeft: 10 }
});