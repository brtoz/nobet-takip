import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ChipSelect } from '@/components/ChipSelect';
import { DateField } from '@/components/DateField';
import { IconButton } from '@/components/IconButton';
import { PageHeader } from '@/components/PageHeader';
import { Screen } from '@/components/Screen';
import { SettingGroup, SwitchRow } from '@/components/SettingRow';
import { TextField } from '@/components/TextField';
import { TimeField } from '@/components/TimeField';
import { atTime, formatClock, formatShortDate, toDateKey } from '@/lib/date';
import { createId } from '@/lib/id';
import { requestPermission, sendTestNotification } from '@/lib/notifications';
import { showAlert } from '@/lib/dialog';
import { useAppStore } from '@/store/AppStore';
import { useNow } from '@/hooks/useNow';
import { useTheme, useShiftColors } from '@/hooks/useTheme';
import type { NotificationSettings } from '@/types';
import { font, spacing } from '@/theme';

const LEAD_OPTIONS = [0, 15, 30, 60, 120, 180, 720].map((m) => ({
  value: m,
  label: m === 0 ? 'Başlarken' : m < 60 ? `${m} dk önce` : `${m / 60} saat önce`,
}));

export default function NotificationsScreen() {
  const { data, updateSettings, upsertReminder, deleteReminder, rescheduleNow } = useAppStore();
  const c = useTheme();
  const sc = useShiftColors();
  const n = data.settings.notifications;
  const set = (patch: Partial<NotificationSettings>) => updateSettings({ notifications: { ...n, ...patch } });

  const [title, setTitle] = useState('');
  const [date, setDate] = useState(toDateKey(new Date()));
  const now = useNow(60_000);
  const nowMs = now.getTime();
  const [time, setTime] = useState(() => `${String((new Date().getHours() + 1) % 24).padStart(2, '0')}:00`);

  const toggleMaster = async (v: boolean) => {
    if (v && Platform.OS !== 'web') {
      const ok = await requestPermission().catch(() => false);
      if (!ok) {
        showAlert(
          'İzin gerekli',
          'Bildirim izni verilmedi. Telefonunuzun Ayarlar > Uygulamalar > Nöbet Takip > Bildirimler bölümünden izin verebilirsiniz.',
        );
        return;
      }
    }
    set({ enabled: v });
  };

  const addReminder = () => {
    const at = atTime(date, time);
    if (!title.trim()) {
      showAlert('Başlık gerekli', 'Hatırlatma için bir başlık yazın.');
      return;
    }
    if (at.getTime() <= new Date().getTime()) {
      showAlert('Geçmiş zaman', 'Hatırlatma zamanı gelecekte olmalı.');
      return;
    }
    upsertReminder({ id: createId('r'), title: title.trim(), at: at.toISOString(), enabled: true });
    setTitle('');
  };

  const test = async () => {
    try {
      await sendTestNotification();
      const count = await rescheduleNow();
      showAlert('Test bildirimi gönderildi', `Birkaç saniye içinde gelecek. Şu an ${count} hatırlatma planlı.`);
    } catch (e) {
      showAlert('Bildirim gönderilemedi', e instanceof Error ? e.message : String(e));
    }
  };

  const upcomingReminders = data.reminders.filter((r) => Date.parse(r.at) > nowMs - 86_400_000);

  return (
    <Screen>
      <PageHeader title="Bildirimler" subtitle="Hatırlatma tercihleri" />
      {Platform.OS === 'web' && (
        <Text style={[font.small, { color: c.gold }]}>Bildirimler yalnızca Android/iOS cihazda çalışır.</Text>
      )}

      <SettingGroup>
        <SwitchRow
          icon="notifications"
          iconColor="#F5C451"
          title="Tüm bildirimler"
          value={n.enabled}
          onValueChange={toggleMaster}
          last
        />
      </SettingGroup>

      <SettingGroup title="Görev hatırlatmaları">
        <SwitchRow
          icon="shield-half"
          iconColor={sc.NOBET.main}
          title="Nöbet öncesi hatırlat"
          disabled={!n.enabled}
          value={n.nobetBefore}
          onValueChange={(v) => set({ nobetBefore: v })}
        />
        {n.nobetBefore && n.enabled && (
          <View style={styles.lead}>
            <ChipSelect<number>
              value={n.nobetMinutes}
              onChange={(v) => set({ nobetMinutes: v })}
              options={LEAD_OPTIONS}
              accent={sc.NOBET.main}
            />
          </View>
        )}
        <SwitchRow
          icon="briefcase"
          iconColor={sc.MESAI.main}
          title="Mesai / vardiya öncesi hatırlat"
          subtitle="Mesai, gündüz ve gece vardiyaları"
          disabled={!n.enabled}
          value={n.mesaiBefore}
          onValueChange={(v) => set({ mesaiBefore: v })}
        />
        {n.mesaiBefore && n.enabled && (
          <View style={styles.lead}>
            <ChipSelect<number>
              value={n.mesaiMinutes}
              onChange={(v) => set({ mesaiMinutes: v })}
              options={LEAD_OPTIONS}
              accent={sc.MESAI.main}
            />
          </View>
        )}
        <SwitchRow
          icon="moon"
          iconColor={sc.ISTIRAHAT.main}
          title="İstirahat başlangıcı"
          subtitle="İstirahat başladığında bildir"
          disabled={!n.enabled}
          value={n.istirahatStart}
          onValueChange={(v) => set({ istirahatStart: v })}
        />
        <SwitchRow
          icon="alarm"
          title="Özel hatırlatmalar"
          disabled={!n.enabled}
          value={n.customReminders}
          onValueChange={(v) => set({ customReminders: v })}
          last
        />
      </SettingGroup>

      <Card style={{ gap: spacing.md }}>
        <Text style={[font.heading, { color: c.text }]}>Yeni özel hatırlatma</Text>
        <TextField
          label="Başlık"
          value={title}
          onChangeText={setTitle}
          placeholder="Ör. Silah teslimi, eğitim…"
          maxLength={80}
        />
        <DateField label="Tarih" value={date} onChange={setDate} />
        <View style={{ flexDirection: 'row' }}>
          <TimeField label="Saat" value={time} onChange={setTime} />
        </View>
        <Button title="Hatırlatma Ekle" icon="add-circle-outline" onPress={addReminder} />
      </Card>

      {upcomingReminders.length > 0 && (
        <Card style={{ paddingVertical: spacing.sm }}>
          {upcomingReminders.map((r, i) => {
            const at = new Date(r.at);
            const past = at.getTime() <= nowMs;
            return (
              <Animated.View
                key={r.id}
                entering={FadeInDown}
                exiting={FadeOut}
                layout={LinearTransition}
                style={[
                  styles.reminder,
                  i < upcomingReminders.length - 1 && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: c.border,
                  },
                ]}
              >
                <Ionicons
                  name={past ? 'checkmark-done' : 'alarm-outline'}
                  size={20}
                  color={past ? c.textFaint : c.gold}
                />
                <View style={{ flex: 1 }}>
                  <Text style={[font.body, { color: past ? c.textFaint : c.text, fontWeight: '600' }]}>{r.title}</Text>
                  <Text style={[font.small, { color: c.textMuted }]}>
                    {formatShortDate(toDateKey(at))} · {formatClock(at)}
                  </Text>
                </View>
                <IconButton
                  icon="trash-outline"
                  label="Hatırlatmayı sil"
                  size={36}
                  color={c.danger}
                  onPress={() => deleteReminder(r.id)}
                />
              </Animated.View>
            );
          })}
        </Card>
      )}

      <Button title="Test bildirimi gönder" icon="paper-plane-outline" variant="secondary" onPress={test} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  lead: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
  reminder: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
});
