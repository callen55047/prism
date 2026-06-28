import type { Palette } from '../core/types';

export const PALETTES: Palette[] = [
  {
    name: 'Neon Pulse',
    primary: '#ff2d95',
    secondary: '#00f0ff',
    accent: '#b829ff',
    background: '#0a0014',
    sun: '#ff6b35',
    grid: '#ff2d95',
  },
  {
    name: 'Cyber Dusk',
    primary: '#ff4da6',
    secondary: '#4dffff',
    accent: '#9b59ff',
    background: '#0d0221',
    sun: '#ff8c42',
    grid: '#ff4da6',
  },
  {
    name: 'Vapor Trail',
    primary: '#e040fb',
    secondary: '#18ffff',
    accent: '#7c4dff',
    background: '#12001f',
    sun: '#ff5252',
    grid: '#e040fb',
  },
  {
    name: 'Midnight Drive',
    primary: '#f50057',
    secondary: '#00e5ff',
    accent: '#651fff',
    background: '#050014',
    sun: '#ff6e40',
    grid: '#f50057',
  },
];

export const DEFAULT_PALETTE = PALETTES[0];
