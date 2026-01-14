
import React, { useEffect, useState, useRef } from 'react';
import { GoogleGenAI } from "@google/genai";
import { generateCinematicPrompt } from '../services/geminiService';

interface CinematicIntroProps {
  onComplete: () => void;
}

const CinematicIntro: React.FC<CinematicIntroProps> = ({ onComplete }) => {
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("Initializing Intelligence Feed...");
  const hasStarted = useRef(false);

  useEffect(() => {
    if (hasStarted.current) return;
    hasStarted.current = true;

    const startCinematic = async () => {
      try {
        if (!process.env.API_KEY) {
          console.warn("No API key available. Skipping cinematic.");
          onComplete();
          return;
        }

        setStatus("Analyzing National Threat Level...");
        const prompt = await generateCinematicPrompt();
        
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        
        setStatus("Uplinking to Veo AI Core...");
        
        let operation;
        try {
          operation = await ai.models.generateVideos({
            model: 'veo-3.1-fast-generate-preview',
            prompt: prompt + " Intense cinematic news footage, hyper-realistic.",
            config: {
              numberOfVideos: 1,
              resolution: '720p',
              aspectRatio: '16:9'
            }
          });
        } catch (apiErr) {
          console.warn("Video generation failed or not permitted:", apiErr);
          onComplete(); // Skip directly to game on any API error
          return;
        }

        let attempts = 0;
        while (!operation.done && attempts < 20) { 
          attempts++;
          await new Promise(resolve => setTimeout(resolve, 5000));
          setStatus(`Processing Intelligence Data... (${attempts}/20)`);
          const aiPoll = new GoogleGenAI({ apiKey: process.env.API_KEY });
          operation = await aiPoll.operations.getVideosOperation({ operation });
        }

        if (operation.done && operation.response?.generatedVideos?.[0]?.video?.uri) {
          const downloadLink = operation.response.generatedVideos[0].video.uri;
          const videoRes = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
          const blob = await videoRes.blob();
          setVideoUrl(URL.createObjectURL(blob));
          setLoading(false);
        } else {
          onComplete();
        }
      } catch (error) {
        console.error("Cinematic logic failed:", error);
        onComplete();
      }
    };

    startCinematic();
  }, [onComplete]);

  return (
    <div className="fixed inset-0 bg-slate-950 flex flex-col items-center justify-center z-50 overflow-hidden">
      <div className="absolute inset-0 opacity-10 pointer-events-none" 
           style={{backgroundImage: 'radial-gradient(#3b82f6 1px, transparent 1px)', backgroundSize: '30px 30px'}}></div>
      
      {loading ? (
        <div className="text-center px-6 z-10 flex flex-col items-center animate-in fade-in duration-1000">
          <div className="relative w-24 h-24 mb-12">
            <div className="absolute inset-0 border-2 border-blue-500/10 rounded-full"></div>
            <div className="absolute inset-0 border-t-2 border-blue-500 rounded-full animate-spin"></div>
            <div className="absolute inset-0 flex items-center justify-center">
              <i className="fas fa-landmark text-xl text-blue-500"></i>
            </div>
          </div>
          
          <h1 className="text-4xl font-orbitron mb-2 tracking-[0.5em] text-white">NATION FORGE</h1>
          <p className="text-blue-500/60 font-mono text-[10px] uppercase tracking-[0.2em] mb-12">{status}</p>
          
          <button 
            onClick={onComplete}
            className="px-8 py-3 bg-white/5 border border-white/10 hover:bg-white hover:text-black transition-all rounded text-[10px] font-orbitron tracking-widest text-slate-400"
          >
            SKIP BRIEFING
          </button>
        </div>
      ) : (
        <div className="relative w-full h-full">
          <video 
            src={videoUrl!} 
            autoPlay 
            className="w-full h-full object-cover"
            onEnded={onComplete}
          />
          <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center">
            <h2 className="text-4xl font-orbitron font-bold text-white tracking-widest animate-pulse">
              BRIEFING IN PROGRESS
            </h2>
          </div>
          <button 
            onClick={onComplete}
            className="absolute bottom-12 right-12 glass-panel px-8 py-4 rounded hover:bg-white text-white hover:text-black transition-all font-orbitron text-[10px] uppercase tracking-widest border border-white/10"
          >
            PROCEED TO COMMAND <i className="fas fa-arrow-right ml-2"></i>
          </button>
        </div>
      )}
    </div>
  );
};

export default CinematicIntro;
