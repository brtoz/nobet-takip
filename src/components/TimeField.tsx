import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import Animated, { FadeIn, SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { TimeString } from '@/types';
import { formatTime, parseTime } from '@/lib/date';
import { useTheme } from '@/hooks/useTheme';
import { font, radius, spacing, fs } from '@/theme';
import { Button } from './Button';
import { PressableScale } from './PressableScale';

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5);
const ITEM_H = 48;

interface Props {
  label: string;
  value: TimeString;
  onChange: (t: TimeString) => void;
  accent?: string;
  hint?: string;
}

/** Bağımlılıksız saat seçici: dokununca alttan açılan saat/dakika listesi. */
export function TimeField({ label, value, onChange, accent, hint }: Props) {
  const c = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <>
      <PressableScale
        scaleTo={0.97}
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value}`}
        style={[styles.field, { backgroundColor: c.surface, borderColor: c.border }]}
      >
        <Text style={[font.caption, { color: c.textFaint, fontSize: fs(10) }]}>{label.toLocaleUpperCase('tr-TR')}</Text>
        <View style={styles.valueRow}>
          <Ionicons name="time-outline" size={18} color={accent ?? c.accent} />
          <Text style={[styles.value, { color: c.text }]}>{value}</Text>
        </View>
        {hint ? <Text style={[font.small, { color: c.textFaint, fontSize: fs(11) }]}>{hint}</Text> : null}
      </PressableScale>
      {open && (
        <TimePickerModal
          title={label}
          value={value}
          accent={accent ?? c.accent}
          onClose={() => setOpen(false)}
          onConfirm={(t) => {
            onChange(t);
            setOpen(false);
          }}
        />
      )}
    </>
  );
}

function TimePickerModal({
  title,
  value,
  accent,
  onClose,
  onConfirm,
}: {
  title: string;
  value: TimeString;
  accent: string;
  onClose: () => void;
  onConfirm: (t: TimeString) => void;
}) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const init = parseTime(value);
  const [h, setH] = useState(init.h);
  // Seçili dakika 5'in katı değilse en yakın değere yuvarla
  const [m, setM] = useState(Math.min(55, Math.round(init.m / 5) * 5));
  const hRef = useRef<ScrollViewInstance>(null);
  const mRef = useRef<ScrollViewInstance>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      hRef.current?.scrollTo({ y: Math.max(0, (init.h - 2) * ITEM_H), animated: false });
      mRef.current?.scrollTo({ y: Math.max(0, (Math.round(init.m / 5) - 2) * ITEM_H), animated: false });
    }, 50);
    return () => clearTimeout(t);
  }, [init.h, init.m]);

  const column = (
    items: number[],
    sel: number,
    set: (n: number) => void,
    ref: React.RefObject<ScrollViewInstance | null>,
    a11y: string,
  ) => (
    <ScrollView ref={ref} style={styles.col} showsVerticalScrollIndicator={false} nestedScrollEnabled>
      {items.map((n) => {
        const active = n === sel;
        return (
          <Pressable
            key={n}
            onPress={() => set(n)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            accessibilityLabel={`${n} ${a11y}`}
            style={[styles.option, active && { backgroundColor: accent }]}
          >
            <Text style={[styles.optionText, { color: active ? '#fff' : c.textMuted }]}>
              {String(n).padStart(2, '0')}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );

  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <Animated.View entering={FadeIn.duration(150)} style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Kapat" />
        <Animated.View
          entering={SlideInDown.springify().damping(20)}
          style={[
            styles.sheet,
            { backgroundColor: c.backgroundAlt, borderColor: c.border, paddingBottom: insets.bottom + spacing.lg },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: c.border }]} />
          <Text style={[font.heading, { color: c.text, textAlign: 'center' }]}>{title}</Text>
          <Text style={[styles.preview, { color: accent }]}>{formatTime(h, m)}</Text>
          <View style={styles.cols}>
            <View style={{ flex: 1 }}>
              <Text style={[font.caption, styles.colLabel, { color: c.textFaint }]}>SAAT</Text>
              {column(HOURS, h, setH, hRef, 'saat')}
            </View>
            <Text style={[styles.colon, { color: c.textFaint }]}>:</Text>
            <View style={{ flex: 1 }}>
              <Text style={[font.caption, styles.colLabel, { color: c.textFaint }]}>DAKİKA</Text>
              {column(MINUTES, m, setM, mRef, 'dakika')}
            </View>
          </View>
          <View style={styles.actions}>
            <Button title="Vazgeç" variant="secondary" onPress={onClose} style={{ flex: 1 }} />
            <Button title="Tamam" icon="checkmark" onPress={() => onConfirm(formatTime(h, m))} style={{ flex: 1 }} />
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  field: { flex: 1, borderWidth: 1, borderRadius: radius.md, padding: spacing.md, gap: 6 },
  valueRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  value: { fontSize: fs(24), fontWeight: '800', fontVariant: ['tabular-nums'] },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: {
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.md,
  },
  handle: { width: 44, height: 5, borderRadius: 3, alignSelf: 'center' },
  preview: { fontSize: fs(44), fontWeight: '800', textAlign: 'center', fontVariant: ['tabular-nums'] },
  cols: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  colLabel: { textAlign: 'center', marginBottom: 6, fontSize: fs(10) },
  col: { height: ITEM_H * 5 },
  colon: { fontSize: fs(28), fontWeight: '800', marginTop: 20 },
  option: {
    height: ITEM_H - 6,
    marginVertical: 3,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionText: { fontSize: fs(20), fontWeight: '700', fontVariant: ['tabular-nums'] },
  actions: { flexDirection: 'row', gap: spacing.sm },
});
