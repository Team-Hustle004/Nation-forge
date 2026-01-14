
import React, { useState, useEffect } from 'react';
import { GameState, NationalEvent, TimelineEntry } from '../types';
import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, Radar as RadarArea } from 'recharts';
import { generateMediaSnippets, MediaSnippet, generateNationalEvent } from '../services/geminiService';

interface DashboardProps {
  state: GameState;
  events: NationalEvent[];
  timeline: TimelineEntry[];
  onDecision: (event: NationalEvent, optionIdx: number) => void;
  onOpenSpeech: () => void;
  onOpenMilitary: () => void;
  onUpdateState: (update: Partial<GameState>) => void;
}

const STORAGE_KEY = 'nation_forge_allocations';

interface Region {
  id: string;
  name: string;
  path: string;
  population: string;
  priority: string;
  labelPos: { x: number; y: number };
}

const REGIONS: Region[] = [
  { id: 'NR', name: 'NORDIC PLATEAU', path: 'M15,10 L50,8 L85,12 L90,30 L60,35 L40,32 L12,25 Z', population: '12.4M', priority: 'High', labelPos: { x: 45, y: 18 } },
  { id: 'CW', name: 'COASTAL WEST', path: 'M12,25 L40,32 L35,55 L10,65 L5,45 Z', population: '24.1M', priority: 'Medium', labelPos: { x: 18, y: 40 } },
  { id: 'CD', name: 'CENTRAL DISTRICT', path: 'M40,32 L60,35 L75,55 L55,75 L35,55 Z', population: '45.0M', priority: 'Critical', labelPos: { x: 55, y: 55 } },
  { id: 'IE', name: 'INDUSTRIAL EAST', path: 'M85,12 L98,15 L95,45 L75,55 L60,35 Z', population: '18.9M', priority: 'High', labelPos: { x: 82, y: 35 } },
  { id: 'BW', name: 'BADLANDS WASTE', path: 'M10,65 L35,55 L55,75 L45,95 L8,90 Z', population: '2.1M', priority: 'Low', labelPos: { x: 25, y: 80 } },
  { id: 'SD', name: 'SOUTHERN DELTA', path: 'M55,75 L75,55 L95,45 L92,85 L70,95 L45,95 Z', population: '31.5M', priority: 'Medium', labelPos: { x: 70, y: 80 } }
];

