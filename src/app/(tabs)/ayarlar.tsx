import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { AppState, Platform, StyleSheet, Text, View } from 'react-native';
import { Card } from '@/components/Card';
import { PressableScale } from '@/components/PressableScale';
import { NavRow, SettingGroup, SwitchRow } from '@/components/SettingRow';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { openNotificationSettings } from '@/lib/deviceSettings';
import { showAlert } from '@/lib/dialog';
import { notificationPermissionGranted, requestPermission } from '@/lib/notifications';
import { patternName } from '@/lib/systems';
import { useAppStore } from '@/store/AppStore';
import { refreshWeatherNow, requestWeatherPermission } from '@/hooks/useWeather';
import { clearWeatherCache } from '@/lib/weatherCache';
import { useTheme, useShiftColors } from '@/hooks/useTheme';
import { shiftColors, themes } from '@/theme/colors';
import { SHIFT_TYPES, type ThemeName } from '@/types';
import { font, spacing, fs } from '@/theme';

export default function SettingsScreen() {
  const { data, updateSettings } = useAppStore();
  const c = useTheme();
  const sc = useShiftColors();
  const s = data.settings;

  const toggleOffline = (v: boolean) => {
    if (v) clearWeatherCache().catch(() => undefined);
    updateSettings(v ? { offlineMode: true, weatherEnabled: false } : { offlineMode: false });
  };

  const toggleWeather = async (v: boolean) => {
    if (!v) {
      clearWeatherCache().catch(() => undefined);
      return updateSettings({ weatherEnabled: false });
    }
    if (Platform.OS === 'web') return showAlert('Desteklenmiyor', 'Hava durumu yalnızca telefonda çalışır.');
    const ok = await requestWeatherPermission().catch(() => false);
    if (!ok) {
      showAlert('Konum izni verilmedi', 'Hava durumunu göstermek için telefon ayarlarından konum izni verebilirsiniz.');
      return;
    }
    updateSettings({ weatherEnabled: true });
    refreshWeatherNow();
  };

  const n = s.notifications;
  // Bildirimler açık görünse de telefonun izni kapalı olabilir
  const [allowed, setAllowed] = useState(true);
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS === 'web') return;
      const check = () => void notificationPermissionGranted().then(setAllowed, () => undefined);
      check();
      const sub = AppState.addEventListener('change', (st) => st === 'active' && check());
      return () => sub.remove();
    }, []),
  );
  // Döngüde kullanılan türlerin saatleri (döngü yoksa temel üçlü)
  const usedTypes = data.pattern
    ? SHIFT_TYPES.filter((t) => t !== 'ISTIRAHAT' && data.pattern?.sequence.includes(t))
    : (['NOBET', 'MESAI'] as const);
  const timesSummary = usedTypes
    .map((t) => `${sc[t].short} ${s.shiftTimes[t].start}–${s.shiftTimes[t].end}`)
    .join(' · ');

  return (
    <Screen tab>
      <View>
        <Text style={[font.title, { color: c.text }]}>Ayarlar</Text>
        <Text style={[font.small, { color: c.textMuted }]}>Uygulamayı kendinize göre özelleştirin</Text>
      </View>

      <ProfileCard name={s.userName} onSave={updateSettings} />

      <SettingGroup title="Vardiya">
        <NavRow
          icon="swap-horizontal"
          iconColor="#22C55E"
          title="Vardiya sistemi"
          subtitle={`${patternName(data.pattern)} · sistemi ve başlangıç gününü değiştir`}
          onPress={() => router.push('/kurulum')}
        />
        <NavRow
          icon="search"
          iconColor="#22C55E"
          title="Sistemimi bul"
          subtitle="Son günlerinizi işaretleyin, uygun sistemi bulalım"
          onPress={() => router.push({ pathname: '/kurulum', params: { adim: 'bul' } })}
        />
        <NavRow
          icon="time-outline"
          iconColor="#E5484D"
          title="Vardiya saatleri"
          subtitle={timesSummary}
          onPress={() => router.push('/saatler')}
        />
        <NavRow
          icon="repeat"
          iconColor="#3B82F6"
          title="Döngüyü elle düzenle"
          subtitle={
            data.pattern
              ? `${data.pattern.sequence.length} günlük döngü${data.pattern.enabled ? '' : ' (kapalı)'}`
              : 'Tanımlı değil'
          }
          onPress={() => router.push('/duzen')}
          last
        />
      </SettingGroup>

      <SettingGroup title="Bildirimler">
        <SwitchRow
          icon="notifications-outline"
          iconColor="#F5C451"
          title="Bildirimler"
          subtitle={
            Platform.OS === 'web'
              ? 'Yalnızca mobil cihazda'
              : !n.enabled
                ? 'Kapalı'
                : allowed
                  ? 'Açık'
                  : 'Telefon izni kapalı; hatırlatmalar gösterilmez'
          }
          value={n.enabled}
          onValueChange={(v) => {
            updateSettings({ notifications: { ...n, enabled: v } });
            if (v && Platform.OS !== 'web') void requestPermission().then(setAllowed, () => undefined);
          }}
        />
        {n.enabled && !allowed && (
          <NavRow
            icon="lock-open-outline"
            iconColor="#EF4444"
            title="Bildirim iznini aç"
            subtitle="Telefonun bildirim ayarlarını açar"
            onPress={() => void openNotificationSettings().catch(() => undefined)}
          />
        )}
        <NavRow
          icon="alarm-outline"
          iconColor="#F5C451"
          title="Hatırlatma ayarları"
          subtitle="Nöbet, mesai, istirahat ve özel hatırlatmalar"
          onPress={() => router.push('/bildirimler')}
          last
        />
      </SettingGroup>

      <SettingGroup title="Hava Durumu ve İnternet">
        <SwitchRow
          icon="partly-sunny-outline"
          iconColor="#F59E0B"
          title="Durum kartında hava durumu"
          subtitle={
            s.offlineMode
              ? 'İnternet erişimi kapalıyken kullanılamaz'
              : 'Yaklaşık konumunuza göre; konum yalnızca telefonunuzda kalır, kapatınca silinir'
          }
          value={s.weatherEnabled && !s.offlineMode}
          onValueChange={(v) => void toggleWeather(v)}
          disabled={s.offlineMode}
        />
        <SwitchRow
          icon="cloud-offline-outline"
          iconColor="#64748B"
          title="İnternet erişimini kapat"
          subtitle="Uygulama internete hiç bağlanmaz ve konumu açmanızı istemez; hava durumu kapanır"
          value={s.offlineMode}
          onValueChange={toggleOffline}
          last
        />
      </SettingGroup>

      <SettingGroup title="Görünüm">
        <View style={{ padding: spacing.lg, gap: spacing.sm }}>
          <Text style={[font.body, { color: c.text, fontWeight: '600' }]}>Tema</Text>
          <ThemePicker value={s.theme} onChange={(t) => updateSettings({ theme: t })} />
        </View>
      </SettingGroup>

      <SettingGroup title="Güvenlik">
        <SwitchRow
          icon="eye-off-outline"
          iconColor="#22C55E"
          title="Ekran görüntüsü engeli"
          subtitle="Ekran görüntüsü, ekran kaydı ve son uygulamalar önizlemesini engeller"
          value={s.screenProtection}
          onValueChange={(v) => updateSettings({ screenProtection: v })}
          last
        />
      </SettingGroup>

      <SettingGroup title="Uygulama">
        <NavRow
          icon="information-circle-outline"
          title="Uygulama hakkında"
          onPress={() => router.push('/hakkinda')}
          last
        />
      </SettingGroup>
    </Screen>
  );
}

