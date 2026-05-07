export interface AppTheme {
  isDark: boolean;
  colors: {
    background: string;
    surface: string;
    surfaceMuted: string;
    text: string;
    textSecondary: string;
    border: string;
    accent: string;
    accentSoft: string;
    success: string;
    warning: string;
    danger: string;
    track: string;
    overlay: string;
  };
}

export const createAppTheme = (isDark: boolean): AppTheme => ({
  isDark,
  colors: isDark
    ? {
        background: '#1c1324',
        surface: '#2b1c35',
        surfaceMuted: '#362242',
        text: '#fbeafb',
        textSecondary: '#d2b2d7',
        border: '#5c3f66',
        accent: '#f472b6',
        accentSoft: '#4a2a4d',
        success: '#16a34a',
        warning: '#fb7185',
        danger: '#ef4444',
        track: '#5b3f66',
        overlay: 'rgba(29, 18, 35, 0.72)',
      }
    : {
        background: '#fdf4fb',
        surface: '#fffbff',
        surfaceMuted: '#fff3fa',
        text: '#4c2a4d',
        textSecondary: '#825d84',
        border: '#f1d7ea',
        accent: '#db2777',
        accentSoft: '#ffe4f2',
        success: '#16a34a',
        warning: '#f43f5e',
        danger: '#dc2626',
        track: '#f5deee',
        overlay: 'rgba(76, 42, 77, 0.38)',
      },
});
