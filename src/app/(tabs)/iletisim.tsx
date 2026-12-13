import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Card } from '@/components/Card';
import { PressableScale } from '@/components/PressableScale';
import { Screen } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import { errorMessage, showAlert } from '@/lib/dialog';
import { useTheme } from '@/hooks/useTheme';
import { brand, font, radius, shadow, spacing } from '@/theme';

type IconName = keyof typeof Ionicons.glyphMap;

const EMERGENCY: { number: string; title: string; desc: string; colors: [string, string]; icon: IconName }[] = [
  { number: '112', title: 'Acil Çağrı', desc: 'Tüm acil durumlar', colors: [brand.red, brand.redDark], icon: 'medkit' },
  {
    number: '156',
    title: 'Jandarma',
    desc: "112'ye yönlendirilir",
    colors: [brand.navy, brand.navyDark],
    icon: 'shield',
  },
];

/** Kişisel cihaz kullanımı için temel güvenlik hatırlatmaları. */
const SECURITY_TIPS: { icon: IconName; title: string; text: string }[] = [
  {
    icon: 'lock-closed',
    title: 'Görev bilgisi paylaşmayın',
    text: 'Nöbet saatlerinizi, görev yerinizi ve devriye bilgilerini sosyal medyada veya mesajlaşma gruplarında paylaşmayın.',
  },
  {
    icon: 'location',
    title: 'Konum servislerine dikkat',
    text: 'Görev bölgesinde uygulamaların konum erişimini kapatın; fotoğraflardaki konum etiketini devre dışı bırakın.',
  },
  {
    icon: 'people',
    title: 'Kişi ve birlik bilgisi',
    text: 'Komutan, personel ve birlik iletişim bilgilerini kişisel uygulamalarda listelemeyin.',
  },
  {
    icon: 'phone-portrait',
    title: 'Cihaz güvenliği',
    text: 'Ekran kilidi kullanın, uygulamaları yalnızca resmî mağazalardan veya güvendiğiniz kaynaktan yükleyin.',
  },
  {
    icon: 'warning',
    title: 'Şüpheli temaslar',
    text: 'Görevinizle ilgili bilgi almaya çalışan şüpheli kişi, arama veya mesajları komuta zincirine bildirin.',
  },
];

async function call(number: string) {
  try {
    await Linking.openURL(`tel:${number}`);
  } catch (e) {
    showAlert('Arama başlatılamadı', errorMessage(e));
  }
}

export default function ContactScreen() {
  const c = useTheme();
  return (
    <Screen tab>
      <View>
        <Text style={[font.title, { color: c.text }]}>İletişim</Text>
        <Text style={[font.small, { color: c.textMuted }]}>Acil numaralar ve güvenlik hatırlatmaları</Text>
      </View>

      <View style={styles.emRow}>
        {EMERGENCY.map((e, i) => (
          <Animated.View key={e.number} entering={FadeInDown.delay(i * 80)} style={{ flex: 1 }}>
            <PressableScale
              onPress={() => call(e.number)}
              accessibilityRole="button"
              accessibilityLabel={`${e.title} ${e.number} ara`}
            >
              <LinearGradient colors={e.colors} style={[styles.em, shadow.card]}>
                <Ionicons name={e.icon} size={22} color="#fff" />
                <Text style={styles.emNum}>{e.number}</Text>
                <Text style={[font.body, { color: '#fff', fontWeight: '800' }]}>{e.title}</Text>
                <Text style={[font.small, { color: 'rgba(255,255,255,0.75)', fontSize: 11 }]}>{e.desc}</Text>
              </LinearGradient>
            </PressableScale>
          </Animated.View>
        ))}
      </View>

      <SectionHeader title="Güvenlik Hatırlatmaları" />
      <Card style={{ paddingVertical: spacing.sm }}>
        {SECURITY_TIPS.map((t, i) => (
          <Animated.View
            key={t.title}
            entering={FadeInDown.delay(120 + i * 60)}
            style={[
              styles.tip,
              i < SECURITY_TIPS.length - 1 && {
                borderBottomWidth: StyleSheet.hairlineWidth,
                borderBottomColor: c.border,
              },
            ]}
          >
            <View style={[styles.tipIcon, { backgroundColor: c.surfaceHigh }]}>
              <Ionicons name={t.icon} size={18} color={c.gold} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[font.body, { color: c.text, fontWeight: '700' }]}>{t.title}</Text>
              <Text style={[font.small, { color: c.textMuted }]}>{t.text}</Text>
            </View>
          </Animated.View>
        ))}
      </Card>

      <Card style={styles.privacy}>
        <Ionicons name="shield-checkmark" size={22} color={c.gold} />
        <Text style={[font.small, { color: c.textMuted, flex: 1 }]}>
          Görev programınız internete gönderilmez; tüm bilgiler yalnızca bu cihazda saklanır ve cihaz yedeklemesine
          dahil edilmez. Hava durumunu açarsanız yalnızca yaklaşık konumunuz (~1 km) hava durumu servisine (Open-Meteo)
          iletilir; konum kaydedilmez.
        </Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  emRow: { flexDirection: 'row', gap: spacing.sm + 2 },
  em: { borderRadius: radius.lg, padding: spacing.lg, gap: 2, minHeight: 150 },
  emNum: { color: '#fff', fontSize: 36, fontWeight: '900', letterSpacing: 1, marginTop: 6 },
  tip: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md, paddingVertical: spacing.md },
  tipIcon: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  privacy: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});
