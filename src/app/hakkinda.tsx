import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Card } from '@/components/Card';
import { PageHeader } from '@/components/PageHeader';
import { Screen } from '@/components/Screen';
import { useTheme } from '@/hooks/useTheme';
import { brand, font, radius, spacing } from '@/theme';

const FEATURES: [keyof typeof Ionicons.glyphMap, string][] = [
  ['calendar', 'Pazartesi başlangıçlı aylık görev takvimi'],
  ['repeat', 'Tekrarlayan vardiya düzenleri (24/48, 5+2 …)'],
  ['timer', 'Saniyelik geri sayım sayaçları'],
  ['notifications', 'Nöbet, mesai ve istirahat hatırlatmaları'],
  ['cloud-offline', 'İnternetsiz çalışır, veriler cihazda saklanır'],
  ['save', 'JSON yedekleme ve geri yükleme'],
];

export default function AboutScreen() {
  const c = useTheme();
  const version = Constants.expoConfig?.version ?? '1.0.0';
  return (
    <Screen>
      <PageHeader title="Hakkında" />
      <View style={styles.hero}>
        <LinearGradient colors={c.primaryGradient} style={[styles.logo, { borderWidth: 1, borderColor: brand.red }]}>
          <Ionicons name="shield-checkmark" size={44} color="#fff" />
        </LinearGradient>
        <Text style={[font.title, { color: c.text }]}>Jandarma Nöbet Takip</Text>
        <Text style={[font.small, { color: c.textMuted }]}>Sürüm {version}</Text>
      </View>
      <Card style={{ gap: spacing.md }}>
        {FEATURES.map(([icon, text]) => (
          <View key={text} style={styles.feature}>
            <Ionicons name={icon} size={18} color={c.accent} />
            <Text style={[font.small, { color: c.text, flex: 1 }]}>{text}</Text>
          </View>
        ))}
      </Card>
      <Text style={[font.small, { color: c.textFaint, textAlign: 'center' }]}>
        Bu uygulama kişisel görev planlama amaçlıdır ve resmî bir kurum uygulaması değildir. Tüm veriler yalnızca bu
        cihazda saklanır.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: 6, paddingVertical: spacing.lg },
  logo: {
    width: 88,
    height: 88,
    borderRadius: radius.xl,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  feature: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});
