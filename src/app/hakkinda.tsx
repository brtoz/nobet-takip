import { Ionicons } from '@expo/vector-icons';
import * as Application from 'expo-application';
import Constants from 'expo-constants';
import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Card } from '@/components/Card';
import { PageHeader } from '@/components/PageHeader';
import { Screen } from '@/components/Screen';
import { CHANGELOG } from '@/lib/changelog';
import { useTheme } from '@/hooks/useTheme';
import { font, radius, spacing } from '@/theme';

type Icon = keyof typeof Ionicons.glyphMap;

const FEATURES: { icon: Icon; color: string; title: string; text: string }[] = [
  { icon: 'calendar', color: '#3B82F6', title: 'Takvim', text: '24/48, 24/72, 12/36, 5+2 ve özel sistemler' },
  { icon: 'timer', color: '#EF4444', title: 'Sayaçlar', text: 'Vardiya ve görevlere anlık geri sayım' },
  {
    icon: 'clipboard',
    color: '#0EA5E9',
    title: 'Görev mesajı',
    text: 'Yapıştır; nizamiye, devriye, YKN, okul ayrılsın',
  },
  { icon: 'notifications', color: '#F59E0B', title: 'Hatırlatma', text: 'Zamanında bildirim ve canlı görev çipi' },
  { icon: 'apps', color: '#22C55E', title: 'Widget', text: 'Ana ekranda bugün ve yarın' },
  { icon: 'partly-sunny', color: '#A855F7', title: 'Hava', text: 'Ayazda buzlanma ve kar uyarısı' },
];

const PRIVACY: [Icon, string][] = [
  [
    'shield-checkmark-outline',
    'Görev programınız internete gönderilmez; tüm bilgiler yalnızca bu cihazda saklanır ve cihaz yedeklemesine dahil edilmez.',
  ],
  ['document-lock-outline', 'Görev mesajlarından yalnızca tür ve saat kaydedilir; isim, birlik, plaka saklanmaz.'],
  [
    'location-outline',
    'Hava durumu açıksa yaklaşık konum (≈1 km) hava servisine (Open-Meteo) ve ilçe adı için telefonun konum servisine gönderilir. Son yaklaşık konum yalnızca bu telefonda tutulur, hava kapatılınca silinir.',
  ],
  ['person-remove-outline', 'Hesap, reklam ve kullanım takibi yoktur; geliştiriciye hiçbir veri iletilmez.'],
  [
    'information-circle-outline',
    'Resmî bir uygulama değildir; Jandarma Genel Komutanlığı veya herhangi bir kamu kurumuyla bağlantısı yoktur. Görev saatlerinde resmî çizelge esastır.',
  ],
];

export default function AboutScreen() {
  const c = useTheme();
  const version = Application.nativeApplicationVersion ?? Constants.expoConfig?.version ?? '1.0.16';
  const [latest, ...older] = CHANGELOG;

  return (
    <Screen>
      <PageHeader title="Hakkında" />

      <Animated.View entering={FadeInDown} style={styles.hero}>
        <Image source={require('../../assets/icon.png')} style={styles.logo} />
        <Text style={[font.title, { color: c.text, textAlign: 'center' }]}>Nöbet Takip</Text>
        <Text style={[font.small, { color: c.textMuted, textAlign: 'center' }]}>
          Vardiya, nöbet ve görev planlayıcı
        </Text>
        <View style={[styles.versionPill, { backgroundColor: c.surfaceHigh, borderColor: c.border }]}>
          <Text style={[font.small, { color: c.text, fontWeight: '700' }]}>Sürüm {version}</Text>
        </View>
      </Animated.View>

      <View style={styles.grid}>
        {FEATURES.map((f, i) => (
          <Animated.View key={f.title} entering={FadeInDown.delay(40 * i)} style={styles.cell}>
            <Card style={styles.featureCard}>
              <View style={[styles.featureIcon, { backgroundColor: f.color }]}>
                <Ionicons name={f.icon} size={18} color="#fff" />
              </View>
              <Text
                style={[font.body, { color: c.text, fontWeight: '700' }]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
              >
                {f.title}
              </Text>
              <Text style={[font.small, { color: c.textMuted }]} numberOfLines={4}>
                {f.text}
              </Text>
            </Card>
          </Animated.View>
        ))}
      </View>

      <Card style={{ gap: spacing.sm }}>
        <View style={styles.rowBetween}>
          <Text style={[font.heading, { color: c.text }]}>Yenilikler</Text>
          <Text style={[font.small, { color: c.accent, fontWeight: '700' }]}>{latest.version}</Text>
        </View>
        {latest.notes.map((n) => (
          <View key={n} style={styles.line}>
            <Ionicons name="checkmark-circle" size={16} color="#22C55E" style={{ marginTop: 2 }} />
            <Text style={[font.small, { color: c.text, flex: 1 }]}>{n}</Text>
          </View>
        ))}
        {older.map((r) => (
          <Text key={r.version} style={[font.small, { color: c.textFaint }]}>
            {r.version} · {r.notes.join(', ')}
          </Text>
        ))}
      </Card>

      <Card style={{ gap: spacing.sm }}>
        <Text style={[font.heading, { color: c.text }]}>Gizlilik</Text>
        {PRIVACY.map(([icon, text]) => (
          <View key={text} style={styles.line}>
            <Ionicons name={icon} size={16} color={c.textMuted} style={{ marginTop: 2 }} />
            <Text style={[font.small, { color: c.textMuted, flex: 1 }]}>{text}</Text>
          </View>
        ))}
      </Card>

      <Text style={[font.small, { color: c.textFaint, textAlign: 'center' }]}>
        Kişisel planlama amaçlıdır; resmî bir kurum uygulaması değildir.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: 6, paddingVertical: spacing.md },
  logo: { width: 96, height: 96, borderRadius: radius.xl, marginBottom: spacing.sm },
  versionPill: { marginTop: 4, paddingHorizontal: 12, paddingVertical: 5, borderRadius: radius.pill, borderWidth: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -spacing.xs },
  cell: { width: '50%', padding: spacing.xs },
  featureCard: { gap: 6, flex: 1, padding: spacing.md },
  featureIcon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  line: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
});
