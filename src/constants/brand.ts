/**
 * Hex fallbacks for charts, PDF, and places that can't use CSS variables.
 * HSL tokens in globals.css stay the source of truth for the app shell.
 */
export const BRAND_HEX = {
  /** Primary violet — как на главной агентства */
  accent: "#8B5CF6",
  accentHover: "#7C3AED",
  /** Почти чёрный фон */
  pageBg: "#050505",
  /** Карточки / панели */
  panelBg: "#0F0F12",
  /** Текст на фиолетовой кнопке */
  onAccent: "#FFFFFF",
} as const;
