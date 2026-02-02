export enum TileType {
  BAMBOO = 'BAMBOO',
  DOTS = 'DOTS',
  CHARS = 'CHARS',
  PANDA = 'PANDA',
  FOX = 'FOX',
  BIRD = 'BIRD',
  DRAGON_RED = 'DRAGON_RED',
  DRAGON_GREEN = 'DRAGON_GREEN',
  WIND_EAST = 'WIND_EAST'
}

export interface Coordinates {
  x: number;
  y: number;
  z: number;
}

export interface TileInstance {
  id: string;
  type: string; 
  position: Coordinates;
  layer: number; // 0, 1, 2
  isRemoved: boolean;
}

export type BoxAnimationState = 'IDLE' | 'EXITING' | 'ENTERING';

export interface BoxState {
  id: number;
  targetType: string | null;
  collectedCount: number; 
  isLocked: boolean;
  animationState: BoxAnimationState; 
}

export interface GameConfig {
  gridSize: number; // 15
  layers: number; // 3
}

export type GridMap = boolean[][][]; // [layer][y][x]

export interface SlotConfig {
    visible: boolean; // Show/Hide the black/empty backgrounds
    scale: number;
    offsetX: number;
    offsetY: number;
    gap: number; // Spacing between tiles
}

export interface LayerSettings {
    visible: boolean;
    spacingX: number;
    spacingY: number;
}

export interface ThemeSettings {
  difficulty: number; // 1-5
  background: {
    image: string;
  };
  box: {
    lockedImage: string;
    unlockedImage: string; 
    scale: number; // Container scale
    offsetX: number; // Container position
    offsetY: number; // Container position
    
    // Grid Spacing between boxes
    gridGapX: number;
    gridGapY: number;

    // Internal Image Control
    imageScale: number;
    imageOffsetX: number;
    imageOffsetY: number;

    // Slot Control
    slots: SlotConfig;
  };
  rack: {
    visible: boolean;
    image: string;
    scale: number; // Container scale
    offsetX: number; // Container position
    offsetY: number; // Container position

    // Internal Image Control
    imageScale: number;
    imageOffsetX: number;
    imageOffsetY: number;

    // Slot Control
    slots: SlotConfig;
  };
  tile: {
    width: number;
    height: number;
    baseImage: string; 
    customFaces: string[]; // Index 0-11 corresponds to specific slots
    
    // Board Global Position
    boardOffsetX: number;
    boardOffsetY: number;

    // Layer Specific Settings
    layers: LayerSettings[];
  };
  buttons: {
    barImage: string; 
    unlockIcon: string;
    magicIcon: string;
    undoIcon: string;
    scale: number; // Container scale
    bottomOffset: number; // Container position

    // Internal Image Control
    imageScale: number;
    imageOffsetX: number;
    imageOffsetY: number;
  };
  finger: {
    image: string;
    scale: number;
    offsetX: number;
    offsetY: number;
  };
}