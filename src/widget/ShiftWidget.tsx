'use no memo';
import React from 'react';
import { FlexWidget, ImageWidget, TextWidget } from 'react-native-android-widget';
import type { ShiftType } from '@/types';
import { dutyColors, shiftColors } from '@/theme/colors';
import type { WidgetModel } from './model';

type Hex = `#${string}`;
const BG: Hex = '#0B0B45';
const TEXT: Hex = '#F4F5FF';
const MUTED: Hex = '#A5A8D6';
const EMPTY: Hex = '#1B1B5C';

const label = (t: ShiftType) => shiftColors[t].label;
const main = (t: ShiftType) => shiftColors[t].main as Hex;
const dark = (t: ShiftType) => shiftColors[t].gradient[1] as Hex;
/** Kısa takvim etiketi */
const TAG: Record<ShiftType, string> = { NOBET: 'NÖB', GUNDUZ: 'GÜN', GECE: 'GEC', MESAI: 'MES', ISTIRAHAT: 'İST' };

/**
 * Ana ekran widget'ı: logo, tarih, sıcaklık ve konum; bugünün vardiyası, sıradaki görev (nizamiye,
 * devriye, YKN) ya da yarın; 7 günlük renkli şerit. Dokununca uygulama açılır.
 */
export function ShiftWidget({ model }: { model: WidgetModel | null }) {
  const t = model?.today?.type ?? null;
  return (
    <FlexWidget
      clickAction="OPEN_APP"
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundColor: BG,
        borderRadius: 22,
        padding: 12,
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', alignItems: 'center', flexGap: 6 }}>
        <ImageWidget image={require('../../assets/widget-logo.png')} imageWidth={18} imageHeight={18} radius={5} />
        <TextWidget
          text={model ? model.dateLabel : 'Nöbet Takip'}
          style={{ fontSize: 13, color: TEXT, fontWeight: 'bold' }}
        />
        <FlexWidget style={{ flex: 1, flexDirection: 'row', justifyContent: 'flex-end' }}>
          <TextWidget
            text={model?.weather ?? model?.systemName ?? ''}
            maxLines={1}
            truncate="END"
            style={{
              fontSize: 11,
              color: model?.weather ? TEXT : MUTED,
              fontWeight: model?.weather ? 'bold' : 'normal',
            }}
          />
        </FlexWidget>
      </FlexWidget>

      <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', alignItems: 'center', flexGap: 10 }}>
        <FlexWidget
          style={{
            backgroundGradient: t
              ? { from: main(t), to: dark(t), orientation: 'TL_BR' }
              : { from: '#1A1A9E', to: '#06065A', orientation: 'TL_BR' },
            borderRadius: 14,
            paddingHorizontal: 12,
            paddingVertical: 8,
          }}
        >
          <TextWidget text={t ? label(t) : 'GÖREV YOK'} style={{ fontSize: 18, color: '#FFFFFF', fontWeight: '900' }} />
        </FlexWidget>
        <FlexWidget style={{ flexDirection: 'column', flex: 1 }}>
          <TextWidget
            text={model?.today ? model.today.range : model ? 'Bugün planlı görev yok' : 'Uygulamayı açın'}
            maxLines={1}
            style={{ fontSize: 14, color: TEXT, fontWeight: 'bold' }}
          />
          {model?.duty ? (
            <TextWidget
              text={model.duty.text}
              maxLines={1}
              truncate="END"
              style={{ fontSize: 12, color: dutyColors[model.duty.kind].main as Hex, fontWeight: 'bold' }}
            />
          ) : (
            <TextWidget
              text={model?.tomorrow ? `Yarın: ${label(model.tomorrow)}` : model?.today?.ongoing ? 'Devam ediyor' : ''}
              maxLines={1}
              style={{ fontSize: 12, color: model?.tomorrow ? main(model.tomorrow) : MUTED, fontWeight: 'bold' }}
            />
          )}
        </FlexWidget>
      </FlexWidget>

      {model ? (
        <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', flexGap: 4 }}>
          {model.week.map((d, i) => (
            <FlexWidget
              key={i}
              style={{
                flex: 1,
                flexDirection: 'column',
                alignItems: 'center',
                paddingVertical: 4,
                borderRadius: 9,
                backgroundColor: d.type ? main(d.type) : EMPTY,
                borderWidth: i === 0 ? 2 : 0,
                borderColor: '#F5C451',
              }}
            >
              <TextWidget text={i === 0 ? 'Bugün' : d.weekday} style={{ fontSize: 9, color: '#FFFFFF' }} />
              <TextWidget text={String(d.day)} style={{ fontSize: 14, color: '#FFFFFF', fontWeight: 'bold' }} />
              <TextWidget
                text={d.type ? TAG[d.type] : '–'}
                style={{ fontSize: 9, color: '#FFFFFF', fontWeight: 'bold' }}
              />
            </FlexWidget>
          ))}
        </FlexWidget>
      ) : (
        <TextWidget text="Takvimi görmek için dokunun" style={{ fontSize: 12, color: MUTED }} />
      )}
    </FlexWidget>
  );
}
