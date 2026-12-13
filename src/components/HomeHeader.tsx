import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { formatLongDate } from '@/lib/date';
import { useTheme } from '@/hooks/useTheme';
import { font, radius } from '@/theme';

function greeting(h: number): string {
  if (h < 6) return 'İyi geceler';
  if (h < 12) return 'Günaydın';
  if (h < 18) return 'İyi günler';
  return 'İyi akşamlar';
}

interface Props {
  now: Date;
  name: string;
}

export function HomeHeader({ now, name }: Props) {
  const c = useTheme();
  const who = name || 'Komutanım';
  return (
    <View style={styles.row}>
      <Image source={require('../../assets/icon.png')} style={styles.logo} accessibilityIgnoresInvertColors />
      <View style={{ flex: 1 }}>
        <Text style={[font.small, { color: c.textMuted }]} numberOfLines={1}>
          {greeting(now.getHours())},
        </Text>
        <Text style={[font.title, { color: c.text }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
          {who} 👋
        </Text>
        <Text style={[font.small, { color: c.textFaint, marginTop: 2 }]}>{formatLongDate(now)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  logo: { width: 48, height: 48, borderRadius: radius.md },
});
