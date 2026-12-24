export const fonts = {
    heading: "Playfair Display",
    body: "DM Sans",
    accent: "Caveat",
    numeric: "DM Sans",
} as const;

export const fontWeights = {
    regular: "400",
    medium: "500",
    semibold: "600",
    bold: "700",
    extraBold: "800",
} as const;

export const fontSizes = {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 18,
    xl: 20,
    "2xl": 24,
    "3xl": 30,
    "4xl": 36,
    "5xl": 48,
} as const;

export type FontFamilyToken = keyof typeof fonts;
export type FontWeightToken = keyof typeof fontWeights;
export type FontSizeToken = keyof typeof fontSizes;
