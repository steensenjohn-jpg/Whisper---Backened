import React, { useRef, useEffect, useState } from 'react';
import { Volume2, Trash2, Disc, VolumeX, Maximize2, Minimize2 } from 'lucide-react';
import { Button } from './ui/button';
import { Slider } from './ui/slider';

const WaveformTrack = ({ 
  track, 
  isPlaying, 
  currentTime, 
  zoom, 
  selectedTool,
  isSelected,
  onSelect,
  onUpdate, 
  onDelete 
}) => {
  const canvasRef = useRef(null);
  const [isExpanded, setIsExpanded] = useState(true);

  useEffect(() => {
    if (!track.audioBuffer || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const buffer = track.audioBuffer;
    const data = buffer.getChannelData(0);
    
    const width = canvas.width;
    const height = canvas.height;
    const step = Math.ceil(data.length / width / zoom);
    const amp = height / 2;

    ctx.fillStyle = '#1a1a1d';
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = track.muted ? '#555' : '#4a9eff';
    ctx.lineWidth = 1;
    ctx.beginPath();

    for (let i = 0; i < width; i++) {
      const min = data.slice(i * step, (i + 1) * step).reduce((a, b) => Math.min(a, b), 0);
      const max = data.slice(i * step, (i + 1) * step).reduce((a, b) => Math.max(a, b), 0);
      
      ctx.moveTo(i, (1 + min) * amp);
      ctx.lineTo(i, (1 + max) * amp);
    }

    ctx.stroke();

    // Draw playhead
    if (isPlaying && track.audioBuffer) {
      const duration = track.audioBuffer.duration;
      const playheadX = (currentTime / duration) * width;
      
      ctx.strokeStyle = '#ff4444';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(playheadX, 0);
      ctx.lineTo(playheadX, height);
      ctx.stroke();
    }

    // Draw selection highlight
    if (isSelected) {
      ctx.strokeStyle = '#ffaa00';
      ctx.lineWidth = 2;
      ctx.strokeRect(0, 0, width, height);
    }

  }, [track.audioBuffer, track.muted, zoom, isPlaying, currentTime, isSelected]);

  const handleVolumeChange = (value) => {
    onUpdate({ volume: value[0] });
  };

  const handlePanChange = (value) => {
    onUpdate({ pan: value[0] });
  };

  const toggleMute = () => {
    onUpdate({ muted: !track.muted });
  };

  const toggleSolo = () => {
    onUpdate({ solo: !track.solo });
  };

  return (
    <div 
      className={`border-b border-gray-700 ${isSelected ? 'bg-[#252529]' : 'bg-[#1a1a1d]'} transition-colors`}
      onClick={onSelect}
    >
      <div className="flex">
        {/* Track Controls */}
        <div className="w-48 bg-[#2a2a2e] border-r border-gray-700 p-3 flex flex-col space-y-2">
          <div className="flex items-center justify-between">
            <input
              type="text"
              value={track.name}
              onChange={(e) => onUpdate({ name: e.target.value })}
              className="bg-transparent text-sm font-medium text-gray-200 border-none outline-none w-32 truncate"
              onClick={(e) => e.stopPropagation()}
            />
            <div className="flex space-x-1">
              <Button
                size="sm"
                variant="ghost"
                className="h-6 w-6 p-0"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsExpanded(!isExpanded);
                }}
              >
                {isExpanded ? <Minimize2 className="h-3 w-3" /> : <Maximize2 className="h-3 w-3" />}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="h-6 w-6 p-0 hover:bg-red-600"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete();
                }}
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
          </div>

          {isExpanded && (
            <>
              <div className="flex space-x-1">
                <Button
                  size="sm"
                  variant={track.muted ? "default" : "ghost"}
                  className={`flex-1 h-7 text-xs ${track.muted ? 'bg-yellow-600 hover:bg-yellow-700' : ''}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleMute();
                  }}
                >
                  {track.muted ? <VolumeX className="h-3 w-3 mr-1" /> : <Volume2 className="h-3 w-3 mr-1" />}
                  Mute
                </Button>
                <Button
                  size="sm"
                  variant={track.solo ? "default" : "ghost"}
                  className={`flex-1 h-7 text-xs ${track.solo ? 'bg-green-600 hover:bg-green-700' : ''}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleSolo();
                  }}
                >
                  <Disc className="h-3 w-3 mr-1" />
                  Solo
                </Button>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-400">Volume</span>
                  <span className="text-xs text-gray-300">{Math.round(track.volume * 100)}%</span>
                </div>
                <Slider
                  value={[track.volume]}
                  min={0}
                  max={2}
                  step={0.01}
                  onValueChange={handleVolumeChange}
                  className="cursor-pointer"
                  onClick={(e) => e.stopPropagation()}
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-400">Pan</span>
                  <span className="text-xs text-gray-300">
                    {track.pan === 0 ? 'C' : track.pan < 0 ? `L${Math.abs(Math.round(track.pan * 100))}` : `R${Math.round(track.pan * 100)}`}
                  </span>
                </div>
                <Slider
                  value={[track.pan]}
                  min={-1}
                  max={1}
                  step={0.01}
                  onValueChange={handlePanChange}
                  className="cursor-pointer"
                  onClick={(e) => e.stopPropagation()}
                />
              </div>
            </>
          )}
        </div>

        {/* Waveform Display */}
        <div className="flex-1 relative" style={{ height: isExpanded ? '180px' : '60px' }}>
          {track.audioBuffer ? (
            <canvas
              ref={canvasRef}
              width={1200}
              height={isExpanded ? 180 : 60}
              className="w-full h-full cursor-crosshair"
            />
          ) : (
            <div className="h-full flex items-center justify-center text-gray-500 text-sm">
              Empty track - Import audio or record
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default WaveformTrack;