const Dashboard: React.FC<DashboardProps> = ({ state, events, timeline, onDecision, onOpenSpeech, onOpenMilitary, onUpdateState }) => {
  const [filter, setFilter] = useState<string>('All');
  const [media, setMedia] = useState<MediaSnippet[]>([]);
  const [isGeneratingEvent, setIsGeneratingEvent] = useState(false);
  const [hoveredRegion, setHoveredRegion] = useState<Region | null>(null);

  const isCritical = state.stability < 35 || state.approval < 25;
  const SUMMIT_COST = 10;

  useEffect(() => {
    const fetchMedia = async () => {
      const snippets = await generateMediaSnippets(state);
      if (snippets.length > 0) setMedia(snippets);
    };
    fetchMedia();
    const interval = setInterval(fetchMedia, 30000);
    return () => clearInterval(interval);
  }, [state.days]);

  const manualTriggerEvent = async () => {
    if (isGeneratingEvent || state.politicalCapital < SUMMIT_COST) return;
    
    setIsGeneratingEvent(true);
    try {
      const newEvent = await generateNationalEvent(state);
      if (newEvent) {
        onUpdateState({ politicalCapital: state.politicalCapital - SUMMIT_COST });
        (window as any).dispatchNewEvent?.(newEvent);
      }
    } catch (e) {
      console.error("Manual event trigger failed", e);
    } finally {
      setIsGeneratingEvent(false);
    }
  };

  const radarData = [
    { subject: 'Econ', A: state.economy },
    { subject: 'Mil', A: state.military },
    { subject: 'Appr', A: state.approval },
    { subject: 'Trust', A: state.trust },
    { subject: 'Stab', A: state.stability },
  ];

  const getCategoryTheme = (category: string) => {
    switch (category) {
      case 'Military': return { icon: 'fa-shield-halved', color: 'text-red-400', border: 'border-red-500', bg: 'bg-red-500/10' };
      case 'Economy': return { icon: 'fa-chart-line', color: 'text-green-400', border: 'border-green-500', bg: 'bg-green-500/10' };
      case 'Domestic': return { icon: 'fa-users', color: 'text-blue-400', border: 'border-blue-500', bg: 'bg-blue-500/10' };
      case 'International': return { icon: 'fa-globe', color: 'text-purple-400', border: 'border-purple-500', bg: 'bg-purple-500/10' };
      default: return { icon: 'fa-info', color: 'text-slate-400', border: 'border-slate-500', bg: 'bg-slate-500/10' };
    }
  };

  return (
    <div className={`h-screen w-full flex flex-col p-4 gap-4 overflow-hidden relative transition-colors duration-1000 ${isCritical ? 'bg-red-950/20' : 'bg-[#020617]'}`}>
      <div className="scanline"></div>
      
      <header className="flex justify-between items-center glass-panel p-4 rounded-xl border-blue-500/30 z-20">
        <div className="flex items-center gap-4">
          <div className={`w-12 h-12 rounded flex items-center justify-center text-2xl shadow-lg transition-colors ${isCritical ? 'bg-red-600 animate-pulse' : 'bg-blue-600'}`}>
            <i className="fas fa-landmark text-white"></i>
          </div>
          <div>
            <h1 className="font-orbitron text-xl font-bold tracking-wider uppercase">Nation Forge <span className={isCritical ? 'text-red-500 animate-pulse' : 'text-blue-500'}>{isCritical ? 'CRITICAL' : 'v7.5'}</span></h1>
            <p className="text-[10px] text-slate-400 font-mono uppercase tracking-[0.2em]">Neural Governance Engine Active</p>
          </div>
        </div>
        
        <div className="flex gap-6">
          <div className="flex flex-col items-end justify-center px-4 border-r border-white/10">
            <p className="text-[8px] text-amber-500 font-orbitron uppercase tracking-widest">Political Capital</p>
            <div className="flex items-center gap-2">
              <i className="fas fa-crown text-amber-500 text-xs"></i>
              <span className="text-xl font-bold font-orbitron text-amber-400">{state.politicalCapital}</span>
            </div>
          </div>
          <div className="text-right flex flex-col justify-center">
            <p className="text-[10px] text-slate-500 uppercase font-bold tracking-widest">Day {state.days}</p>
            <p className="text-blue-400 font-mono text-lg font-bold">${(state.budget / 1e9).toFixed(2)}B</p>
          </div>
        </div>
      </header>

      <div className="flex-1 flex gap-4 overflow-hidden z-10">
        <aside className="w-1/4 flex flex-col gap-4">
          <div className="glass-panel rounded-xl p-4 flex-1 flex flex-col">
            <h3 className="text-[10px] font-orbitron mb-4 text-blue-400 uppercase tracking-widest flex items-center gap-2">
              <i className="fas fa-satellite-dish"></i> Media Intelligence
            </h3>
            <div className="flex-1 overflow-y-auto space-y-4 pr-2 scrollbar-thin">
              {media.map((item, i) => (
                <div key={i} className="p-3 bg-white/5 border border-white/5 rounded-lg animate-in fade-in slide-in-from-left duration-500">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-[8px] font-bold text-blue-500 uppercase tracking-widest">{item.source}</span>
                    <i className={`fas fa-circle text-[6px] ${item.sentiment === 'Positive' ? 'text-green-500' : item.sentiment === 'Negative' ? 'text-red-500' : 'text-slate-500'}`}></i>
                  </div>
                  <p className="text-[11px] leading-relaxed font-inter text-slate-300 italic">"{item.headline}"</p>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-panel rounded-xl p-4 h-48">
            <h3 className="text-[10px] font-orbitron mb-2 text-green-400 uppercase tracking-widest">Stability Profile</h3>
            <ResponsiveContainer width="100%" height="80%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="#1e293b" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: '#64748b', fontSize: 8 }} />
                <RadarArea dataKey="A" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.5} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </aside>

        <main className="flex-1 flex flex-col gap-4 overflow-hidden">
          <div className="flex-1 glass-panel rounded-xl overflow-hidden flex flex-col relative border-blue-500/10">
            <div className="p-4 border-b border-white/5 bg-white/5 flex justify-between items-center">
              <div className="flex items-center gap-4">
                <h2 className="text-sm font-orbitron flex items-center gap-2 text-white">
                  <i className="fas fa-bolt text-yellow-500"></i> CRISIS STREAM
                </h2>
                <button 
                  onClick={manualTriggerEvent}
                  disabled={isGeneratingEvent || state.politicalCapital < SUMMIT_COST}
                  className={`px-3 py-1 border rounded text-[9px] font-orbitron tracking-widest transition-all flex items-center gap-2 ${
                    state.politicalCapital < SUMMIT_COST 
                    ? 'bg-slate-800/50 border-white/10 text-slate-500 grayscale cursor-not-allowed' 
                    : 'bg-amber-600/20 hover:bg-amber-600/40 border-amber-500/30 text-amber-400'
                  }`}
                >
                  {isGeneratingEvent ? (
                    <i className="fas fa-circle-notch animate-spin"></i>
                  ) : (
                    <i className="fas fa-crown"></i>
                  )}
                  {isGeneratingEvent ? "CONVENING..." : `EMERGENCY SUMMIT [${SUMMIT_COST} PC]`}
                </button>
              </div>
              <div className="flex gap-1">
                {['All', 'Military', 'Economy', 'Domestic'].map(cat => (
                  <button key={cat} onClick={() => setFilter(cat)} className={`px-2 py-0.5 rounded text-[8px] font-orbitron ${filter === cat ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-500'}`}>
                    {cat.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-6">
              {events.filter(e => filter === 'All' || e.category === filter).map((event, idx) => {
                const theme = getCategoryTheme(event.category);
                return (
                  <div key={event.id} className={`p-5 rounded-lg border-l-4 ${theme.border} ${theme.bg} space-y-4 animate-in fade-in slide-in-from-right duration-500`} style={{ animationDelay: `${idx * 100}ms` }}>
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <i className={`fas ${theme.icon} ${theme.color} text-xs`}></i>
                        <h3 className="text-sm font-bold font-orbitron text-white">{event.title}</h3>
                      </div>
                      <span className={`text-[8px] font-bold px-2 py-1 rounded uppercase ${theme.color} bg-black/40`}>{event.category}</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">{event.description}</p>
                    <div className="flex gap-2">
                      {event.options.map((opt, oIdx) => (
                        <button key={oIdx} onClick={() => onDecision(event, oIdx)} className="flex-1 text-left p-3 glass-panel hover:bg-blue-600/20 rounded-xl transition-all border-white/5 group relative overflow-hidden">
                          <p className="text-[10px] font-bold text-blue-400 group-hover:text-white uppercase tracking-widest">{opt.label}</p>
                          <p className="text-[8px] text-slate-500 mt-1">{opt.consequence}</p>
                          <div className="absolute top-1 right-2 text-[7px] font-bold text-green-500 opacity-50">+5 PC</div>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
              {events.length === 0 && (
                <div className="h-full flex flex-col items-center justify-center space-y-4">
                  <div className="text-slate-700 font-orbitron text-[10px] tracking-[0.5em] animate-pulse">Monitoring Global Networks...</div>
                </div>
              )}
            </div>
          </div>
        </main>

        <aside className="w-1/4 flex flex-col gap-4">
          <div className="h-64 glass-panel rounded-xl relative overflow-hidden bg-slate-950 p-2">
             <svg viewBox="0 0 100 100" className="w-full h-full opacity-60">
                {REGIONS.map(region => (
                  <path 
                    key={region.id}
                    d={region.path} 
                    fill={hoveredRegion?.id === region.id ? 'rgba(59, 130, 246, 0.4)' : 'rgba(30, 41, 59, 0.5)'} 
                    stroke="#3b82f6" strokeWidth="0.5"
                    onMouseEnter={() => setHoveredRegion(region)}
                    onMouseLeave={() => setHoveredRegion(null)}
                    className="cursor-crosshair transition-all"
                  />
                ))}
             </svg>
             <div className="absolute top-2 left-2 text-[8px] font-orbitron text-blue-500/50 uppercase tracking-widest">Topographic Grid</div>
          </div>

          <div className="flex-1 glass-panel rounded-xl p-4 flex flex-col overflow-hidden">
             <h3 className="text-[10px] font-orbitron text-slate-500 mb-4 uppercase tracking-widest">Timeline</h3>
             <div className="flex-1 overflow-y-auto space-y-3 scrollbar-none">
                {timeline.slice().reverse().map((entry, i) => (
                  <div key={i} className="border-l border-slate-800 pl-3 py-1">
                    <p className="text-[8px] text-slate-600 font-mono">DAY {entry.day}</p>
                    <p className="text-[10px] font-bold text-slate-400 leading-tight">{entry.event}</p>
                  </div>
                ))}
             </div>
          </div>
          
          <button onClick={onOpenSpeech} className="p-4 glass-panel rounded-xl bg-amber-600/10 border-amber-500/20 hover:bg-amber-600/20 transition-all flex items-center justify-center gap-3 active:scale-95 group">
             <i className="fas fa-microphone text-amber-500 group-hover:scale-110 transition-transform animate-pulse"></i>
             <div className="text-left">
                <span className="block font-orbitron text-[10px] tracking-widest font-bold uppercase text-amber-400">Public Address</span>
                <span className="block text-[7px] text-amber-600 font-bold uppercase tracking-tighter">Gain +25 Political Capital</span>
             </div>
          </button>
        </aside>
      </div>
      
      <footer className="h-8 glass-panel rounded-lg border-blue-500/20 flex items-center overflow-hidden z-20">
        <div className="bg-blue-600 h-full px-4 flex items-center font-orbitron text-[10px] font-bold text-white tracking-widest whitespace-nowrap">LIVE FEED</div>
        <div className="flex-1 overflow-hidden relative">
          <div className="absolute flex whitespace-nowrap animate-marquee items-center h-full space-x-12">
            {media.map((m, i) => (
              <span key={i} className="text-[10px] text-slate-300 font-mono flex items-center gap-2">
                <span className="text-blue-500">[{m.source}]</span> {m.headline.toUpperCase()}
              </span>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Dashboard;
