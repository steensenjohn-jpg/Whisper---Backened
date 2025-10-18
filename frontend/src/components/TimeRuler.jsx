import React from 'react';

const TimeRuler = ({ zoom, currentTime }) => {
  const generateTimeMarkers = () => {
    const markers = [];
    const totalSeconds = 120 / zoom;
    const interval = totalSeconds > 60 ? 10 : totalSeconds > 30 ? 5 : totalSeconds > 10 ? 2 : 1;

    for (let i = 0; i <= totalSeconds; i += interval) {
      markers.push(i);
    }
    return markers;
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="h-8 bg-[#2a2a2e] border-b border-gray-700 flex items-end relative ml-48">
      <div className="flex-1 relative h-full">
        {generateTimeMarkers().map((time, index) => (
          <div
            key={index}
            className="absolute flex flex-col items-center"
            style={{ left: `${(time / (120 / zoom)) * 100}%` }}
          >
            <div className="h-2 w-px bg-gray-500"></div>
            <span className="text-[10px] text-gray-400 mt-0.5">{formatTime(time)}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default TimeRuler;