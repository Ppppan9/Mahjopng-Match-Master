import React from 'react';
import { BoxState, ThemeSettings } from '../types';
import { Tile } from './Tile';
import { BOX_CAPACITY } from '../constants';

interface BoxProps {
  box: BoxState;
  onUnlock: (id: number) => void;
  theme: ThemeSettings;
}

export const Box: React.FC<BoxProps> = ({ box, onUnlock, theme }) => {
  const { 
      lockedImage, 
      unlockedImage, 
      scale, 
      imageScale = 1,
      imageOffsetX = 0,
      imageOffsetY = 0,
      slots
  } = theme.box;

  // The container defines the "Hit Box" and the anchor point
  const containerStyle: React.CSSProperties = {
      width: '160px', // Fixed logical width
      height: '65px', // Fixed logical height
      transform: `scale(${scale})`,
      transformOrigin: 'center center',
      position: 'relative',
      overflow: 'visible', // CRITICAL: Allow image to bleed out
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
  };

  const imageTransform = `translate(${imageOffsetX}px, ${imageOffsetY}px) scale(${imageScale})`;

  // Helper to check if string is an image source
  const isImageSource = (src: string) => {
      return src.startsWith('http') || src.startsWith('blob:') || src.startsWith('data:');
  };

  // Determine animation class
  let animClass = '';
  if (box.animationState === 'EXITING') animClass = 'animate-box-exit';
  else if (box.animationState === 'ENTERING') animClass = 'animate-box-enter';

  // Locked State
  if (box.isLocked) {
    const isImg = isImageSource(lockedImage);
    
    return (
      <div 
        style={containerStyle}
        onClick={() => onUnlock(box.id)}
        className="cursor-pointer active:scale-95 transition-transform"
      >
          {/* Image Layer - Absolute and Centered */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
             {isImg ? (
                 <img 
                    src={lockedImage} 
                    className="max-w-none" // Allow exceeding container
                    style={{ 
                        transform: imageTransform,
                        width: '100%',
                        height: '100%',
                        objectFit: 'contain' 
                    }}
                 />
             ) : (
                 <div className="w-full h-full bg-[#8d6e63] border-2 border-[#5d4037] rounded-lg shadow-lg" />
             )}
          </div>

          <div className="z-10 text-[#fff8e1] font-bold text-sm tracking-widest drop-shadow-md border border-[#5d4037] bg-[#5d4037]/80 px-2 rounded">
              点击解锁
          </div>
      </div>
    );
  }

  // Active State
  const isUnlockedImg = isImageSource(unlockedImage);
  
  return (
    <div style={containerStyle} className={animClass}>
      
      {/* Background Image Layer */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0">
          {isUnlockedImg ? (
              <img 
                src={unlockedImage} 
                className="max-w-none"
                style={{ 
                    transform: imageTransform,
                    width: '100%',
                    height: '100%',
                    objectFit: 'contain'
                }}
              />
          ) : (
              <div className="w-full h-full bg-transparent border-4 border-[#ffecb3] rounded-lg shadow-xl" />
          )}
      </div>

      {/* Slots / Tiles Layer */}
      <div 
        className="z-20 flex items-center justify-center"
        style={{
            transform: `translate(${slots.offsetX}px, ${slots.offsetY}px) scale(${slots.scale})`,
            gap: `${slots.gap}px`
        }}
      >
        {Array.from({ length: BOX_CAPACITY }).map((_, idx) => {
            let showTile = false;
            // Only show tile if collected, AND we are not in the 'EXITING' state (or we want to show it moving out)
            // Actually we show it so it moves out with the box.
            if (idx < box.collectedCount) {
                showTile = true;
            }

            const slotId = `slot-box-${box.id}-${idx}`;

            return (
            <div 
                key={idx} 
                id={slotId}
                className={`w-[36px] h-[48px] relative flex items-center justify-center`}
            >
                {/* Empty Slot Background - Toggleable */}
                {slots.visible && !showTile && (
                     <div className="absolute inset-0 bg-black/30 rounded shadow-inner border border-black/10"></div>
                )}
                
                {/* Active Tile */}
                {showTile && box.targetType && (
                    <div className="transform scale-75 origin-center z-10">
                        {/* We use a key here to force re-mounting for animation if the type changes, but index logic handles 'new' additions */}
                        <Tile 
                        key={`${box.id}-${idx}-${box.targetType}`} 
                        tile={{ 
                            id: `box-${box.id}-${idx}`, 
                            type: box.targetType, 
                            position: {x:0, y:0, z:0}, 
                            layer: 0, 
                            isRemoved: false 
                        }} 
                        isBlocked={false} 
                        onClick={() => {}} 
                        inBox={true}
                        theme={theme.tile}
                        />
                    </div>
                )}
            </div>
            );
        })}
      </div>
    </div>
  );
};