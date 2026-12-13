import { router } from 'expo-router';
import React, { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { Card } from '@/components/Card';
import { ChipSelect } from '@/components/ChipSelect';
import { NavRow, SettingGroup, SwitchRow } from '@/components/SettingRow';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { exportBackup, pickBackup } from '@/lib/backup';
import { confirmAction, showAlert } from '@/lib/dialog';
import { useAppStore } from '@/store/AppStore';
import { useTheme } from '@/hooks/useTheme';
import { themes } from '@/theme/colors';
import type { ThemeName } from '@/types';
import { font, shiftColors, spacing } from '@/theme';

export default function SettingsScreen() {
  const { data, updateSettings, replaceData, resetData } = useAppStore();
  const c = useTheme();
  const s = data.settings;
  const [busy, setBusy] = useState<'backup' | 'restore' | null>(null);

  const backup = async () => {
    setBusy('backup');
    try {
      await exportBackup(data);
    } catch (e) {
      showAlert('Yedekleme başarısız', e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  };

  const restore = async () => {
    setBusy('restore');
    try {
      const restored = await pickBackup();
      if (!restored) return;
      const shiftCount = Object.values(restored.overrides).filter((o) => o.kind === 'shift').length;
      confirmAction({
        title: 'Yedeği geri yükle',
        message: `${shiftCount} elle girilmiş görev${restored.pattern ? ', tekrarlayan düzen' : ''} ve ayarlar yüklenecek. Mevcut verilerin yerini alacak.`,
        confirmText: 'Geri yükle',
        destructive: true,
        onConfirm: () => {
          replaceData(restored);
          showAlert('Tamamlandı', 'Veriler geri yüklendi.');
        },
      });
    } catch (e) {
      showAlert('Geri yükleme başarısız', e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  };

  const reset = () =>
    confirmAction({
      title: 'Tüm verileri sıfırla',
      message: 'Tüm görevler, düzen, hatırlatmalar ve ayarlar kalıcı olarak silinecek. Bu işlem geri alınamaz.',
      confirmText: 'Sıfırla',
      destructive: true,
      onConfirm: () => {
        resetData().catch((e) => showAlert('Sıfırlanamadı', e instanceof Error ? e.message : String(e)));
      },
    });

  const n = s.notifications;
  const timesSummary = (['NOBET', 'MESAI', 'ISTIRAHAT'] as const)
    .map((t) => `${shiftColors[t].short} ${s.shiftTimes[t].start}`)
    .join(' · ');

  return (
    <Screen tab>
      <View>
        <Text style={[font.title, { color: c.text }]}>Ayarlar</Text>
        <Text style={[font.small, { color: c.textMuted }]}>Uygulamayı kendinize göre özelleştirin</Text>
      </View>

      <ProfileCard rank={s.rank} name={s.userName} onSave={updateSettings} />

      <SettingGroup title="Vardiya">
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
          title="Tekrarlayan düzen"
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
          subtitle={Platform.OS === 'web' ? 'Yalnızca mobil cihazda' : n.enabled ? 'Açık' : 'Kapalı'}
          value={n.enabled}
          onValueChange={(v) => updateSettings({ notifications: { ...n, enabled: v } })}
        />
        <NavRow
          icon="alarm-outline"
          iconColor="#F5C451"
          title="Hatırlatma ayarları"
          subtitle="Nöbet, mesai, istirahat ve özel hatırlatmalar"
          onPress={() => router.push('/bildirimler')}
          last
        />
      </SettingGroup>

      <SettingGroup title="Görünüm">
        <View style={{ padding: spacing.lg, gap: spacing.sm }}>
          <Text style={[font.body, { color: c.text, fontWeight: '600' }]}>Tema</Text>
          <ChipSelect<ThemeName>
            value={s.theme}
            onChange={(t) => updateSettings({ theme: t })}
            options={(Object.keys(themes) as ThemeName[]).map((k) => ({ value: k, label: themes[k].label }))}
          />
        </View>
        <SwitchRow
          icon="phone-portrait-outline"
          title="Dokunsal geri bildirim"
          subtitle="Dokunuşlarda hafif titreşim"
          value={s.haptics}
          onValueChange={(v) => updateSettings({ haptics: v })}
          last
        />
      </SettingGroup>

      <SettingGroup title="Veri">
        <NavRow
          icon="cloud-upload-outline"
          iconColor="#22C55E"
          title="Verileri yedekle"
          subtitle={busy === 'backup' ? 'Hazırlanıyor…' : 'JSON dosyası olarak dışa aktar'}
          onPress={backup}
        />
        <NavRow
          icon="cloud-download-outline"
          iconColor="#22C55E"
          title="Yedeği geri yükle"
          subtitle={busy === 'restore' ? 'Okunuyor…' : 'Yedek dosyasından içe aktar'}
          onPress={restore}
        />
        <NavRow
          icon="trash-outline"
          title="Verileri sıfırla"
          subtitle="Tüm verileri kalıcı olarak sil"
          danger
          onPress={reset}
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

const styles = StyleSheet.create({ row: { flexDirection: 'row', gap: spacing.sm } });

function ProfileCard({
  rank: initialRank,
  name: initialName,
  onSave,
}: {
  rank: string;
  name: string;
  onSave: (p: { rank?: string; userName?: string }) => void;
}) {
  const c = useTheme();
  const [rank, setRank] = useState(initialRank);
  const [name, setName] = useState(initialName);
  // Sıfırlama/geri yükleme gibi dış değişiklikleri yalnızca değişen alana yansıt
  const [prev, setPrev] = useState({ rank: initialRank, name: initialName });
  if (prev.rank !== initialRank || prev.name !== initialName) {
    if (prev.rank !== initialRank) setRank(initialRank);
    if (prev.name !== initialName) setName(initialName);
    setPrev({ rank: initialRank, name: initialName });
  }
  const saveRank = () => rank.trim() !== initialRank && onSave({ rank: rank.trim() });
  const saveName = () => name.trim() !== initialName && onSave({ userName: name.trim() });
  return (
    <Card style={{ gap: spacing.md }}>
      <Text style={[font.heading, { color: c.text }]}>Profil</Text>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <TextField
            label="Rütbe"
            value={rank}
            onChangeText={setRank}
            onEndEditing={saveRank}
            onBlur={saveRank}
            placeholder="Ör. J.Uzm.Çvş."
            maxLength={30}
          />
        </View>
        <View style={{ flex: 1.6 }}>
          <TextField
            label="Ad Soyad"
            value={name}
            onChangeText={setName}
            onEndEditing={saveName}
            onBlur={saveName}
            placeholder="Adınız"
            maxLength={40}
            autoCapitalize="words"
          />
        </View>
      </View>
    </Card>
  );
}
