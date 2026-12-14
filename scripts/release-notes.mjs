/**
 * GitHub release açıklamasını üretir: sürüm notları src/lib/changelog.ts dosyasından okunur.
 * Kullanım: node --experimental-strip-types scripts/release-notes.mjs <sürüm> <apk-sha256> <sertifika-sha256>
 */
import { readFileSync } from 'node:fs';

const [version, apkSha, certSha] = process.argv.slice(2);
if (!version) {
  console.error('Kullanım: release-notes.mjs <sürüm> [apk-sha256] [sertifika-sha256]');
  process.exit(1);
}

const { CHANGELOG } = await import('../src/lib/changelog.ts');
const release = CHANGELOG.find((r) => r.version === version);
if (!release) {
  console.error(`changelog.ts içinde ${version} sürümü yok`);
  process.exit(1);
}

const app = JSON.parse(readFileSync(new URL('../app.json', import.meta.url), 'utf8'));
const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
if (app.expo.version !== version || pkg.version !== version) {
  console.error(`Sürüm uyuşmuyor: etiket ${version}, app.json ${app.expo.version}, package.json ${pkg.version}`);
  process.exit(1);
}

const lines = [
  '> **Resmî bir uygulama değildir.** Hiçbir kamu kurum ve kuruluşuyla bağlantısı yoktur. Görev saatlerinde resmî çizelge esastır.',
  '',
  '### Yenilikler',
  ...release.notes.map((n) => `- ${n}`),
  '',
  '### Kurulum',
  '1. `nobet-takip.apk` dosyasını indirin ve açın; “Bilinmeyen kaynaklardan yükleme” izni istenirse verin.',
  '2. 1.0.6 veya daha eski bir sürüm kuruluysa önce onu kaldırın (imza anahtarı 1.0.7 ile değişti). Sonraki sürümler doğrudan üzerine kurulur.',
  '',
  'Android 7.0 ve üzeri, ARM (32/64 bit) telefonlar.',
];
if (apkSha || certSha) {
  lines.push('', '### Doğrulama');
  if (apkSha) lines.push(`- APK SHA-256: \`${apkSha}\``);
  lines.push('- İmza sertifikası: `CN=brtoz`');
  if (certSha) lines.push(`- Sertifika SHA-256: \`${certSha}\``);
}
console.log(lines.join('\n'));
