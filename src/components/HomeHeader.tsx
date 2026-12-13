import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { formatLongDate } from '@/lib/date';
import { useTheme } from '@/hooks/useTheme';
import { font, radius } from '@/theme';
import { IconButton } from './IconButton';

function greeting(h: number): string {
  if (h < 6) return 'İyi geceler';
  if (h < 12) return 'Günaydın';
  if (h < 18) return 'İyi günler';
  return 'İyi akşamlar';
}

interface Props {
  now: Date;
  name: string;
  rank: string;
  onShare: () => void;
}

export function HomeHeader({ now, name, rank, onShare }: Props) {
  const c = useTheme();
  const who = name || 'Komutanım';
  return (
    <View style={styles.row}>
      <LinearGradient colors={['#E5484D', '#7A1626']} style={styles.logo}>
        <Ionicons name="shield-checkmark" size={24} color="#fff" />
      </LinearGradient>
      <View style={{ flex: 1 }}>
        <Text style={[font.small, { color: c.textMuted }]}>
          {greeting(now.getHours())}
          {rank ? `, ${rank}` : ','}
        </Text>
        <Text style={[font.title, { color: c.text }]} numberOfLines={1}>
          {who} 👋
        </Text>
        <Text style={[font.small, { color: c.textFaint, marginTop: 2 }]}>{formatLongDate(now)}</Text>
      </View>
      {/* PRO rozeti için ayrılmış alan */}
      <View style={[styles.pro, { borderColor: 'rgba(245,196,81,0.4)' }]} accessibilityLabel="PRO (yakında)">
        <Ionicons name="star" size={11} color={c.gold} />
        <Text style={[font.caption, { color: c.gold, fontSize: 10 }]}>PRO</Text>
      </View>
      <IconButton icon="share-social-outline" label="Paylaş" onPress={onShare} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  logo: { width: 48, height: 48, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  pro: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
    backgroundColor: 'rgba(245,196,81,0.1)',
  },
});
