/** 设计令牌 — 对齐 prototypes/ 与 docs */
export const tokens = {
  color: {
    accent: '#C94C1A',
    accentHover: '#A83D14',
    brand: '#0E4B6E',
    ink: '#12141A',
    ink2: '#5C616B',
    ink3: '#9CA3AF',
    paper: '#F4F2EE',
    paper2: '#E8E5DF',
    surface: '#FFFFFF',
  },
  font: {
    cn: "'Noto Sans SC', sans-serif",
    en: "'DM Sans', sans-serif",
  },
  radius: {
    sm: '6px',
    md: '8px',
    lg: '12px',
  },
} as const;

export type DesignTokens = typeof tokens;
