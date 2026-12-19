'use client';

import { useState, useEffect } from 'react';
import { ASCII_WIDTH } from '@/lib/limits';
import {
  RotateCcw,
  Upload,
  Link2,
  Sliders,
  Image as ImageIcon,
  FileText,
  Lock,
  Wand2,
  Check,
  X
} from 'lucide-react';

const WIDTH_PRESETS = [
  { label: 'README (42)', value: 42 },
  { label: 'Compact (55)', value: 55 },
  { label: 'HD (75)', value: 75 },
  { label: 'Ultra (110)', value: 110 }
];

const CHAR_SET_OPTIONS = [
  { key: 'detailed', label: 'Detailed', sample: '$@B%8&WM#*' },
  { key: 'standard', label: 'Standard', sample: '@%#*+=-:.' },
  { key: 'blocks', label: 'Blocks', sample: '█▓▒░ ' },
  { key: 'retro', label: 'Retro CLI', sample: 'NM%g|i;:.' }
];

function FontSizeSlider({ customFontSize, onChangeState }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex justify-between items-center">
        <label className="text-[#c9d1d9] font-medium">Font Size Override</label>
        <div className="flex items-center gap-1.5">
          {customFontSize > 0 && (
            <button
              type="button"
              onClick={() => onChangeState({ customFontSize: 0 })}
              className="text-[10px] text-[#8b949e] hover:text-white bg-[#21262d] px-1.5 py-0.5 rounded border border-[#30363d]"
            >
              Set Auto
            </button>
          )}
          <span className="bg-[#0d1117] border border-[#30363d] text-[#58a6ff] font-mono px-2 py-0.5 rounded text-[11px] tabular-nums">
            {customFontSize > 0 ? `${customFontSize}px` : 'Auto-fit'}
          </span>
        </div>
      </div>
      <input
        type="range"
        min="4"
        max="14"
        step="0.5"
        value={customFontSize || 10}
        onChange={(e) => onChangeState({ customFontSize: parseFloat(e.target.value) })}
        className="w-full accent-[#58a6ff] cursor-pointer h-1.5 bg-[#0d1117] rounded-lg"
      />
    </div>
  );
}

function readImageFileAsDataUrl(file, onLoaded) {
  if (!file || !onLoaded) return;
  const reader = new FileReader();
  reader.onload = (evt) => {
    if (evt.target?.result) {
      onLoaded(evt.target.result, 'custom');
    }
  };
  reader.readAsDataURL(file);
}

