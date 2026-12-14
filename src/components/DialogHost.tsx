import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { closeDialog, subscribeDialogs, type DialogRequest, type DialogTone } from '@/lib/dialog';
import { font, radius, shadow, spacing } from '@/theme';
import { Button } from './Button';

const TONES: Record<DialogTone, { icon: keyof typeof Ionicons.glyphMap; color: string }> = {
  info: { icon: 'information-circle', color: '#3B82F6' },
  success: { icon: 'checkmark-circle', color: '#22C55E' },
  warning: { icon: 'alert-circle', color: '#F59E0B' },
  error: { icon: 'trash', color: '#FF4D4F' },
};

/** Temaya uygun uyarı/onay penceresi; animasyonsuz açılır. Kök düzende bir kez bulunur. */
export function DialogHost() {
  const c = useTheme();
  const [queue, setQueue] = useState<DialogRequest[]>([]);
  useEffect(() => subscribeDialogs(setQueue), []);
  const d = queue[0];
  if (!d) return null;
  const tone = TONES[d.tone];
  const cancel = d.buttons.find((b) => b.style === 'cancel');

  return (
    <Modal transparent animationType="none" statusBarTranslucent onRequestClose={() => closeDialog(d.id, cancel)}>
      <Pressable style={styles.backdrop} onPress={() => closeDialog(d.id, cancel)} accessibilityLabel="Kapat">
        <Pressable
          style={[styles.card, shadow.card, { backgroundColor: c.surface, borderColor: c.border }]}
          accessibilityRole="alert"
          // Kartın içine dokunmak pencereyi kapatmasın
          onPress={() => undefined}
        >
          <View style={[styles.iconWrap, { backgroundColor: `${tone.color}22` }]}>
            <Ionicons name={tone.icon} size={30} color={tone.color} />
          </View>
          <Text style={[font.heading, styles.center, { color: c.text }]}>{d.title}</Text>
          {!!d.message && (
            <Text style={[font.body, styles.center, { color: c.textMuted, fontWeight: '400' }]}>{d.message}</Text>
          )}
          <View style={styles.buttons}>
            {d.buttons.map((b) => (
              <Button
                key={b.text}
                title={b.text}
                variant={b.style === 'cancel' ? 'secondary' : b.style === 'destructive' ? 'danger' : 'primary'}
                onPress={() => closeDialog(d.id, b)}
                style={styles.button}
              />
            ))}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,20,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: spacing.xl,
    gap: spacing.md,
    alignItems: 'center',
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: { textAlign: 'center' },
  buttons: { flexDirection: 'row', gap: spacing.sm, alignSelf: 'stretch', marginTop: spacing.xs },
  button: { flex: 1 },
});
