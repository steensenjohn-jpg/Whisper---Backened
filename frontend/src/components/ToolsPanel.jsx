import React from 'react';
import { MousePointer2, Pencil, Move, ZoomIn, ZoomOut } from 'lucide-react';
import { Button } from './ui/button';
import { Slider } from './ui/slider';

const ToolsPanel = ({ selectedTool, onSelectTool, zoom, onZoomChange }) => {
  const tools = [
    { id: 'selection', icon: MousePointer2, label: 'Selection' },
    { id: 'draw', icon: Pencil, label: 'Draw' },
    { id: 'move', icon: Move, label: 'Time Shift' },
  ];

  return (
    <div className="bg-[#2a2a2e] border-b border-gray-700 px-4 py-2">
      <div className="flex items-center space-x-4">
        <div className="flex items-center space-x-1">
          {tools.map((tool) => (
            <Button
              key={tool.id}
              size="sm"
              variant={selectedTool === tool.id ? "default" : "ghost"}
              className={selectedTool === tool.id ? 'bg-blue-600 hover:bg-blue-700' : 'hover:bg-gray-700'}
              onClick={() => onSelectTool(tool.id)}
              title={tool.label}
            >
              <tool.icon className="h-4 w-4" />
            </Button>
          ))}
        </div>

        <div className="w-px h-6 bg-gray-600"></div>

        <div className="flex items-center space-x-2 flex-1 max-w-xs">
          <ZoomOut className="h-4 w-4 text-gray-400" />
          <Slider
            value={[zoom]}
            min={0.5}
            max={5}
            step={0.1}
            onValueChange={(value) => onZoomChange(value[0])}
            className="flex-1"
          />
          <ZoomIn className="h-4 w-4 text-gray-400" />
          <span className="text-xs text-gray-400 w-12 text-right">{(zoom * 100).toFixed(0)}%</span>
        </div>
      </div>
    </div>
  );
};

export default ToolsPanel;