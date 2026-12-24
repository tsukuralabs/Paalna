export const colors = {
    // Brand
    primary: "#173B2B",
    primaryDark: "#0D281D",
    primaryLight: "#315B43",
    secondary: "#D9BD7A",
    accent: "#D9824F",

    // Backgrounds
    background: "#FFF4E9",
    backgroundAlt: "#F7EBDD",
    surface: "#FFFAF4",
    surfaceDark: "#173B2B",

    // Text
    text: "#211F1A",
    textSecondary: "#665F55",
    textMuted: "#8A8175",
    textOnDark: "#FFF8EF",
    textOnAccent: "#241B13",

    // UI
    border: "#E5D7C6",
    divider: "#DCCDBB",
    overlay: "rgba(8, 20, 14, 0.48)",
    shadow: "rgba(40, 28, 15, 0.12)",

    // Feedback
    success: "#3F7650",
    warning: "#C58A35",
    error: "#B84D3D",
    info: "#527C86",

    // Utility
    white: "#FFFFFF",
    black: "#000000",
    transparent: "transparent",
} as const;

export type ColorToken = keyof typeof colors;
