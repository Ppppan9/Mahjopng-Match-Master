import React, { useState } from 'react';
import { GRID_SIZE, MAX_LAYERS } from '../constants';
import { GridMap } from '../types';

interface EditorProps {
  initialMap: GridMap;
  onSave: (map: GridMap) => void;
  onClose: () => void;
}

export const Editor: React.FC<EditorProps> = ({ initialMap, onSave, onClose }) => {
  const [map, setMap] = useState<GridMap>(initialMap);
  const [activeLayer, setActiveLayer] = useState(0);

  const toggleCell = (x: number, y: number) => {
    const newMap = JSON.parse(JSON.stringify(map));
    newMap[activeLayer][y][x] = !newMap[activeLayer][y][x];
    setMap(newMap);
  };

  const clearLayer = () => {
    const newMap = JSON.parse(JSON.stringify(map));
    newMap[activeLayer] = Array(GRID_SIZE).fill(null).map(() => Array(GRID_SIZE).fill(false));
    setMap(newMap);
  }

  return (
    <div className="fixed inset-0 bg-gray-900 z-50 flex flex-col text-white">
      <div className="p-4 bg-gray-800 flex justify-between items-center shadow-md">
        <h2 className="text-xl font-bold">Level Layout Editor</h2>
        <div className="space-x-2">
           <button onClick={onClose} className="px-3 py-1 bg-red-600 rounded">Cancel</button>
           <button onClick={() => onSave(map)} className="px-3 py-1 bg-blue-600 rounded">Save & Play</button>
        </div>
      </div>

      <div className="flex-1 flex flex-col md:flex-row p-4 gap-4 overflow-hidden">
        {/* Controls */}
        <div className="w-full md:w-48 flex flex-col gap-2">
            <label className="text-sm text-gray-400">Layer Selection</label>
            <div className="flex gap-2">
                {[0, 1, 2].map(l => (
                    <button 
                        key={l}
                        onClick={() => setActiveLayer(l)}
                        className={`flex-1 py-2 rounded font-bold ${activeLayer === l ? 'bg-green-600 text-white' : 'bg-gray-700 text-gray-300'}`}
                    >
                        L{l + 1}
                    </button>
                ))}
            </div>
            <p className="text-xs text-gray-400 mt-2">
                Click cells to toggle tile presence for the active layer.
                L3 is top, L1 is bottom.
            </p>
            <button onClick={clearLayer} className="mt-4 px-3 py-1 border border-red-500 text-red-500 rounded hover:bg-red-500 hover:text-white transition">Clear Current Layer</button>
        </div>

        {/* Grid Visualizer */}
        <div className="flex-1 overflow-auto flex justify-center items-start bg-gray-800 rounded-lg p-4 border border-gray-700 relative">
            <div 
                className="grid gap-1 bg-gray-900 p-2 rounded border border-gray-600 shadow-2xl"
                style={{ 
                    gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(20px, 1fr))`,
                    width: 'fit-content'
                }}
            >
                {map[activeLayer].map((row, y) => (
                    row.map((isActive, x) => (
                        <div 
                            key={`${x}-${y}`}
                            onMouseDown={() => toggleCell(x, y)}
                            onMouseEnter={(e) => { if(e.buttons === 1) toggleCell(x, y) }} 
                            className={`
                                w-6 h-8 md:w-8 md:h-10 border border-gray-700 cursor-pointer text-[10px] flex items-center justify-center select-none
                                ${isActive ? 'bg-green-500 border-green-300 shadow-md transform -translate-y-0.5' : 'bg-gray-800 hover:bg-gray-700'}
                            `}
                        >
                           {isActive ? `${x},${y}` : ''}
                        </div>
                    ))
                ))}
            </div>

            {/* Ghost overlay of lower layers for reference */}
            {activeLayer > 0 && (
                <div className="absolute top-4 right-4 pointer-events-none opacity-50 bg-black/50 p-2 rounded text-xs">
                    Viewing Layer {activeLayer + 1}. Lower layers are hidden for clarity.
                </div>
            )}
        </div>
      </div>
    </div>
  );
};