import React, { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
  useColorScheme
} from 'react-native';
import { PomodoroTimer } from '../../components/PomodoroTimer';
import { TaskItem } from '../../components/TaskItem';
import { TaskStats } from '../../components/TaskStats';
import { useTaskStore } from '../../store/useTaskStore';
import { CategoryType } from '../../types/task';

export default function HomeScreen() {
  const systemTheme = useColorScheme();
  const [isDark, setIsDark] = useState(systemTheme === 'dark');
  const [inputValue, setInputValue] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryType>('İş');
  
  // Hydration hatasını önlemek için (Zustand persist kullanıyorsan kritik)
  const [hasHydrated, setHasHydrated] = useState(false);
  const { tasks, addTask, toggleTask, deleteTask } = useTaskStore();

  useEffect(() => {
    setHasHydrated(true);
  }, []);

  const categories: {name: CategoryType, icon: string, color: string}[] = [
    { name: 'İş', icon: '💼', color: '#6366f1' },
    { name: 'Kişisel', icon: '🏠', color: '#ec4899' },
    { name: 'Alışveriş', icon: '🛒', color: '#f59e0b' },
    { name: 'Diğer', icon: '✨', color: '#10b981' },
  ];

  const stats = useMemo(() => {
    // Tasks undefined gelirse boş array kabul et
    const currentTasks = tasks || [];
    const total = currentTasks.length;
    const completed = currentTasks.filter(t => t.isCompleted).length;
    return { total, completed };
  }, [tasks]);

  const handleAdd = () => {
    const trimmed = inputValue.trim();
    if (trimmed.length > 0) {
      addTask(trimmed, selectedCategory);
      setInputValue('');
      Keyboard.dismiss();
    }
  };

  const theme = {
    bg: isDark ? '#0f172a' : '#f8fafc',
    text: isDark ? '#f8fafc' : '#1e293b',
    card: isDark ? '#1e293b' : '#ffffff',
    border: isDark ? '#334155' : '#e2e8f0',
    subText: isDark ? '#94a3b8' : '#64748b'
  };

  // Veri yüklenene kadar beyaz ekran kalmasın diye arka plan rengiyle bir View dönüyoruz
  if (!hasHydrated) {
    return <View style={{ flex: 1, backgroundColor: isDark ? '#0f172a' : '#f8fafc' }} />;
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <View style={styles.contentWrapper}>
          <FlatList
            data={tasks || []}
            keyExtractor={(item) => item.id}
            initialNumToRender={10}
            ListHeaderComponent={() => (
              <View style={styles.headerArea}>
                <View style={styles.titleRow}>
                  <View>
                    <Text style={[styles.title, { color: theme.text }]}>Task Pro</Text>
                    <Text style={[styles.subtitle, { color: theme.subText }]}>
                      {stats.total - stats.completed} görev bekliyor
                    </Text>
                  </View>
                  <Pressable 
                    onPress={() => setIsDark(!isDark)} 
                    style={[styles.themeBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
                  >
                    <Text style={{ fontSize: 20 }}>{isDark ? '☀️' : '🌙'}</Text>
                  </Pressable>
                </View>

                <PomodoroTimer isDark={isDark} />
                <TaskStats tasks={tasks || []} isDark={isDark} />
              </View>
            )}
            renderItem={({ item }) => (
              <TaskItem item={item} isDark={isDark} onToggle={toggleTask} onDelete={deleteTask} />
            )}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={() => (
              <View style={styles.empty}>
                <Text style={{ fontSize: 40 }}>🎯</Text>
                <Text style={[styles.emptyText, { color: theme.subText }]}>Hadi, bir şeyler planla!</Text>
              </View>
            )}
          />
        </View>

        {/* Giriş Alanı */}
        <View style={[styles.inputContainer, { backgroundColor: theme.bg, borderTopColor: theme.border }]}>
          <View style={styles.catRow}>
            {categories.map((cat) => (
              <Pressable 
                key={cat.name} 
                onPress={() => setSelectedCategory(cat.name)} 
                style={[
                  styles.catItem, 
                  { backgroundColor: theme.card, borderColor: theme.border },
                  selectedCategory === cat.name && { backgroundColor: cat.color, borderColor: cat.color }
                ]}
              >
                <Text style={styles.catIcon}>{cat.icon}</Text>
                <Text style={[styles.catLabel, selectedCategory === cat.name && { color: '#fff' }]}>
                  {cat.name}
                </Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.inputRow}>
            <TextInput 
              value={inputValue} 
              onChangeText={setInputValue} 
              placeholder="Yeni görev..." 
              placeholderTextColor={isDark ? '#94a3b8' : '#64748b'}
              style={[styles.textInput, { backgroundColor: theme.card, color: theme.text, borderColor: theme.border }]} 
            />
            <Pressable 
              onPress={handleAdd} 
              style={[styles.addBtn, !inputValue.trim() && { opacity: 0.5 }]}
              disabled={!inputValue.trim()}
            >
              <Text style={styles.addBtnText}>+</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1,
    // Web uyumu için maxWidth ekledik
    maxWidth: Platform.OS === 'web' ? 500 : '100%',
    alignSelf: 'center',
    width: '100%'
  },
  contentWrapper: { 
    flex: 1 
  },
  headerArea: { 
    paddingHorizontal: 20, 
    paddingTop: Platform.OS === 'web' ? 20 : 10 
  },
  titleRow: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    marginBottom: 20 
  },
  title: { fontSize: 32, fontWeight: '900' },
  subtitle: { fontSize: 14, fontWeight: '600' },
  themeBtn: { 
    width: 45, 
    height: 45, 
    borderRadius: 12, 
    justifyContent: 'center', 
    alignItems: 'center', 
    borderWidth: 1 
  },
  listContent: { 
    paddingHorizontal: 20, 
    paddingBottom: 40 
  },
  empty: { 
    alignItems: 'center', 
    marginTop: 50 
  },
  emptyText: { 
    fontSize: 16, 
    fontWeight: '600', 
    marginTop: 10 
  },
  inputContainer: { 
    paddingHorizontal: 20, 
    paddingVertical: 15, 
    borderTopWidth: 1,
    paddingBottom: Platform.OS === 'ios' ? 20 : 15 // iOS'ta home bar için pay
  },
  catRow: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    marginBottom: 12 
  },
  catItem: { 
    flex: 0.23, 
    paddingVertical: 10, 
    borderRadius: 15, 
    alignItems: 'center', 
    borderWidth: 1 
  },
  catIcon: { fontSize: 16 },
  catLabel: { fontSize: 10, fontWeight: 'bold', marginTop: 2, color: '#888' },
  inputRow: { flexDirection: 'row', alignItems: 'center' },
  textInput: { 
    flex: 1, 
    height: 50, 
    borderRadius: 15, 
    paddingHorizontal: 15, 
    fontSize: 16, 
    borderWidth: 1 
  },
  addBtn: { 
    width: 50, 
    height: 50, 
    borderRadius: 15, 
    backgroundColor: '#6366f1', 
    marginLeft: 10, 
    justifyContent: 'center', 
    alignItems: 'center' 
  },
  addBtnText: { color: '#fff', fontSize: 24, fontWeight: 'bold' }
});