function ProfileCard({ name: initialName, onSave }: { name: string; onSave: (p: { userName: string }) => void }) {
  const c = useTheme();
  const [name, setName] = useState(initialName);
  // Sıfırlama/geri yükleme gibi dış değişiklikleri alana yansıt
  const [prev, setPrev] = useState(initialName);
  if (prev !== initialName) {
    setPrev(initialName);
    setName(initialName);
  }
  const save = () => name.trim() !== initialName && onSave({ userName: name.trim() });
  return (
    <Card style={{ gap: spacing.md }}>
      <Text style={[font.heading, { color: c.text }]}>Profil</Text>
      <TextField
        label="Adınız"
        value={name}
        onChangeText={setName}
        onEndEditing={save}
        onBlur={save}
        placeholder="Ör. Mehmet"
        maxLength={30}
        autoCapitalize="words"
      />
      <Text style={[font.small, { color: c.textFaint, fontSize: fs(12) }]}>
        Ana ekrandaki karşılama mesajında görünür; yalnızca bu cihazda saklanır.
      </Text>
    </Card>
  );
}

const THEME_ORDER: ThemeName[] = ['jandarma', 'gunduz', 'gece', 'amoled'];

/** Her tema için küçük renk önizlemesi gösteren seçici. */
function ThemePicker({ value, onChange }: { value: ThemeName; onChange: (t: ThemeName) => void }) {
  const c = useTheme();
  return (
    <View style={styles.themeGrid}>
      {THEME_ORDER.map((k) => {
        const t = themes[k];
        const active = k === value;
        return (
          <PressableScale
            key={k}
            onPress={() => onChange(k)}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
            accessibilityLabel={`${t.label} teması`}
            style={[styles.themeCard, { borderColor: active ? c.accent : c.border, backgroundColor: c.surfaceHigh }]}
          >
            <View style={[styles.preview, { backgroundColor: t.background, borderColor: t.border }]}>
              <View style={[styles.previewBar, { backgroundColor: t.surface }]} />
              <View style={styles.previewRow}>
                {(['NOBET', 'MESAI', 'ISTIRAHAT'] as const).map((s) => (
                  <View key={s} style={[styles.previewDot, { backgroundColor: shiftColors[s].main }]} />
                ))}
              </View>
              <View style={[styles.previewLine, { backgroundColor: t.text, opacity: 0.8 }]} />
              <View style={[styles.previewLine, { backgroundColor: t.textMuted, width: '55%' }]} />
            </View>
            <View style={styles.themeTitle}>
              <Text
                style={[font.body, { color: c.text, fontWeight: '700', flex: 1 }]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
              >
                {t.label}
              </Text>
              {active && <Ionicons name="checkmark-circle" size={18} color={c.accent} />}
            </View>
            <Text style={[font.small, { color: c.textFaint, fontSize: fs(11) }]} numberOfLines={3}>
              {t.hint}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  themeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  themeCard: { width: '48%', flexGrow: 1, borderWidth: 2, borderRadius: 16, padding: 10, gap: 6 },
  preview: { height: 64, borderRadius: 10, borderWidth: 1, padding: 8, gap: 5, overflow: 'hidden' },
  previewBar: { height: 10, borderRadius: 4 },
  previewRow: { flexDirection: 'row', gap: 4 },
  previewDot: { width: 14, height: 8, borderRadius: 3 },
  previewLine: { height: 4, borderRadius: 2, width: '80%' },
  themeTitle: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
