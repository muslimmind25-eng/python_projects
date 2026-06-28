// Shared theme tokens — matches /app/design_guidelines.json
export const colors = {
  surface: "#FAFAFA",
  surfaceSecondary: "#FFFFFF",
  surfaceTertiary: "#F0F0F0",
  surfaceInverse: "#1C1C1C",
  onSurface: "#1C1C1C",
  onSurfaceMuted: "#5A5A5A",
  onSurfaceFaint: "#9A9A9A",
  brand: "#EF476F",
  brandSecondary: "#FFD166",
  brandTertiary: "#06D6A0",
  border: "#E5E5E5",
  borderStrong: "#CCCCCC",
  divider: "#F0F0F0",
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
};

export const radius = {
  sm: 6,
  md: 12,
  lg: 20,
  pill: 999,
};

export const fonts = {
  display: "System", // Falls back since we don't bundle Fredoka
  text: "System",
};

export const shadow = {
  // Tier-2 shadow used on chunky cards
  card: {
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 5,
  },
};
