import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  TileType, 
  TileInstance, 
  BoxState, 
  GridMap,
  ThemeSettings 
} from './types';
import { 
  ASSETS, 
  GRID_SIZE, 
  MAX_LAYERS, 
  RACK_CAPACITY,
  BOX_CAPACITY,
  TILE_WIDTH,
  TILE_HEIGHT
} from './constants';
import { Tile } from './components/Tile';
import { Box } from './components/Box';
import { Editor } from './components/Editor';
import { Sidebar } from './components/Sidebar';

// --- Types for Animation ---
interface FlyingTile {
    id: string; // Unique ID for key
    type: string;
    startRect: DOMRect;
    endRect: DOMRect;
    startTime: number;
}

// --- Helper Functions ---

const generateEmptyMap = (): GridMap => {
  return Array(MAX_LAYERS).fill(null).map(() => 
    Array(GRID_SIZE).fill(null).map(() => 
      Array(GRID_SIZE).fill(false)
    )
  );
};

const generateDefaultMap = (): GridMap => {
  const map = generateEmptyMap();
  const center = Math.floor(GRID_SIZE / 2);
  
  // Create a dense pile in center
  for(let z=0; z<MAX_LAYERS; z++) {
      const radius = 4 - z;
      for(let y = center - radius; y <= center + radius; y++) {
          for(let x = center - radius; x <= center + radius; x++) {
             // Create some checkerboard pattern or holes
             if ((x+y+z) % 2 === 0) map[z][y][x] = true;
          }
      }
  }
  return map;
};

// Default Theme Config
const DEFAULT_THEME: ThemeSettings = {
    difficulty: 3,
    background: {
        image: ASSETS.bg_main
    },
    box: {
        lockedImage: ASSETS.box_locked_wood,
        unlockedImage: ASSETS.box_tray_green,
        scale: 1.0,
        offsetX: 0,
        offsetY: 0,
        gridGapX: 12,
        gridGapY: 12,
        imageScale: 1.0,
        imageOffsetX: 0,
        imageOffsetY: 0,
        slots: {
            visible: true,
            scale: 1.0,
            offsetX: 0,
            offsetY: 0,
            gap: 2
        }
    },
    rack: {
        visible: true,
        image: ASSETS.rack_bg,
        scale: 1.0,
        offsetX: 0,
        offsetY: 0,
        imageScale: 1.0,
        imageOffsetX: 0,
        imageOffsetY: 0,
        slots: {
            visible: true,
            scale: 1.0,
            offsetX: 0,
            offsetY: 0,
            gap: 4
        }
    },
    tile: {
        width: TILE_WIDTH,
        height: TILE_HEIGHT,
        baseImage: ASSETS.tile_base,
        customFaces: [],
        boardOffsetX: 0,
        boardOffsetY: 0,
        layers: [
            { visible: true, spacingX: 0, spacingY: 0 },
            { visible: true, spacingX: 0, spacingY: 0 },
            { visible: true, spacingX: 0, spacingY: 0 },
        ]
    },
    buttons: {
        barImage: ASSETS.btn_round,
        unlockIcon: "", 
        magicIcon: "",
        undoIcon: "",
        scale: 1.0,
        bottomOffset: 24,
        imageScale: 1.0,
        imageOffsetX: 0,
        imageOffsetY: 0
    },
    finger: {
        image: ASSETS.finger_point,
        scale: 1,
        offsetX: 0,
        offsetY: 0
    }
};

