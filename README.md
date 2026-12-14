# J. Nöbet Takip

Nöbet, mesai, vardiya ve istirahat günlerinizi planlayan; geri sayım ve hatırlatmalarla takip eden Android uygulaması. İnternet yalnızca isteğe bağlı hava durumu için kullanılır.

React Native · Expo SDK 58 · TypeScript · Expo Router · Reanimated · AsyncStorage · Expo Notifications · Expo Location

> [!IMPORTANT]
> **Resmî bir uygulama değildir.** J. Nöbet Takip, kişisel görev planlaması için bağımsız olarak geliştirilmiş, kâr amacı gütmeyen bir uygulamadır. Jandarma Genel Komutanlığı, İçişleri Bakanlığı veya herhangi bir kamu kurum ve kuruluşu tarafından geliştirilmemiş, onaylanmamış ya da desteklenmemiştir; bu kurumlarla hiçbir bağlantısı yoktur. Uygulamada kurumlara ait resmî logo, amblem veya işaret kullanılmamıştır.
>
> Uygulama resmî görev çizelgesinin yerine geçmez.

## 📥 İndir

<a href="https://github.com/brtoz/nobet-takip/releases/latest/download/nobet-takip.apk"><img alt="APK indir" src="https://img.shields.io/github/v/release/brtoz/nobet-takip?label=APK%20indir&logo=android&color=FF0000&style=for-the-badge"></a>

