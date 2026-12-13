# 🛡️ Jandarma Nöbet Takip

Nöbet, mesai ve istirahat günlerinizi planlayan, geri sayım ve hatırlatmalarla takip eden, **internetsiz çalışan** Android uygulaması.

React Native · Expo SDK 58 · TypeScript · Expo Router · Reanimated · AsyncStorage · Expo Notifications

---

## Özellikler

| Bölüm | İçerik |
| --- | --- |
| **Takvim** | Kişisel karşılama, günün tarihi, PRO alanı, paylaşım · Saniyelik güncellenen aktif durum kartı (şu anki görev, bitişe ve sıradaki göreve kalan süre, ilerleme) · Önümüzdeki 3 günün görevleri · Pazartesi başlangıçlı, renk kodlu aylık takvim (bugün ve seçili gün vurgulu) · Aylık istatistikler (nöbet/mesai/istirahat sayısı ve saati, geçen gün / ay toplamı) |
| **Görevler** | Ekleme, düzenleme, silme · Başlangıç/bitiş saati seçimi · İstenen tarihe atama · Tekrar (her gün, gün aşırı, 3 günde bir, haftalık) · Not · Gün detay ekranında hızlı atama |
| **Tekrarlayan düzen** | 24/48, 24/24, N‑İ‑M‑M, 5+2 hazır düzenler veya 60 güne kadar özel döngü, 14 günlük önizleme. Elle girilen görevler düzenin önüne geçer. |
| **Sayaçlar** | Sonraki nöbet / mesai / istirahate gün‑saat‑dakika‑saniye geri sayım, devam eden görevin bitimine kalan süre, sonraki 5 görev |
| **Ayarlar** | Rütbe ve ad · Varsayılan vardiya saatleri · Bildirim ayarları · Tema (Gece Laciverti, Derin Mavi, AMOLED) · Dokunsal geri bildirim · JSON yedekleme / geri yükleme · Hakkında · Verileri sıfırlama |
| **Bildirimler** | Nöbet öncesi, mesai öncesi (süre seçilebilir), istirahat başlangıcı, kullanıcı tanımlı özel hatırlatmalar, test bildirimi |
| **İletişim** | 112 / 156 hızlı arama, kişisel birlik rehberi (ara / SMS), geri bildirim bağlantısı |

### Hesaplama kuralları

