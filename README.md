# J. Nöbet Takip

Nöbet, mesai, vardiya ve istirahat günlerinizi planlayan; geri sayım ve hatırlatmalarla takip eden Android uygulaması. İnternet yalnızca isteğe bağlı hava durumu için kullanılır; istenirse tamamen kapatılabilir.

React Native · Expo SDK 58 · TypeScript · Expo Router · Reanimated · AsyncStorage · Expo Notifications · Expo Location · Expo Splash Screen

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
    <td align="center"><img src="docs/ekran/bildirimler.png" width="250" alt="Bildirim ayarları"><br><sub>Bildirim tarzları ve erteleme süresi</sub></td>
    <td align="center"><img src="docs/ekran/tarih.png" width="250" alt="Tarih seçici"><br><sub>Tarih seçici</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/ekran/ayarlar.png" width="250" alt="Ayarlar"><br><sub>Ayarlar</sub></td>
    <td align="center"><img src="docs/ekran/puantaj.png" width="250" alt="Puantaj sayacı"><br><sub>Puantaj ve vardiya sayaçları</sub></td>
    <td align="center"><img src="assets/widget-preview.png" width="250" alt="Ana ekran widget'ı"><br><sub>Ana ekran widget'ı</sub></td>
  </tr>
</table>

<sub>Görüntülerdeki ad, görev mesajı ve birlik bilgileri tamamen örnektir.</sub>

---

## Özellikler

