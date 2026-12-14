# 🛡️ J. Nöbet Takip

Nöbet, mesai, vardiya ve istirahat günlerinizi planlayan; geri sayım ve hatırlatmalarla takip eden Android uygulaması. İnternet yalnızca isteğe bağlı hava durumu için kullanılır.

React Native · Expo SDK 58 · TypeScript · Expo Router · Reanimated · AsyncStorage · Expo Notifications · Expo Location

---

## Ekran görüntüleri

<table>
  <tr>
    <td align="center"><img src="docs/ekran/takvim.png" width="250" alt="Takvim ve durum kartı"><br><sub>Durum kartı ve takvim</sub></td>
    <td align="center"><img src="docs/ekran/sayaclar.png" width="250" alt="Sayaçlar"><br><sub>Sayaçlar ve görevler</sub></td>
    <td align="center"><img src="docs/ekran/gorev-ekle.png" width="250" alt="Görev mesajı yapıştırma"><br><sub>Görev mesajı yapıştırma</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/ekran/kurulum.png" width="250" alt="Kurulum"><br><sub>Kurulum: vardiya sistemi</sub></td>
    <td align="center"><img src="docs/ekran/bildirimler.png" width="250" alt="Bildirim ayarları"><br><sub>Bildirim tarzları</sub></td>
    <td align="center"><img src="docs/ekran/tarih.png" width="250" alt="Tarih seçici"><br><sub>Tarih seçici</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/ekran/ayarlar.png" width="250" alt="Ayarlar"><br><sub>Ayarlar</sub></td>
    <td align="center"><img src="docs/ekran/pencere.png" width="250" alt="Uyarı penceresi"><br><sub>Uyarı penceresi</sub></td>
    <td align="center"><img src="assets/widget-preview.png" width="250" alt="Ana ekran widget'ı"><br><sub>Ana ekran widget'ı</sub></td>
  </tr>
</table>

<sub>Görüntülerdeki ad, görev mesajı ve birlik bilgileri tamamen örnektir.</sub>

---

## Özellikler

- **Kolay kurulum:** İlk açılışta vardiya sisteminizi seçin, bugün hangi gününüz olduğunu ve tarihi girin; takvim kendiliğinden dolar. Sisteminizi bilmiyorsanız son günlerinizi işaretleyin, uygulama bulsun.
- **Hazır sistemler:** Nöbet–İstirahat–Mesai, 24/48, 24/72, 12/36, 2 Gündüz 2 Gece 2 İstirahat ve daha fazlası; ya da kendi döngünüz.
- **Canlı durum kartı:** Şu anki görev, bitişe ve sıradaki göreve saniyelik geri sayım; isteğe bağlı konuma göre hava durumu.
- **Renkli aylık takvim:** Nöbet kırmızı, istirahat yeşil, mesai mavi; günlere dokunarak görev ekleme/düzenleme, aylık istatistikler.
- **Görev mesajı yapıştırma:** Gelen nöbet/görev mesajını yapıştırın; nizamiye nöbeti, önleyici kolluk devriyesi ve YKN olarak ayrılıp Sayaçlar'a eklenir. Yalnızca tür ve saat saklanır.
- **Ana ekran widget'ı:** Bugünkü görev, yarın ve önümüzdeki 7 gün; uygulamayı açmadan görünür.
- **Hatırlatmalar:** Alarm hassasiyetinde, gecikmeden gelen görev öncesi bildirimler; Android 16+ cihazlarda devam eden görev üst çubukta canlı görünür.
- **Temalar:** Lacivert, Gündüz (açık), Gece Mavisi, Zifiri Siyah.
- **Gizlilik:** Veriler yalnızca cihazda; reklam yok, hesap yok, ekran görüntüsü engeli.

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
│   ├── (tabs)/              # Alt menü: Takvim, Sayaçlar, Ayarlar
│   ├── kurulum.tsx          # İlk açılış sihirbazı ve "Sistemimi bul"
│   ├── vardiya.tsx          # Görev ekle / düzenle
│   ├── gun/[date].tsx       # Gün detayı
│   ├── duzen.tsx            # Döngüyü elle düzenleme
│   ├── saatler.tsx          # Varsayılan vardiya saatleri
│   ├── bildirimler.tsx      # Bildirim ayarları ve özel hatırlatmalar
│   ├── gorev-ekle.tsx       # Görev mesajı yapıştırma ve çözümleme
│   └── hakkinda.tsx
├── components/              # Ortak, yeniden kullanılabilir arayüz bileşenleri
├── hooks/                   # useNow (pil dostu zamanlayıcı), useSchedule, useTheme…
├── lib/                     # Saf iş mantığı (React'tan bağımsız, test edilebilir)
│   ├── date.ts              # Tarih/saat yardımcıları
│   ├── schedule.ts          # Vardiya çözümleme, aktif/sonraki görev, istatistik
│   ├── systems.ts           # Hazır vardiya sistemleri ve sistem bulma
│   ├── weather.ts           # Hava durumu (Open-Meteo, yuvarlanmış konum)
│   ├── validate.ts          # Şema doğrulama ve sürüm geçişi
│   ├── storage.ts           # AsyncStorage
│   ├── backup.ts            # JSON yedek
│   ├── duties.ts            # Görev mesajı çözümleme (tür + tarih/saat)
│   ├── liveShift.ts         # Canlı bildirim listesi
│   ├── changelog.ts         # Sürüm notları
│   ├── notifications.ts     # Bildirim planlama
│   └── __tests__/           # Birim testleri
├── widget/                  # Android ana ekran widget'ı (react-native-android-widget)
├── store/AppStore.tsx       # Uygulama durumu (useReducer + kalıcılık)
├── theme/                   # Renkler, tipografi, boşluklar — tek merkezden
└── types/                   # TypeScript tipleri
modules/canli-gorev/         # Yerel Android modülü: Android 16 canlı güncelleme bildirimi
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

3. Proje Expo hesabına bağlıdır (`app.json` → `extra.eas.projectId`). Kendi hesabınızda derleyecekseniz bu kimliği `npx eas-cli@latest init` ile değiştirin.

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

### Sürüm numarası

Her yeni APK'dan önce `app.json` içinde `version` (1.0.1 → 1.0.2) ve `android.versionCode` (2 → 3) bir artırılır, `package.json` sürümü eşitlenir ve `src/lib/changelog.ts` en üstüne sürüm notu eklenir. Android, `versionCode` artmadan güncellemeyi eski sürümün üzerine kurmaz.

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
4. İlk açılıştaki kurulum sihirbazında vardiya sisteminizi seçin; son adımda **bildirim iznini** verin (Android 13+). Takma ad isteğe bağlıdır; gerçek ad/rütbe girmeyin.
5. Hatırlatmaların zamanında gelmesi için _Ayarlar → Uygulamalar → Nöbet Takip → Pil_ bölümünden pil kısıtlamasını kaldırmanız önerilir.

---

> Bu uygulama kişisel görev planlama amaçlıdır; resmî bir kurum uygulaması değildir. Görev verileri yalnızca cihazda saklanır.
