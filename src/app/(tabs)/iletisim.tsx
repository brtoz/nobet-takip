import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { IconButton } from '@/components/IconButton';
import { PressableScale } from '@/components/PressableScale';
import { Screen } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import { TextField } from '@/components/TextField';
import { createId } from '@/lib/id';
import { confirmAction, showAlert } from '@/lib/dialog';
import { useAppStore } from '@/store/AppStore';
import { useTheme } from '@/hooks/useTheme';
import type { Contact } from '@/types';
import { font, radius, shadow, spacing } from '@/theme';

const EMERGENCY: {
  number: string;
  title: string;
  desc: string;
  colors: [string, string];
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  { number: '112', title: 'Acil Çağrı', desc: 'Tüm acil durumlar', colors: ['#E5484D', '#8E1C2B'], icon: 'medkit' },
  { number: '156', title: 'Jandarma', desc: "112'ye yönlendirilir", colors: ['#3B82F6', '#1E3A8A'], icon: 'shield' },
];

const FEEDBACK_URL = 'https://github.com/brtoz/nobet-takip/issues';

async function open(url: string) {
  try {
    await Linking.openURL(url);
  } catch (e) {
    showAlert('Açılamadı', e instanceof Error ? e.message : `Bu cihaz ${url} adresini açamıyor.`);
  }
}

const telUrl = (phone: string) => `tel:${phone.replace(/[^\d+*#]/g, '')}`;

