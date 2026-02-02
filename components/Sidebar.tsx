import React, { useRef } from 'react';
import { ThemeSettings } from '../types';

interface SidebarProps {
  onReset: () => void;
  onToggleEditor: () => void;
  onUnlockAll: () => void;
  
  theme: ThemeSettings;
  setTheme: React.Dispatch<React.SetStateAction<ThemeSettings>>;
  
  onScaleChange: (scale: number) => void;
  currentScale: number;

  isAutoPlay: boolean;
  onToggleAutoPlay: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  onReset, 
  onToggleEditor, 
  onUnlockAll,
  theme,
  setTheme,
  onScaleChange,
  currentScale,
  isAutoPlay,
  onToggleAutoPlay
}) => {

  const slotInputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const configInputRef = useRef<HTMLInputElement>(null);

  // Helper to convert file to Base64
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
    });
  };

  const handleFileChange = async (
    section: keyof ThemeSettings, 
    key: string, 
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    if (e.target.files && e.target.files[0]) {
      try {
        const base64 = await fileToBase64(e.target.files[0]);
        setTheme(prev => ({
          ...prev,
          [section]: {
            ...prev[section],
            [key]: base64
          }
        }));
      } catch (err) {
        console.error("Error converting file", err);
      }
    }
  };

  const handleValueChange = (
    section: keyof ThemeSettings, 
    key: string, 
    value: number | boolean
  ) => {
    setTheme(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [key]: value
      }
    }));
  };

  const handleFingerChange = (key: string, value: number | string) => {
      setTheme(prev => ({
          ...prev,
          finger: {
              ...prev.finger,
              [key]: value
          }
      }));
  };

  const handleFingerFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files[0]) {
          try {
            const base64 = await fileToBase64(e.target.files[0]);
            handleFingerChange('image', base64);
          } catch(e) { console.error(e); }
      }
  };

  const handleSlotChange = (
    section: 'box' | 'rack',
    key: string,
    value: number | boolean
  ) => {
    setTheme(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        slots: {
          ...prev[section].slots,
          [key]: value
        }
      }
    }));
  };

  const handleDifficultyChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = parseInt(e.target.value);
      setTheme(prev => ({ ...prev, difficulty: val }));
  };

  const handleSlotUpload = async (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files[0]) {
          try {
              const base64 = await fileToBase64(e.target.files[0]);
              setTheme(prev => {
                  const newFaces = [...prev.tile.customFaces];
                  newFaces[index] = base64;
                  return {
                      ...prev,
                      tile: {
                          ...prev.tile,
                          customFaces: newFaces
                      }
                  };
              });
          } catch (e) { console.error(e); }
      }
  };

  const triggerSlotInput = (index: number) => {
      slotInputRefs.current[index]?.click();
  };

  const saveConfig = () => {
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(theme));
      const downloadAnchorNode = document.createElement('a');
      downloadAnchorNode.setAttribute("href", dataStr);
      downloadAnchorNode.setAttribute("download", "mahjong_config.json");
      document.body.appendChild(downloadAnchorNode);
      downloadAnchorNode.click();
      downloadAnchorNode.remove();
  };

  const loadConfig = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files[0]) {
          const reader = new FileReader();
          reader.onload = (ev) => {
              try {
                  const json = JSON.parse(ev.target?.result as string);
                  if (json && json.box && json.tile) { // Basic validation
                      setTheme(json);
                      console.log("Config Loaded Successfully");
                  } else {
                      alert("Invalid Config File");
                  }
              } catch (err) {
                  console.error(err);
                  alert("Failed to parse JSON");
              }
          };
          reader.readAsText(e.target.files[0]);
      }
  };

  const updateLayerConfig = (index: number, field: keyof typeof theme.tile.layers[0], value: number | boolean) => {
      setTheme(prev => {
          const newLayers = [...prev.tile.layers];
          // Ensure structure exists
          if (!newLayers[index]) newLayers[index] = { visible: true, spacingX: 0, spacingY: 0 };
          
          newLayers[index] = {
              ...newLayers[index],
              [field]: value
          };
          return {
              ...prev,
              tile: {
                  ...prev.tile,
                  layers: newLayers
              }
          };
      });
  };

  return (
    <div className="h-full w-80 bg-gray-900 border-r border-gray-700 flex flex-col shadow-2xl z-50 overflow-hidden flex-shrink-0 relative">
        <div className="p-4 overflow-y-auto flex-1 custom-scrollbar pb-20">
            <h2 className="text-xl font-bold mb-4 border-b border-gray-700 pb-2 text-[#fdd835]">
                🛠️ 游戏控制面板
            </h2>
            
            {/* --- Game Actions --- */}
            <div className="mb-6 bg-gray-800 p-3 rounded-lg">
                <h3 className="text-xs font-bold text-gray-400 uppercase mb-2">基础操作</h3>
                <div className="grid grid-cols-2 gap-2">
                    <button onClick={onReset} className="bg-red-600 rounded px-2 py-2 text-sm hover:bg-red-500 font-bold transition">重置游戏</button>
                    <button onClick={onToggleEditor} className="bg-blue-600 rounded px-2 py-2 text-sm hover:bg-blue-500 font-bold transition">地图编辑器</button>
                    <button onClick={onUnlockAll} className="bg-yellow-600 rounded px-2 py-2 text-sm col-span-2 hover:bg-yellow-500 font-bold transition">解锁所有盒子</button>
                </div>

                <div className="mt-4 flex items-center justify-between bg-gray-700 p-2 rounded">
                    <label className="text-sm font-bold text-green-400 flex items-center gap-1">
                        <span>🤖 自动消除</span>
                    </label>
                    <div 
                        onClick={onToggleAutoPlay}
                        className={`w-10 h-5 rounded-full cursor-pointer relative transition-colors ${isAutoPlay ? 'bg-green-500' : 'bg-gray-500'}`}
                    >
                        <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-transform ${isAutoPlay ? 'left-5.5' : 'left-0.5'}`} />
                    </div>
                </div>

                {/* Config Management */}
                 <div className="mt-4 grid grid-cols-2 gap-2">
                    <button onClick={saveConfig} className="bg-purple-600 rounded px-2 py-2 text-xs hover:bg-purple-500 font-bold transition text-center">保存配置 (Save)</button>
                    <div className="relative">
                        <input type="file" ref={configInputRef} accept=".json" onChange={loadConfig} className="hidden" />
                        <button onClick={() => configInputRef.current?.click()} className="bg-purple-800 rounded px-2 py-2 text-xs hover:bg-purple-700 font-bold transition w-full">调用配置 (Load)</button>
                    </div>
                 </div>
                
                <div className="mt-4">
                    <label className="text-xs text-gray-400">游戏难度 (Tile Types)</label>
                    <div className="flex items-center gap-2">
                        <input 
                            type="range" min="1" max="5" step="1" 
                            value={theme.difficulty || 3} 
                            onChange={handleDifficultyChange} 
                            className="flex-1 accent-yellow-500"
                        />
                        <span className="text-yellow-400 font-bold">{theme.difficulty || 3}</span>
                    </div>
                </div>

                <div className="mt-4">
                    <label className="text-xs text-gray-400">全局棋盘缩放</label>
                    <input type="range" min="0.1" max="5.0" step="0.05" value={currentScale} onChange={(e) => onScaleChange(parseFloat(e.target.value))} className="w-full accent-green-500 mt-1"/>
                </div>
            </div>

            {/* --- Finger Settings --- */}
            <Section title="👆 手指动画 (Finger)">
                <FileControl label="上传手指图片 (Transparent)" onChange={handleFingerFileChange} />
                <div className="h-px bg-gray-700 my-2"></div>
                <RangeControl label="大小 (Scale)" value={theme.finger?.scale || 1} min={0.1} max={10} step={0.1} onChange={(v) => handleFingerChange('scale', v)} />
                <RangeControl label="偏移 X (Offset X)" value={theme.finger?.offsetX || 0} min={-500} max={500} onChange={(v) => handleFingerChange('offsetX', v)} />
                <RangeControl label="偏移 Y (Offset Y)" value={theme.finger?.offsetY || 0} min={-500} max={500} onChange={(v) => handleFingerChange('offsetY', v)} />
            </Section>

            {/* --- Background --- */}
            <Section title="🖼️ 背景图片 (Background)">
                 <FileControl label="上传背景图" onChange={(e) => handleFileChange('background', 'image', e)} />
            </Section>

             {/* --- Tile Layers --- */}
             <Section title="📚 棋盘图层 (Layers)">
                {[0, 1, 2].map(layerIndex => {
                    const layer = theme.tile.layers?.[layerIndex] || { visible: true, spacingX: 0, spacingY: 0 };
                    return (
                        <div key={layerIndex} className="mb-4 p-2 bg-black/20 rounded border border-white/5">
                            <div className="flex items-center justify-between mb-2">
                                <h4 className="text-xs font-bold text-blue-300">Layer {layerIndex + 1} ({layerIndex === 0 ? 'Bottom' : layerIndex === 2 ? 'Top' : 'Mid'})</h4>
                                <label className="flex items-center space-x-2 text-xs cursor-pointer">
                                    <span className="text-gray-400">Visible</span>
                                    <input
                                        type="checkbox"
                                        checked={layer.visible}
                                        onChange={(e) => updateLayerConfig(layerIndex, 'visible', e.target.checked)}
                                        className="w-4 h-4 accent-blue-500 rounded"
                                    />
                                </label>
                            </div>
                            <RangeControl label="Spacing X" value={layer.spacingX} min={-50} max={50} onChange={(v) => updateLayerConfig(layerIndex, 'spacingX', v)} />
                            <RangeControl label="Spacing Y" value={layer.spacingY} min={-50} max={50} onChange={(v) => updateLayerConfig(layerIndex, 'spacingY', v)} />
                        </div>
                    );
                })}
            </Section>

            {/* --- Boxes --- */}
            <Section title="📦 消除盒 (Target Boxes)">
                 <FileControl label="锁定状态图片" onChange={(e) => handleFileChange('box', 'lockedImage', e)} />
                 <FileControl label="解锁状态图片" onChange={(e) => handleFileChange('box', 'unlockedImage', e)} />
                 <div className="h-px bg-gray-700 my-2"></div>
                 <h4 className="text-[10px] text-yellow-500 font-bold uppercase mb-1">容器位置 (Container)</h4>
                 <RangeControl label="缩放 (Scale)" value={theme.box.scale} min={0.1} max={5.0} step={0.1} onChange={(v) => handleValueChange('box', 'scale', v)} />
                 <RangeControl label="位置 X" value={theme.box.offsetX} min={-500} max={500} onChange={(v) => handleValueChange('box', 'offsetX', v)} />
                 <RangeControl label="位置 Y" value={theme.box.offsetY} min={-500} max={500} onChange={(v) => handleValueChange('box', 'offsetY', v)} />
                 
                 <div className="mt-2 bg-gray-950/30 p-2 rounded border border-gray-700/50">
                     <h4 className="text-[10px] text-purple-400 font-bold uppercase mb-1">盒子间距 (Box Spacing)</h4>
                     <RangeControl label="水平间距 (Gap X)" value={theme.box.gridGapX || 12} min={0} max={200} onChange={(v) => handleValueChange('box', 'gridGapX', v)} />
                     <RangeControl label="垂直间距 (Gap Y)" value={theme.box.gridGapY || 12} min={0} max={200} onChange={(v) => handleValueChange('box', 'gridGapY', v)} />
                 </div>

                 <div className="mt-2 bg-gray-950/30 p-2 rounded border border-gray-700/50">
                    <h4 className="text-[10px] text-green-400 font-bold uppercase mb-1">图片内容调整 (Image)</h4>
                    <RangeControl label="图片缩放" value={theme.box.imageScale || 1} min={0.1} max={5.0} step={0.1} onChange={(v) => handleValueChange('box', 'imageScale', v)} />
                    <RangeControl label="图片 X" value={theme.box.imageOffsetX || 0} min={-500} max={500} onChange={(v) => handleValueChange('box', 'imageOffsetX', v)} />
                    <RangeControl label="图片 Y" value={theme.box.imageOffsetY || 0} min={-500} max={500} onChange={(v) => handleValueChange('box', 'imageOffsetY', v)} />
                 </div>

                 <div className="mt-2 bg-gray-950/30 p-2 rounded border border-gray-700/50">
                    <div className="flex justify-between items-center mb-1">
                        <h4 className="text-[10px] text-blue-400 font-bold uppercase">内部麻将槽位 (Inner Slots)</h4>
                        <input type="checkbox" checked={theme.box.slots?.visible} onChange={(e) => handleSlotChange('box', 'visible', e.target.checked)} className="w-3 h-3 accent-blue-500"/>
                    </div>
                    <RangeControl label="槽位间距 (Gap)" value={theme.box.slots?.gap || 0} min={-50} max={100} onChange={(v) => handleSlotChange('box', 'gap', v)} />
                    <RangeControl label="整体缩放 (Scale)" value={theme.box.slots?.scale || 1} min={0.1} max={5.0} step={0.05} onChange={(v) => handleSlotChange('box', 'scale', v)} />
                    <RangeControl label="偏移 X" value={theme.box.slots?.offsetX || 0} min={-500} max={500} onChange={(v) => handleSlotChange('box', 'offsetX', v)} />
                    <RangeControl label="偏移 Y" value={theme.box.slots?.offsetY || 0} min={-500} max={500} onChange={(v) => handleSlotChange('box', 'offsetY', v)} />
                 </div>
            </Section>

            {/* --- Rack --- */}
            <Section title="📥 麻将暂存槽 (Rack)">
                 <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-300">显示暂存槽</span>
                    <input 
                        type="checkbox" 
                        checked={theme.rack.visible} 
                        onChange={(e) => handleValueChange('rack', 'visible', e.target.checked)}
                        className="w-4 h-4 accent-green-500"
                    />
                 </div>
                 <FileControl label="槽位背景图" onChange={(e) => handleFileChange('rack', 'image', e)} />
                 <div className="h-px bg-gray-700 my-2"></div>
                 <h4 className="text-[10px] text-yellow-500 font-bold uppercase mb-1">容器位置 (Container)</h4>
                 <RangeControl label="缩放 (Scale)" value={theme.rack.scale} min={0.1} max={5.0} step={0.1} onChange={(v) => handleValueChange('rack', 'scale', v)} />
                 <RangeControl label="位置 X" value={theme.rack.offsetX} min={-500} max={500} onChange={(v) => handleValueChange('rack', 'offsetX', v)} />
                 <RangeControl label="位置 Y" value={theme.rack.offsetY} min={-500} max={500} onChange={(v) => handleValueChange('rack', 'offsetY', v)} />
                 
                 <div className="mt-2 bg-gray-950/30 p-2 rounded border border-gray-700/50">
                    <h4 className="text-[10px] text-green-400 font-bold uppercase mb-1">图片内容调整 (Image)</h4>
                    <RangeControl label="图片缩放" value={theme.rack.imageScale || 1} min={0.1} max={5.0} step={0.1} onChange={(v) => handleValueChange('rack', 'imageScale', v)} />
                    <RangeControl label="图片 X" value={theme.rack.imageOffsetX || 0} min={-500} max={500} onChange={(v) => handleValueChange('rack', 'imageOffsetX', v)} />
                    <RangeControl label="图片 Y" value={theme.rack.imageOffsetY || 0} min={-500} max={500} onChange={(v) => handleValueChange('rack', 'imageOffsetY', v)} />
                 </div>

                 <div className="mt-2 bg-gray-950/30 p-2 rounded border border-gray-700/50">
                    <div className="flex justify-between items-center mb-1">
                        <h4 className="text-[10px] text-blue-400 font-bold uppercase">内部麻将槽位 (Inner Slots)</h4>
                        <input type="checkbox" checked={theme.rack.slots?.visible} onChange={(e) => handleSlotChange('rack', 'visible', e.target.checked)} className="w-3 h-3 accent-blue-500"/>
                    </div>
                    <RangeControl label="槽位间距 (Gap)" value={theme.rack.slots?.gap || 0} min={-50} max={200} onChange={(v) => handleSlotChange('rack', 'gap', v)} />
                    <RangeControl label="整体缩放 (Scale)" value={theme.rack.slots?.scale || 1} min={0.1} max={5.0} step={0.05} onChange={(v) => handleSlotChange('rack', 'scale', v)} />
                    <RangeControl label="偏移 X" value={theme.rack.slots?.offsetX || 0} min={-500} max={500} onChange={(v) => handleSlotChange('rack', 'offsetX', v)} />
                    <RangeControl label="偏移 Y" value={theme.rack.slots?.offsetY || 0} min={-500} max={500} onChange={(v) => handleSlotChange('rack', 'offsetY', v)} />
                 </div>
            </Section>

            {/* --- Tile --- */}
            <Section title="🀄 麻将牌 (Tiles)">
                 <FileControl label="默认底色/图片" onChange={(e) => handleFileChange('tile', 'baseImage', e)} />
                 
                 <div className="mt-3">
                    <label className="block text-xs text-gray-400 mb-2">自定义牌面插槽 (Slot 1-12)</label>
                    <div className="grid grid-cols-4 gap-2">
                        {Array.from({length: 12}).map((_, idx) => (
                            <div key={idx} className="relative group">
                                <input 
                                    type="file" 
                                    accept="image/*" 
                                    className="hidden" 
                                    ref={el => slotInputRefs.current[idx] = el}
                                    onChange={(e) => handleSlotUpload(idx, e)}
                                />
                                <button 
                                    onClick={() => triggerSlotInput(idx)}
                                    className="w-full aspect-[3/4] rounded border border-gray-600 bg-gray-800 hover:bg-gray-700 flex items-center justify-center overflow-hidden relative"
                                >
                                    {theme.tile.customFaces[idx] ? (
                                        <img src={theme.tile.customFaces[idx]} className="w-full h-full object-cover" />
                                    ) : (
                                        <span className="text-gray-500 text-xs font-mono">{idx+1}</span>
                                    )}
                                </button>
                                {theme.tile.customFaces[idx] && (
                                    <div className="absolute top-0 right-0 bg-red-600 text-white w-4 h-4 rounded-full flex items-center justify-center text-[10px] cursor-pointer shadow opacity-0 group-hover:opacity-100 transition"
                                         onClick={(e) => {
                                             e.stopPropagation();
                                             setTheme(prev => {
                                                const newFaces = [...prev.tile.customFaces];
                                                delete newFaces[idx];
                                                return { ...prev, tile: { ...prev.tile, customFaces: newFaces }};
                                             });
                                         }}
                                    >×</div>
                                )}
                            </div>
                        ))}
                    </div>
                 </div>

                 <div className="h-px bg-gray-700 my-2 mt-4"></div>
                 <h4 className="text-[10px] text-pink-400 font-bold uppercase mb-1">全局设置 (Global)</h4>
                 <RangeControl label="棋盘偏移 X" value={theme.tile.boardOffsetX || 0} min={-500} max={500} onChange={(v) => handleValueChange('tile', 'boardOffsetX', v)} />
                 <RangeControl label="棋盘偏移 Y" value={theme.tile.boardOffsetY || 0} min={-500} max={500} onChange={(v) => handleValueChange('tile', 'boardOffsetY', v)} />
                 
                 <div className="h-px bg-gray-700 my-2 mt-2"></div>
                 <RangeControl label="单牌宽度" value={theme.tile.width} min={10} max={200} onChange={(v) => handleValueChange('tile', 'width', v)} />
                 <RangeControl label="单牌高度" value={theme.tile.height} min={10} max={200} onChange={(v) => handleValueChange('tile', 'height', v)} />
            </Section>

             {/* --- Buttons --- */}
             <Section title="🔘 底部功能按钮 (Buttons)">
                 <FileControl label="按钮栏背景 (Bar Image)" onChange={(e) => handleFileChange('buttons', 'barImage', e)} />
                 <div className="grid grid-cols-3 gap-1 mt-2">
                    <FileControlSmall label="解锁图标" onChange={(e) => handleFileChange('buttons', 'unlockIcon', e)} />
                    <FileControlSmall label="魔法图标" onChange={(e) => handleFileChange('buttons', 'magicIcon', e)} />
                    <FileControlSmall label="撤回图标" onChange={(e) => handleFileChange('buttons', 'undoIcon', e)} />
                 </div>
                 <div className="h-px bg-gray-700 my-2"></div>
                 <h4 className="text-[10px] text-yellow-500 font-bold uppercase mb-1">容器位置 (Container)</h4>
                 <RangeControl label="缩放 (Scale)" value={theme.buttons.scale} min={0.1} max={5.0} step={0.1} onChange={(v) => handleValueChange('buttons', 'scale', v)} />
                 <RangeControl label="底部距离" value={theme.buttons.bottomOffset} min={-500} max={500} onChange={(v) => handleValueChange('buttons', 'bottomOffset', v)} />
                 
                 <div className="mt-2 bg-gray-950/30 p-2 rounded border border-gray-700/50">
                    <h4 className="text-[10px] text-green-400 font-bold uppercase mb-1">图片内容调整 (Inner Image)</h4>
                    <RangeControl label="图片缩放" value={theme.buttons.imageScale || 1} min={0.1} max={5.0} step={0.1} onChange={(v) => handleValueChange('buttons', 'imageScale', v)} />
                    <RangeControl label="图片 X" value={theme.buttons.imageOffsetX || 0} min={-500} max={500} onChange={(v) => handleValueChange('buttons', 'imageOffsetX', v)} />
                    <RangeControl label="图片 Y" value={theme.buttons.imageOffsetY || 0} min={-500} max={500} onChange={(v) => handleValueChange('buttons', 'imageOffsetY', v)} />
                 </div>
            </Section>
        </div>
    </div>
  );
};

const Section = ({ title, children }: { title: string, children?: React.ReactNode }) => (
    <details className="mb-3 bg-gray-800 rounded-lg overflow-hidden group border border-gray-700 open:ring-1 open:ring-gray-600">
        <summary className="p-3 cursor-pointer font-bold text-sm hover:bg-gray-750 select-none flex justify-between items-center bg-gray-850">
            {title}
            <span className="text-gray-500 group-open:rotate-180 transition-transform">▼</span>
        </summary>
        <div className="p-3 space-y-3 bg-gray-900/50 border-t border-gray-700">
            {children}
        </div>
    </details>
);

const FileControl = ({ label, onChange }: { label: string, onChange: (e: React.ChangeEvent<HTMLInputElement>) => void }) => (
    <div>
        <label className="block text-xs text-gray-400 mb-1">{label}</label>
        <input type="file" accept="image/*" onChange={onChange} className="block w-full text-xs text-gray-300 file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-xs file:bg-gray-700 file:text-white hover:file:bg-gray-600 cursor-pointer"/>
    </div>
);

const FileControlSmall = ({ label, onChange }: { label: string, onChange: (e: React.ChangeEvent<HTMLInputElement>) => void }) => (
    <div>
        <label className="block text-[10px] text-gray-500 mb-1 overflow-hidden text-ellipsis whitespace-nowrap">{label}</label>
        <input type="file" accept="image/*" onChange={onChange} className="block w-full text-[10px] text-gray-300 file:mr-1 file:py-0.5 file:px-1 file:rounded file:border-0 file:text-[10px] file:bg-gray-700 file:text-white hover:file:bg-gray-600 cursor-pointer"/>
    </div>
);

const RangeControl = ({ label, value, min, max, step=1, onChange }: { label: string, value: number, min: number, max: number, step?: number, onChange: (val: number) => void }) => (
    <div>
        <div className="flex justify-between text-xs text-gray-400 mb-1">
            <span>{label}</span>
        </div>
        <div className="flex gap-2 items-center">
            <input 
                type="range" min={min} max={max} step={step} value={value} 
                onChange={(e) => onChange(parseFloat(e.target.value))} 
                className="flex-1 accent-green-500 h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer"
            />
            <input 
                type="number" 
                value={value} 
                step={step}
                onChange={(e) => onChange(parseFloat(e.target.value))}
                className="w-16 bg-gray-800 border border-gray-600 rounded text-xs px-1 text-green-400 text-right focus:outline-none focus:border-green-500"
            />
        </div>
    </div>
);