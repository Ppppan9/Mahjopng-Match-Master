import { TileType } from './types';

// Using placeholders that mimic the described assets
export const ASSETS = {
  bg_main: "https://images.unsplash.com/photo-1599940824399-b87987ced72a?q=80&w=2000&auto=format&fit=crop", 
  box_locked_wood: "https://www.transparenttextures.com/patterns/wood-pattern.png", // Texture pattern
  box_tray_green: "#2e7d32", // Color fallback or image
  rack_bg: "https://www.transparenttextures.com/patterns/purty-wood.png", // Texture
  tile_base: "#fdfdf0",
  btn_round: "https://via.placeholder.com/300x80/8b4513/ffffff?text=Props+Bar", // Placeholder for the 3-button image
  finger_point: "https://img.icons8.com/color/96/hand-cursor.png", // Default pointer
};

export const TILE_COLORS: Record<TileType, string> = {
  [TileType.BAMBOO]: '#10b981',
  [TileType.DOTS]: '#3b82f6',
  [TileType.CHARS]: '#ef4444',
  [TileType.PANDA]: '#1f2937',
  [TileType.FOX]: '#f97316',
  [TileType.BIRD]: '#8b5cf6',
  [TileType.DRAGON_RED]: '#dc2626',
  [TileType.DRAGON_GREEN]: '#16a34a',
  [TileType.WIND_EAST]: '#000000',
};

export const TILE_LABELS: Record<TileType, string> = {
  [TileType.BAMBOO]: '竹',
  [TileType.DOTS]: '筒',
  [TileType.CHARS]: '万',
  [TileType.PANDA]: '🐼',
  [TileType.FOX]: '🦊',
  [TileType.BIRD]: '🐦',
  [TileType.DRAGON_RED]: '中',
  [TileType.DRAGON_GREEN]: '發',
  [TileType.WIND_EAST]: '東',
};

export const GRID_SIZE = 15;
export const MAX_LAYERS = 3;
export const TILE_WIDTH = 42; 
export const TILE_HEIGHT = 54;
export const RACK_CAPACITY = 7;
export const BOX_CAPACITY = 4;