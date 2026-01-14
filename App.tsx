
import React, { useState, useEffect, useCallback } from 'react';
import { GameState, NationalEvent, TimelineEntry, GameStage } from './types';
import Dashboard from './components/Dashboard';
import SpeechEngine from './components/SpeechEngine';
import CinematicIntro from './components/CinematicIntro';
import { generateNationalEvent } from './services/geminiService';

const INITIAL_STATE: GameState = {
  economy: 65,
  military: 80,
  approval: 52,
  trust: 70,
  media: "Cautiously optimistic but wary of inflation.",
  days: 1,
  budget: 12000000000,
  stability: 75,
  politicalCapital: 20
};

const App: React.FC = () => {
  const [stage, setStage] = useState<GameStage>(GameStage.CINEMATIC);
  const [state, setState] = useState<GameState>(INITIAL_STATE);
  const [events, setEvents] = useState<NationalEvent[]>([]);
  const [timeline, setTimeline] = useState<TimelineEntry[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [appReady, setAppReady] = useState(false);

  useEffect(() => {
    (window as any).dispatchNewEvent = (event: NationalEvent) => {
      setEvents(prev => {
        if (prev.find(e => e.id === event.id)) return prev;
        return [...prev, event];
      });
    };
    
    // Global listener for earning PC from speeches
    (window as any).grantPoliticalCapital = (amount: number) => {
      setState(prev => ({ ...prev, politicalCapital: prev.politicalCapital + amount }));
    };

    return () => { 
      delete (window as any).dispatchNewEvent; 
      delete (window as any).grantPoliticalCapital;
    };
  }, []);

  useEffect(() => {
    const checkKey = async () => {
      try {
        if (window.aistudio && typeof window.aistudio.hasSelectedApiKey === 'function') {
          const hasKey = await window.aistudio.hasSelectedApiKey();
          if (!hasKey) {
            window.aistudio.openSelectKey().catch(() => {});
          }
        }
      } catch (e) {
        console.warn("AI Studio key check skipped.");
      } finally {
        setAppReady(true);
      }
    };
    
    checkKey();
    const timer = setTimeout(() => setAppReady(true), 1500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!appReady || stage !== GameStage.DASHBOARD) return;

    const fetchEvent = async () => {
      if (isProcessing) return;
      setIsProcessing(true);
      try {
        const newEvent = await generateNationalEvent(state);
        if (newEvent) {
          setEvents(prev => {
            if (prev.find(e => e.id === newEvent.id)) return prev;
            return [...prev, newEvent];
          });
        }
      } catch (e) {
        console.error("Failed to generate event", e);
      } finally {
        setIsProcessing(false);
      }
    };

    if (events.length === 0) fetchEvent();
    const interval = setInterval(fetchEvent, 40000);
    return () => clearInterval(interval);
  }, [stage, state, events.length, isProcessing, appReady]);

  useEffect(() => {
    if (!appReady || stage !== GameStage.DASHBOARD) return;
    const interval = setInterval(() => {
      setState(prev => ({ 
        ...prev, 
        days: prev.days + 1,
        budget: prev.budget + 25000000 
      }));
    }, 12000);
    return () => clearInterval(interval);
  }, [stage, appReady]);

  const handleDecision = useCallback((event: NationalEvent, optionIdx: number) => {
    const option = event.options[optionIdx];
    const effects = option.effects || {};
    const pcCost = option.pcCost || 0;

    if (state.politicalCapital < pcCost) return;

    setState(prev => ({
      ...prev,
      economy: Math.max(0, Math.min(100, (prev.economy + (effects.economy || 0)))),
      military: Math.max(0, Math.min(100, (prev.military + (effects.military || 0)))),
      approval: Math.max(0, Math.min(100, (prev.approval + (effects.approval || 0)))),
      trust: Math.max(0, Math.min(100, (prev.trust + (effects.trust || 0)))),
      stability: Math.max(0, Math.min(100, (prev.stability + (effects.stability || 0)))),
      politicalCapital: prev.politicalCapital - pcCost + 5, // Earn 5 for management
      budget: prev.budget + (effects.economy ? effects.economy * 100000000 : 0)
    }));

    setTimeline(prev => [...prev, {
      day: state.days,
      event: event.title,
      decision: option.label
    }]);

    setEvents(prev => prev.filter(e => e.id !== event.id));

    if (state.stability < 10 || state.approval < 5) setStage(GameStage.ENDGAME);
  }, [state.days, state.stability, state.approval, state.politicalCapital]);

  const updateStateManually = (update: Partial<GameState>) => {
    setState(prev => ({ ...prev, ...update }));
  };

  if (!appReady) {
    return (
      <div className="h-screen w-full bg-[#020617] flex flex-col items-center justify-center space-y-6">
        <div className="w-16 h-16 border-2 border-blue-500/20 border-t-blue-500 rounded-full animate-spin"></div>
        <div className="text-center">
          <p className="font-orbitron text-white text-xs tracking-[0.4em] uppercase opacity-50">Synchronizing Local Data...</p>
        </div>
      </div>
    );
  }

  const renderStage = () => {
    switch (stage) {
      case GameStage.CINEMATIC:
        return <CinematicIntro onComplete={() => setStage(GameStage.DASHBOARD)} />;
      case GameStage.DASHBOARD:
        return (
          <Dashboard 
            state={state} 
            events={events} 
            timeline={timeline}
            onDecision={handleDecision}
            onOpenSpeech={() => setStage(GameStage.SPEECH)}
            onOpenMilitary={() => setStage(GameStage.DASHBOARD)}
            onUpdateState={updateStateManually}
          />
        );
      case GameStage.SPEECH:
        return <SpeechEngine onClose={() => setStage(GameStage.DASHBOARD)} />;
      case GameStage.ENDGAME:
        return (
          <div className="h-screen flex items-center justify-center bg-black text-center p-12 space-y-8 animate-in fade-in duration-1000">
             <div className="max-w-2xl space-y-6">
                <h1 className="text-7xl font-orbitron text-red-600 glitch-text tracking-tighter uppercase">Term Terminated</h1>
                <p className="text-xl text-slate-500 font-mono italic">The state has ceased to function under your leadership.</p>
                <button 
                  onClick={() => window.location.reload()}
                  className="px-12 py-4 bg-white text-black font-orbitron tracking-[0.3em] font-bold hover:bg-red-600 hover:text-white transition-all rounded-full"
                >
                  REBOOT CORE
                </button>
             </div>
          </div>
        );
      default:
        return <Dashboard state={state} events={events} timeline={timeline} onDecision={handleDecision} onOpenSpeech={() => setStage(GameStage.SPEECH)} onOpenMilitary={() => {}} onUpdateState={updateStateManually} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 overflow-hidden font-inter">
      {renderStage()}
    </div>
  );
};

export default App;
