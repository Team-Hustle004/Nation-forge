
import React, { useState, useRef } from 'react';
import { generateSpeech } from '../services/geminiService';
import { GoogleGenAI, Modality } from '@google/genai';

interface SpeechEngineProps {
  onClose: () => void;
}

const SpeechEngine: React.FC<SpeechEngineProps> = ({ onClose }) => {
  const [bullets, setBullets] = useState("");
  const [tone, setTone] = useState("Inspirational");
  const [speechText, setSpeechText] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [hasEarnedPC, setHasEarnedPC] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      const text = await generateSpeech(bullets, tone);
      setSpeechText(text);
      setHasEarnedPC(false);
    } catch (e) {
      console.error(e);
    } finally {
      setIsGenerating(false);
    }
  };

  const decodeBase64 = (base64: string) => {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
  };

  const handleSpeak = async () => {
    if (!speechText || isSpeaking) return;
    setIsSpeaking(true);
    
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      let voiceName = 'Kore'; 
      if (tone === 'Aggressive') voiceName = 'Fenrir';
      if (tone === 'Somber') voiceName = 'Puck';
      if (tone === 'Reassuring') voiceName = 'Zephyr';
      if (tone === 'Urgent') voiceName = 'Charon';

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ 
          parts: [{ 
            text: `Deliver this presidential address with a powerful ${tone.toLowerCase()} tone: ${speechText}` 
          }] 
        }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      
      if (base64Audio) {
        if (!audioContextRef.current) {
          audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        }
        const ctx = audioContextRef.current;
        const audioData = decodeBase64(base64Audio);
        const dataInt16 = new Int16Array(audioData.buffer);
        const frameCount = dataInt16.length;
        const audioBuffer = ctx.createBuffer(1, frameCount, 24000);
        const channelData = audioBuffer.getChannelData(0);

        for (let i = 0; i < frameCount; i++) {
          channelData[i] = dataInt16[i] / 32768.0;
        }

        const source = ctx.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(ctx.destination);
        
        source.onended = () => {
          setIsSpeaking(false);
          if (!hasEarnedPC) {
            (window as any).grantPoliticalCapital?.(25);
            setHasEarnedPC(true);
          }
        };

        source.start(0);
      } else {
        setIsSpeaking(false);
      }
    } catch (e) {
      console.error("Neural Voice failed:", e);
      setIsSpeaking(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/95 backdrop-blur-xl animate-in fade-in duration-500">
      <div className="glass-panel w-full max-w-5xl rounded-3xl p-8 flex flex-col h-[85vh] relative border-blue-500/40 shadow-[0_0_100px_rgba(59,130,246,0.15)]">
        <button onClick={onClose} className="absolute top-6 right-6 text-slate-500 hover:text-white transition-all p-3 bg-white/5 rounded-full border border-white/5">
          <i className="fas fa-times text-xl"></i>
        </button>

        <header className="mb-8">
          <h2 className="text-2xl font-orbitron flex items-center gap-4 text-white">
            <i className="fas fa-wave-square text-blue-500 animate-pulse"></i> 
            NEURAL VOICE BROADCAST
            <span className="text-[10px] bg-blue-600/20 text-blue-400 px-3 py-1 rounded-full border border-blue-500/20 uppercase tracking-[0.3em] font-bold">Uplink Active</span>
          </h2>
        </header>

        <div className="flex gap-8 flex-1 overflow-hidden">
          <div className="w-80 space-y-6 flex flex-col">
            <div className="flex-1 flex flex-col">
              <label className="text-[10px] font-orbitron text-slate-500 mb-2 uppercase tracking-widest">Address Directives</label>
              <textarea 
                value={bullets}
                onChange={(e) => setBullets(e.target.value)}
                placeholder="Directives for the AI Vocoder..."
                className="flex-1 w-full bg-black/40 border border-white/5 rounded-2xl p-4 text-sm text-slate-300 focus:border-blue-500 focus:outline-none transition-all resize-none font-mono"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              {['Inspirational', 'Aggressive', 'Somber', 'Urgent', 'Reassuring'].map(t => (
                <button 
                  key={t}
                  onClick={() => setTone(t)}
                  className={`px-3 py-2 rounded-xl text-[10px] font-orbitron transition-all border ${tone === t ? 'bg-blue-600 border-blue-400 text-white' : 'bg-white/5 border-white/5 text-slate-400 hover:bg-white/10'}`}
                >
                  {t.toUpperCase()}
                </button>
              ))}
            </div>

            <button 
              onClick={handleGenerate}
              disabled={isGenerating || !bullets.trim()}
              className="w-full py-4 bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-600 hover:to-blue-500 disabled:opacity-30 text-white rounded-2xl font-orbitron text-xs tracking-[0.2em] font-bold shadow-2xl transition-all"
            >
              {isGenerating ? <i className="fas fa-dna fa-spin mr-2"></i> : 'DRAFT SPEECH'}
            </button>
          </div>

          <div className="flex-1 flex flex-col glass-panel rounded-3xl border-white/5 bg-black/50 overflow-hidden relative shadow-inner">
             <div className="p-4 border-b border-white/5 flex justify-between items-center bg-white/5">
                <span className="text-[9px] font-orbitron text-blue-500 tracking-[0.3em] uppercase">Teleprompter v2.0</span>
                {speechText && (
                  <button 
                    onClick={handleSpeak}
                    disabled={isSpeaking}
                    className={`flex items-center gap-3 text-[10px] px-6 py-2 rounded-full font-orbitron tracking-widest transition-all ${
                      isSpeaking 
                      ? 'bg-red-600 text-white animate-pulse shadow-[0_0_20px_rgba(220,38,38,0.5)]' 
                      : 'bg-green-600 hover:bg-green-500 text-white'
                    }`}
                  >
                    <i className={`fas ${isSpeaking ? 'fa-microphone-lines' : 'fa-satellite-dish'}`}></i>
                    {isSpeaking ? 'BROADCASTING' : 'INITIALIZE VOCODER'}
                  </button>
                )}
             </div>
             <div className="flex-1 p-10 overflow-y-auto">
                {speechText ? (
                  <div className="font-serif text-3xl leading-relaxed text-slate-200 italic">
                    {speechText}
                  </div>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-slate-700 space-y-4">
                    <i className="fas fa-keyboard text-3xl opacity-20"></i>
                    <p className="text-[10px] font-orbitron tracking-[0.5em] uppercase opacity-40">Awaiting Directive Input</p>
                  </div>
                )}
             </div>
             {hasEarnedPC && (
               <div className="absolute top-20 right-10 animate-bounce bg-amber-500 text-black font-bold px-4 py-2 rounded-full text-[10px] font-orbitron shadow-xl z-20">
                 +25 POLITICAL CAPITAL EARNED
               </div>
             )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SpeechEngine;