- Tüm hesaplamalar cihazın **yerel saatine** göre yapılır; tarihler `YYYY-MM-DD` anahtarıyla saklanır (UTC kayması yok).
- Bitiş saati başlangıç saatine **eşit veya küçükse** görev ertesi gün biter (ör. `08:00–08:00` = 24 saat, `20:00–08:00` = 12 saat).
- Bir önceki günden taşan görev (ör. dün 08:00'de başlayan nöbet) bugün sabah hâlâ “aktif” görünür.
- Bir günün görevi şu sırayla çözülür: **elle girilen görev → silinmiş işaretli gün → tekrarlayan düzen**.

---

## Proje yapısı

```
src/
├── app/                     # Expo Router ekranları (her dosya bir ekran)
│   ├── _layout.tsx          # Kök: veri sağlayıcı, tema, splash, bildirim izni
│   ├── (tabs)/              # Alt menü: Takvim, Sayaçlar, Ayarlar, İletişim
│   ├── vardiya.tsx          # Görev ekle / düzenle
│   ├── gun/[date].tsx       # Gün detayı
│   ├── duzen.tsx            # Tekrarlayan düzen
│   ├── saatler.tsx          # Varsayılan vardiya saatleri
│   ├── bildirimler.tsx      # Bildirim ayarları ve özel hatırlatmalar
│   └── hakkinda.tsx
├── components/              # Ortak, yeniden kullanılabilir arayüz bileşenleri
├── hooks/                   # useNow (pil dostu zamanlayıcı), useSchedule, useTheme…
├── lib/                     # Saf iş mantığı (React'tan bağımsız, test edilebilir)
│   ├── date.ts              # Tarih/saat yardımcıları
│   ├── schedule.ts          # Vardiya çözümleme, aktif/sonraki görev, istatistik
│   ├── validate.ts          # Şema doğrulama ve sürüm geçişi
│   ├── storage.ts           # AsyncStorage
│   ├── backup.ts            # JSON yedek
│   ├── notifications.ts     # Bildirim planlama
│   └── __tests__/           # Birim testleri
├── store/AppStore.tsx       # Uygulama durumu (useReducer + kalıcılık)
├── theme/                   # Renkler, tipografi, boşluklar — tek merkezden
└── types/                   # TypeScript tipleri
```

### Veri modeli

Tüm veri tek bir sürümlü JSON belgesidir (`AppData`, `schemaVersion: 1`). Her değişiklikte `updatedAt` güncellenir; bu sayede ileride bulut yedekleme/senkronizasyon eklemek için belge olduğu gibi gönderilebilir. Okunamayan kayıtlı veri silinmez, ayrı bir anahtara taşınır ve kullanıcı uyarılır.

### Performans ve pil

- Saniyelik sayaç yalnızca ilgili kartı yeniden çizer; ekran odakta değilken veya uygulama arka plandayken durur.
- Takvim ve istatistikler `useMemo` ile önbelleğe alınır, gün değişince yeniden hesaplanır.
- Bildirimler veri değiştiğinde toplu (debounce) olarak, önümüzdeki 21 gün için en fazla 60 adet planlanır.

---

## Geliştirme

Gereksinimler: Node.js 20+ ve npm.

```bash
npm install
```

```bash
npx expo start
```

Terminaldeki QR kodu Android telefonda **Expo Go** ile okutun veya emülatör için `a` tuşuna basın.

> Not: Expo Go'da bildirim davranışı sınırlı olabilir. Bildirimleri gerçek koşullarda denemek için aşağıdaki APK'yı kurun.

### Kontroller

```bash
npm run typecheck
```

```bash
npm run lint
```

```bash
npm test
```

---

## 📦 APK oluşturma (EAS Build)

APK, Expo'nun bulut derleme hizmeti EAS ile üretilir; bilgisayarınızda Android Studio gerekmez.

1. Ücretsiz Expo hesabı açın: <https://expo.dev/signup>
2. Giriş yapın:

   ```bash
   npx eas-cli@latest login
   ```

3. Projeyi Expo hesabınıza bağlayın (ilk seferde bir kez; `app.json` içine proje kimliği ekler, bu değişikliği commit edin):

   ```bash
   npx eas-cli@latest init
   ```

4. APK derleyin (`eas.json` → `preview` profili `apk` üretir):

   ```bash
   npm run build:apk
   ```

   İlk derlemede imzalama anahtarı oluşturulması sorulursa **Yes** deyin; anahtar Expo sunucularında güvenle saklanır.

5. Derleme bittiğinde terminalde ve <https://expo.dev> panelinde APK indirme bağlantısı ve QR kodu görünür.

Google Play için imzalı paket (AAB) isterseniz:

```bash
npm run build:aab
```

### Yerel derleme (isteğe bağlı)

Android Studio ve JDK 17 kurulu bir bilgisayarda:

```bash
npx expo prebuild --platform android
```

```bash
cd android && ./gradlew assembleRelease
```

Çıktı: `android/app/build/outputs/apk/release/app-release.apk` (bu yolla üretilen APK hata ayıklama anahtarıyla imzalanır; dağıtım için EAS önerilir).

## 📲 Telefona kurulum

1. APK dosyasını telefona indirin (EAS bağlantısı/QR kodu veya dosya aktarımı).
2. Dosyaya dokunun. “Bilinmeyen kaynaklardan yükleme” izni istenirse, açan uygulama (Chrome, Dosyalar vb.) için **izin verin**.
3. **Yükle**'ye dokunun ve uygulamayı açın.
4. İlk açılışta **bildirim izni** verin (Android 13+). Hatırlatmaların zamanında gelmesi için *Ayarlar → Uygulamalar → Nöbet Takip → Pil* bölümünden pil kısıtlamasını kaldırmanız önerilir.
5. Ayarlar sekmesinden rütbe ve adınızı girin, *Tekrarlayan düzen* ile vardiya döngünüzü tanımlayın.

---

> Bu uygulama kişisel görev planlama amaçlıdır; resmî bir kurum uygulaması değildir. Tüm veriler yalnızca cihazda saklanır.
