import React from 'react';
import { DimensionValue, Platform, StyleSheet, Text, View } from 'react-native';
import { ITask } from '../types/task';

export const TaskStats = ({ tasks = [], isDark }: { tasks: ITask[], isDark: boolean }) => {
  // tasks gelmezse uygulama çökmesin diye varsayılan değer [] verdik
  const total = tasks?.length || 0;
  
  const catStats = {
    İş: tasks?.filter(t => t.category === 'İş').length || 0,
    Kişisel: tasks?.filter(t => t.category === 'Kişisel').length || 0,
    Alışveriş: tasks?.filter(t => t.category === 'Alışveriş').length || 0,
    Diğer: tasks?.filter(t => t.category === 'Diğer').length || 0,
  };

  const theme = {
    card: isDark ? '#1e293b' : '#ffffff',
    text: isDark ? '#f8fafc' : '#1e293b',
    sub: isDark ? '#94a3b8' : '#64748b',
    barBg: isDark ? '#334155' : '#f1f5f9'
  };

  const getBarWidth = (count: number): DimensionValue => {
    if (total === 0) return '0%';
    const percentage = (count / total) * 100;
    // Web ve Mobil uyumu için string formatını garantiye alıyoruz
    return `${percentage}%` as DimensionValue;
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.card }]}>
      <Text style={[styles.title, { color: theme.text }]}>📊 Verimlilik Analizi</Text>
      
      {total === 0 ? (
        <Text style={{ color: theme.sub, textAlign: 'center', marginVertical: 10 }}>
          Henüz veri yok ✨
        </Text>
      ) : (
        <View style={styles.chartArea}>
          {Object.entries(catStats).map(([key, value]) => (
            <View key={key} style={styles.statRow}>
              <View style={styles.labelRow}>
                <Text style={[styles.catName, { color: theme.text }]}>{key}</Text>
                <Text style={[styles.catValue, { color: theme.sub }]}>{value} görev</Text>
              </View>
              <View style={[styles.barBg, { backgroundColor: theme.barBg }]}>
                <View 
                  style={[
                    styles.barFill, 
                    { 
                      width: getBarWidth(value),
                      backgroundColor: 
                        key === 'İş' ? '#6366f1' : 
                        key === 'Kişisel' ? '#ec4899' : 
                        key === 'Alışveriş' ? '#f59e0b' : '#10b981'
                    }
                  ]} 
                />
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { 
    padding: 20, 
    borderRadius: 24, 
    marginBottom: 20, 
    backgroundColor: '#fff', // Tema rengini yukarıdan alıyorsun zaten
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
      web: {
        // ARTIK shadow... DEĞİL, boxShadow KULLANIYORUZ:
        boxShadow: '0px 4px 12px rgba(0, 0, 0, 0.1)',
      }
    })
  },
  title: { fontSize: 18, fontWeight: '800', marginBottom: 15 },
  chartArea: { 
    // gap özelliği bazı eski tarayıcılarda sorun çıkarabilir, 
    // bu yüzden margin kullanmak daha güvenlidir ama modern bir yapıda kalsın
  },
  statRow: { marginBottom: 12 },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  catName: { fontSize: 13, fontWeight: '700' },
  catValue: { fontSize: 12, fontWeight: '600' },
  barBg: { height: 8, borderRadius: 4, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 4 }
});