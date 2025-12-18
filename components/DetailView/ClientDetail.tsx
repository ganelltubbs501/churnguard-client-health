import React from 'react';
import { Client, ClientEvent, Intervention } from '../../types';
import { MetricsSection } from './MetricsSection';
import { RiskBreakdownChart } from './RiskBreakdown';
import { InterventionPanel } from './InterventionPanel';
import { ExplainabilityPanel } from './ExplainabilityPanel';
import { SignalLog } from './SignalLog';
import { Plus, Wifi, WifiOff } from 'lucide-react';

interface Props {
  client: Client;
  events: ClientEvent[];
  interventions: Intervention[];
  isLive: boolean;
  onToggleLive: () => void;
  onSimulate: (type: string) => void;
  onSaveIntervention: (msg: string, playbook: string) => void;
  onOutcome: (id: string, outcome: 'positive' | 'negative') => void;
}

export function ClientDetail({ 
  client, 
  events, 
  interventions, 
  isLive, 
  onToggleLive, 
  onSimulate,
  onSaveIntervention,
  onOutcome
}: Props) {
  return (
    <div className="h-full flex flex-col">
       <header className="bg-white border-b border-slate-200 px-8 py-5 flex items-center justify-between sticky top-0 z-10">
            <div>
                <h2 className="text-2xl font-bold text-slate-800">{client.name}</h2>
                <div className="flex items-center gap-3 mt-1 text-sm text-slate-500">
                    <span>{client.company}</span>
                    <span>•</span>
                    <span>{client.segment}</span>
                </div>
            </div>
            <div className="flex items-center gap-4">
                <button
                  onClick={onToggleLive}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-2 transition-all ${
                    isLive 
                      ? 'bg-red-50 text-red-600 border border-red-200 animate-pulse' 
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border border-transparent'
                  }`}
                >
                  {isLive ? <Wifi size={14} /> : <WifiOff size={14} />}
                  {isLive ? 'Live Updates ON' : 'Live Updates OFF'}
                </button>

                <div className="h-6 w-px bg-slate-200 mx-2" />

                <button 
                  onClick={() => onSimulate('ticket_sentiment_negative')}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md text-sm font-medium transition flex items-center gap-2"
                >
                    <Plus size={16}/> Bad Ticket
                </button>
                <button 
                  onClick={() => onSimulate('meeting_missed')}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md text-sm font-medium transition flex items-center gap-2"
                >
                   <Plus size={16}/> Missed Mtg
                </button>
            </div>
        </header>

        <div className="p-8 space-y-6 overflow-y-auto flex-1">
             {/* Top Row: Metrics, Explainability, Risk Chart */}
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 h-[22rem]">
                  <MetricsSection client={client} />
                  <ExplainabilityPanel client={client} />
                  <RiskBreakdownChart breakdown={client.riskBreakdown} />
             </div>
             
             {/* Bottom Row: Interventions & Signals */}
             <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-[28rem]">
                  <InterventionPanel 
                    client={client} 
                    interventions={interventions} 
                    onSave={onSaveIntervention}
                    onOutcome={onOutcome}
                  />
                  <SignalLog events={events} />
             </div>
        </div>
    </div>
  );
}