export default function App() {
  // --- State ---
  const [mode, setMode] = useState<'GAME' | 'EDITOR'>('GAME');
  const [gridMap, setGridMap] = useState<GridMap>(generateDefaultMap());
  
  // Customizable Theme State
  const [theme, setTheme] = useState<ThemeSettings>(DEFAULT_THEME);

  const [tiles, setTiles] = useState<TileInstance[]>([]);
  const [rack, setRack] = useState<TileInstance[]>([]);
  
  // Initial Box State
  const [boxes, setBoxes] = useState<BoxState[]>([
    { id: 0, targetType: null, collectedCount: 1, isLocked: false, animationState: 'IDLE' },
    { id: 1, targetType: null, collectedCount: 1, isLocked: false, animationState: 'IDLE' },
    { id: 2, targetType: null, collectedCount: 1, isLocked: true, animationState: 'IDLE' },
    { id: 3, targetType: null, collectedCount: 1, isLocked: true, animationState: 'IDLE' },
  ]);

  const [gameOver, setGameOver] = useState<'WIN' | 'LOSE' | null>(null);
  const [manualScale, setManualScale] = useState(1.0);
  
  // Auto Play State
  const [isAutoPlay, setIsAutoPlay] = useState(false);
  const [fingerState, setFingerState] = useState({ x: 0, y: 0, visible: false, isPressing: false });
  const gameContainerRef = useRef<HTMLDivElement>(null);

  // Flying Tiles State
  const [flyingTiles, setFlyingTiles] = useState<FlyingTile[]>([]);
  
  // To prevent double clicks during flight
  const [isProcessingFlight, setIsProcessingFlight] = useState(false);

  // --- Logic ---

  const checkIsBlocked = useCallback((target: TileInstance, currentTiles: TileInstance[]) => {
    if (target.isRemoved) return false;
    const blocker = currentTiles.find(t => 
      !t.isRemoved && 
      t.layer === target.layer + 1 &&
      Math.abs(t.position.x - target.position.x) < 1 && 
      Math.abs(t.position.y - target.position.y) < 1
    );
    return !!blocker;
  }, []);

  // --- Solvability Check (Greedy Simulator) ---
  const isSolvable = (tilesToCheck: TileInstance[], boxCapacity: number, rackCapacity: number) => {
      // Deep clone to simulate
      let simTiles = JSON.parse(JSON.stringify(tilesToCheck)) as TileInstance[];
      let simRack: string[] = [];
      let moves = 0;
      const MAX_MOVES = 1000;

      while (simTiles.some(t => !t.isRemoved) && moves < MAX_MOVES) {
          moves++;
          const available = simTiles.filter(t => !t.isRemoved && !checkIsBlocked(t, simTiles));
          if (available.length === 0) break;

          const completer = available.find(t => simRack.filter(r => r === t.type).length === boxCapacity - 1);
          if (completer) {
              simRack.push(completer.type);
              simTiles.find(t => t.id === completer.id)!.isRemoved = true;
              simRack = simRack.filter(r => r !== completer.type);
              continue;
          }

          if (simRack.length < rackCapacity) {
             const matcher = available.find(t => simRack.includes(t.type));
             if (matcher) {
                 simRack.push(matcher.type);
                 simTiles.find(t => t.id === matcher.id)!.isRemoved = true;
                 continue;
             }
          }

          if (simRack.length < rackCapacity) {
              const randomTile = available[0]; 
              simRack.push(randomTile.type);
              simTiles.find(t => t.id === randomTile.id)!.isRemoved = true;
              continue;
          }
          return false;
      }
      return !simTiles.some(t => !t.isRemoved);
  };

  const initGame = useCallback((map: GridMap) => {
    let bestTiles: TileInstance[] = [];
    let success = false;
    
    // Config
    const customFaces = theme.tile.customFaces.filter(f => f); 
    let availableTypes: string[] = [];
    if (customFaces.length > 0) {
      availableTypes = customFaces;
    } else {
      availableTypes = Object.values(TileType);
    }

    const typeCounts = [3, 5, 7, 9, 12];
    const targetTypeCount = typeCounts[(theme.difficulty || 3) - 1] || 7;
    const gameTypes = availableTypes.slice(0, Math.min(availableTypes.length, targetTypeCount));
    const activeTypes = gameTypes.length > 0 ? gameTypes : availableTypes;

    let activePositions: {x:number, y:number, z:number}[] = [];
    map.forEach((layer, z) => {
      layer.forEach((row, y) => {
        row.forEach((active, x) => {
            if(active) activePositions.push({x,y,z});
        })
      })
    });
    
    while (activePositions.length % 4 !== 0 && activePositions.length > 0) {
        activePositions.pop();
    }
    const totalTiles = activePositions.length;

    const MAX_RETRIES = 15;
    
    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
        let deck: string[] = [];
        const setSize = 4;
        const numSets = totalTiles / setSize;
        
        for (let i = 0; i < numSets; i++) {
            const type = activeTypes[i % activeTypes.length];
            for (let j = 0; j < setSize; j++) deck.push(type);
        }

        for (let i = deck.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [deck[i], deck[j]] = [deck[j], deck[i]];
        }

        const candidateTiles: TileInstance[] = activePositions.map((pos, index) => ({
            id: `t_${pos.z}_${pos.y}_${pos.x}`,
            type: deck[index],
            position: pos,
            layer: pos.z,
            isRemoved: false
        }));

        if (isSolvable(candidateTiles, BOX_CAPACITY, RACK_CAPACITY)) {
            bestTiles = candidateTiles;
            success = true;
            break;
        }
    }

    if (!success && activePositions.length > 0) {
        let deck: string[] = [];
        const numSets = totalTiles / 4;
        for (let i = 0; i < numSets; i++) {
            const type = activeTypes[i % activeTypes.length];
            for (let j = 0; j < 4; j++) deck.push(type);
        }
        for (let i = deck.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [deck[i], deck[j]] = [deck[j], deck[i]];
        }
        bestTiles = activePositions.map((pos, index) => ({
            id: `t_${pos.z}_${pos.y}_${pos.x}`,
            type: deck[index],
            position: pos,
            layer: pos.z,
            isRemoved: false
        }));
    }

    setTiles(bestTiles);
    setRack([]);
    setFlyingTiles([]);
    setIsProcessingFlight(false);
    setIsAutoPlay(false);
    
    setBoxes(prev => prev.map(b => ({
      ...b,
      targetType: activeTypes[Math.floor(Math.random() * activeTypes.length)], 
      collectedCount: 1, 
      animationState: 'IDLE',
      isLocked: b.id > 1
    })));
    setGameOver(null);

  }, [theme.tile.customFaces, theme.difficulty]); 

  // Re-init when mode changes or manual reset
  useEffect(() => {
    if (mode === 'GAME') {
      initGame(gridMap);
    }
  }, [mode, gridMap, initGame]);


  const handleTileClick = useCallback((clickedTile: TileInstance) => {
    if (gameOver) return;
    if (rack.length >= RACK_CAPACITY && !boxes.some(b => !b.isLocked && b.targetType === clickedTile.type)) {
        // Can't pick up
        return;
    }
    
    // Find destination
    let destinationSlotId = '';
    
    const validBoxIndex = boxes.findIndex(b => 
      !b.isLocked && b.animationState === 'IDLE' && b.targetType === clickedTile.type
    );

    if (validBoxIndex !== -1) {
        // Target is Box
        const box = boxes[validBoxIndex];
        const nextIdx = box.collectedCount;
        destinationSlotId = `slot-box-${box.id}-${nextIdx}`;
    } else {
        // Target is Rack
        if (rack.length < RACK_CAPACITY) {
            destinationSlotId = `slot-rack-${rack.length}`;
        } else {
            return; // Full
        }
    }

    // Get Rects
    const startEl = document.getElementById(clickedTile.id);
    const endEl = document.getElementById(destinationSlotId);

    if (startEl && endEl) {
        const startRect = startEl.getBoundingClientRect();
        const endRect = endEl.getBoundingClientRect();
        
        // Remove from board immediately for logic/visual, but show flying tile
        setTiles(prev => prev.map(t => t.id === clickedTile.id ? { ...t, isRemoved: true } : t));

        const flightId = `fly-${Date.now()}`;
        setFlyingTiles(prev => [...prev, {
            id: flightId,
            type: clickedTile.type,
            startRect,
            endRect,
            startTime: Date.now()
        }]);

        // After flight duration, update actual game state
        setTimeout(() => {
            // Remove flying tile
            setFlyingTiles(prev => prev.filter(f => f.id !== flightId));

            // Commit State Update
            if (validBoxIndex !== -1) {
                // Add to Box
                setBoxes(prev => {
                    const newBoxes = [...prev];
                    const targetBox = newBoxes[validBoxIndex];
                    // We only increment. The Box completion logic is in a separate Effect
                    targetBox.collectedCount += 1;
                    return newBoxes;
                });
            } else {
                // Add to Rack
                setRack(prev => [...prev, clickedTile]);
                if (rack.length + 1 >= RACK_CAPACITY) {
                     // Check again inside timeout? No, simple logic for now
                     // We check for loss later
                }
            }
        }, 400); // 400ms flight time
    }

  }, [boxes, rack, gameOver]);


  // --- Box Completion & Animation Logic ---
  useEffect(() => {
     if (gameOver) return;
     
     let changed = false;
     const newBoxes = [...boxes];
     const customFaces = theme.tile.customFaces.filter(f => f);
     const availableTypes = customFaces.length > 0 ? customFaces : Object.values(TileType);

     newBoxes.forEach((box, idx) => {
         if (box.animationState === 'IDLE' && box.collectedCount >= BOX_CAPACITY) {
             // Box Completed!
             // 1. Trigger Exit
             newBoxes[idx] = { ...box, animationState: 'EXITING' };
             changed = true;

             // 2. Schedule New Box Entry
             setTimeout(() => {
                 setBoxes(curr => {
                     const next = [...curr];
                     const newType = availableTypes[Math.floor(Math.random() * availableTypes.length)];
                     next[idx] = { 
                         ...next[idx], 
                         targetType: newType, 
                         collectedCount: 1, // Start with 1 clue tile
                         animationState: 'ENTERING' 
                     };
                     return next;
                 });

                 // 3. Reset to IDLE after entry anim
                 setTimeout(() => {
                     setBoxes(curr => {
                         const next = [...curr];
                         next[idx] = { ...next[idx], animationState: 'IDLE' };
                         return next;
                     });
                 }, 500);

             }, 500); // Wait for exit anim
         }
     });

     if (changed) setBoxes(newBoxes);

  }, [boxes, gameOver, theme.tile.customFaces]);

  // --- Loss Check ---
  useEffect(() => {
      if (rack.length >= RACK_CAPACITY) {
          // Delay loss slightly to allow animation to finish
          const t = setTimeout(() => setGameOver('LOSE'), 600);
          return () => clearTimeout(t);
      }
  }, [rack]);


  // --- Auto Play Logic with Finger Animation ---
  useEffect(() => {
    if (!isAutoPlay || gameOver) {
        setFingerState(prev => ({ ...prev, visible: false }));
        return;
    }

    const timer = setTimeout(() => {
        const activeBoxes = boxes.filter(b => !b.isLocked && b.animationState === 'IDLE');
        const neededTypes = activeBoxes.map(b => b.targetType).filter(Boolean) as string[];
        
        // Tiles on board
        const availableTiles = tiles.filter(t => !t.isRemoved && !checkIsBlocked(t, tiles));
        
        if (availableTiles.length === 0) return;

        let targetTile: TileInstance | undefined;

        // 1. Direct match
        const directMatch = availableTiles.find(t => neededTypes.includes(t.type));
        if (directMatch) targetTile = directMatch;
        // 2. Rack match
        else if (rack.length > 0 && rack.length < RACK_CAPACITY - 1) {
             const rackTypes = rack.map(t => t.type);
             const rackMatch = availableTiles.find(t => rackTypes.includes(t.type));
             if (rackMatch) targetTile = rackMatch;
        }
        // 3. Random
        else if (rack.length < 3) {
            targetTile = availableTiles[Math.floor(Math.random() * availableTiles.length)];
        }

        if (targetTile) {
            // Calculate screen pos for finger
            const el = document.getElementById(targetTile.id);
            const container = gameContainerRef.current;
            if (el && container) {
                const rect = el.getBoundingClientRect();
                const cRect = container.getBoundingClientRect();
                const targetX = rect.left - cRect.left + rect.width / 2;
                const targetY = rect.top - cRect.top + rect.height / 2;

                setFingerState({ x: targetX, y: targetY, visible: true, isPressing: false });

                setTimeout(() => {
                    setFingerState(prev => ({ ...prev, isPressing: true }));
                    setTimeout(() => {
                        if (targetTile) handleTileClick(targetTile);
                        setFingerState(prev => ({ ...prev, isPressing: false }));
                    }, 150);
                }, 400); 
            }
        }
    }, 1000); // Slower loop to accommodate animations

    return () => clearTimeout(timer);
  }, [isAutoPlay, tiles, boxes, rack, gameOver, checkIsBlocked, handleTileClick]);

  
  // --- Rack Matching Logic (Rack -> Box) ---
  // If a tile in the rack matches a box, fly it to the box
  useEffect(() => {
    if (gameOver) return;
    
    // Check if we need to move anything from Rack to Box
    // Use a timeout to avoid rapid-fire issues
    const t = setTimeout(() => {
        let moved = false;
        
        for(let i=0; i<rack.length; i++) {
            const tile = rack[i];
            const box = boxes.find(b => !b.isLocked && b.animationState === 'IDLE' && b.targetType === tile.type);
            
            if (box) {
                // Fly from Rack Slot to Box Slot
                const startEl = document.getElementById(`slot-rack-${i}`);
                const nextIdx = box.collectedCount;
                const endEl = document.getElementById(`slot-box-${box.id}-${nextIdx}`);
                
                if (startEl && endEl) {
                    const startRect = startEl.getBoundingClientRect();
                    const endRect = endEl.getBoundingClientRect();
                    
                    const flightId = `fly-rack-${Date.now()}`;
                    setFlyingTiles(prev => [...prev, {
                        id: flightId,
                        type: tile.type,
                        startRect,
                        endRect,
                        startTime: Date.now()
                    }]);
                    
                    // Logic update delay
                    setTimeout(() => {
                        setFlyingTiles(prev => prev.filter(f => f.id !== flightId));
                        setRack(prev => {
                            const newRack = [...prev];
                            newRack.splice(i, 1); // remove specific index
                            return newRack;
                        });
                        setBoxes(prev => {
                            const newBoxes = [...prev];
                            const idx = newBoxes.findIndex(b => b.id === box.id);
                            if (idx !== -1) newBoxes[idx].collectedCount += 1;
                            return newBoxes;
                        });
                    }, 400);
                    moved = true;
                    break; // Move one at a time for safety/animation clarity
                }
            }
        }
    }, 200);

    return () => clearTimeout(t);
  }, [rack, boxes, gameOver]);


  const unlockBox = (id: number) => {
    setBoxes(prev => prev.map(b => b.id === id ? { ...b, isLocked: false } : b));
  };
  
  const unlockAllBoxes = () => {
      setBoxes(prev => prev.map(b => ({ ...b, isLocked: false })));
  };

  if (mode === 'EDITOR') {
    return <Editor initialMap={gridMap} onSave={(m) => { setGridMap(m); setMode('GAME'); }} onClose={() => setMode('GAME')} />;
  }

  // --- Rendering Assets ---
  const { background, box, rack: rackTheme, tile: tileTheme, buttons: btnTheme, finger } = theme;

  return (
    <div className="w-full h-screen bg-black flex font-sans overflow-hidden items-center justify-center">
      
      {/* Permanent Sidebar (Left) */}
      <Sidebar 
          onReset={() => initGame(gridMap)} 
          onToggleEditor={() => setMode('EDITOR')}
          onUnlockAll={unlockAllBoxes}
          onScaleChange={setManualScale}
          currentScale={manualScale}
          theme={theme}
          setTheme={setTheme}
          isAutoPlay={isAutoPlay}
          onToggleAutoPlay={() => setIsAutoPlay(!isAutoPlay)}
      />

      {/* Game Area Container (Right) */}
      <div className="flex-1 h-full flex items-center justify-center bg-gray-900 p-4">
        {/* 9:16 Aspect Ratio Constraint */}
        <div 
            ref={gameContainerRef}
            className="relative shadow-2xl overflow-hidden"
            style={{
                aspectRatio: '9/16',
                height: '100%',
                maxHeight: '100%',
                maxWidth: 'calc(100vh * 9 / 16)', // Fallback logic
                backgroundColor: '#0d2b18',
                backgroundImage: `url(${background.image})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center'
            }}
        >

            {/* Top Header */}
            <div className="z-10 w-full p-4 flex justify-between items-center bg-gradient-to-b from-black/60 to-transparent flex-shrink-0">
                <div className="w-8"></div> 
                <div className="text-2xl font-black text-[#fdd835] tracking-wider drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)] stroke-black" style={{ textShadow: '2px 2px 0 #000' }}>
                    MATCH MASTER
                </div>
                <div className="w-8"></div>
            </div>

            {/* Boxes */}
            <div 
                className="z-10 grid grid-cols-2 px-4 w-full mb-1 transition-all flex-shrink-0"
                style={{ 
                    marginTop: `${box.offsetY}px`,
                    transform: `translateX(${box.offsetX}px)`,
                    gap: `${box.gridGapY || 12}px ${box.gridGapX || 12}px` // Row and Col Gap
                }}
            >
                {boxes.map(b => (
                <Box key={b.id} box={b} onUnlock={unlockBox} theme={theme} />
                ))}
            </div>

            {/* Rack */}
            {rackTheme.visible && (
                <div 
                    className="z-10 my-2 relative transition-all origin-top flex-shrink-0"
                    style={{ 
                        marginTop: `${rackTheme.offsetY}px`, 
                        transform: `scale(${rackTheme.scale}) translateX(${rackTheme.offsetX}px)` 
                    }}
                >
                    <div 
                        className="h-[70px] flex items-center justify-center relative"
                        style={{ 
                            minWidth: '380px', // Updated for 7 slots
                            overflow: 'visible' // CRITICAL for full image visibility
                        }}
                    >
                        {/* Rack Background Image */}
                        <div className="absolute inset-0 z-0 flex items-center justify-center pointer-events-none">
                             <img 
                                src={rackTheme.image} 
                                className="max-w-none"
                                style={{
                                    transform: `translate(${rackTheme.imageOffsetX || 0}px, ${rackTheme.imageOffsetY || 0}px) scale(${rackTheme.imageScale || 1})`,
                                    width: '100%',
                                    height: '100%',
                                    objectFit: 'contain'
                                }}
                             />
                        </div>

                        {/* Content */}
                        <div 
                            className="z-10 flex"
                            style={{
                                transform: `translate(${rackTheme.slots.offsetX}px, ${rackTheme.slots.offsetY}px) scale(${rackTheme.slots.scale})`,
                                gap: `${rackTheme.slots.gap}px`
                            }}
                        >
                            {Array.from({ length: RACK_CAPACITY }).map((_, idx) => {
                                const tile = rack[idx];
                                const slotId = `slot-rack-${idx}`;
                                return (
                                    <div key={idx} id={slotId} className="w-[48px] h-[58px] rounded relative flex items-center justify-center">
                                         {/* Empty Slot Visibility */}
                                        {rackTheme.slots.visible && !tile && (
                                            <div className="absolute inset-0 bg-black/30 rounded border border-white/10 shadow-inner"></div>
                                        )}

                                        {tile && (
                                            <div className="transform scale-90 -mt-1">
                                                <Tile 
                                                    key={tile.id} /* Keep key stable to avoid re-animating unless logic requires */
                                                    tile={tile} 
                                                    isBlocked={false} 
                                                    onClick={() => {}} 
                                                    inRack={true} 
                                                    theme={theme.tile} 
                                                />
                                            </div>
                                        )}
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                </div>
            )}

            {/* Board (Flexible space) */}
            <div className="flex-1 w-full relative flex items-center justify-center mb-24 overflow-visible">
                <div 
                    className="relative transition-transform duration-200 ease-out"
                    style={{ 
                        width: `${GRID_SIZE * tileTheme.width}px`, 
                        height: `${GRID_SIZE * tileTheme.height * 0.8}px`,
                        transform: `translate(${tileTheme.boardOffsetX || 0}px, ${tileTheme.boardOffsetY || 0}px) scale(${manualScale})`,
                    }}
                >
                    {tiles
                        .filter(t => !t.isRemoved)
                        .filter(t => theme.tile.layers?.[t.layer]?.visible !== false) // Check Layer Visibility
                        .map(tile => (
                            <Tile 
                                key={tile.id} 
                                tile={tile} 
                                isBlocked={checkIsBlocked(tile, tiles)} 
                                onClick={(t) => handleTileClick(t)}
                                theme={theme.tile} 
                            />
                    ))}
                </div>
                
                {/* Messages */}
                {gameOver === 'LOSE' && (
                    <div className="absolute inset-0 z-30 bg-black/80 flex flex-col items-center justify-center animate-fade-in">
                        <h2 className="text-5xl text-red-500 font-bold mb-4 drop-shadow-lg">FAILED</h2>
                        <button onClick={() => initGame(gridMap)} className="px-8 py-3 bg-green-600 rounded-full text-white font-bold text-xl shadow-lg">Try Again</button>
                    </div>
                )}
                {tiles.every(t => t.isRemoved) && !gameOver && (
                    <div className="absolute inset-0 z-30 bg-black/60 flex flex-col items-center justify-center animate-fade-in">
                        <h2 className="text-5xl text-[#fdd835] font-bold mb-4 drop-shadow-lg">CLEARED!</h2>
                        <button onClick={() => initGame(gridMap)} className="px-8 py-3 bg-blue-600 rounded-full text-white font-bold text-xl shadow-lg">Continue</button>
                    </div>
                )}
            </div>

            {/* Finger Animation Overlay */}
            {fingerState.visible && (
                <div 
                    className="absolute z-50 pointer-events-none transition-all duration-300 ease-out"
                    style={{
                        left: 0,
                        top: 0,
                        transform: `translate(${fingerState.x + (finger?.offsetX || 0)}px, ${fingerState.y + (finger?.offsetY || 0)}px)`
                    }}
                >
                    <img 
                        src={finger?.image || ASSETS.finger_point} 
                        className="transition-transform duration-100"
                        style={{
                            width: '48px',
                            height: '48px',
                            transform: `scale(${fingerState.isPressing ? (finger?.scale || 1) * 0.8 : (finger?.scale || 1)}) rotate(-15deg)`
                        }}
                    />
                </div>
            )}

            {/* Bottom Buttons Bar - Unified Image Control */}
            <div 
                className="absolute z-20 w-full flex justify-center items-center px-4 origin-bottom transition-all pointer-events-none"
                style={{ 
                    bottom: `${btnTheme.bottomOffset}px`,
                    transform: `scale(${btnTheme.scale})`,
                    height: '100px' // Reserved height for the bar
                }}
            >
                {/* The Unified Bar Background Container */}
                <div 
                    className="absolute bottom-0 w-[90%] h-[80px] pointer-events-auto rounded-lg"
                    style={{
                        backgroundColor: 'transparent',
                        overflow: 'visible' // CRITICAL
                    }}
                >
                     {/* Bar Image Layer */}
                     <div className="absolute inset-0 z-0 flex items-center justify-center pointer-events-none">
                        <img 
                            src={btnTheme.barImage} 
                            className="max-w-none"
                            style={{
                                transform: `translate(${btnTheme.imageOffsetX || 0}px, ${btnTheme.imageOffsetY || 0}px) scale(${btnTheme.imageScale || 1})`,
                                width: '100%',
                                height: '100%',
                                objectFit: 'contain'
                            }}
                        />
                     </div>

                    {/* Invisible Click Areas / Icons Overlay */}
                    <div className="w-full h-full flex justify-between items-center px-8 relative z-10">
                         {/* Unlock Button Area */}
                         <div className="w-16 h-16 flex items-center justify-center cursor-pointer active:scale-95 transition-transform">
                            {btnTheme.unlockIcon && <img src={btnTheme.unlockIcon} className="w-10 h-10 object-contain drop-shadow-md"/>}
                         </div>
                         
                         {/* Magic Button Area */}
                         <div className="w-16 h-16 flex items-center justify-center cursor-pointer active:scale-95 transition-transform mb-4">
                            {btnTheme.magicIcon && <img src={btnTheme.magicIcon} className="w-12 h-12 object-contain drop-shadow-md"/>}
                         </div>

                         {/* Undo Button Area */}
                         <div className="w-16 h-16 flex items-center justify-center cursor-pointer active:scale-95 transition-transform">
                            {btnTheme.undoIcon && <img src={btnTheme.undoIcon} className="w-10 h-10 object-contain drop-shadow-md"/>}
                         </div>
                    </div>
                </div>
            </div>

        </div>
      </div>
      
      {/* Global Flying Tiles Layer (Fixed Position to avoid stacking context / scaling issues) */}
      {flyingTiles.map(ft => (
          <div
             key={ft.id}
             className="fixed z-[9999] pointer-events-none"
             style={{
                 left: 0,
                 top: 0,
                 width: `${ft.startRect.width}px`,
                 height: `${ft.startRect.height}px`,
                 transform: `translate(${ft.startRect.left}px, ${ft.startRect.top}px)`,
                 animation: `flyTo-${ft.id} 0.4s ease-in-out forwards`
             }}
          >
              <style>{`
                @keyframes flyTo-${ft.id} {
                    0% { transform: translate(${ft.startRect.left}px, ${ft.startRect.top}px) scale(1); }
                    100% { transform: translate(${ft.endRect.left}px, ${ft.endRect.top}px) scale(0.8); }
                }
              `}</style>
              <Tile 
                tile={{ id: ft.id, type: ft.type, position: {x:0, y:0, z:0}, layer: 0, isRemoved: false }}
                isBlocked={false}
                onClick={()=>{}}
                inBox={false} // Renders shadow/3d effect
                theme={theme.tile}
              />
          </div>
      ))}
    </div>
  );
}