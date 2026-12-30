import React from 'react';
import { View } from 'react-native';

/**
 * Icon with NO icon-font dependency on web.
 *
 * Why: the single-file web playtest inlines the JS bundle; the Ionicons
 * font asset ended up as "/data:font/ttf;base64,..." (stray leading slash)
 * so iOS Safari never loaded it and every icon rendered as an empty box.
 * On web we now draw each icon as inline SVG (original simple paths).
 * On native, Ionicons works (font is bundled), so we keep it there.
 */
type El = [string, Record<string, string | number>];

const S = (d: string): El => ['path', { d }];
const C = (cx: number, cy: number, r: number, fill = false): El => [
  'circle',
  { cx, cy, r, ...(fill ? { fill: 'currentColor', stroke: 'none' } : {}) },
];
const R = (x: number, y: number, w: number, h: number, rx = 2): El => [
  'rect',
  { x, y, width: w, height: h, rx },
];
const P = (points: string, fill = false): El => [
  'polygon',
  { points, ...(fill ? { fill: 'currentColor', stroke: 'none' } : {}) },
];
const L = (x1: number, y1: number, x2: number, y2: number): El => [
  'line',
  { x1, y1, x2, y2 },
];

const STAR =
  '12 2.6 14.9 8.7 21.5 9.6 16.7 14.2 17.9 20.8 12 17.6 6.1 20.8 7.3 14.2 2.5 9.6 9.1 8.7';

