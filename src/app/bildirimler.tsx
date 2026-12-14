import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useState } from 'react';
import { AppState, Platform, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ChipSelect } from '@/components/ChipSelect';
import { DateField } from '@/components/DateField';
import { IconButton } from '@/components/IconButton';
import { PageHeader } from '@/components/PageHeader';
import { Screen } from '@/components/Screen';
import { NavRow, SettingGroup, SwitchRow } from '@/components/SettingRow';
import { TextField } from '@/components/TextField';
import { TimeField } from '@/components/TimeField';
import { atTime, formatClock, formatShortDate, toDateKey } from '@/lib/date';
import { createId } from '@/lib/id';
import { openAutostart, openBatteryOptimization } from '@/lib/deviceSettings';
import { canPostPromoted, liveUpdatesSupported, openLiveSettings } from '@/lib/liveSync';
import {
  exactAlarmAllowed,
  requestExactAlarm,
  requestPermission,
  scheduleTimingTest,
  sendTestNotification,
} from '@/lib/notifications';
import { showAlert } from '@/lib/dialog';
import { useAppStore } from '@/store/AppStore';
import { useNow } from '@/hooks/useNow';
import { useTheme, useShiftColors } from '@/hooks/useTheme';
import { dutyColors } from '@/theme/colors';
import type { NotificationSettings, NotificationStyle } from '@/types';
import { font, spacing } from '@/theme';

const STYLE_OPTIONS: { value: NotificationStyle; label: string }[] = [
  { value: 'standart', label: 'Standart' },
  { value: 'alarm', label: 'Alarm' },
  { value: 'sessiz', label: 'Sessiz' },
];

const STYLE_HINT: Record<NotificationStyle, string> = {
  standart: 'Bildirim sesi ve türe özel titreşim',
  alarm: 'Alarm sesiyle susturana kadar çalar, sessiz modda da duyulur',
  sessiz: 'Ses ve titreşim yok, yalnızca bildirim',
};

const LEAD_OPTIONS = [0, 15, 30, 60, 120, 180, 720].map((m) => ({
  value: m,
  label: m === 0 ? 'Başlarken' : m < 60 ? `${m} dk önce` : `${m / 60} saat önce`,
}));

