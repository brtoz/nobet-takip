import { describe, expect, test } from '@jest/globals';
import {
  classifyDuty,
  findRange,
  fromLocalIso,
  isDuplicate,
  parseDutyText,
  splitMessages,
  toLocalIso,
} from '../duties';

// Gerçek mesaj biçimi; kişi, birlik, kod ve plaka bilgileri uydurmadır
const SAMPLE = `J.Uzm.Onb. Ali VELİ , Nöbet tarihi: 2026-12-08 17:00 / 2026-12-08 20:00 - Nöbetiniz onaylanmıştır.  SAAT / NİZAMİYE NÖBETÇİSİ
1111111-ÖRNEK JANDARMA KARAKOL KOMUTANLIĞI birliğinde, KOD 0000 telsiz kodu ile Gidiş:MERKEZ/ÖRNEK, KÖY/ÖRNEK , Dönüş:KÖY/ÖRNEK, MERKEZ/ÖRNEK güzergahına 00XX000 ile 08-12-2026 13:00 - 15:00 tarihinde görevli personeller A, B, C
2222222-ÖRNEK JANDARMA KARAKOL KOMUTANLIĞI birliğinde, KOD 0000 telsiz kodu ile Gidiş:MERKEZ/ÖRNEK, A/A , B/B, C/, D/, E/ , Dönüş:E/, D/, C/, B/B, A/A , MERKEZ/ÖRNEK güzergahına 00XX001 ile 08-12-2026 10:00 - 12:00 tarihinde görevli personeller A, B, C`;

describe('görev mesajı ayrıştırma', () => {
  test('üç mesaj ayrı ayrı bulunur, tür ve saatler doğru', () => {
    expect(splitMessages(SAMPLE)).toHaveLength(3);
    const res = parseDutyText(SAMPLE);
    expect(res.map((r) => [r.kind, toLocalIso(r.start), toLocalIso(r.end)])).toEqual([
      ['DEVRIYE', '2026-12-08T10:00', '2026-12-08T12:00'],
      ['YKN', '2026-12-08T13:00', '2026-12-08T15:00'],
      ['NIZAMIYE', '2026-12-08T17:00', '2026-12-08T20:00'],
    ]);
  });

  test('gece yarısını geçen nöbet ertesi gün biter', () => {
    const r = findRange('Nöbet tarihi: 2026-12-08 22:00 / 2026-12-09 02:00');
    expect(toLocalIso(r!.end)).toBe('2026-12-09T02:00');
    const r2 = findRange('08-12-2026 23:00 - 01:00 tarihinde');
    expect(toLocalIso(r2!.end)).toBe('2026-12-09T01:00');
  });

  test('köy adları ve saatler sabit değil: durak sayısına göre YKN / devriye', () => {
    const ykn =
      '3333333-X KARAKOL birliğinde, Gidiş:MERKEZ/İLÇE, YENİYOL/İLÇE , Dönüş:YENİYOL/İLÇE, MERKEZ/İLÇE güzergahına 01AA01 ile 15-01-2027 07:30 - 09:45 tarihinde';
    const devriye =
      '4444444-X KARAKOL birliğinde, Gidiş:MERKEZ/İLÇE, ÇAMLI/, DERE/, TEPE/ , Dönüş:TEPE/, DERE/, ÇAMLI/, MERKEZ/İLÇE güzergahına 01AA02 ile 15-01-2027 21:15 - 01:15 tarihinde';
    const [a] = parseDutyText(ykn);
    const [b] = parseDutyText(devriye);
    expect([a.kind, toLocalIso(a.start), toLocalIso(a.end)]).toEqual(['YKN', '2027-01-15T07:30', '2027-01-15T09:45']);
    expect([b.kind, toLocalIso(b.start), toLocalIso(b.end)]).toEqual([
      'DEVRIYE',
      '2027-01-15T21:15',
      '2027-01-16T01:15',
    ]);
  });

  test('anahtar kelimelerle tür', () => {
    expect(classifyDuty('YKN görevi 08-12-2026 10:00 - 12:00')).toBe('YKN');
    expect(classifyDuty('Önleyici kolluk devriyesi')).toBe('DEVRIYE');
    expect(classifyDuty('Toplantı')).toBe('DIGER');
  });

  test('tarihsiz metin ve geçersiz tarih atlanır', () => {
    expect(parseDutyText('merhaba')).toEqual([]);
    expect(parseDutyText('32-13-2026 10:00 - 12:00')).toEqual([]);
  });

  test('yerel ISO dönüşümü ve mükerrer kontrolü', () => {
    const d = fromLocalIso('2026-12-08T17:05');
    expect(toLocalIso(d)).toBe('2026-12-08T17:05');
    const [p] = parseDutyText('Nöbet tarihi: 2026-12-08 17:00 / 2026-12-08 20:00 NİZAMİYE');
    const list = [
      { id: 'x', kind: 'NIZAMIYE' as const, start: '2026-12-08T17:00', end: '2026-12-08T20:00', createdAt: '' },
    ];
    expect(isDuplicate(list, p)).toBe(true);
    expect(isDuplicate([], p)).toBe(false);
  });
});

describe('hatalı bitiş tarihi', () => {
  test('yazılan bitiş başlangıçtan önceyse saatine göre düzeltilir', () => {
    const at = (t: string) => {
      const r = findRange(t)!;
      return [toLocalIso(r.start), toLocalIso(r.end)];
    };
    expect(at('2026-12-31 22:00 / 2026-01-01 02:00')).toEqual(['2026-12-31T22:00', '2027-01-01T02:00']);
    expect(at('2026-12-25 10:00 / 2026-12-22 12:00')).toEqual(['2026-12-25T10:00', '2026-12-25T12:00']);
  });
});

describe('okul nöbeti', () => {
  const route = (range: string) =>
    `1111111-ÖRNEK birliğinde, KOD 0000 telsiz kodu ile Gidiş:MERKEZ/ÖRNEK, KÖY/ÖRNEK , Dönüş:KÖY/ÖRNEK, MERKEZ/ÖRNEK güzergahına 00XX000 ile ${range} tarihinde görevli personeller A, B`;
  const kinds = (t: string) => parseDutyText(t).map((d) => d.kind);
  test('07:30–15:30 görevi metinden bağımsız okul nöbetidir', () => {
    expect(kinds(route('28-12-2026 07:30 - 15:30'))).toEqual(['OKUL']);
    expect(kinds(route('28-12-2026 7:30 - 15:30'))).toEqual(['OKUL']);
    expect(kinds('AD SOYAD , Nöbet tarihi: 2026-12-28 07:30 / 2026-12-28 15:30 - NİZAMİYE NÖBETÇİSİ')).toEqual([
      'OKUL',
    ]);
  });
  test('aralığın içindeki ya da benzer saatteki görevler türünü korur', () => {
    expect(kinds(route('28-12-2026 13:00 - 15:00'))).toEqual(['YKN']);
    expect(kinds(route('28-12-2026 07:30 - 09:30'))).toEqual(['YKN']);
    expect(kinds('AD SOYAD , Nöbet tarihi: 2026-12-28 07:30 / 2026-12-29 15:30 - NİZAMİYE NÖBETÇİSİ')).toEqual([
      'NIZAMIYE',
    ]);
  });
  test('mesajda okul nöbeti yazıyorsa saat farklı olsa da okul', () => {
    expect(kinds('AD SOYAD , Nöbet tarihi: 2026-12-28 08:00 / 2026-12-28 16:00 - OKUL NÖBETİ')).toEqual(['OKUL']);
  });
});
