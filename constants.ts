import * as THREE from 'three';

// Colors
export const COLORS = {
  EMERALD_DEEP: "#003319", // Deeper, richer dark green for depth
  EMERALD_LIGHT: "#1a9c50", // More vibrant, saturated green for the outline/tips
  GOLD_METALLIC: "#FFD700",
  GOLD_LUMINOUS: "#FFCC00", // Warmer, more intense gold for large spheres
  GOLD_ROSE: "#E0BFB8",
  WHITE_WARM: "#FFFDD0",
  ACCENT_RED: "#8a0303",
  TRUNK: "#5C4033" // Darker, organic wood brown
};

export const LIGHT_COLORS = [
  "#FF1A1A", // Bright Red
  "#FFD700", // Yellow/Gold
  "#2266FF", // Electric Blue
  "#B026FF", // Purple
  "#FFFFFF", // Pure White
];

// Math
export const MATH_CONSTS = {
  TREE_HEIGHT: 21.5, 
  TREE_RADIUS: 14.5, 
  TRUNK_HEIGHT: 8.0, 
  TRUNK_RADIUS: 2.8, 
  SCATTER_RADIUS: 50, 
  PARTICLE_COUNT: 6000, 
  TRUNK_PARTICLE_COUNT: 3000, 
  LIGHT_COUNT: 140, 
  // Ornament Counts adjusted for specific rules
  ORNAMENT_COUNT: 120, // Total spheres + others
  RIBBON_COUNT: 24,    // Reduced to fit Middle Layer
  BELL_COUNT: 8,       // Max of 5-8 range
  GIFT_COUNT: 8,       // Max of 5-8 range
  CANDY_COUNT: 15,     // Max of 10-15 range
};

// Reusable Three Colors
export const THREE_COLORS = {
  gold: new THREE.Color(COLORS.GOLD_METALLIC),
  emerald: new THREE.Color(COLORS.EMERALD_DEEP),
  white: new THREE.Color(COLORS.WHITE_WARM),
  red: new THREE.Color(COLORS.ACCENT_RED),
};