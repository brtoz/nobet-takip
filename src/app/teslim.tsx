import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { AppState, Platform, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Screen } from '@/components/Screen';
import { formatClock } from '@/lib/date';
import { batteryUnrestricted, openAutostart, openBatteryOptimization } from '@/lib/deviceSettings';
import { showAlert } from '@/lib/dialog';
import {
  exactAlarmAllowed,
  notificationPermissionGranted,
  requestExactAlarm,
  requestPermission,
  scheduleTimingTest,
} from '@/lib/notifications';
import { useAppStore } from '@/store/AppStore';
import { useTheme } from '@/hooks/useTheme';
import { font, radius, spacing } from '@/theme';

type Status = 'ok' | 'off' | 'unknown' | 'opened';

interface Step {
  key: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  title: string;
  text: string;
  status: Status;
  action: string;
  onPress: () => void;
}

/**
 * "Bildirimler zamanında gelsin" kurulumu: ilk açılışta (ve güncellemeden sonra bir kez) gösterilir.
 * Bildirim izni, alarm izni, pil kısıtlaması ve otomatik başlatma adım adım ayarlanır.
 */
export default function DeliverySetupScreen() {
  const c = useTheme();
  const { data, updateSettings, rescheduleNow } = useAppStore();
  const n = data.settings.notifications;
  const [notif, setNotif] = useState<Status>('unknown');
  const [exact, setExact] = useState<Status>('unknown');
  const [battery, setBattery] = useState<Status>('unknown');
  const [autostart, setAutostart] = useState<Status>('unknown');

  const refresh = useCallback(() => {
    notificationPermissionGranted()
      .then((ok) => setNotif(ok ? 'ok' : 'off'))
      .catch(() => setNotif('unknown'));
    exactAlarmAllowed()
      .then((ok) => setExact(ok ? 'ok' : 'off'))
      .catch(() => setExact('unknown'));
    void Promise.resolve().then(() => {
      const b = batteryUnrestricted();
      setBattery(b === null ? 'unknown' : b ? 'ok' : 'off');
    });
  }, []);

  useEffect(() => {
    refresh();
    // Kullanıcı sistem ayarlarından döndüğünde durumları tazele
    const sub = AppState.addEventListener('change', (st) => st === 'active' && refresh());
    return () => sub.remove();
  }, [refresh]);

  const finish = () => {
    const first = !data.settings.deliverySetupDone;
    updateSettings({ deliverySetupDone: true, notifications: { ...n, exactDelivery: true } });
    // Bu ekranda verilen alarm izni hemen kullanılsın
    void rescheduleNow().catch(() => undefined);
    if (first || !router.canGoBack()) router.replace('/');
    else router.back();
  };

  const timingTest = async () => {
    try {
      const at = await scheduleTimingTest(data, n.style);
      showAlert(
        'Zaman testi kuruldu',
        `Bildirim tam ${formatClock(at)} saatinde gelmeli. Ekranı kilitleyip bekleyin.`,
        'success',
      );
    } catch (e) {
      showAlert('Kurulamadı', e instanceof Error ? e.message : String(e));
    }
  };

  const steps: Step[] = [
    {
      key: 'bildirim',
      icon: 'notifications',
      color: '#F59E0B',
      title: 'Bildirim izni',
      text: 'Hatırlatmaların gösterilebilmesi için gerekli.',
      status: notif,
      action: 'İzin ver',
      onPress: () =>
        void requestPermission()
          .then((ok) => {
            setNotif(ok ? 'ok' : 'off');
            if (!ok)
              showAlert('İzin verilmedi', 'Ayarlar > Uygulamalar > Nöbet Takip > Bildirimler bölümünden izin verin.');
          })
          .catch(() => setNotif('off')),
    },
    {
      key: 'alarm',
      icon: 'alarm',
      color: '#22C55E',
      title: 'Alarmlar ve hatırlatıcılar',
      text: 'Bildirimin alarm saati gibi tam dakikasında gelmesini sağlar.',
      status: exact,
      action: 'Aç',
      onPress: () => void requestExactAlarm().then(refresh),
    },
    {
      key: 'pil',
      icon: 'battery-charging',
      color: '#0EA5E9',
      title: 'Pil kısıtlamasını kaldır',
      text: 'Açılan pencerede “İzin ver” ya da Pil bölümünde “Kısıtlama yok” seçin. Pil tasarrufunda bildirimlerin gecikmesini önler.',
      status: battery,
      action: 'Aç',
      onPress: () =>
        void openBatteryOptimization().catch(() =>
          showAlert('Açılamadı', 'Ayarlar > Uygulamalar > Nöbet Takip > Pil bölümünden “Kısıtlama yok” seçin.'),
        ),
    },
    {
      key: 'otomatik',
      icon: 'rocket',
      color: '#A855F7',
      title: 'Otomatik başlatma',
      text: 'Xiaomi, Redmi, POCO, Oppo, Vivo ve Huawei telefonlarda açın; uygulama kapansa da alarmlar silinmez. Diğer telefonlarda gerekmez.',
      status: autostart,
      action: 'Aç',
      onPress: () =>
        void openAutostart()
          .then((which) => {
            setAutostart('opened');
            if (which === 'app')
              showAlert(
                'Uygulama ayarları açıldı',
                'Bu telefonda ayrı bir otomatik başlatma ekranı bulunamadı. Varsa “Otomatik başlat” seçeneğini açın; yoksa bu adımı atlayabilirsiniz.',
              );
          })
          .catch(() =>
            showAlert('Açılamadı', 'Ayarlar > Uygulamalar > Nöbet Takip bölümünden otomatik başlatmayı açın.'),
          ),
    },
  ];

  const allOk = notif === 'ok' && exact !== 'off' && battery !== 'off';

  return (
    <Screen>
      <View style={styles.head}>
        <View style={[styles.headIcon, { backgroundColor: 'rgba(34,197,94,0.15)' }]}>
          <Ionicons name="time" size={30} color="#22C55E" />
        </View>
        <Text style={[font.title, styles.center, { color: c.text }]}>Bildirimler zamanında gelsin</Text>
        <Text style={[font.body, styles.center, { color: c.textMuted, fontWeight: '400' }]}>
          Telefonlar pil tasarrufu için arka plandaki uygulamaları kısıtlar. Hatırlatmaların gecikmemesi için aşağıdaki
          ayarları bir kez yapın.
        </Text>
      </View>

      {Platform.OS !== 'android' && (
        <Text style={[font.small, { color: c.gold }]}>Bu ayarlar yalnızca Android telefonlarda gereklidir.</Text>
      )}

      {steps.map((s, i) => (
        <Card key={s.key} style={styles.step}>
          <View style={styles.stepTop}>
            <View style={[styles.icon, { backgroundColor: `${s.color}26` }]}>
              <Ionicons name={s.icon} size={22} color={s.color} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[font.caption, { color: c.textFaint }]}>ADIM {i + 1}</Text>
              <Text style={[font.heading, { color: c.text }]}>{s.title}</Text>
              {/* Durum başlığın altında: dar ekranda uzun başlıklar kelime ortasından bölünmesin */}
              <StatusPill status={s.status} />
            </View>
          </View>
          <Text style={[font.small, { color: c.textMuted }]}>{s.text}</Text>
          {s.status !== 'ok' && <Button title={s.action} variant="secondary" onPress={s.onPress} />}
        </Card>
      ))}

      <Card style={styles.step}>
        <View style={styles.stepTop}>
          <View style={[styles.icon, { backgroundColor: 'rgba(245,196,81,0.15)' }]}>
            <Ionicons name="stopwatch" size={22} color="#F5C451" />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[font.caption, { color: c.textFaint }]}>İSTEĞE BAĞLI</Text>
            <Text style={[font.heading, { color: c.text }]}>Zaman testi</Text>
          </View>
        </View>
        <Text style={[font.small, { color: c.textMuted }]}>
          Bir dakika sonrasına bildirim kurar. Ekranı kilitleyin; tam saatinde gelirse ayarlar tamam demektir.
        </Text>
        <Button title="1 dakikalık test kur" variant="secondary" icon="stopwatch-outline" onPress={timingTest} />
      </Card>

      <Button title={allOk ? 'Tamam, devam et' : 'Devam et'} icon="checkmark-circle" onPress={finish} />
      {!allOk && (
        <Text style={[font.small, styles.center, { color: c.textFaint }]}>
          Bu ayarlara daha sonra Ayarlar › Hatırlatma ayarları › Zamanında teslim bölümünden ulaşabilirsiniz.
        </Text>
      )}
    </Screen>
  );
}

function StatusPill({ status }: { status: Status }) {
  const c = useTheme();
  const map: Record<Status, { label: string; color: string; icon: keyof typeof Ionicons.glyphMap }> = {
    ok: { label: 'Açık', color: '#22C55E', icon: 'checkmark-circle' },
    off: { label: 'Kapalı', color: c.danger, icon: 'alert-circle' },
    opened: { label: 'Açıldı', color: '#0EA5E9', icon: 'open-outline' },
    unknown: { label: 'Kontrol edin', color: c.textFaint, icon: 'help-circle-outline' },
  };
  const m = map[status];
  return (
    <View style={[styles.pill, { borderColor: `${m.color}66`, backgroundColor: `${m.color}1A` }]}>
      <Ionicons name={m.icon} size={14} color={m.color} />
      <Text style={[font.caption, { color: m.color, letterSpacing: 0 }]}>{m.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.md },
  headIcon: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  center: { textAlign: 'center' },
  step: { gap: spacing.sm },
  stepTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  icon: { width: 42, height: 42, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    alignSelf: 'flex-start',
    marginTop: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
});
