import React from 'react';
import { TileInstance, ThemeSettings } from '../types';
import { TILE_COLORS, TILE_LABELS } from '../constants';

interface TileProps {
  tile: TileInstance;
  isBlocked: boolean;
  onClick: (tile: TileInstance) => void;
  inRack?: boolean;
  inBox?: boolean;
  theme: ThemeSettings['tile'];
  className?: string; // Allow passing external classes
}

export const Tile: React.FC<TileProps> = ({ 
  tile, 
  isBlocked, 
  onClick, 
  inRack,
  inBox,
  theme,
  className
}) => {
  const { width, height, baseImage } = theme;

  // Calculate style based on context
  const baseStyle: React.CSSProperties = {
    width: `${width}px`,
    height: `${height}px`,
    // If in rack or box, we let CSS keyframes handle the transform/scale if provided in className
    // Otherwise, transitions are fine.
    transition: inRack || inBox ? 'none' : 'all 0.2s cubic-bezier(0.25, 0.8, 0.25, 1)',
  };

  let positionStyle: React.CSSProperties = {};

  if (!inRack && !inBox) {
    // Board positioning
    
    // Global Layer Offsets (Stacking effect)
    const layerOffsetX = tile.layer * -4; 
    const layerOffsetY = tile.layer * -6;

    // Layer-specific grid spacing (user configurable)
    // Default to 0 if undefined for safety
    const layerConfig = theme.layers?.[tile.layer] || { spacingX: 0, spacingY: 0 };
    
    // Apply Spacing: (Base Width + Spacing) * grid index
    const posX = tile.position.x * (width + layerConfig.spacingX);
    const posY = tile.position.y * (height * 0.85 + layerConfig.spacingY);

    positionStyle = {
      position: 'absolute',
      // Combine calculated grid position + global stacking offset
      left: `${posX + layerOffsetX}px`, 
      top: `${posY + layerOffsetY}px`, 
      zIndex: 10 + tile.layer * 10 + tile.position.y, 
      filter: isBlocked ? 'brightness(0.6)' : 'drop-shadow(2px 4px 4px rgba(0,0,0,0.5))',
      cursor: isBlocked ? 'not-allowed' : 'pointer',
    };
  } else {
    positionStyle = {
      position: 'relative',
      filter: 'drop-shadow(1px 2px 2px rgba(0,0,0,0.3))',
      cursor: 'default',
    };
  }

  const handleInteraction = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isBlocked) {
      onClick(tile);
    }
  };

  // Determine Face Content (Custom Image or Default Symbol)
  const isCustomFace = tile.type.startsWith('blob:') || tile.type.startsWith('data:') || tile.type.startsWith('http');
  
  // Apply external className (e.g., animate-pop-in)
  const combinedClassName = `
    flex items-center justify-center select-none 
    ${!inRack && !inBox ? 'hover:scale-105 active:scale-95' : ''}
    ${inRack || inBox ? 'animate-pop-in' : ''} 
    ${className || ''}
  `;

  // If custom face, we use it as the ONLY visual
  if (isCustomFace) {
      return (
        <div
            id={tile.id}
            style={{ ...baseStyle, ...positionStyle }}
            onClick={handleInteraction}
            className={`
                ${combinedClassName}
                bg-contain bg-center bg-no-repeat
            `}
        >
             <div 
                className="w-full h-full"
                style={{
                    backgroundImage: `url(${tile.type})`,
                    backgroundSize: '100% 100%',
                    backgroundRepeat: 'no-repeat'
                }}
             />
             {/* Blocked Overlay */}
            {isBlocked && !inRack && !inBox && (
                <div className="absolute inset-0 bg-black/50 pointer-events-none rounded-sm" />
            )}
        </div>
      )
  }

  // Fallback to default constructed tile
  const isImageBase = baseImage.startsWith('http') || baseImage.startsWith('blob') || baseImage.startsWith('data:');
  const baseBgStyle = isImageBase ? { backgroundImage: `url(${baseImage})`, backgroundSize: 'cover' } : { backgroundColor: baseImage };

  return (
    <div
      id={tile.id}
      style={{ ...baseStyle, ...positionStyle }}
      onClick={handleInteraction}
      className={`${combinedClassName} rounded-md`}
    >
      {/* Tile Base */}
      <div 
        className="absolute inset-0 rounded-md border-b-4 border-r-4 border-black/20 shadow-inner" 
        style={baseBgStyle}
      ></div>
      
      {/* Tile Face */}
      <div className="absolute top-[2px] left-[2px] right-[4px] bottom-[6px] bg-[#fdfdf0] rounded-sm flex items-center justify-center border border-[#e5e5e5] overflow-hidden">
          <div 
            className="font-bold text-2xl"
            // @ts-ignore
            style={{ color: TILE_COLORS[tile.type] || '#000' }}
          >
            {/* @ts-ignore */}
            {TILE_LABELS[tile.type] || '?'}
          </div>
      </div>
      
      {/* Blocked Overlay */}
      {isBlocked && !inRack && !inBox && (
        <div className="absolute inset-0 bg-black bg-opacity-40 rounded-md pointer-events-none" />
      )}
    </div>
  );
};