export default function ContactScreen() {
  const { data, upsertContact, deleteContact } = useAppStore();
  const c = useTheme();
  const [editing, setEditing] = useState<Contact | null>(null);
  const [form, setForm] = useState({ name: '', role: '', phone: '' });

  const startNew = () => {
    setEditing({ id: createId('c'), name: '', role: '', phone: '' });
    setForm({ name: '', role: '', phone: '' });
  };
  const startEdit = (x: Contact) => {
    setEditing(x);
    setForm({ name: x.name, role: x.role, phone: x.phone });
  };
  const save = () => {
    if (!editing) return;
    const phone = form.phone.replace(/[^\d+*#() -]/g, '').trim();
    if (!form.name.trim() || phone.replace(/\D/g, '').length < 3) {
      showAlert('Eksik bilgi', 'Ad ve geçerli bir telefon numarası girin.');
      return;
    }
    upsertContact({ id: editing.id, name: form.name.trim(), role: form.role.trim(), phone });
    setEditing(null);
  };
  const remove = (x: Contact) =>
    confirmAction({
      title: 'Kişiyi sil',
      message: `${x.name} rehberden silinsin mi?`,
      confirmText: 'Sil',
      destructive: true,
      onConfirm: () => deleteContact(x.id),
    });

  return (
    <Screen tab>
      <View>
        <Text style={[font.title, { color: c.text }]}>İletişim</Text>
        <Text style={[font.small, { color: c.textMuted }]}>Acil numaralar ve birlik rehberiniz</Text>
      </View>

      <View style={styles.emRow}>
        {EMERGENCY.map((e, i) => (
          <Animated.View key={e.number} entering={FadeInDown.delay(i * 80)} style={{ flex: 1 }}>
            <PressableScale
              onPress={() => open(`tel:${e.number}`)}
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

      <SectionHeader
        title="Rehberim"
        right={
          !editing ? (
            <PressableScale
              onPress={startNew}
              style={[styles.add, { borderColor: c.border, backgroundColor: c.surface }]}
            >
              <Ionicons name="person-add-outline" size={14} color={c.accent} />
              <Text style={[font.small, { color: c.accent, fontWeight: '700' }]}>Kişi ekle</Text>
            </PressableScale>
          ) : undefined
        }
      />

      {editing && (
        <Animated.View entering={FadeInDown} exiting={FadeOut}>
          <Card style={{ gap: spacing.md }}>
            <TextField
              label="Ad Soyad"
              value={form.name}
              onChangeText={(v) => setForm((f) => ({ ...f, name: v }))}
              placeholder="Ör. Ahmet Yılmaz"
              maxLength={60}
              autoCapitalize="words"
            />
            <TextField
              label="Görev / Unvan"
              value={form.role}
              onChangeText={(v) => setForm((f) => ({ ...f, role: v }))}
              placeholder="Ör. Karakol Komutanı"
              maxLength={60}
            />
            <TextField
              label="Telefon"
              value={form.phone}
              onChangeText={(v) => setForm((f) => ({ ...f, phone: v }))}
              placeholder="05xx xxx xx xx"
              keyboardType="phone-pad"
              maxLength={30}
            />
            <View style={styles.formActions}>
              <Button title="Vazgeç" variant="secondary" onPress={() => setEditing(null)} style={{ flex: 1 }} />
              <Button title="Kaydet" icon="checkmark" onPress={save} style={{ flex: 1 }} />
            </View>
          </Card>
        </Animated.View>
      )}

      <Card style={{ paddingVertical: data.contacts.length ? spacing.sm : spacing.lg }}>
        {data.contacts.length === 0 && (
          <View style={styles.empty}>
            <Ionicons name="people-outline" size={32} color={c.textFaint} />
            <Text style={[font.small, { color: c.textMuted, textAlign: 'center' }]}>
              Komutanlarınızı, nöbetçi amirini veya sık aradığınız kişileri ekleyin; tek dokunuşla arayın.
            </Text>
          </View>
        )}
        {data.contacts.map((x, i) => (
          <Animated.View
            key={x.id}
            layout={LinearTransition}
            style={[
              styles.contact,
              i < data.contacts.length - 1 && {
                borderBottomWidth: StyleSheet.hairlineWidth,
                borderBottomColor: c.border,
              },
            ]}
          >
            <PressableScale
              scaleTo={0.98}
              onPress={() => startEdit(x)}
              onLongPress={() => remove(x)}
              style={styles.contactMain}
              accessibilityHint="Düzenlemek için dokunun, silmek için basılı tutun"
            >
              <View style={[styles.avatar, { backgroundColor: c.surfaceHigh }]}>
                <Text style={[font.heading, { color: c.accent }]}>{x.name.charAt(0).toLocaleUpperCase('tr-TR')}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[font.body, { color: c.text, fontWeight: '700' }]}>{x.name}</Text>
                {x.role ? (
                  <Text style={[font.small, { color: c.textMuted }]} numberOfLines={1}>
                    {x.role}
                  </Text>
                ) : null}
                <Text style={[font.small, font.mono, { color: c.textFaint }]}>{x.phone}</Text>
              </View>
            </PressableScale>
            <IconButton
              icon="chatbubble-outline"
              label={`${x.name} mesaj gönder`}
              size={38}
              onPress={() => open(`sms:${x.phone.replace(/[^\d+]/g, '')}`)}
            />
            <IconButton
              icon="call"
              label={`${x.name} ara`}
              size={38}
              color="#22C55E"
              onPress={() => open(telUrl(x.phone))}
            />
          </Animated.View>
        ))}
      </Card>

      <Card style={styles.feedback}>
        <Ionicons name="logo-github" size={24} color={c.text} />
        <View style={{ flex: 1 }}>
          <Text style={[font.body, { color: c.text, fontWeight: '700' }]}>Geri bildirim & destek</Text>
          <Text style={[font.small, { color: c.textMuted }]}>Hata bildirin veya öneride bulunun</Text>
        </View>
        <IconButton icon="open-outline" label="Geri bildirim sayfasını aç" onPress={() => open(FEEDBACK_URL)} />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  emRow: { flexDirection: 'row', gap: spacing.sm + 2 },
  em: { borderRadius: radius.lg, padding: spacing.lg, gap: 2, minHeight: 150 },
  emNum: { color: '#fff', fontSize: 36, fontWeight: '900', letterSpacing: 1, marginTop: 6 },
  add: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  formActions: { flexDirection: 'row', gap: spacing.sm },
  empty: { alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg },
  contact: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.md },
  contactMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  feedback: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});