**[En son sürümü indir (APK)](https://github.com/brtoz/nobet-takip/releases/latest/download/nobet-takip.apk)** · [Tüm sürümler ve notları](https://github.com/brtoz/nobet-takip/releases)

- Android 7.0 ve üzeri; 32 ve 64 bit ARM telefonlar.
- Kurulum adımları için: [Telefona kurulum](#-telefona-kurulum).
- APK'yı yalnızca bu sayfadaki **Releases** bölümünden indirin. Her sürümün altında dosyanın SHA-256 özeti ve imza sertifikası parmak izi yazılıdır; başka yerlerden alınan kopyalara güvenmeyin.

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
- **Ana ekran widget'ı:** Bugünkü görev, yarın, sıradaki görev (nizamiye, devriye, YKN) ve önümüzdeki 7 gün; hava durumu açıksa sıcaklık ve ilçe.
- **Hatırlatmalar:** Alarm saati hassasiyetinde, görev öncesi bildirimler; başlangıca geri sayım ve “10 dk ertele” düğmesi. Standart, Alarm (susturana kadar çalar) ve Sessiz tarzları; nöbet için ayrı seçim. Android 16+ cihazlarda devam eden görev üst çubukta canlı görünür.
- **Hava durumuna göre öneri:** Hava durumu açıksa bildirimde görev saatlerinin (geceye denk geliyorsa gecenin) en düşük sıcaklığı ve giyim önerisi yer alır; ör. 0° altında “İçlik, parka, eldiven ve bere giy”.
- **Zamanında teslim kurulumu:** İlk açılışta bildirim izni, alarm izni, pil kısıtlaması ve otomatik başlatma (Xiaomi vb.) adım adım ayarlanır.
- **Temalar:** Lacivert, Gündüz (açık), Gece Mavisi, Zifiri Siyah.
- **Gizlilik:** Veriler yalnızca cihazda; hesap, reklam ve kullanım takibi yok; ekran görüntüsü engeli. Ayrıntılar: [Gizlilik ve kişisel veriler](#gizlilik-ve-kişisel-veriler-kvkk).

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
│   ├── teslim.tsx           # “Bildirimler zamanında gelsin”: alarm, pil, otomatik başlatma
│   ├── gorev-ekle.tsx       # Görev mesajı yapıştırma ve çözümleme
│   └── hakkinda.tsx
├── components/              # Ortak arayüz bileşenleri (DialogHost: temalı uyarı pencereleri)
├── hooks/                   # useNow (pil dostu zamanlayıcı), useSchedule, useTheme…
├── lib/                     # Saf iş mantığı (React'tan bağımsız, test edilebilir)
│   ├── date.ts              # Tarih/saat yardımcıları
│   ├── schedule.ts          # Vardiya çözümleme, aktif/sonraki görev, istatistik
│   ├── systems.ts           # Hazır vardiya sistemleri ve sistem bulma
│   ├── weather.ts           # Hava durumu ve tahmin (Open-Meteo, yuvarlanmış konum), giyim önerisi
│   ├── weatherCache.ts      # Widget ve bildirimler için cihazdaki hava önbelleği
│   ├── dialog.ts            # Uyarı/onay pencereleri
│   ├── deviceSettings.ts    # Pil kısıtlaması ve otomatik başlatma ekranları
│   ├── liveSync.ts          # Canlı bildirim eşitleme
│   ├── validate.ts          # Şema doğrulama ve sürüm geçişi
│   ├── storage.ts           # AsyncStorage
│   ├── duties.ts            # Görev mesajı çözümleme (tür + tarih/saat)
│   ├── liveShift.ts         # Canlı bildirim listesi
│   ├── changelog.ts         # Sürüm notları
│   ├── notifications.ts     # Bildirim planlama, örnek bildirim, zaman testi
│   └── __tests__/           # Birim testleri
├── widget/                  # Android ana ekran widget'ı (react-native-android-widget)
├── store/AppStore.tsx       # Uygulama durumu (useReducer + kalıcılık)
├── theme/                   # Renkler, tipografi, boşluklar — tek merkezden
└── types/                   # TypeScript tipleri
modules/canli-gorev/         # Yerel Android modülü: hatırlatma alarmları, canlı güncelleme bildirimi
plugins/withReleaseSigning.js # Yayın APK'sını kalıcı anahtarla imzalayan config plugin
scripts/release-notes.mjs    # Release açıklamasını changelog'dan üretir
.github/workflows/release.yml # Etiketle otomatik APK derleme ve yayın
```

### Veri modeli

Tüm veri tek bir sürümlü JSON belgesidir (`AppData`, `schemaVersion: 1`). Her değişiklikte `updatedAt` güncellenir. Okunamayan kayıtlı veri silinmez, ayrı bir anahtara taşınır ve kullanıcı uyarılır.

### Performans ve pil

- Saniyelik sayaç yalnızca ilgili kartı yeniden çizer; ekran odakta değilken veya uygulama arka plandayken durur.
- Takvim ve istatistikler `useMemo` ile önbelleğe alınır, gün değişince yeniden hesaplanır.
- Bildirimler veri değiştiğinde toplu (debounce) olarak, önümüzdeki 21 gün için en fazla 60 adet planlanır.

## Gizlilik ve kişisel veriler (KVKK)

Bu bölüm, 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) çerçevesinde uygulamanın hangi verileri nasıl işlediğini açıklamak için hazırlanmıştır. Hukuki görüş niteliği taşımaz.

### Özet

- **Geliştiriciye hiçbir veri gönderilmez.** Uygulamanın sunucusu, kullanıcı hesabı, reklam, analitik veya hata raporlama (crash reporting) altyapısı yoktur.
- Tüm görev bilgileri **yalnızca telefonunuzda** saklanır ve telefon dışına hiçbir şekilde aktarılmaz (`allowBackup: false`).
- İnternet yalnızca, **varsayılan olarak kapalı** olan ve sizin açtığınız hava durumu özelliği için kullanılır.

### Cihazda saklanan veriler

| Veri | Amaç | Not |
| --- | --- | --- |
| Takma ad (isteğe bağlı) | Karşılama mesajı | Sicil girmeyin. |
| Vardiya düzeni, görev tarih ve saatleri | Takvim, sayaçlar, hatırlatmalar | Yalnızca görev türü ve saat. |
| Görev mesajından çıkarılan görevler | Sayaçlar | Yalnızca tür (nizamiye, devriye, YKN, görev) ve tarih/saat saklanır. İsim, birlik, telsiz kodu, plaka ve güzergâh **kaydedilmez**; yapıştırılan metin ekrandan çıkınca silinir. |
| Özel hatırlatmalar | Bildirim | Yazdığınız başlık. |
| Son hava durumu ve ~1 km'ye yuvarlanmış konum (hava açıksa) | Widget ve bildirimlerdeki hava bilgisi | Hava durumu kapatılınca silinir. |

Uygulamada veri dışa aktarma özelliği yoktur; veriler telefondan dışarı çıkarılamaz. Tüm verileri silmek için uygulamayı kaldırın ya da _Ayarlar → Uygulamalar → Nöbet Takip → Depolama → Verileri temizle_ yolunu kullanın.

### Üçüncü taraflara iletilen veriler (yalnızca hava durumu açıksa)

| Alıcı | İletilen veri | Amaç |
| --- | --- | --- |
| [Open-Meteo](https://open-meteo.com/) (yurt dışı, ücretsiz hava servisi) | ~1 km'ye yuvarlanmış enlem/boylam ve her internet isteğinde olduğu gibi IP adresiniz | Anlık hava ve saatlik tahmin |
| Telefonunuzun konum adı servisi (Android'de genellikle Google Play Hizmetleri) | ~1 km'ye yuvarlanmış enlem/boylam | Bulunduğunuz ilçenin adını göstermek |

Konum uygulama tarafından **kaydedilmez ve geliştiriciye gönderilmez**. Yalnızca yaklaşık konum izni istenir; hassas konum ve arka planda konum izinleri uygulamada engellenmiştir. Bu aktarımları istemiyorsanız hava durumunu kapalı tutun; uygulamanın diğer tüm özellikleri internetsiz çalışır.

### İzinler

| İzin | Neden |
| --- | --- |
| Yaklaşık konum | Hava durumu (isteğe bağlı, yalnızca uygulama açıkken) |
| İnternet, ağ durumu | Hava durumu |
| Bildirim | Görev hatırlatmaları |
| Tam zamanlı alarm | Hatırlatmaların dakikasında gelmesi |
| Açılışta başlatma | Telefon yeniden başlayınca hatırlatmaların yeniden kurulması |
| Pil optimizasyonunu yok sayma (isteğe bağlı) | Pil tasarrufunda hatırlatmaların gecikmemesi |
| Titreşim, uyanık tutma | Bildirim titreşimi ve alarmın çalması |
| Ekran görüntüsü algılama | Ekran görüntüsü koruması |

Rehber, kamera, mikrofon, dosya/fotoğraf erişimi, hassas konum, arka planda konum ve diğer uygulamaların üzerinde gösterme izinleri **istenmez**.

### Sorumlu kullanım

- Görev mesajları, birliğinize ait gizlilik dereceli veya kişisel bilgiler içerebilir. Mesajları yapıştırmadan önce kurumunuzun bilgi güvenliği kurallarına uyun. Uygulama yalnızca tür ve saati saklasa da, gizlilik dereceli bilgileri kişisel cihazlara aktarmayın.
- Uygulamaya başka kişilere ait kişisel veri (isim, telefon, adres vb.) girmeyin.
- Ekran görüntüsü koruması varsayılan olarak açıktır. Kilit ekranında bildirimler yalnızca “Nöbet Takip hatırlatması” olarak görünür; görev türü ve saatleri gizlenir.
- README'deki ekran görüntülerinde yer alan ad, görev mesajı ve birlik bilgileri tamamen örnektir.

### Kişisel verilerinizle ilgili haklarınız

Geliştirici sizinle ilgili hiçbir veriyi almadığı ve saklamadığı için, verilerinizin silinmesi ve düzeltilmesi doğrudan sizin kontrolünüzdedir: düzenleme ekranları, Android'in **Verileri temizle** seçeneği veya uygulamayı kaldırma. Open-Meteo ve Google tarafındaki işleme, bu hizmetlerin kendi gizlilik politikalarına tabidir. Sorularınız için bu depoda bir [issue](https://github.com/brtoz/nobet-takip/issues) açabilirsiniz; issue'lara kişisel veya kuruma ait bilgi yazmayın.

---

## Geliştirme

Gereksinimler: Node.js 22+ ve npm.

```bash
npm install
```

```bash
npx expo start
```

Terminaldeki QR kodu Android telefonda **Expo Go** ile okutun veya emülatör için `a` tuşuna basın.

> Not: Expo Go'da yerel modül (alarm saati hatırlatmaları, canlı bildirim) ve widget çalışmaz. Bildirimleri gerçek koşullarda denemek için APK'yı kurun.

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

Geliştirme ve deneme amaçlı APK, Expo'nun çevrim içi derleme hizmeti EAS ile üretilebilir; bilgisayarınızda Android Studio gerekmez.

> [!WARNING]
> EAS kendi imza anahtarını kullanır. Bu yolla üretilen APK, GitHub'da yayınlanan sürümlerle **aynı imzayı taşımaz** ve onların üzerine kurulamaz. Herkese dağıtılan sürümler yalnızca [Yeni sürüm yayınlama](#yeni-sürüm-yayınlama-github-actions) adımlarıyla üretilir.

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

   İlk derlemede imzalama anahtarı oluşturulması sorulursa **Yes** deyin; anahtar Expo sunucularında saklanır.

5. Derleme bittiğinde terminalde ve <https://expo.dev> panelinde APK indirme bağlantısı ve QR kodu görünür.

Google Play için imzalı paket (AAB) isterseniz:

```bash
npm run build:aab
```

### Sürüm numarası

Her yeni APK'dan önce `app.json` içinde `version` (1.0.1 → 1.0.2) ve `android.versionCode` (2 → 3) bir artırılır, `package.json` sürümü eşitlenir ve `src/lib/changelog.ts` en üstüne sürüm notu eklenir. Android, `versionCode` artmadan güncellemeyi eski sürümün üzerine kurmaz.

### Yerel derleme (isteğe bağlı)

Android SDK ve JDK 21 kurulu bir bilgisayarda:

```bash
npx expo prebuild --platform android
```

```bash
cd android && ./gradlew assembleRelease
```

Çıktı: `android/app/build/outputs/apk/release/app-release.apk`. İmza bilgisi verilmezse APK Android'in herkese açık hata ayıklama anahtarıyla imzalanır; böyle bir APK dağıtılmamalıdır.

### Yayın APK'sı (kalıcı imza)

GitHub'da yayınlanan APK'lar proje sahibinde duran kalıcı bir anahtarla imzalanır. Anahtar dosyası ve şifresi **depoda tutulmaz**; `plugins/withReleaseSigning.js` derleme sırasında bunları Gradle özelliklerinden okur:

```bash
export ORG_GRADLE_PROJECT_nobetImzaDosyasi=/guvenli/yol/nobet-takip-imza.p12
export ORG_GRADLE_PROJECT_nobetImzaSifresi='…'
export ORG_GRADLE_PROJECT_nobetImzaAlias=nobet-takip
```

```bash
cd android && ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a,armeabi-v7a
```

Anahtar kaybolursa aynı uygulama için bir daha güncelleme yayınlanamaz; kullanıcıların uygulamayı silip yeniden kurması gerekir. Anahtarı ve şifresini ayrı yerlerde, güvenli biçimde yedekleyin.

### Yeni sürüm yayınlama (GitHub Actions)

Yayınlar `.github/workflows/release.yml` ile otomatik yapılır: iş akışı testleri çalıştırır, APK'yı derler, kalıcı anahtarla imzalar, imzanın beklenen sertifika olduğunu doğrular ve APK'yı `nobet-takip.apk` adıyla bir GitHub release'ine ekler. Sürüm notları `src/lib/changelog.ts` dosyasından alınır.

Bir kerelik kurulum (_Settings → Secrets and variables → Actions → New repository secret_):

| Sır | Değer |
| --- | --- |
| `NOBET_IMZA_P12_BASE64` | İmza anahtarı dosyasının base64 hâli (`base64 -w0 nobet-takip-imza.p12`) |
| `NOBET_IMZA_SIFRESI` | Anahtar şifresi |

Her yeni sürümde:

1. `app.json` (`version`, `android.versionCode`), `package.json` sürümü ve `src/lib/changelog.ts` güncellenip `main`'e gönderilir.
2. Sürüm etiketi gönderilir:

   ```bash
   git tag v1.0.8 && git push origin v1.0.8
   ```

   Ya da GitHub'da _Actions → APK yayınla → Run workflow_ ile sürüm numarası girilir.
3. Yaklaşık 20–30 dakika sonra release yayınlanır; README'deki indirme bağlantısı kendiliğinden yeni sürümü gösterir.

## 📲 Telefona kurulum

1. APK dosyasını telefona indirin: [En son sürüm](https://github.com/brtoz/nobet-takip/releases/latest/download/nobet-takip.apk). Önceki bir sürüm (1.0.6 veya öncesi) kuruluysa önce onu kaldırın.
2. Dosyaya dokunun. “Bilinmeyen kaynaklardan yükleme” izni istenirse, açan uygulama (Chrome, Dosyalar vb.) için **izin verin**.
3. **Yükle**'ye dokunun ve uygulamayı açın.
4. İlk açılıştaki kurulum sihirbazında vardiya sisteminizi seçin; son adımda **bildirim iznini** verin (Android 13+). Takma ad isteğe bağlıdır; sicil numarası girmeyin.
5. Kurulumdan sonra açılan **“Bildirimler zamanında gelsin”** ekranında alarm iznini, pil kısıtlamasını ve (Xiaomi, Redmi, POCO, Oppo, Vivo, Huawei'de) otomatik başlatmayı açın. Bu ekrana daha sonra _Ayarlar → Hatırlatma ayarları → Zamanında teslim_ bölümünden de ulaşabilirsiniz.

---

> **Yasal uyarı:** Bu uygulama kişisel görev planlama amaçlıdır ve resmî bir kurum uygulaması değildir; hiçbir kamu kurumuyla bağlantısı yoktur. Uygulama “olduğu gibi” sunulur; kullanımından doğabilecek gecikme, eksik hatırlatma veya hatalı hesaplamalardan geliştirici sorumlu tutulamaz. Görev verileri yalnızca cihazınızda saklanır.