const ICONS: Record<string, El[]> = {
  star: [P(STAR, true)],
  'star-outline': [P(STAR)],
  ellipse: [C(12, 12, 9, true)],
  'chevron-back': [S('M14.5 4.5 7.5 12l7 7.5')],
  'chevron-forward': [S('M9.5 4.5 16.5 12l-7 7.5')],
  close: [L(5, 5, 19, 19), L(19, 5, 5, 19)],
  checkmark: [S('M4.5 12.5 9.5 17.5 19.5 6.5')],
  'add-circle': [C(12, 12, 9), L(12, 8, 12, 16), L(8, 12, 16, 12)],
  'close-circle-outline': [C(12, 12, 9), L(9, 9, 15, 15), L(15, 9, 9, 15)],
  'alert-circle': [C(12, 12, 9), L(12, 7.5, 12, 13.5), C(12, 16.8, 1.1, true)],
  'arrow-forward': [L(4, 12, 19, 12), S('M13.5 5.5 20 12l-6.5 6.5')],
  'arrow-undo': [S('M9 5.5 4.5 10 9 14.5'), S('M4.5 10H14a5.5 5.5 0 0 1 0 11h-3')],
  bulb: [
    S('M12 3a6 6 0 0 1 3.6 10.8c-.6.5-1 1.2-1.1 2.2h-5c-.1-1-.5-1.7-1.1-2.2A6 6 0 0 1 12 3Z'),
    L(9.5, 19, 14.5, 19),
    L(10.5, 21.5, 13.5, 21.5),
  ],
  refresh: [S('M20 12a8 8 0 1 1-2.3-5.6'), S('M20.5 3.5v4h-4')],
  play: [P('7 4.5 19 12 7 19.5', true)],
  'play-circle': [C(12, 12, 9.5), P('10 8.2 16 12 10 15.8', true)],
  flame: [
    [
      'path',
      {
        d: 'M12 2.8c.8 3.2-.6 4.9-2 6.6C8.7 11 7.5 12.4 7.5 14.6a4.9 4.9 0 0 0 9.8 0c0-1.6-.7-2.9-1.5-4.2-.5 1-1.2 1.7-2.2 2.1.4-3.2-.2-6.7-1.6-9.7Z',
        fill: 'currentColor',
        stroke: 'none',
      },
    ],
  ],
  trophy: [
    S('M7 4h10v5a5 5 0 0 1-10 0V4Z'),
    S('M7 5.5H4a3 3 0 0 0 3.2 4.5M17 5.5h3a3 3 0 0 1-3.2 4.5'),
    L(12, 14, 12, 17.5),
    L(8, 20.5, 16, 20.5),
    S('M9.5 17.5h5l.7 3H8.8Z'),
  ],
  grid: [R(4, 4, 7, 7), R(13, 4, 7, 7), R(4, 13, 7, 7), R(13, 13, 7, 7)],
  sparkles: [
    S('M10 3l1.4 4.6L16 9l-4.6 1.4L10 15l-1.4-4.6L4 9l4.6-1.4Z'),
    S('M18.5 13.5l.8 2.7 2.7.8-2.7.8-.8 2.7-.8-2.7-2.7-.8 2.7-.8Z'),
  ],
  sunny: [
    C(12, 12, 4.2),
    L(12, 2.5, 12, 5), L(12, 19, 12, 21.5), L(2.5, 12, 5, 12), L(19, 12, 21.5, 12),
    L(5, 5, 6.8, 6.8), L(17.2, 17.2, 19, 19), L(19, 5, 17.2, 6.8), L(6.8, 17.2, 5, 19),
  ],
  'lock-closed': [R(5.5, 10.5, 13, 9.5, 2), S('M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5'), C(12, 15.2, 1.4, true)],
  'color-palette': [
    C(12, 12, 9),
    C(8.5, 9.5, 1.3, true), C(15.5, 9, 1.3, true), C(8, 15, 1.3, true),
    S('M12 21a2.6 2.6 0 0 1 2.4-3.6c1.9-.4 4.6.2 4.6-2.4'),
  ],
  'settings-sharp': [
    C(12, 12, 3.2),
    L(12, 2.8, 12, 5.4), L(12, 18.6, 12, 21.2), L(2.8, 12, 5.4, 12), L(18.6, 12, 21.2, 12),
    L(5.5, 5.5, 7.3, 7.3), L(16.7, 16.7, 18.5, 18.5), L(18.5, 5.5, 16.7, 7.3), L(7.3, 16.7, 5.5, 18.5),
  ],
  eye: [S('M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z'), C(12, 12, 3)],
  'volume-high': [
    S('M4 9.5v5h3.5L13 19V5L7.5 9.5H4Z'),
    S('M16 9a4.5 4.5 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11'),
  ],
  'phone-portrait': [R(7.5, 2.5, 9, 19, 2.5), L(10.5, 18.5, 13.5, 18.5)],
  'trash-outline': [
    S('M4.5 6.5h15M9.5 6V4h5v2M6.5 6.5l1 13.5h9l1-13.5'),
    L(10, 10.5, 10.3, 16.5), L(14, 10.5, 13.7, 16.5),
  ],
  gift: [
    R(4, 10, 16, 4), R(5.5, 14, 13, 7), L(12, 10, 12, 21),
    S('M12 10a2.8 2.8 0 1 1 2.8-2.8C14.8 9.4 12 10 12 10ZM12 10a2.8 2.8 0 1 0-2.8-2.8C9.2 9.4 12 10 12 10Z'),
  ],
  'shield-checkmark': [
    S('M12 3l7 2.5v5.5c0 4.8-3 8.2-7 10-4-1.8-7-5.2-7-10V5.5Z'),
    S('M9 11.8 11.2 14 15.2 9.8'),
  ],
  ban: [C(12, 12, 9), L(5.8, 5.8, 18.2, 18.2)],
  flask: [
    L(9.5, 3, 14.5, 3),
    S('M10.5 3v5.2L5.6 17a2.4 2.4 0 0 0 2.1 3.6h8.6A2.4 2.4 0 0 0 18.4 17L13.5 8.2V3'),
    S('M8 14.5h8'),
  ],
  calendar: [R(4, 5.5, 16, 15, 2.5), L(4, 10, 20, 10), L(8.5, 3.5, 8.5, 7), L(15.5, 3.5, 15.5, 7)],
  flash: [P('13 2.5 5 13.5 11 13.5 10 21.5 19 10 12.8 10', true)],
  medal: [
    C(12, 14.5, 5.5),
    C(12, 14.5, 1.6, true),
    S('M8.8 10 6 3.5h4L12 8l2-4.5h4L15.2 10'),
  ],
  leaf: [
    S('M5 19C5 10 11 4.5 20 4c.5 9-5 15-14 15'),
    S('M5 19c2-5 5.5-8.5 10-10.5'),
  ],
  heart: [
    [
      'path',
      {
        d: 'M12 20.5C6 16.5 3.5 13.4 3.5 9.9A4.6 4.6 0 0 1 12 6.6a4.6 4.6 0 0 1 8.5 3.3c0 3.5-2.5 6.6-8.5 10.6Z',
        fill: 'currentColor',
        stroke: 'none',
      },
    ],
  ],
  'heart-outline': [
    S('M12 20.5C6 16.5 3.5 13.4 3.5 9.9A4.6 4.6 0 0 1 12 6.6a4.6 4.6 0 0 1 8.5 3.3c0 3.5-2.5 6.6-8.5 10.6Z'),
  ],
  'color-fill': [
    S('M12 3.5c2.8 3.8 6 7.4 6 10.8a6 6 0 1 1-12 0C6 10.9 9.2 7.3 12 3.5Z'),
  ],
};

export function Icon({
  name,
  size = 20,
  color = '#FFFFFF',
}: {
  name: string;
  size?: number;
  color?: string;
}) {
  const els = ICONS[name] ?? ICONS.star;
  return (
    <View
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
      pointerEvents="none"
    >
      {React.createElement(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: color,
          strokeWidth: 1.9,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          style: { color, display: 'block' },
          'aria-hidden': true,
        },
        els.map(([tag, attrs], i) => React.createElement(tag, { key: i, ...attrs }))
      )}
    </View>
  );
}
