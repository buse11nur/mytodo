import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

export const PomodoroTimer = ({ isDark }: { isDark: boolean }) => {
  const [seconds, setSeconds] = useState(25 * 60);
  const [isActive, setIsActive] = useState(false);

  useEffect(() => {
    let interval: any;
    if (isActive && seconds > 0) {
      interval = setInterval(() => setSeconds(s => s - 1), 1000);
    } else if (seconds === 0) setIsActive(false);
    return () => clearInterval(interval);
  }, [isActive, seconds]);

  const formatTime = (s: number) => {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const theme = {
    text: isDark ? '#f8fafc' : '#1e293b',
    card: isDark ? '#1e293b' : '#ffffff',
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.card }]}>
      <Text style={styles.label}>🎯 ODAKLANMA MODU</Text>
      <Text style={[styles.timerText, { color: theme.text }]}>{formatTime(seconds)}</Text>
      <View style={styles.controls}>
        <Pressable onPress={() => setIsActive(!isActive)} style={[styles.btn, { backgroundColor: isActive ? '#ef4444' : '#6366f1' }]}>
          <Text style={styles.btnText}>{isActive ? 'DURDUR' : 'BAŞLAT'}</Text>
        </Pressable>
        <Pressable onPress={() => { setIsActive(false); setSeconds(25 * 60); }} style={styles.resetBtn}>
          <Text style={{ color: isDark ? '#94a3b8' : '#64748b', fontWeight: 'bold' }}>SIFIRLA</Text>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { padding: 20, borderRadius: 24, alignItems: 'center', marginBottom: 20, elevation: 8 },
  label: { fontSize: 10, fontWeight: '900', color: '#6366f1', letterSpacing: 2, marginBottom: 5 },
  timerText: { fontSize: 48, fontWeight: '300' },
  controls: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
  btn: { paddingVertical: 10, paddingHorizontal: 25, borderRadius: 15, marginRight: 15 },
  btnText: { color: '#fff', fontWeight: 'bold' },
  resetBtn: { padding: 10 }
});