export default function AsciiControls({
  state,
  asciiLines = [],
  onChangeState,
  onImageLoaded,
  onRestoreGitHubAvatar,
  onChangeRawAscii,
  onResetDefaultAscii,
  onAutoOptimize,
  onClearAutoOptimizeLabel,
  autoOptimizeLabel = '',
  hasCustomImage,
  imagePreviewSrc = ''
}) {
  const [activeMode, setActiveMode] = useState('image'); // 'image' | 'text'
  const [urlInput, setUrlInput] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  // Support Ctrl+V image pasting when Image / Avatar tab is active
  useEffect(() => {
    if (activeMode !== 'image' || typeof window === 'undefined') return undefined;

    const handlePaste = (e) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (const item of items) {
        if (item.type && item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            readImageFileAsDataUrl(file, onImageLoaded);
          }
          break;
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [activeMode, onImageLoaded]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) {
      readImageFileAsDataUrl(file, onImageLoaded);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      readImageFileAsDataUrl(file, onImageLoaded);
    }
  };

  const handleUrlSubmit = () => {
    if (!urlInput.trim() || !onImageLoaded) return;
    onImageLoaded(urlInput.trim(), 'custom');
  };

  const handleResetImageParams = () => {
    onChangeState({
      asciiWidth: ASCII_WIDTH.default,
      customFontSize: 0,
      charSetKey: 'detailed',
      contrast: 1.2,
      brightness: 0,
      edgeSharpen: 0.4,
      bgThreshold: 0,
      autoEnhance: true,
      autoCrop: true,
      invert: false,
      dither: false
    });
    if (onClearAutoOptimizeLabel) {
      onClearAutoOptimizeLabel();
    }
  };

  const maxCols = asciiLines.reduce((max, line) => Math.max(max, (line || '').length), 0);

  return (
    <div className="flex flex-col gap-4 text-xs font-mono">
      {/* Mode Tabs */}
      <div
        role="tablist"
        aria-label="ASCII Source Mode"
        className="grid grid-cols-2 gap-1 bg-[#161b22] border border-[#30363d] p-1 rounded-lg"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeMode === 'image'}
          onClick={() => setActiveMode('image')}
          className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-md text-[11px] font-semibold transition-colors ${
            activeMode === 'image'
              ? 'bg-[#21262d] text-white border border-[#58a6ff]/50 shadow-sm'
              : 'text-[#8b949e] hover:text-[#c9d1d9]'
          }`}
        >
          <ImageIcon className={`w-3.5 h-3.5 ${activeMode === 'image' ? 'text-[#58a6ff]' : ''}`} />
          <span>Image / Avatar</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeMode === 'text'}
          onClick={() => setActiveMode('text')}
          className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-md text-[11px] font-semibold transition-colors ${
            activeMode === 'text'
              ? 'bg-[#21262d] text-white border border-[#58a6ff]/50 shadow-sm'
              : 'text-[#8b949e] hover:text-[#c9d1d9]'
          }`}
        >
          <FileText className={`w-3.5 h-3.5 ${activeMode === 'text' ? 'text-[#3fb950]' : ''}`} />
          <span>Raw ASCII</span>
        </button>
      </div>

      {/* TAB 1: IMAGE / AVATAR */}
      {activeMode === 'image' && (
        <div className="flex flex-col gap-4">
          {/* Image Source Card */}
          <div className="flex flex-col gap-3 bg-[#161b22] border border-[#30363d] rounded-lg p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#c9d1d9] flex items-center gap-1.5">
                <Upload className="w-3.5 h-3.5 text-[#58a6ff]" />
                Image to ASCII Source
              </span>
              {onRestoreGitHubAvatar && (
                <button
                  type="button"
                  onClick={() => onRestoreGitHubAvatar()}
                  className="flex items-center gap-1 text-[11px] text-[#58a6ff] hover:text-[#79c0ff] bg-[#58a6ff]/10 hover:bg-[#58a6ff]/20 border border-[#58a6ff]/30 px-2 py-0.5 rounded transition-colors"
                  title="Re-fetch avatar from GitHub username"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>GitHub Avatar</span>
                </button>
              )}
            </div>

            {/* Active Source Thumbnail Strip */}
            {hasCustomImage && (
              <div className="flex items-center justify-between gap-2.5 bg-[#0d1117] border border-[#3fb950]/40 rounded-md p-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  {imagePreviewSrc ? (
                    <img
                      src={imagePreviewSrc}
                      alt="Active ASCII source"
                      className="w-10 h-10 rounded object-cover border border-[#30363d] shrink-0 bg-[#161b22]"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded border border-[#30363d] bg-[#161b22] flex items-center justify-center shrink-0">
                      <ImageIcon className="w-4 h-4 text-[#3fb950]" />
                    </div>
                  )}
                  <div className="flex flex-col min-w-0">
                    <span className="text-[11px] font-semibold text-white truncate">
                      {state.activeAsciiPreset === 'github'
                        ? 'GitHub Avatar Active'
                        : 'Custom Image Active'}
                    </span>
                    <span className="text-[10px] text-[#8b949e] tabular-nums">
                      {state.asciiWidth} cols • live Sobel conversion
                    </span>
                  </div>
                </div>
                {onResetDefaultAscii && (
                  <button
                    type="button"
                    onClick={onResetDefaultAscii}
                    className="flex items-center gap-1 text-[10px] text-[#8b949e] hover:text-[#f85149] bg-[#161b22] hover:bg-[#21262d] border border-[#30363d] px-2 py-1 rounded transition-colors shrink-0"
                    title="Clear source image and restore default ASCII"
                  >
                    <X className="w-3 h-3" />
                    <span>Clear</span>
                  </button>
                )}
              </div>
            )}

            {/* File Dropzone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => document.getElementById('studioAsciiFileInput')?.click()}
              className={`border border-dashed rounded-md p-3.5 text-center cursor-pointer transition-all flex flex-col items-center gap-1.5 ${
                isDragging
                  ? 'border-[#58a6ff] bg-[#58a6ff]/10 text-white'
                  : 'border-[#30363d] hover:border-[#8b949e] bg-[#0d1117] text-[#8b949e] hover:text-[#c9d1d9]'
              }`}
            >
              <Upload className="w-4 h-4 text-[#58a6ff]" />
              <p className="text-xs font-medium text-[#c9d1d9]">
                Drop an image, <span className="text-[#58a6ff] underline">browse</span>, or press{' '}
                <kbd className="px-1 py-0.5 text-[10px] bg-[#161b22] border border-[#30363d] rounded">
                  Ctrl+V
                </kbd>
              </p>
              <span className="text-[10px] text-[#8b949e]">
                PNG, JPG, WebP — Auto-converted via Sobel Engine
              </span>
              <input
                type="file"
                id="studioAsciiFileInput"
                accept="image/*"
                className="hidden"
                onChange={handleFileChange}
              />
            </div>

            {/* Controlled Image URL Input */}
            <div className="flex gap-1.5">
              <div className="relative flex-1 flex items-center">
                <Link2 className="w-3.5 h-3.5 text-[#8b949e] absolute left-2.5 pointer-events-none" />
                <input
                  type="text"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleUrlSubmit()}
                  placeholder="Paste direct image URL..."
                  className="w-full bg-[#0d1117] border border-[#30363d] rounded-md pl-8 pr-2.5 py-1.5 text-xs text-[#c9d1d9] placeholder-[#8b949e]/60 focus:outline-none focus:border-[#58a6ff]"
                />
              </div>
              <button
                type="button"
                onClick={handleUrlSubmit}
                disabled={!urlInput.trim()}
                className="bg-[#21262d] hover:bg-[#30363d] disabled:opacity-40 disabled:cursor-not-allowed text-[#c9d1d9] hover:text-white px-3 py-1.5 rounded-md border border-[#30363d] text-xs font-medium transition-colors shrink-0"
              >
                Load
              </button>
            </div>
          </div>

          {/* When static ASCII is active, hide image-only sliders and guide user */}
          {!hasCustomImage ? (
            <>
              <div className="bg-[#161b22] border border-[#30363d] rounded-lg p-3.5 flex flex-col gap-3">
                <div className="flex items-center gap-2 text-[#c9d1d9] font-bold text-[11px] uppercase tracking-wider">
                  <Lock className="w-3.5 h-3.5 text-[#e3b341]" />
                  <span>Image Tuning Locked</span>
                </div>
                <p className="text-[11px] text-[#8b949e] leading-relaxed">
                  Currently displaying static ASCII art. Upload a photo, press Ctrl+V, or import
                  your GitHub avatar above to unlock width, contrast, edge detection, and dithering
                  controls.
                </p>
                <div className="flex flex-wrap gap-2">
                  {onRestoreGitHubAvatar && (
                    <button
                      type="button"
                      onClick={() => onRestoreGitHubAvatar()}
                      className="flex-1 min-w-[130px] bg-[#238636] hover:bg-[#2ea043] text-white font-bold text-[11px] py-2 px-3 rounded-md border border-[#3fb950]/40 transition-colors"
                    >
                      Load GitHub Avatar
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveMode('text')}
                    className="flex-1 min-w-[130px] bg-[#21262d] hover:bg-[#30363d] text-[#c9d1d9] hover:text-white font-medium text-[11px] py-2 px-3 rounded-md border border-[#30363d] transition-colors"
                  >
                    Edit Raw ASCII
                  </button>
                </div>
              </div>

              <div className="bg-[#161b22] border border-[#30363d] rounded-lg p-3.5">
                <FontSizeSlider
                  customFontSize={state.customFontSize}
                  onChangeState={onChangeState}
                />
              </div>
            </>
          ) : (
            <div className="flex flex-col gap-4 bg-[#161b22] border border-[#30363d] rounded-lg p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#c9d1d9] flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-[#58a6ff]" />
                  Geometry &amp; Sobel Engine
                </span>
                <button
                  type="button"
                  onClick={handleResetImageParams}
                  className="text-[11px] text-[#8b949e] hover:text-[#c9d1d9] underline underline-offset-2"
                >
                  Reset defaults
                </button>
              </div>

              {/* Smart Image Auto-Optimize Bar */}
              <div className="bg-[#0d1117] border border-[#30363d] rounded-md p-2.5 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-col min-w-0">
                    <span className="text-[11px] font-semibold text-white">
                      Smart Image Tuning
                    </span>
                    <span className="text-[10px] text-[#8b949e]">
                      Auto-balances exposure, edges &amp; crop
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onAutoOptimize && onAutoOptimize()}
                    className="bg-[#238636] hover:bg-[#2ea043] active:scale-[0.98] text-white font-bold text-[11px] px-3 py-1.5 rounded-md border border-[#3fb950]/40 flex items-center gap-1.5 shrink-0 transition-all"
                    title="Analyze active image and apply optimal ASCII settings"
                  >
                    <Wand2 className="w-3.5 h-3.5" />
                    <span>Auto-Optimize</span>
                  </button>
                </div>
                {autoOptimizeLabel && (
                  <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#30363d]/70 text-[10px]">
                    <span className="inline-flex items-center gap-1.5 text-[#3fb950] font-medium">
                      <Check className="w-3 h-3 shrink-0" />
                      <span>Detected: {autoOptimizeLabel}</span>
                    </span>
                    <span className="text-[#8b949e] tabular-nums">
                      {state.asciiWidth} cols / {state.contrast.toFixed(1)}x
                    </span>
                  </div>
                )}
              </div>

              {/* ASCII Width Slider + Quick Pills */}
              <div className="flex flex-col gap-2">
                <div className="flex justify-between items-center">
                  <label className="text-[#c9d1d9] font-medium">Columns (Width)</label>
                  <span className="bg-[#0d1117] border border-[#30363d] text-[#58a6ff] font-mono px-2 py-0.5 rounded text-[11px] tabular-nums">
                    {state.asciiWidth} chars
                  </span>
                </div>
                <input
                  type="range"
                  min={ASCII_WIDTH.min}
                  max={ASCII_WIDTH.max}
                  value={state.asciiWidth}
                  onChange={(e) => onChangeState({ asciiWidth: parseInt(e.target.value, 10) })}
                  className="w-full accent-[#58a6ff] cursor-pointer h-1.5 bg-[#0d1117] rounded-lg"
                />
                <div className="grid grid-cols-4 gap-1.5">
                  {WIDTH_PRESETS.map((preset) => {
                    const active = state.asciiWidth === preset.value;
                    return (
                      <button
                        key={preset.value}
                        type="button"
                        onClick={() => onChangeState({ asciiWidth: preset.value })}
                        className={`py-1 px-1.5 rounded text-[10px] font-medium border transition-colors ${
                          active
                            ? 'bg-[#58a6ff]/15 border-[#58a6ff] text-[#58a6ff] font-bold'
                            : 'bg-[#0d1117] border-[#30363d] text-[#8b949e] hover:text-[#c9d1d9]'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Font Size Override */}
              <div className="pt-2 border-t border-[#30363d]/60">
                <FontSizeSlider
                  customFontSize={state.customFontSize}
                  onChangeState={onChangeState}
                />
              </div>

              {/* Character Set Grid */}
              <div className="flex flex-col gap-2 pt-2 border-t border-[#30363d]/60">
                <label className="text-[#c9d1d9] font-medium">Character Palette</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {CHAR_SET_OPTIONS.map((opt) => {
                    const active = state.charSetKey === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => onChangeState({ charSetKey: opt.key })}
                        className={`flex flex-col items-start p-2 rounded-md border text-left transition-all ${
                          active
                            ? 'bg-[#58a6ff]/15 border-[#58a6ff] text-white'
                            : 'bg-[#0d1117] border-[#30363d] text-[#c9d1d9] hover:border-[#8b949e]'
                        }`}
                      >
                        <span className="text-[11px] font-semibold">{opt.label}</span>
                        <span className="text-[10px] text-[#8b949e] tracking-widest mt-0.5 font-mono truncate w-full">
                          {opt.sample}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Contrast, Brightness & Edge Sharpening Sliders */}
              <div className="grid grid-cols-1 gap-3 pt-2 border-t border-[#30363d]/60">
                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between items-center">
                    <label className="text-[#c9d1d9] font-medium">Contrast Ratio</label>
                    <span className="bg-[#0d1117] border border-[#30363d] text-[#c9d1d9] px-2 py-0.5 rounded text-[11px] tabular-nums">
                      {state.contrast.toFixed(1)}x
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="2.5"
                    step="0.1"
                    value={state.contrast}
                    onChange={(e) => onChangeState({ contrast: parseFloat(e.target.value) })}
                    className="w-full accent-[#58a6ff] cursor-pointer h-1.5 bg-[#0d1117] rounded-lg"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between items-center">
                    <label className="text-[#c9d1d9] font-medium">Brightness</label>
                    <span className="bg-[#0d1117] border border-[#30363d] text-[#c9d1d9] px-2 py-0.5 rounded text-[11px] tabular-nums">
                      {(state.brightness || 0) > 0
                        ? `+${state.brightness}`
                        : `${state.brightness || 0}`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="-50"
                    max="50"
                    step="5"
                    value={state.brightness || 0}
                    onChange={(e) => onChangeState({ brightness: Number(e.target.value) })}
                    className="w-full accent-[#58a6ff] cursor-pointer h-1.5 bg-[#0d1117] rounded-lg"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between items-center">
                    <label className="text-[#c9d1d9] font-medium">Sobel Edge Detection</label>
                    <span className="bg-[#0d1117] border border-[#30363d] text-[#c9d1d9] px-2 py-0.5 rounded text-[11px] tabular-nums">
                      {Math.round(state.edgeSharpen * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={state.edgeSharpen}
                    onChange={(e) => onChangeState({ edgeSharpen: parseFloat(e.target.value) })}
                    className="w-full accent-[#58a6ff] cursor-pointer h-1.5 bg-[#0d1117] rounded-lg"
                  />
                </div>
              </div>

              {/* Toggles */}
              <div className="flex flex-col gap-2 pt-2 border-t border-[#30363d]/60">
                <label className="flex items-center justify-between p-2 rounded-md bg-[#0d1117] border border-[#30363d] cursor-pointer hover:border-[#8b949e] transition-colors">
                  <div className="flex flex-col">
                    <span className="text-[#c9d1d9] font-semibold text-[11px]">
                      Auto Histogram Balance
                    </span>
                    <span className="text-[10px] text-[#8b949e]">
                      Normalizes shadows &amp; highlights
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={state.autoEnhance}
                    onChange={(e) => onChangeState({ autoEnhance: e.target.checked })}
                    className="accent-[#238636] w-4 h-4 cursor-pointer rounded"
                  />
                </label>

                <label className="flex items-center justify-between p-2 rounded-md bg-[#0d1117] border border-[#30363d] cursor-pointer hover:border-[#8b949e] transition-colors">
                  <div className="flex flex-col">
                    <span className="text-[#c9d1d9] font-semibold text-[11px]">
                      Auto-Crop Subject
                    </span>
                    <span className="text-[10px] text-[#8b949e]">
                      Trims empty borders around avatar or logo
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={state.autoCrop !== false}
                    onChange={(e) => onChangeState({ autoCrop: e.target.checked })}
                    className="accent-[#238636] w-4 h-4 cursor-pointer rounded"
                  />
                </label>

                <div className="grid grid-cols-2 gap-2">
                  <label className="flex items-center justify-between p-2 rounded-md bg-[#0d1117] border border-[#30363d] cursor-pointer hover:border-[#8b949e] transition-colors">
                    <span className="text-[#c9d1d9] font-medium text-[11px]">Invert Luma</span>
                    <input
                      type="checkbox"
                      checked={state.invert}
                      onChange={(e) => onChangeState({ invert: e.target.checked })}
                      className="accent-[#238636] w-4 h-4 cursor-pointer rounded"
                    />
                  </label>

                  <label className="flex items-center justify-between p-2 rounded-md bg-[#0d1117] border border-[#30363d] cursor-pointer hover:border-[#8b949e] transition-colors">
                    <span className="text-[#c9d1d9] font-medium text-[11px]">Dithering</span>
                    <input
                      type="checkbox"
                      checked={state.dither}
                      onChange={(e) => onChangeState({ dither: e.target.checked })}
                      className="accent-[#238636] w-4 h-4 cursor-pointer rounded"
                    />
                  </label>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: RAW ASCII EDITOR */}
      {activeMode === 'text' && (
        <div className="flex flex-col gap-4">
          <div className="bg-[#161b22] border border-[#30363d] rounded-lg p-3.5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#c9d1d9] flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-[#3fb950]" />
                Raw ASCII Editor
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[10px] text-[#8b949e] tabular-nums">
                  {asciiLines.length} lines × {maxCols} cols
                </span>
                {onResetDefaultAscii && (
                  <button
                    type="button"
                    onClick={onResetDefaultAscii}
                    className="text-[10px] text-[#8b949e] hover:text-white bg-[#21262d] hover:bg-[#30363d] px-2 py-0.5 rounded border border-[#30363d] transition-colors"
                  >
                    Reset Default
                  </button>
                )}
              </div>
            </div>

            <p className="text-[11px] text-[#8b949e] leading-relaxed">
              Edit generated characters directly or paste custom ASCII / FIGlet art. Edits detach
              the source image.
            </p>

            <textarea
              value={asciiLines.join('\n')}
              onChange={(e) => onChangeRawAscii && onChangeRawAscii(e.target.value.split(/\r?\n/))}
              spellCheck={false}
              wrap="off"
              rows={14}
              aria-label="Raw ASCII Art Text"
              className="w-full bg-[#0d1117] border border-[#30363d] rounded-md p-2.5 text-[11px] leading-[1.2] text-[#c9d1d9] font-mono overflow-auto custom-scrollbar focus:outline-none focus:border-[#58a6ff] resize-y"
            />
          </div>

          <div className="bg-[#161b22] border border-[#30363d] rounded-lg p-3.5">
            <FontSizeSlider
              customFontSize={state.customFontSize}
              onChangeState={onChangeState}
            />
          </div>
        </div>
      )}
    </div>
  );
}
