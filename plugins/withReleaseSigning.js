/**
 * Yayın (release) APK'sını kalıcı anahtarla imzalar. Anahtar ve şifre depoda tutulmaz;
 * derleme sırasında Gradle özelliği olarak verilir:
 *
 *   ./gradlew assembleRelease \
 *     -PnobetImzaDosyasi=/yol/nobet-takip-imza.p12 \
 *     -PnobetImzaSifresi=... \
 *     -PnobetImzaAlias=nobet-takip
 *
 * (ya da aynı anahtarlar ~/.gradle/gradle.properties içinde). Verilmezse sürüm, Android'in
 * herkese açık debug anahtarıyla imzalanır ve derleme bunu uyarı olarak yazar; böyle bir APK
 * dağıtılmamalıdır.
 */
const { withAppBuildGradle } = require('expo/config-plugins');

const MARK = '// nobet-takip: kalici imza';

const SIGNING = `
        ${MARK}
        if (findProperty('nobetImzaDosyasi')) {
            release {
                storeFile file(findProperty('nobetImzaDosyasi'))
                storePassword findProperty('nobetImzaSifresi')
                keyAlias findProperty('nobetImzaAlias') ?: 'nobet-takip'
                keyPassword findProperty('nobetImzaSifresi')
                storeType 'PKCS12'
            }
        }`;

function apply(src) {
  if (src.includes(MARK)) return src;
  const sc = src.indexOf('signingConfigs {');
  if (sc < 0) throw new Error('withReleaseSigning: signingConfigs bloğu bulunamadı');
  const afterOpen = sc + 'signingConfigs {'.length;
  let out = src.slice(0, afterOpen) + SIGNING + src.slice(afterOpen);

  // release derleme türünde debug imzası yerine (varsa) kalıcı imza
  const rel = out.indexOf('release {', out.indexOf('buildTypes {'));
  const line = 'signingConfig signingConfigs.debug';
  const at = out.indexOf(line, rel);
  if (rel < 0 || at < 0) throw new Error('withReleaseSigning: release imza satırı bulunamadı');
  const replacement =
    "if (findProperty('nobetImzaDosyasi')) {\n" +
    '                signingConfig signingConfigs.release\n' +
    '            } else {\n' +
    "                logger.warn('UYARI: nobetImzaDosyasi verilmedi; release APK debug anahtarıyla imzalanıyor. Dağıtmayın.')\n" +
    '                signingConfig signingConfigs.debug\n' +
    '            }';
  out = out.slice(0, at) + replacement + out.slice(at + line.length);
  return out;
}

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (cfg) => {
    if (cfg.modResults.language !== 'groovy') throw new Error('withReleaseSigning: yalnızca Groovy build.gradle desteklenir');
    cfg.modResults.contents = apply(cfg.modResults.contents);
    return cfg;
  });
};

module.exports.apply = apply;
