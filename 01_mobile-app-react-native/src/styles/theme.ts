// Color Palette - Safety-focused with vibrant accents
export const colors = {
    // Primary Colors
    primary: '#FF3B30', // Emergency Red
    primaryDark: '#D32F2F',
    primaryLight: '#FF6B6B',

    // Secondary Colors
    secondary: '#007AFF', // Trust Blue
    secondaryDark: '#0051D5',
    secondaryLight: '#4DA6FF',

    // Status Colors
    success: '#34C759', // Safe Green
    warning: '#FF9500', // Warning Orange
    danger: '#FF3B30', // Danger Red
    info: '#5AC8FA', // Info Cyan

    // Helmet Connection Status
    connected: '#34C759',
    disconnected: '#8E8E93',
    connecting: '#FF9500',

    // Background Colors
    background: '#000000', // Dark mode primary
    backgroundSecondary: '#1C1C1E',
    backgroundTertiary: '#2C2C2E',

    // Surface Colors (for cards, modals)
    surface: '#1C1C1E',
    surfaceElevated: '#2C2C2E',

    // Text Colors
    textPrimary: '#FFFFFF',
    textSecondary: '#8E8E93',
    textTertiary: '#636366',
    textInverse: '#000000',

    // Border Colors
    border: '#38383A',
    borderLight: '#48484A',

    // Overlay
    overlay: 'rgba(0, 0, 0, 0.7)',
    overlayLight: 'rgba(0, 0, 0, 0.5)',

    // Gradient Colors
    gradientStart: '#FF3B30',
    gradientEnd: '#FF9500',

    // Emergency Alert
    emergencyBackground: '#FF3B30',
    emergencyText: '#FFFFFF',
} as const;

// Typography
export const typography = {
    fontFamily: {
        regular: 'System',
        medium: 'System',
        bold: 'System',
        semiBold: 'System',
    },
    fontSize: {
        xs: 12,
        sm: 14,
        base: 16,
        lg: 18,
        xl: 20,
        '2xl': 24,
        '3xl': 30,
        '4xl': 36,
        '5xl': 48,
    },
    fontWeight: {
        regular: '400' as const,
        medium: '500' as const,
        semiBold: '600' as const,
        bold: '700' as const,
        extraBold: '800' as const,
    },
    lineHeight: {
        tight: 1.2,
        normal: 1.5,
        relaxed: 1.75,
    },
} as const;

// Spacing
export const spacing = {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    '2xl': 48,
    '3xl': 64,
} as const;

// Border Radius
export const borderRadius = {
    none: 0,
    sm: 4,
    md: 8,
    lg: 12,
    xl: 16,
    '2xl': 24,
    full: 9999,
} as const;

// Shadows
export const shadows = {
    sm: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.18,
        shadowRadius: 1.0,
        elevation: 1,
    },
    md: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.23,
        shadowRadius: 2.62,
        elevation: 4,
    },
    lg: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.30,
        shadowRadius: 4.65,
        elevation: 8,
    },
    xl: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.37,
        shadowRadius: 7.49,
        elevation: 12,
    },
} as const;

// Animation Durations
export const animations = {
    fast: 150,
    normal: 300,
    slow: 500,
} as const;

// Layout
export const layout = {
    screenPadding: spacing.md,
    cardPadding: spacing.md,
    buttonHeight: 48,
    inputHeight: 48,
    headerHeight: 60,
    tabBarHeight: 60,
} as const;

// Theme object
export const theme = {
    colors,
    typography,
    spacing,
    borderRadius,
    shadows,
    animations,
    layout,
} as const;

export type Theme = typeof theme;
