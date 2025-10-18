import React, { useState } from 'react';
import { X, Sparkles, Volume2, Waves, Zap, TrendingUp, TrendingDown } from 'lucide-react';
import { Button } from './ui/button';
import { Slider } from './ui/slider';
import { Card } from './ui/card';
import { useToast } from '../hooks/use-toast';

const EffectsPanel = ({ track, onApplyEffect, onClose, audioContext }) => {
  const [reverbAmount, setReverbAmount] = useState(0.5);
  const [delayTime, setDelayTime] = useState(0.5);
  const [delayFeedback, setDelayFeedback] = useState(0.3);
  const { toast } = useToast();

  const applyReverb = async () => {
    if (!track.audioBuffer || !audioContext) return;

    try {
      const offlineCtx = new OfflineAudioContext(
        track.audioBuffer.numberOfChannels,
        track.audioBuffer.length,
        track.audioBuffer.sampleRate
      );

      const source = offlineCtx.createBufferSource();
      source.buffer = track.audioBuffer;

      const convolver = offlineCtx.createConvolver();
      const impulseLength = offlineCtx.sampleRate * 2;
      const impulse = offlineCtx.createBuffer(2, impulseLength, offlineCtx.sampleRate);
      
      for (let channel = 0; channel < impulse.numberOfChannels; channel++) {
        const channelData = impulse.getChannelData(channel);
        for (let i = 0; i < impulseLength; i++) {
          channelData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / impulseLength, 2) * reverbAmount;
        }
      }
      
      convolver.buffer = impulse;

      const dryGain = offlineCtx.createGain();
      const wetGain = offlineCtx.createGain();
      dryGain.gain.value = 1 - reverbAmount * 0.5;
      wetGain.gain.value = reverbAmount * 0.5;

      source.connect(dryGain);
      source.connect(convolver);
      convolver.connect(wetGain);
      dryGain.connect(offlineCtx.destination);
      wetGain.connect(offlineCtx.destination);

      source.start(0);

      const renderedBuffer = await offlineCtx.startRendering();
      onApplyEffect({ type: 'reverb', buffer: renderedBuffer });
      
      toast({
        title: "Reverb Applied",
        description: `Added reverb effect with ${Math.round(reverbAmount * 100)}% intensity`,
      });
    } catch (err) {
      console.error('Error applying reverb:', err);
      toast({
        title: "Error",
        description: "Failed to apply reverb effect",
        variant: "destructive"
      });
    }
  };

  const applyDelay = async () => {
    if (!track.audioBuffer || !audioContext) return;

    try {
      const offlineCtx = new OfflineAudioContext(
        track.audioBuffer.numberOfChannels,
        track.audioBuffer.length + offlineCtx.sampleRate * delayTime * 3,
        track.audioBuffer.sampleRate
      );

      const source = offlineCtx.createBufferSource();
      source.buffer = track.audioBuffer;

      const delay = offlineCtx.createDelay();
      delay.delayTime.value = delayTime;

      const feedback = offlineCtx.createGain();
      feedback.gain.value = delayFeedback;

      const wetGain = offlineCtx.createGain();
      wetGain.gain.value = 0.5;

      source.connect(offlineCtx.destination);
      source.connect(delay);
      delay.connect(feedback);
      delay.connect(wetGain);
      feedback.connect(delay);
      wetGain.connect(offlineCtx.destination);

      source.start(0);

      const renderedBuffer = await offlineCtx.startRendering();
      onApplyEffect({ type: 'delay', buffer: renderedBuffer });
      
      toast({
        title: "Delay Applied",
        description: `Added echo effect with ${delayTime.toFixed(2)}s delay`,
      });
    } catch (err) {
      console.error('Error applying delay:', err);
      toast({
        title: "Error",
        description: "Failed to apply delay effect",
        variant: "destructive"
      });
    }
  };

  const applyNormalize = async () => {
    if (!track.audioBuffer || !audioContext) return;

    try {
      const buffer = track.audioBuffer;
      let maxAmplitude = 0;

      for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
        const data = buffer.getChannelData(channel);
        for (let i = 0; i < data.length; i++) {
          maxAmplitude = Math.max(maxAmplitude, Math.abs(data[i]));
        }
      }

      const normalizedBuffer = audioContext.createBuffer(
        buffer.numberOfChannels,
        buffer.length,
        buffer.sampleRate
      );

      const scale = 0.95 / maxAmplitude;

      for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
        const inputData = buffer.getChannelData(channel);
        const outputData = normalizedBuffer.getChannelData(channel);
        for (let i = 0; i < inputData.length; i++) {
          outputData[i] = inputData[i] * scale;
        }
      }

      onApplyEffect({ type: 'normalize', buffer: normalizedBuffer });
      
      toast({
        title: "Normalize Applied",
        description: "Audio levels normalized to peak amplitude",
      });
    } catch (err) {
      console.error('Error normalizing:', err);
      toast({
        title: "Error",
        description: "Failed to normalize audio",
        variant: "destructive"
      });
    }
  };

  const applyFadeIn = async () => {
    if (!track.audioBuffer || !audioContext) return;

    try {
      const buffer = track.audioBuffer;
      const fadeDuration = Math.min(2, buffer.duration);
      const fadeSamples = fadeDuration * buffer.sampleRate;

      const fadedBuffer = audioContext.createBuffer(
        buffer.numberOfChannels,
        buffer.length,
        buffer.sampleRate
      );

      for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
        const inputData = buffer.getChannelData(channel);
        const outputData = fadedBuffer.getChannelData(channel);
        
        for (let i = 0; i < buffer.length; i++) {
          const fadeMultiplier = i < fadeSamples ? i / fadeSamples : 1;
          outputData[i] = inputData[i] * fadeMultiplier;
        }
      }

      onApplyEffect({ type: 'fadeIn', buffer: fadedBuffer });
      
      toast({
        title: "Fade In Applied",
        description: `Applied ${fadeDuration.toFixed(1)}s fade in effect`,
      });
    } catch (err) {
      console.error('Error applying fade in:', err);
    }
  };

  const applyFadeOut = async () => {
    if (!track.audioBuffer || !audioContext) return;

    try {
      const buffer = track.audioBuffer;
      const fadeDuration = Math.min(2, buffer.duration);
      const fadeSamples = fadeDuration * buffer.sampleRate;

      const fadedBuffer = audioContext.createBuffer(
        buffer.numberOfChannels,
        buffer.length,
        buffer.sampleRate
      );

      for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
        const inputData = buffer.getChannelData(channel);
        const outputData = fadedBuffer.getChannelData(channel);
        
        for (let i = 0; i < buffer.length; i++) {
          const fadeMultiplier = i > buffer.length - fadeSamples 
            ? (buffer.length - i) / fadeSamples 
            : 1;
          outputData[i] = inputData[i] * fadeMultiplier;
        }
      }

      onApplyEffect({ type: 'fadeOut', buffer: fadedBuffer });
      
      toast({
        title: "Fade Out Applied",
        description: `Applied ${fadeDuration.toFixed(1)}s fade out effect`,
      });
    } catch (err) {
      console.error('Error applying fade out:', err);
    }
  };

  return (
    <div className="w-80 bg-[#2a2a2e] border-l border-gray-700 overflow-y-auto">
      <div className="p-4 border-b border-gray-700 flex items-center justify-between">
        <h3 className="font-semibold text-gray-200">Effects</h3>
        <Button
          size="sm"
          variant="ghost"
          onClick={onClose}
          className="h-8 w-8 p-0"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="p-4 space-y-4">
        <Card className="p-4 bg-[#1a1a1d] border-gray-700">
          <div className="flex items-center mb-3">
            <Sparkles className="h-5 w-5 mr-2 text-purple-400" />
            <h4 className="font-medium text-gray-200">Reverb</h4>
          </div>
          <div className="space-y-2 mb-3">
            <div className="flex justify-between text-xs text-gray-400">
              <span>Room Size</span>
              <span>{Math.round(reverbAmount * 100)}%</span>
            </div>
            <Slider
              value={[reverbAmount]}
              min={0}
              max={1}
              step={0.01}
              onValueChange={(v) => setReverbAmount(v[0])}
            />
          </div>
          <Button onClick={applyReverb} size="sm" className="w-full bg-purple-600 hover:bg-purple-700">
            Apply Reverb
          </Button>
        </Card>

        <Card className="p-4 bg-[#1a1a1d] border-gray-700">
          <div className="flex items-center mb-3">
            <Waves className="h-5 w-5 mr-2 text-blue-400" />
            <h4 className="font-medium text-gray-200">Delay / Echo</h4>
          </div>
          <div className="space-y-3 mb-3">
            <div>
              <div className="flex justify-between text-xs text-gray-400 mb-1">
                <span>Delay Time</span>
                <span>{delayTime.toFixed(2)}s</span>
              </div>
              <Slider
                value={[delayTime]}
                min={0.1}
                max={2}
                step={0.01}
                onValueChange={(v) => setDelayTime(v[0])}
              />
            </div>
            <div>
              <div className="flex justify-between text-xs text-gray-400 mb-1">
                <span>Feedback</span>
                <span>{Math.round(delayFeedback * 100)}%</span>
              </div>
              <Slider
                value={[delayFeedback]}
                min={0}
                max={0.9}
                step={0.01}
                onValueChange={(v) => setDelayFeedback(v[0])}
              />
            </div>
          </div>
          <Button onClick={applyDelay} size="sm" className="w-full bg-blue-600 hover:bg-blue-700">
            Apply Delay
          </Button>
        </Card>

        <Card className="p-4 bg-[#1a1a1d] border-gray-700">
          <div className="flex items-center mb-3">
            <Volume2 className="h-5 w-5 mr-2 text-green-400" />
            <h4 className="font-medium text-gray-200">Normalize</h4>
          </div>
          <p className="text-xs text-gray-400 mb-3">
            Amplify audio to maximum level without clipping
          </p>
          <Button onClick={applyNormalize} size="sm" className="w-full bg-green-600 hover:bg-green-700">
            Apply Normalize
          </Button>
        </Card>

        <Card className="p-4 bg-[#1a1a1d] border-gray-700">
          <div className="flex items-center mb-3">
            <TrendingUp className="h-5 w-5 mr-2 text-orange-400" />
            <h4 className="font-medium text-gray-200">Fade In</h4>
          </div>
          <p className="text-xs text-gray-400 mb-3">
            Gradually increase volume from silence
          </p>
          <Button onClick={applyFadeIn} size="sm" className="w-full bg-orange-600 hover:bg-orange-700">
            Apply Fade In
          </Button>
        </Card>

        <Card className="p-4 bg-[#1a1a1d] border-gray-700">
          <div className="flex items-center mb-3">
            <TrendingDown className="h-5 w-5 mr-2 text-red-400" />
            <h4 className="font-medium text-gray-200">Fade Out</h4>
          </div>
          <p className="text-xs text-gray-400 mb-3">
            Gradually decrease volume to silence
          </p>
          <Button onClick={applyFadeOut} size="sm" className="w-full bg-red-600 hover:bg-red-700">
            Apply Fade Out
          </Button>
        </Card>
      </div>
    </div>
  );
};

export default EffectsPanel;