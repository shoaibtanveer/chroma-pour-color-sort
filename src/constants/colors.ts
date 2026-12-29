import type { ColorId } from '../engine/types';

export interface LiquidColorSpec {
  id: ColorId;
  label: string;
  main: string;
  top: string;
  bottom: string;
  glow: string;
  symbol: string;
  symbolColor: string;
}

export const LIQUID_COLORS: Record<ColorId, LiquidColorSpec> = {
  coral: {
    id: 'coral',
    label: 'Coral',
    main: '#FF5D6C',
    top: '#FF8590',
    bottom: '#D93B4B',
    glow: 'rgba(255, 93, 108, 0.42)',
    symbol: '●',
    symbolColor: 'rgba(255,255,255,0.85)',
  },
  sky: {
    id: 'sky',
    label: 'Sky',
    main: '#3BA3FF',
    top: '#75C1FF',
    bottom: '#1D7CE0',
    glow: 'rgba(59, 163, 255, 0.42)',
    symbol: '▲',
    symbolColor: 'rgba(255,255,255,0.85)',
  },
  emerald: {
    id: 'emerald',
    label: 'Emerald',
    main: '#24D18F',
    top: '#60E8B4',
    bottom: '#12A16B',
    glow: 'rgba(36, 209, 143, 0.42)',
    symbol: '■',
    symbolColor: 'rgba(255,255,255,0.85)',
  },
  amber: {
    id: 'amber',
    label: 'Amber',
    main: '#FFB627',
    top: '#FFD273',
    bottom: '#DE8F0B',
    glow: 'rgba(255, 182, 39, 0.42)',
    symbol: '◆',
    symbolColor: 'rgba(60,35,0,0.75)',
  },
  violet: {
    id: 'violet',
    label: 'Violet',
    main: '#9B6BFF',
    top: '#BE9CFF',
    bottom: '#7342DF',
    glow: 'rgba(155, 107, 255, 0.42)',
    symbol: '★',
    symbolColor: 'rgba(255,255,255,0.88)',
  },
  rose: {
    id: 'rose',
    label: 'Rose',
    main: '#FF63B8',
    top: '#FF98D0',
    bottom: '#D43A8F',
    glow: 'rgba(255, 99, 184, 0.42)',
    symbol: '♥',
    symbolColor: 'rgba(255,255,255,0.88)',
  },
  cyan: {
    id: 'cyan',
    label: 'Cyan',
    main: '#21D4E5',
    top: '#6CE8F5',
    bottom: '#0EA3B5',
    glow: 'rgba(33, 212, 229, 0.42)',
    symbol: '✚',
    symbolColor: 'rgba(0,45,55,0.75)',
  },
  lime: {
    id: 'lime',
    label: 'Lime',
    main: '#9DE031',
    top: '#C1F06E',
    bottom: '#73B015',
    glow: 'rgba(157, 224, 49, 0.42)',
    symbol: '✦',
    symbolColor: 'rgba(35,55,0,0.75)',
  },
  orange: {
    id: 'orange',
    label: 'Orange',
    main: '#FF8438',
    top: '#FFAA73',
    bottom: '#D95D14',
    glow: 'rgba(255, 132, 56, 0.42)',
    symbol: '⬟',
    symbolColor: 'rgba(255,255,255,0.85)',
  },
  indigo: {
    id: 'indigo',
    label: 'Indigo',
    main: '#5E6CFF',
    top: '#8D97FF',
    bottom: '#3C48D9',
    glow: 'rgba(94, 108, 255, 0.42)',
    symbol: '◈',
    symbolColor: 'rgba(255,255,255,0.85)',
  },
  teal: {
    id: 'teal',
    label: 'Teal',
    main: '#1CB5A6',
    top: '#52D6C9',
    bottom: '#0E8579',
    glow: 'rgba(28, 181, 166, 0.42)',
    symbol: '◉',
    symbolColor: 'rgba(255,255,255,0.85)',
  },
  gold: {
    id: 'gold',
    label: 'Gold',
    main: '#F2C94C',
    top: '#FAE089',
    bottom: '#C99B1C',
    glow: 'rgba(242, 201, 76, 0.42)',
    symbol: '⬡',
    symbolColor: 'rgba(55,40,0,0.75)',
  },
};

export const COLOR_ORDER: ColorId[] = [
  'coral',
  'sky',
  'emerald',
  'amber',
  'violet',
  'rose',
  'cyan',
  'lime',
  'orange',
  'indigo',
  'teal',
  'gold',
];