export default function NotificationsScreen() {
  const { data, updateSettings, upsertReminder, deleteReminder } = useAppStore();
  const c = useTheme();
  const sc = useShiftColors();
  const n = data.settings.notifications;
  const set = (patch: Partial<NotificationSettings>) => updateSettings({ notifications: { ...n, ...patch } });

  const [title, setTitle] = useState('');
  const [date, setDate] = useState(toDateKey(new Date()));
  const now = useNow(60_000);
  const nowMs = now.getTime();
  const [time, setTime] = useState(() => `${String((new Date().getHours() + 1) % 24).padStart(2, '0')}:00`);

  const isAndroid = Platform.OS === 'android';
  const [exactOk, setExactOk] = useState(true);
  const [promotedOk, setPromotedOk] = useState(() => !isAndroid || canPostPromoted());
  const refreshStatus = useCallback(() => {
    if (!isAndroid) return;
    exactAlarmAllowed().then((ok) => {
      setExactOk(ok);
      setPromotedOk(canPostPromoted());
    });
  }, [isAndroid]);
  useEffect(() => {
    refreshStatus();
    // Kullanıcı sistem ayarlarından döndüğünde durumu tazele
    const sub = AppState.addEventListener('change', (st) => st === 'active' && refreshStatus());
    return () => sub.remove();
  }, [refreshStatus]);
  const liveSupported = isAndroid && liveUpdatesSupported();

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

  const test = async (style: NotificationStyle, kind: 'nobet' | 'mesai') => {
    try {
      await sendTestNotification(data, style, kind);
    } catch (e) {
      showAlert('Bildirim gönderilemedi', e instanceof Error ? e.message : String(e));
    }
  };

  const timingTest = async () => {
    try {
      const at = await scheduleTimingTest(data, n.style);
      showAlert(
        'Zaman testi kuruldu',
        `Bildirim tam ${formatClock(at)} saatinde gelmeli. Ekranı kilitleyip bekleyin; gecikirse “Pil kısıtlamasını kaldır” ve “Otomatik başlatma” ayarlarını açın.`,
        'success',
      );
    } catch (e) {
      showAlert('Kurulamadı', e instanceof Error ? e.message : String(e));
    }
  };

  const autostart = async () => {
    try {
      const which = await openAutostart();
      if (which === 'app')
        showAlert(
          'Uygulama ayarları açıldı',
          'Pil bölümünden “Kısıtlama yok”, varsa “Otomatik başlat” seçeneğini açın.',
        );
    } catch {
      showAlert('Açılamadı', 'Ayarlar > Uygulamalar > Nöbet Takip bölümünden otomatik başlatmayı açın.');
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

      <Card style={{ gap: spacing.md }}>
        <Text style={[font.heading, { color: c.text }]}>Bildirim tarzı</Text>
        <Text style={[font.small, { color: c.textMuted }]}>Genel</Text>
        <ChipSelect<NotificationStyle>
          value={n.style}
          onChange={(v) => set({ style: v })}
          options={STYLE_OPTIONS}
          accent={sc.MESAI.main}
        />
        <Text style={[font.small, { color: c.textFaint }]}>{STYLE_HINT[n.style]}</Text>
        <Text style={[font.small, { color: c.textMuted }]}>Nöbet ve nizamiye</Text>
        <ChipSelect<NotificationStyle>
          value={n.nobetStyle}
          onChange={(v) => set({ nobetStyle: v })}
          options={STYLE_OPTIONS}
          accent={sc.NOBET.main}
        />
        <Text style={[font.small, { color: c.textFaint }]}>{STYLE_HINT[n.nobetStyle]}</Text>
        <Text style={[font.small, { color: c.textFaint }]}>
          Her tür kendi renginde ve farklı titreşimle gelir: nöbet uzun, mesai kısa, istirahat tek, görev üçlü.
        </Text>
        <View style={styles.testRow}>
          <View style={{ flex: 1 }}>
            <Button
              title="Örnek: Mesai"
              icon="briefcase-outline"
              variant="secondary"
              onPress={() => test(n.style, 'mesai')}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Button
              title="Örnek: Nöbet"
              icon="shield-half-outline"
              variant="secondary"
              onPress={() => test(n.nobetStyle, 'nobet')}
            />
          </View>
        </View>
      </Card>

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

      <SettingGroup title="Yapıştırılan görevler">
        <SwitchRow
          icon="clipboard"
          iconColor={dutyColors.DEVRIYE.main}
          title="Görev öncesi hatırlat"
          subtitle="Nizamiye, devriye ve YKN görevleri"
          disabled={!n.enabled}
          value={n.dutyBefore}
          onValueChange={(v) => set({ dutyBefore: v })}
          last={!(n.dutyBefore && n.enabled)}
        />
        {n.dutyBefore && n.enabled && (
          <View style={styles.lead}>
            <ChipSelect<number>
              value={n.dutyMinutes}
              onChange={(v) => set({ dutyMinutes: v })}
              options={LEAD_OPTIONS}
              accent={dutyColors.DEVRIYE.main}
            />
          </View>
        )}
      </SettingGroup>

      {isAndroid && (
        <SettingGroup title="Zamanında teslim">
          <SwitchRow
            icon="timer"
            iconColor="#22C55E"
            title="Tam zamanında gönder"
            subtitle="Alarm saati gibi planlanır; telefon uyku modundayken bile gecikmez"
            disabled={!n.enabled}
            value={n.exactDelivery}
            onValueChange={(v) => set({ exactDelivery: v })}
          />
          {n.exactDelivery && !exactOk && (
            <NavRow
              icon="alert-circle"
              iconColor={c.danger}
              title="Alarm izni kapalı"
              subtitle="Dokunun ve “Alarmlar ve hatırlatıcılar” iznini açın"
              onPress={() => requestExactAlarm().then(refreshStatus)}
            />
          )}
          <NavRow
            icon="battery-charging"
            iconColor="#F59E0B"
            title="Pil kısıtlamasını kaldır"
            subtitle="Xiaomi, Samsung gibi cihazlarda geç gelen bildirimleri önler"
            onPress={() =>
              openBatteryOptimization().catch(() =>
                showAlert('Açılamadı', 'Ayarlar > Uygulamalar > Nöbet Takip > Pil bölümünden “Kısıtlama yok” seçin.'),
              )
            }
          />
          <NavRow
            icon="rocket"
            iconColor="#A855F7"
            title="Otomatik başlatma"
            subtitle="Xiaomi/Redmi/POCO'da uygulama kapanınca alarmların silinmesini önler"
            onPress={autostart}
          />
          <NavRow
            icon="stopwatch"
            iconColor="#0EA5E9"
            title="Zaman testi (1 dk)"
            subtitle="Bir dakika sonrasına bildirim kurar; tam saatinde gelip gelmediğini görün"
            onPress={timingTest}
            last
          />
        </SettingGroup>
      )}

      {isAndroid && (
        <SettingGroup title="Canlı bildirim">
          <SwitchRow
            icon="radio-button-on"
            iconColor="#EF4444"
            title="Devam eden görevi göster"
            subtitle={
              liveSupported
                ? 'Vardiya/görev sürerken üst çubukta (kamera yanında) kalan süre görünür'
                : 'Bildirim alanında kalan süre görünür. Üst çubuk çipi Android 16 ve üstünde çalışır'
            }
            disabled={!n.enabled}
            value={n.liveNotification}
            onValueChange={(v) => set({ liveNotification: v })}
            last={!(liveSupported && n.liveNotification)}
          />
          {liveSupported && n.liveNotification && (
            <NavRow
              icon={promotedOk ? 'checkmark-circle' : 'alert-circle'}
              iconColor={promotedOk ? '#22C55E' : c.danger}
              title={promotedOk ? 'Canlı güncellemeler açık' : 'Canlı güncellemeler kapalı'}
              subtitle="Sistem ayarlarında “Canlı güncellemeler / öne çıkarılan bildirimler”"
              onPress={openLiveSettings}
              last
            />
          )}
        </SettingGroup>
      )}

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
    </Screen>
  );
}

const styles = StyleSheet.create({
  testRow: { flexDirection: 'row', gap: spacing.sm },
  lead: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
  reminder: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
});
