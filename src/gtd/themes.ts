export const BOARD_THEMES = [
  'obsidian',
  'ink',
  'paper',
  'chalk',
  'snow',
  'mist',
  'linen',
  'bloom',
  'porcelain',
  'lamp',
  'signal',
  'beacon',
] as const;

export type BoardTheme = (typeof BOARD_THEMES)[number];

export const DEFAULT_BOARD_THEME: BoardTheme = 'obsidian';

export const BOARD_THEME_LABELS: Record<BoardTheme, string> = {
  obsidian: 'Obsidian',
  ink: 'Ink',
  paper: 'Paper',
  chalk: 'Chalk',
  snow: 'Snow',
  mist: 'Mist',
  linen: 'Linen',
  bloom: 'Bloom',
  porcelain: 'Porcelain',
  lamp: 'Lamp',
  signal: 'Signal',
  beacon: 'Beacon',
};

const SET: ReadonlySet<string> = new Set(BOARD_THEMES);

export function parseBoardTheme(value: string | null | undefined): BoardTheme {
  return value && SET.has(value) ? (value as BoardTheme) : DEFAULT_BOARD_THEME;
}

/** Maps SPA packs onto Obsidian CSS variables used by the board. */
export const BOARD_THEME_VARS: Record<
  Exclude<BoardTheme, 'obsidian'>,
  Record<string, string>
> = {
  ink: {
    '--background-primary': '#14161c',
    '--background-primary-alt': '#1a1d24',
    '--background-secondary': '#1a1d24',
    '--background-secondary-alt': '#22262e',
    '--background-modifier-border': '#2c303a',
    '--text-normal': '#e8eaee',
    '--text-muted': '#a8adb8',
    '--text-faint': '#7a808c',
    '--interactive-accent': '#4fd4c4',
    '--text-on-accent': '#14161c',
  },
  paper: {
    '--background-primary': '#f7f4ee',
    '--background-primary-alt': '#efeae1',
    '--background-secondary': '#ffffff',
    '--background-secondary-alt': '#efeae1',
    '--background-modifier-border': '#ddd5c7',
    '--text-normal': '#1c1917',
    '--text-muted': '#57534e',
    '--text-faint': '#78716c',
    '--interactive-accent': '#9a3412',
    '--text-on-accent': '#fffbeb',
  },
  chalk: {
    '--background-primary': '#f4f5f7',
    '--background-primary-alt': '#e8eaee',
    '--background-secondary': '#ffffff',
    '--background-secondary-alt': '#e8eaee',
    '--background-modifier-border': '#d8dce4',
    '--text-normal': '#1a1d24',
    '--text-muted': '#5c6370',
    '--text-faint': '#8b919c',
    '--interactive-accent': '#0f766e',
    '--text-on-accent': '#ffffff',
  },
  snow: {
    '--background-primary': '#fafafa',
    '--background-primary-alt': '#f0f0f0',
    '--background-secondary': '#ffffff',
    '--background-secondary-alt': '#f0f0f0',
    '--background-modifier-border': '#e5e5e5',
    '--text-normal': '#171717',
    '--text-muted': '#525252',
    '--text-faint': '#737373',
    '--interactive-accent': '#15803d',
    '--text-on-accent': '#ffffff',
  },
  mist: {
    '--background-primary': '#eef2f6',
    '--background-primary-alt': '#e2e8f0',
    '--background-secondary': '#ffffff',
    '--background-secondary-alt': '#e2e8f0',
    '--background-modifier-border': '#cbd5e1',
    '--text-normal': '#0f172a',
    '--text-muted': '#64748b',
    '--text-faint': '#94a3b8',
    '--interactive-accent': '#2563eb',
    '--text-on-accent': '#ffffff',
  },
  linen: {
    '--background-primary': '#f5f0e8',
    '--background-primary-alt': '#ebe5dc',
    '--background-secondary': '#fffefb',
    '--background-secondary-alt': '#ebe5dc',
    '--background-modifier-border': '#d6d3d1',
    '--text-normal': '#292524',
    '--text-muted': '#78716c',
    '--text-faint': '#a8a29e',
    '--interactive-accent': '#6d28d9',
    '--text-on-accent': '#faf5ff',
  },
  bloom: {
    '--background-primary': '#fdf8f8',
    '--background-primary-alt': '#fce7f3',
    '--background-secondary': '#ffffff',
    '--background-secondary-alt': '#fce7f3',
    '--background-modifier-border': '#e4e4e7',
    '--text-normal': '#3f3f46',
    '--text-muted': '#71717a',
    '--text-faint': '#a1a1aa',
    '--interactive-accent': '#be185d',
    '--text-on-accent': '#fff1f2',
  },
  porcelain: {
    '--background-primary': '#f8f9fa',
    '--background-primary-alt': '#e9ecef',
    '--background-secondary': '#ffffff',
    '--background-secondary-alt': '#e9ecef',
    '--background-modifier-border': '#dee2e6',
    '--text-normal': '#212529',
    '--text-muted': '#6c757d',
    '--text-faint': '#adb5bd',
    '--interactive-accent': '#0e7490',
    '--text-on-accent': '#ffffff',
  },
  lamp: {
    '--background-primary': '#1c1814',
    '--background-primary-alt': '#26211b',
    '--background-secondary': '#26211b',
    '--background-secondary-alt': '#2e2820',
    '--background-modifier-border': '#3d362c',
    '--text-normal': '#f3ece2',
    '--text-muted': '#b5a898',
    '--text-faint': '#8a7d6e',
    '--interactive-accent': '#e0b56a',
    '--text-on-accent': '#1c1814',
  },
  signal: {
    '--background-primary': '#111111',
    '--background-primary-alt': '#1a1a1a',
    '--background-secondary': '#1a1a1a',
    '--background-secondary-alt': '#222222',
    '--background-modifier-border': '#2e2e2e',
    '--text-normal': '#f0f0f0',
    '--text-muted': '#b0b0b0',
    '--text-faint': '#7a7a7a',
    '--interactive-accent': '#5dca8a',
    '--text-on-accent': '#111111',
  },
  beacon: {
    '--background-primary': '#f0f0f0',
    '--background-primary-alt': '#e5e5e5',
    '--background-secondary': '#fafafa',
    '--background-secondary-alt': '#e5e5e5',
    '--background-modifier-border': '#d4d4d4',
    '--text-normal': '#111111',
    '--text-muted': '#6b6b6b',
    '--text-faint': '#8a8a8a',
    '--interactive-accent': '#5dca8a',
    '--text-on-accent': '#111111',
  },
};

export function themeCssText(): string {
  const parts: string[] = [];
  const ids = Object.keys(BOARD_THEME_VARS) as Array<keyof typeof BOARD_THEME_VARS>;
  for (let i = 0; i < ids.length; i++) {
    const id = ids[i];
    const vars = BOARD_THEME_VARS[id];
    const body: string[] = [];
    const keys = Object.keys(vars);
    for (let k = 0; k < keys.length; k++) {
      body.push(`${keys[k]}: ${vars[keys[k]]};`);
    }
    parts.push(`.kanban-plugin[data-gtd-theme='${id}'] { ${body.join(' ')} }`);
  }
  return parts.join('\n');
}