- **Kolay kurulum:** İlk açılışta vardiya sisteminizi seçin, bugün hangi gününüz olduğunu ve tarihi girin; takvim kendiliğinden dolar. Sisteminizi bilmiyorsanız son günlerinizi işaretleyin, uygulama bulsun.
- **Hazır sistemler:** Nöbet–İstirahat–Mesai, 24/48, 24/72, 12/36, 2 Gündüz 2 Gece 2 İstirahat ve daha fazlası; ya da kendi döngünüz.
- **Sade görev türleri:** Görev eklerken, hızlı atamada, sayaçlarda ve vardiya saatlerinde yalnızca Nöbet, Mesai ve İstirahat görünür. Gündüz ve Gece yalnızca 12 saatlik bir sistem (ör. 12/36, 2 Gündüz 2 Gece) kullananlara gösterilir.
- **Canlı durum kartı:** Şu anki görev, bitişe ve sıradaki göreve saniyelik geri sayım; isteğe bağlı konuma göre hava durumu. Konum kapalıysa pencere açılmaz, kartta küçük bir not görünür.
- **Renkli aylık takvim:** Nöbet kırmızı, istirahat yeşil, mesai mavi; günlere dokunarak görev ekleme/düzenleme, aylık istatistikler.
- **Görev mesajı yapıştırma:** Gelen nöbet/görev mesajını yapıştırın; nizamiye nöbeti, önleyici kolluk devriyesi, YKN ve okul nöbeti olarak ayrılıp Sayaçlar'a eklenir (07:30–15:30 görevleri okul nöbeti sayılır); en yakın görev en üstte durur. Yalnızca tür ve saat saklanır.
- **Puantaj:** Biten devriye, YKN ve okul nöbeti görevleri tazminat için gün gün sayılır: bir gün en fazla 1 (tek bir nöbetin gece ve ertesi sabahki görevleri birlikte 1 sayılır), dönem başına (ayın 15'inden sonraki ayın 14'üne) en fazla 20. Nizamiye nöbeti puantaja sayılmaz. − / + ile düzeltilebilir, önceki üç dönem görünür. Kişisel takip içindir; resmî puantaj esastır.
- **Ana ekran widget'ı:** Bugünkü görev, yarın, sıradaki görev (nizamiye, devriye, YKN, okul) ve önümüzdeki 7 gün; hava durumu açıksa sıcaklık ve ilçe.
- **Hatırlatmalar:** Alarm saati hassasiyetinde, görev öncesi bildirimler; başlangıca geri sayım, süresi ayarlanabilen “ertele” (5–30 dk) ve “Kapat” düğmeleri; bildirime dokununca o günün detayı açılır. Standart, Alarm (susturana kadar çalar) ve Sessiz tarzları; nöbet için ayrı seçim; ses ve titreşim, ayarlardaki kısayolla Android bildirim ayarlarından tür tür değiştirilebilir. Görev sürerken bildirim alanında bitiş saatini ve ilerlemeyi gösteren canlı bildirim durur (istenirse saniyelik geri sayımla); Android 16+ cihazlarda ayrıca üst çubukta görünür.
- **Kesintisiz hatırlatma:** Uygulama uzun süre açılmasa da hatırlatmalar 120 gün ileriye kadar sürer. Telefon yeniden başlarsa alarmlar ve ertelenen hatırlatmalar geri kurulur; kapalıyken kaçanlar son 30 dakika içindeyse gösterilir.
- **Buzlanma uyarısı:** Hava durumu açıksa bildirimde görev saatlerinin (geceye denk geliyorsa gecenin) en düşük sıcaklığı yer alır. Sıcaklık 0° veya altındaysa araç kullanımı için buzlanma, kar bekleniyorsa kar ve buzlanma uyarısı eklenir.
- **Zamanında teslim kurulumu:** İlk açılışta bildirim izni, alarm izni, pil kısıtlaması ve otomatik başlatma (Xiaomi vb.) adım adım ayarlanır.
- **Çevrimdışı kullanım:** “İnternet erişimini kapat” seçeneği (Ayarlar ve ilk kurulum) açıkken uygulama internete hiç bağlanmaz ve konumu açmanızı istemez; hava durumu dışındaki her şey aynen çalışır.
- **Dar ekran uyumu:** Yazılar ekran genişliğine göre ölçeklenir; uzun adlar bölünmek yerine küçülerek sığar.
- **Temalar:** Lacivert, Gündüz (açık), Gece Mavisi, Zifiri Siyah.
- **Gizlilik:** Veriler yalnızca cihazda; hesap, reklam ve kullanım takibi yok; ekran görüntüsü engeli. Ayrıntılar: [Gizlilik ve kişisel veriler](#gizlilik-ve-kişisel-veriler-kvkk).

### Hesaplama kuralları

- Tüm hesaplamalar cihazın **yerel saatine** göre yapılır; tarihler `YYYY-MM-DD` anahtarıyla saklanır (UTC kayması yok).
- Bitiş saati başlangıç saatine **eşit veya küçükse** görev ertesi gün biter (ör. `08:00–08:00` = 24 saat, `20:00–08:00` = 12 saat).
- Bir önceki günden taşan görev (ör. dün 08:00'de başlayan nöbet) bugün sabah hâlâ “aktif” görünür.
- Bir günün görevi şu sırayla çözülür: **elle girilen görev → silinmiş işaretli gün → tekrarlayan düzen**.
- Puantaj nöbetin **başladığı güne** yazılır: 14'ünde başlayan nöbetin 15'i sabahındaki devriyesi önceki döneme girer. Nöbet günleri takvimden okunur.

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
│   ├── weather.ts           # Hava durumu ve tahmin (Open-Meteo, yuvarlanmış konum), buzlanma uyarısı
│   ├── weatherCache.ts      # Widget ve bildirimler için cihazdaki hava önbelleği
│   ├── dialog.ts            # Uyarı/onay pencereleri
│   ├── deviceSettings.ts    # Pil kısıtlaması, otomatik başlatma ve bildirim sesi ayar ekranları
│   ├── liveSync.ts          # Canlı bildirim eşitleme
│   ├── validate.ts          # Şema doğrulama ve sürüm geçişi
│   ├── storage.ts           # AsyncStorage
│   ├── duties.ts            # Görev mesajı çözümleme (tür + tarih/saat)
│   ├── puantaj.ts           # Puantaj dönemi ve sayımı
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
.github/workflows/release.yml # Yeni sürüm main dalına gelince otomatik APK derleme ve yayın
```

### Veri modeli

Tüm veri tek bir sürümlü JSON belgesidir (`AppData`, `schemaVersion: 1`). Her değişiklikte `updatedAt` güncellenir. Okunamayan kayıtlı veri silinmez, ayrı bir anahtara taşınır ve kullanıcı uyarılır.

### Performans ve pil

- Saniyelik sayaç yalnızca ilgili kartı yeniden çizer; ekran odakta değilken veya uygulama arka plandayken durur.
- Takvim ve istatistikler `useMemo` ile önbelleğe alınır, gün değişince yeniden hesaplanır.
- Bildirimler veri değiştiğinde önümüzdeki 120 gün için planlanır; aynı anda yalnızca en yakın 40 alarm kurulur, alarmlar çaldıkça sıradakiler eklenir ve yalnızca değişen alarmlara dokunulur.
- Açılışta logo ya da giriş animasyonu yoktur; uygulama temanın koyu zemininden doğrudan açılır.

## Gizlilik ve kişisel veriler (KVKK)

Bu bölüm, 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) çerçevesinde uygulamanın hangi verileri nasıl işlediğini açıklamak için hazırlanmıştır. Hukuki görüş niteliği taşımaz.

### Özet

- **Geliştiriciye hiçbir veri gönderilmez.** Uygulamanın sunucusu, kullanıcı hesabı, reklam, analitik veya hata raporlama (crash reporting) altyapısı yoktur.
- Tüm görev bilgileri **yalnızca telefonunuzda** saklanır ve telefon dışına hiçbir şekilde aktarılmaz (`allowBackup: false`).
- İnternet yalnızca, **varsayılan olarak kapalı** olan ve sizin açtığınız hava durumu özelliği için kullanılır.
- _Ayarlar → İnternet erişimini kapat_ açıkken uygulama hiçbir ağ isteği yapmaz ve konum istemez.

### Cihazda saklanan veriler

| Veri | Amaç | Not |
| --- | --- | --- |
| Takma ad (isteğe bağlı) | Karşılama mesajı | Sicil girmeyin. |
| Vardiya düzeni, görev tarih ve saatleri | Takvim, sayaçlar, hatırlatmalar | Yalnızca görev türü ve saat. |
| Görev mesajından çıkarılan görevler | Sayaçlar, puantaj | 13 ay saklanır. Yalnızca tür (nizamiye, devriye, YKN, okul, görev) ve tarih/saat saklanır. İsim, birlik, telsiz kodu, plaka ve güzergâh **kaydedilmez**; yapıştırılan metin ekrandan çıkınca silinir. |
| Özel hatırlatmalar | Bildirim | Yazdığınız başlık. |
| Son hava durumu ve ~1 km'ye yuvarlanmış konum (hava açıksa) | Widget ve bildirimlerdeki hava bilgisi | Hava durumu kapatılınca silinir. |

Uygulamada veri dışa aktarma özelliği yoktur; veriler telefondan dışarı çıkarılamaz. Tüm verileri silmek için uygulamayı kaldırın ya da _Ayarlar → Uygulamalar → Nöbet Takip → Depolama → Verileri temizle_ yolunu kullanın.

### Üçüncü taraflara iletilen veriler (yalnızca hava durumu açıksa)

| Alıcı | İletilen veri | Amaç |
| --- | --- | --- |
| [Open-Meteo](https://open-meteo.com/) (yurt dışı, ücretsiz hava servisi) | ~1 km'ye yuvarlanmış enlem/boylam ve her internet isteğinde olduğu gibi IP adresiniz | Anlık hava ve saatlik tahmin |
| Telefonunuzun konum adı servisi (Android'de genellikle Google Play Hizmetleri) | ~1 km'ye yuvarlanmış enlem/boylam | Bulunduğunuz ilçenin adını göstermek |

Konum **geliştiriciye gönderilmez**; ~1 km'ye yuvarlanmış son konum widget ve bildirimler için yalnızca telefonda tutulur ve hava durumu kapatılınca silinir. Yalnızca yaklaşık konum izni istenir; hassas konum ve arka planda konum izinleri uygulamada engellenmiştir. Bu aktarımları istemiyorsanız hava durumunu kapalı tutun ya da _Ayarlar → İnternet erişimini kapat_ seçeneğini açın: uygulama internete hiç bağlanmaz ve konumu açmanızı istemez. Diğer tüm özellikler internetsiz çalışır.

### İzinler

| İzin | Neden |
| --- | --- |
| Yaklaşık konum | Hava durumu (isteğe bağlı, yalnızca uygulama açıkken; “İnternet erişimini kapat” açıksa hiç istenmez) |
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


## 📲 Telefona kurulum

1. APK dosyasını telefona indirin: [En son sürüm](https://github.com/brtoz/nobet-takip/releases/latest/download/nobet-takip.apk). Önceki bir sürüm (1.0.6 veya öncesi) kuruluysa önce onu kaldırın.
2. Dosyaya dokunun. “Bilinmeyen kaynaklardan yükleme” izni istenirse, açan uygulama (Chrome, Dosyalar vb.) için **izin verin**.
3. **Yükle**'ye dokunun ve uygulamayı açın.
4. İlk açılıştaki kurulum sihirbazında vardiya sisteminizi seçin; son adımda **bildirim iznini** verin (Android 13+). Takma ad isteğe bağlıdır; sicil numarası girmeyin. Uygulamanın internete hiç bağlanmasını istemiyorsanız aynı adımda **İnternet erişimini kapat**'ı açın.
5. Kurulumdan sonra açılan **“Bildirimler zamanında gelsin”** ekranında alarm iznini, pil kısıtlamasını ve (Xiaomi, Redmi, POCO, Oppo, Vivo, Huawei'de) otomatik başlatmayı açın. Bu ekrana daha sonra _Ayarlar → Hatırlatma ayarları → Zamanında teslim ve ses_ bölümünden de ulaşabilirsiniz.

---

> **Yasal uyarı:** Bu uygulama kişisel görev planlama amaçlıdır ve resmî bir kurum uygulaması değildir; hiçbir kamu kurumuyla bağlantısı yoktur. Uygulama “olduğu gibi” sunulur; kullanımından doğabilecek gecikme, eksik hatırlatma veya hatalı hesaplamalardan geliştirici sorumlu tutulamaz. Görev verileri yalnızca cihazınızda saklanır.
