/**
 * Sürüm notları. Her yeni APK'da app.json → version (1.0.x) ve android.versionCode artırılır,
 * en üste yeni sürüm eklenir.
 */
export interface Release {
  version: string;
  date: string;
  notes: string[];
}

export const CHANGELOG: Release[] = [
  {
    version: '1.0.17',
    date: 'Aralık 2026',
    notes: ['Okul nöbeti de puantaja sayılır'],
  },
  {
    version: '1.0.16',
    date: 'Aralık 2026',
    notes: ['Yapıştırılan görevlerden 07:30–15:30 saatlerinde olanlar “Okul Nöbeti” olarak eklenir'],
  },
  {
    version: '1.0.15',
    date: 'Aralık 2026',
    notes: [
      'Puantaj: tek bir nöbetin içindeki görevler (gece ve ertesi sabah devriyesi) bir sayılır ve nöbetin başladığı güne yazılır',
      'Sayaçlar’daki görevler türüne bakılmadan en yakından en uzağa sıralanır; en yakın görev en üstte',
    ],
  },
  {
    version: '1.0.14',
    date: 'Aralık 2026',
    notes: [
      'Puantaj sayacı (Sayaçlar): biten devriye ve YKN günleri ayın 15’inden 14’üne kadar sayılır, en fazla 20; − / + ile düzeltilebilir',
      'Bildirimler telefonu daha az yorar: yalnızca değişen alarmlar yeniden kurulur, canlı bildirim gereksiz yere yenilenmez',
      'Canlı bildirim artık bitiş saatini ve yüzdeyi gösterir; saniye saniye geri sayım Hatırlatma ayarları’ndan açılabilir',
      'Kaydırıp kapatılan canlı bildirim aynı görevde yeniden çıkmaz',
      'Uygulama uzun süre açılmasa da hatırlatmalar devam eder; telefon yeniden başlarsa ertelenen ve kaçan hatırlatmalar kaybolmaz',
      'Hafta sonu kuralı değişince hatırlatmalar ve sayaçlar hemen güncellenir; istirahat, hafta sonu nöbeti bitmeden başlamaz',
      'Bildirim izni sonradan verilince hatırlatmalar hemen çalışır; izin kapalıysa Ayarlar’da gösterilir',
      'Kurulumda geri tuşu bir önceki adıma döner; “Sistemimi bul” hafta sonu istirahatlerini tanır',
    ],
  },
  {
    version: '1.0.13',
    date: 'Aralık 2026',
    notes: ['Açılıştaki logo kaldırıldı; uygulama düz koyu zeminden doğrudan açılır'],
  },
  {
    version: '1.0.12',
    date: 'Aralık 2026',
    notes: [
      'Açılış ekranı düzeltildi: logo artık gerilmeden, koyu zeminde ortalanmış görünür',
      'Canlı bildirimdeki “kalan süre” yazısı kısaltıldı; artık kesilmeden sığıyor',
    ],
  },
  {
    version: '1.0.11',
    date: 'Aralık 2026',
    notes: [
      'Görev ekleme/düzenleme, hızlı atama, döngü, sayaçlar ve vardiya saatleri ekranlarında yalnızca Nöbet, Mesai ve İstirahat görünür',
      'Gündüz ve Gece yalnızca 12 saatlik vardiya sistemlerinden birini (ör. 12/36, 2 Gündüz 2 Gece) kullananlara gösterilir',
    ],
  },
  {
    version: '1.0.10',
    date: 'Aralık 2026',
    notes: [
      'Bildirimlerde “Kapat” düğmesi; erteleme süresi ayarlardan seçilir (5, 10, 15 veya 30 dk)',
      'Bildirime dokununca ilgili günün görev detayı açılır',
      '“İnternet erişimini kapat” seçeneği: uygulama internete hiç bağlanmaz ve konumu açmanızı istemez (Ayarlar ve ilk kurulum)',
      'Hava durumu açıkken konum kapalıysa kartta küçük bir not görünür; pencere açılmaz',
      'Hatırlatma ayarlarında “Ses ve titreşimi değiştir” kısayolu',
    ],
  },
  {
    version: '1.0.9',
    date: 'Aralık 2026',
    notes: [
      'Dar ekranlarda yazı taşmaları düzeltildi: Görev Detayı ve Döngü düzenleme ekranında “İSTİRAHAT” artık bölünmeden sığar',
      'Uzun başlık ve görev adları sığmadığında yazı boyutu otomatik küçülür',
    ],
  },
  {
    version: '1.0.8',
    date: 'Aralık 2026',
    notes: [
      'Kıyafet önerileri kaldırıldı; hava 0° ve altındaysa araç kullanımı için buzlanma ve kar uyarısı verilir',
      'Konum kapalıyken uygulama açıldığında "Konumu aç" penceresinin tekrar tekrar çıkması düzeltildi',
    ],
  },
  {
    version: '1.0.7',
    date: 'Aralık 2026',
    notes: [
      'İlk herkese açık sürüm: GitHub üzerinden indirilebilir',
      'Uygulama artık kalıcı bir imza anahtarıyla imzalanır. Önceki bir sürüm kuruluysa bu sürüm onun üzerine kurulmaz; önce eskisini kaldırın',
      'Eski (32 bit) Android telefon desteği',
    ],
  },
  {
    version: '1.0.6',
    date: 'Aralık 2026',
    notes: [
      'İlk açılışta “Bildirimler zamanında gelsin” ekranı: bildirim izni, alarm izni, pil kısıtlaması ve otomatik başlatma adım adım',
      'Her adımın durumu (açık/kapalı) görünür; zaman testi aynı ekranda',
      'Veri bölümü (yedekle, geri yükle, sıfırla) kaldırıldı',
    ],
  },
  {
    version: '1.0.5',
    date: 'Aralık 2026',
    notes: [
      'Gizlilik: ilçe adı için de yalnızca yaklaşık (~1 km) konum kullanılır',
      'Kullanılmayan izinler kaldırıldı (diğer uygulamaların üzerinde gösterme, dosya/fotoğraf erişimi, anlık bildirim servisi)',
      'Hakkında ekranına resmî uygulama olmadığı bilgisi ve ayrıntılı gizlilik notları eklendi',
    ],
  },
  {
    version: '1.0.4',
    date: 'Aralık 2026',
    notes: [
      'Yeni bildirim tasarımı: başlangıca geri sayım, renkli simgede başlangıç saati, “10 dk ertele” düğmesi',
      'Bildirimlerde hava tahmini: gece en düşük sıcaklığa göre giyim önerisi (ör. 0° altında içlik, parka, eldiven, bere)',
      'Test bildirimi artık gerçek bir nöbet/mesai bildirimi gibi gelir',
      'Hava durumunda bulunduğunuz ilçe gösterilir',
      'Uyarı ve onay pencereleri uygulama temasında (Tamam düğmeli)',
      'Dokunsal geri bildirim (titreşim) kaldırıldı',
    ],
  },
  {
    version: '1.0.3',
    date: 'Aralık 2026',
    notes: [
      'Bildirimler alarm saati kesinliğinde, doğrudan telefonun alarm sistemiyle kurulur',
      'Bildirim tarzları: Standart, Alarm (susturana kadar çalar), Sessiz; nöbet için ayrı seçim',
      'Her bildirim türünün kendi rengi, simgesi ve titreşim deseni; akıllı saat/bileklik dostu başlıklar',
      'Zaman testi ve otomatik başlatma (Xiaomi) ayarı',
      'Titreşim, sistemin dokunma titreşimi kapalı olsa da çalışır',
      'Yeni, animasyonsuz tarih seçici (vardiya renkleriyle); saat seçicide animasyon yok',
      'Widget: yeni logo, sıcaklık ve konum, sıradaki görev (nizamiye, devriye, YKN)',
    ],
  },
  {
    version: '1.0.2',
    date: 'Aralık 2026',
    notes: [
      'Hafta sonu kuralı: cumartesi/pazar mesai yok, hafta sonu nöbeti 09:00’da başlar (ayarlanabilir)',
      'Soğuk havada parka önerisi',
      'Yazılar dar ekranlarda ve büyük sistem yazı boyutunda otomatik küçülür',
      'Panodan yapıştırılan mesaj kutuda görünür; Temizle düğmesi',
      'İletişim sekmesi kaldırıldı; gizlilik bilgisi Hakkında ekranında',
      'Yeni logo kurulum ekranında ve uygulama genelinde',
    ],
  },
  {
    version: '1.0.1',
    date: 'Aralık 2026',
    notes: [
      'Görev mesajı yapıştırma: nizamiye, önleyici kolluk devriyesi ve YKN otomatik ayrılır',
      'Sayaçlar’da görev kategorilerine göre geri sayım',
      'Canlı bildirim: devam eden görev üst çubukta (Android 16+)',
      'Bildirimler alarm hassasiyetinde, gecikmeden gelir',
      'Yeni tarih seçici, çalışan titreşim geri bildirimi',
      'Havaya göre kıyafet önerisi (bere, boyunluk, eldiven, içlik)',
      'Yeni uygulama simgesi ve küçük ekran düzeltmeleri',
    ],
  },
  {
    version: '1.0.0',
    date: 'Aralık 2026',
    notes: ['İlk sürüm: takvim, vardiya sistemleri, sayaçlar, hatırlatmalar, widget, hava durumu'],
  },
];
