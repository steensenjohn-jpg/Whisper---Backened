import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, Square, Circle, Trash2, Upload, Download, Scissors, Copy, Volume2 } from 'lucide-react';
import { Button } from './ui/button';
import WaveformTrack from './WaveformTrack';
import ToolsPanel from './ToolsPanel';
import EffectsPanel from './EffectsPanel';
import TimeRuler from './TimeRuler';

const AudioEditor = () => {
  const [tracks, setTracks] = useState([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [selectedTool, setSelectedTool] = useState('selection');
  const [zoom, setZoom] = useState(1);
  const [selectedTrack, setSelectedTrack] = useState(null);
  const [showEffects, setShowEffects] = useState(false);
  
  const audioContextRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const animationFrameRef = useRef(null);
  const startTimeRef = useRef(0);
  const pauseTimeRef = useRef(0);

  useEffect(() => {
    audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
    return () => {
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, []);

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const arrayBuffer = await file.arrayBuffer();
    const audioBuffer = await audioContextRef.current.decodeAudioData(arrayBuffer);
    
    const newTrack = {
      id: Date.now(),
      name: file.name,
      audioBuffer: audioBuffer,
      volume: 1,
      pan: 0,
      muted: false,
      solo: false,
      sourceNode: null,
      gainNode: null,
      effects: []
    };
    
    setTracks([...tracks, newTrack]);
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      const chunks = [];

      mediaRecorder.ondataavailable = (e) => {
        chunks.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        const arrayBuffer = await blob.arrayBuffer();
        const audioBuffer = await audioContextRef.current.decodeAudioData(arrayBuffer);
        
        const newTrack = {
          id: Date.now(),
          name: `Recording ${tracks.length + 1}`,
          audioBuffer: audioBuffer,
          volume: 1,
          pan: 0,
          muted: false,
          solo: false,
          sourceNode: null,
          gainNode: null,
          effects: []
        };
        
        setTracks([...tracks, newTrack]);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      mediaRecorderRef.current = mediaRecorder;
      setIsRecording(true);
    } catch (err) {
      console.error('Error accessing microphone:', err);
      alert('Could not access microphone. Please grant permission.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const playAudio = () => {
    if (!audioContextRef.current || tracks.length === 0) return;

    const ctx = audioContextRef.current;
    if (ctx.state === 'suspended') {
      ctx.resume();
    }

    startTimeRef.current = ctx.currentTime - pauseTimeRef.current;
    
    tracks.forEach((track) => {
      if (track.muted || !track.audioBuffer) return;

      const source = ctx.createBufferSource();
      source.buffer = track.audioBuffer;
      
      const gainNode = ctx.createGain();
      gainNode.gain.value = track.volume;
      
      const panNode = ctx.createStereoPanner();
      panNode.pan.value = track.pan;

      source.connect(gainNode);
      gainNode.connect(panNode);
      panNode.connect(ctx.destination);
      
      source.start(0, pauseTimeRef.current);
      
      track.sourceNode = source;
      track.gainNode = gainNode;
      track.panNode = panNode;

      source.onended = () => {
        if (isPlaying) {
          setIsPlaying(false);
          pauseTimeRef.current = 0;
          setCurrentTime(0);
        }
      };
    });

    setIsPlaying(true);
    updatePlaybackPosition();
  };

  const pauseAudio = () => {
    tracks.forEach((track) => {
      if (track.sourceNode) {
        track.sourceNode.stop();
        track.sourceNode = null;
      }
    });

    if (audioContextRef.current) {
      pauseTimeRef.current = audioContextRef.current.currentTime - startTimeRef.current;
    }
    
    setIsPlaying(false);
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
  };

  const stopAudio = () => {
    tracks.forEach((track) => {
      if (track.sourceNode) {
        track.sourceNode.stop();
        track.sourceNode = null;
      }
    });
    
    setIsPlaying(false);
    pauseTimeRef.current = 0;
    setCurrentTime(0);
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
  };

  const updatePlaybackPosition = () => {
    if (audioContextRef.current && isPlaying) {
      const elapsed = audioContextRef.current.currentTime - startTimeRef.current;
      setCurrentTime(elapsed);
      animationFrameRef.current = requestAnimationFrame(updatePlaybackPosition);
    }
  };

  const deleteTrack = (trackId) => {
    setTracks(tracks.filter(t => t.id !== trackId));
    if (selectedTrack === trackId) {
      setSelectedTrack(null);
    }
  };

  const updateTrack = (trackId, updates) => {
    setTracks(tracks.map(t => t.id === trackId ? { ...t, ...updates } : t));
  };

  const exportAudio = () => {
    if (tracks.length === 0) return;

    const offlineCtx = new OfflineAudioContext(
      2,
      Math.max(...tracks.map(t => t.audioBuffer?.length || 0)),
      audioContextRef.current.sampleRate
    );

    tracks.forEach(track => {
      if (!track.audioBuffer || track.muted) return;

      const source = offlineCtx.createBufferSource();
      source.buffer = track.audioBuffer;
      
      const gainNode = offlineCtx.createGain();
      gainNode.gain.value = track.volume;
      
      source.connect(gainNode);
      gainNode.connect(offlineCtx.destination);
      source.start(0);
    });

    offlineCtx.startRendering().then(renderedBuffer => {
      const wav = audioBufferToWav(renderedBuffer);
      const blob = new Blob([wav], { type: 'audio/wav' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'export.wav';
      a.click();
    });
  };

  const audioBufferToWav = (buffer) => {
    const length = buffer.length * buffer.numberOfChannels * 2 + 44;
    const arrayBuffer = new ArrayBuffer(length);
    const view = new DataView(arrayBuffer);
    const channels = [];
    let offset = 0;
    let pos = 0;

    const setUint16 = (data) => {
      view.setUint16(pos, data, true);
      pos += 2;
    };

    const setUint32 = (data) => {
      view.setUint32(pos, data, true);
      pos += 4;
    };

    setUint32(0x46464952);
    setUint32(length - 8);
    setUint32(0x45564157);
    setUint32(0x20746d66);
    setUint32(16);
    setUint16(1);
    setUint16(buffer.numberOfChannels);
    setUint32(buffer.sampleRate);
    setUint32(buffer.sampleRate * 2 * buffer.numberOfChannels);
    setUint16(buffer.numberOfChannels * 2);
    setUint16(16);
    setUint32(0x61746164);
    setUint32(length - pos - 4);

    for (let i = 0; i < buffer.numberOfChannels; i++) {
      channels.push(buffer.getChannelData(i));
    }

    while (pos < length) {
      for (let i = 0; i < buffer.numberOfChannels; i++) {
        let sample = Math.max(-1, Math.min(1, channels[i][offset]));
        sample = sample < 0 ? sample * 0x8000 : sample * 0x7FFF;
        view.setInt16(pos, sample, true);
        pos += 2;
      }
      offset++;
    }

    return arrayBuffer;
  };

  const addNewTrack = () => {
    const newTrack = {
      id: Date.now(),
      name: `Track ${tracks.length + 1}`,
      audioBuffer: null,
      volume: 1,
      pan: 0,
      muted: false,
      solo: false,
      sourceNode: null,
      gainNode: null,
      effects: []
    };
    setTracks([...tracks, newTrack]);
  };

  return (
    <div className="h-screen flex flex-col bg-[#1a1a1d] text-gray-200">
      {/* Top Menu Bar */}
      <div className="bg-[#2a2a2e] border-b border-gray-700 px-4 py-2">
        <div className="flex items-center space-x-2">
          <span className="text-lg font-semibold text-blue-400">Audacity Clone</span>
          <span className="text-xs text-gray-500">Free & Open Audio Editor</span>
        </div>
      </div>

      {/* Transport Controls */}
      <div className="bg-[#2a2a2e] border-b border-gray-700 px-4 py-3">
        <div className="flex items-center space-x-2">
          <Button
            onClick={isRecording ? stopRecording : startRecording}
            variant={isRecording ? "destructive" : "default"}
            size="sm"
            className={isRecording ? "bg-red-600 hover:bg-red-700" : "bg-gray-700 hover:bg-gray-600"}
          >
            <Circle className={`h-4 w-4 ${isRecording ? 'fill-current' : ''}`} />
          </Button>
          
          <Button
            onClick={isPlaying ? pauseAudio : playAudio}
            disabled={tracks.length === 0}
            size="sm"
            className="bg-gray-700 hover:bg-gray-600"
          >
            {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </Button>
          
          <Button
            onClick={stopAudio}
            disabled={!isPlaying && currentTime === 0}
            size="sm"
            className="bg-gray-700 hover:bg-gray-600"
          >
            <Square className="h-4 w-4" />
          </Button>

          <div className="w-px h-6 bg-gray-600 mx-2"></div>

          <input
            type="file"
            accept="audio/*"
            onChange={handleFileUpload}
            className="hidden"
            id="audio-upload"
          />
          <label htmlFor="audio-upload">
            <Button size="sm" className="bg-gray-700 hover:bg-gray-600" asChild>
              <span>
                <Upload className="h-4 w-4 mr-1" />
                Import
              </span>
            </Button>
          </label>

          <Button
            onClick={exportAudio}
            disabled={tracks.length === 0}
            size="sm"
            className="bg-gray-700 hover:bg-gray-600"
          >
            <Download className="h-4 w-4 mr-1" />
            Export
          </Button>

          <Button
            onClick={() => setShowEffects(!showEffects)}
            disabled={selectedTrack === null}
            size="sm"
            className="bg-gray-700 hover:bg-gray-600"
          >
            <Volume2 className="h-4 w-4 mr-1" />
            Effects
          </Button>

          <div className="w-px h-6 bg-gray-600 mx-2"></div>

          <span className="text-sm text-gray-400 font-mono">
            {currentTime.toFixed(2)}s
          </span>
        </div>
      </div>

      {/* Tools Panel */}
      <ToolsPanel 
        selectedTool={selectedTool} 
        onSelectTool={setSelectedTool}
        zoom={zoom}
        onZoomChange={setZoom}
      />

      {/* Main Editor Area */}
      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Time Ruler */}
          <TimeRuler zoom={zoom} currentTime={currentTime} />

          {/* Tracks Container */}
          <div className="flex-1 overflow-y-auto bg-[#1a1a1d]">
            {tracks.length === 0 ? (
              <div className="h-full flex items-center justify-center">
                <div className="text-center text-gray-500">
                  <Upload className="h-16 w-16 mx-auto mb-4 opacity-50" />
                  <p className="text-lg mb-2">No tracks yet</p>
                  <p className="text-sm">Import audio files or start recording</p>
                </div>
              </div>
            ) : (
              tracks.map((track) => (
                <WaveformTrack
                  key={track.id}
                  track={track}
                  isPlaying={isPlaying}
                  currentTime={currentTime}
                  zoom={zoom}
                  selectedTool={selectedTool}
                  isSelected={selectedTrack === track.id}
                  onSelect={() => setSelectedTrack(track.id)}
                  onUpdate={(updates) => updateTrack(track.id, updates)}
                  onDelete={() => deleteTrack(track.id)}
                />
              ))
            )}
          </div>

          <Button
            onClick={addNewTrack}
            variant="ghost"
            className="m-2 border border-dashed border-gray-600 hover:border-gray-400"
          >
            + Add Track
          </Button>
        </div>

        {/* Effects Panel */}
        {showEffects && selectedTrack && (
          <EffectsPanel
            track={tracks.find(t => t.id === selectedTrack)}
            onApplyEffect={(effect) => {
              const track = tracks.find(t => t.id === selectedTrack);
              if (track) {
                updateTrack(selectedTrack, { 
                  effects: [...track.effects, effect] 
                });
              }
            }}
            onClose={() => setShowEffects(false)}
            audioContext={audioContextRef.current}
          />
        </div>
      </div>

      {/* Status Bar */}
      <div className="bg-[#2a2a2e] border-t border-gray-700 px-4 py-2 text-xs text-gray-500">
        <div className="flex justify-between">
          <span>{tracks.length} track{tracks.length !== 1 ? 's' : ''}</span>
          <span>Sample Rate: 44100 Hz</span>
          <span>Zoom: {(zoom * 100).toFixed(0)}%</span>
        </div>
      </div>
    </div>
  );
};

export default AudioEditor;