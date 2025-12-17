import React, { useState, useEffect, useMemo } from 'react';
import { 
  Users, 
  Activity, 
  AlertTriangle, 
  CheckCircle, 
  Mail, 
  Calendar, 
  CreditCard, 
  MessageSquare, 
  Layers,
  ArrowRight,
  RefreshCw,
  Plus
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  ResponsiveContainer, 
  Tooltip, 
  XAxis, 
  YAxis, 
  BarChart, 
  Bar, 
  Cell 
} from 'recharts';

import { AppState, Client, ClientEvent, RiskLevel, Intervention } from './types';
import { INITIAL_CLIENTS, INITIAL_EVENTS, INITIAL_INTERVENTIONS } from './constants';
import { calculateHealthScore } from './services/scoringEngine';
import { generateOutreachMessage, analyzeSentiment } from './services/geminiService';

// --- Utility Components ---

const StatusBadge = ({ level }: { level: RiskLevel }) => {
  const colors = {
    [RiskLevel.GREEN]: 'bg-green-100 text-green-800 border-green-200',
    [RiskLevel.YELLOW]: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    [RiskLevel.RED]: 'bg-red-100 text-red-800 border-red-200',
  };
  return (
    <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${colors[level]}`}>
      {level}
    </span>
  );
};

// --- Main App Component ---

export default function App() {
  const [state, setState] = useState<AppState>({
    clients: INITIAL_CLIENTS,
    events: INITIAL_EVENTS,
    interventions: INITIAL_INTERVENTIONS,
    selectedClientId: INITIAL_CLIENTS[0].id
  });

  const [loadingAI, setLoadingAI] = useState(false);
  const [generatedDraft, setGeneratedDraft] = useState<string | null>(null);

  // Derived state for selected client
  const selectedClient = useMemo(() => 
    state.clients.find(c => c.id === state.selectedClientId), 
    [state.clients, state.selectedClientId]
  );

  const clientEvents = useMemo(() => 
    state.events
      .filter(e => e.clientId === state.selectedClientId)
      .sort((a, b) => b.timestamp - a.timestamp),
    [state.events, state.selectedClientId]
  );

  const clientInterventions = useMemo(() =>
    state.interventions
      .filter(i => i.clientId === state.selectedClientId)
      .sort((a, b) => b.createdAt - a.createdAt),
    [state.interventions, state.selectedClientId]
  );

  // Re-run scoring whenever events change for the selected client
  useEffect(() => {
    if (!selectedClient) return;
    
    // In a real app, this would happen on the backend
    const { healthScore, riskLevel, riskBreakdown } = calculateHealthScore(clientEvents);
    
    // Only update if changed to avoid loops
    if (healthScore !== selectedClient.healthScore) {
      const updatedClients = state.clients.map(c => {
        if (c.id === selectedClient.id) {
          const newHistory = [...c.scoreHistory, { date: new Date().toISOString().split('T')[0], score: healthScore }].slice(-30);
          return { ...c, healthScore, riskLevel, riskBreakdown, scoreHistory: newHistory, lastScoreAt: Date.now() };
        }
        return c;
      });
      setState(prev => ({ ...prev, clients: updatedClients }));
    }
  }, [clientEvents, selectedClient, state.clients]); // Correct dependencies

  // Auto-trigger intervention logic check
  useEffect(() => {
    if (!selectedClient) return;
    if ((selectedClient.riskLevel === RiskLevel.RED || selectedClient.healthScore < 65) && !loadingAI && !generatedDraft) {
        // Check if we recently intervened (simple check: last 24h)
        const recent = clientInterventions.find(i => i.createdAt > Date.now() - 86400000);
        if (!recent) {
             handleGenerateIntervention(selectedClient);
        }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedClient?.riskLevel, selectedClient?.healthScore]);


  const handleClientSelect = (id: string) => {
    setState(prev => ({ ...prev, selectedClientId: id }));
    setGeneratedDraft(null); // Clear previous draft
  };

  const handleSimulateEvent = async (type: string) => {
    if (!selectedClient) return;

    let value = 1;
    let meta = {};

    if (type === 'ticket_sentiment_negative') {
        const text = "I am very unhappy with the recent downtime and lack of support!";
        // Async call to Gemini to analyze
        const sentiment = await analyzeSentiment(text);
        value = sentiment; 
        meta = { text };
    } else if (type === 'meeting_missed') {
        value = 1;
    } else if (type === 'feature_drop') {
        value = 0; // simulating no features used
    }

    const newEvent: ClientEvent = {
        id: `e-${Date.now()}`,
        clientId: selectedClient.id,
        type: type === 'ticket_sentiment_negative' ? 'ticket_sentiment' : (type === 'meeting_missed' ? 'meeting_canceled' : 'email_response_hours') as any,
        timestamp: Date.now(),
        value: type === 'meeting_missed' ? 1 : (type === 'ticket_sentiment_negative' ? value : 100), // 100 hours response
        meta
    };

    setState(prev => ({
        ...prev,
        events: [...prev.events, newEvent]
    }));
  };

  const handleGenerateIntervention = async (client: Client) => {
    setLoadingAI(true);
    // Determine top risks
    const risks = Object.entries(client.riskBreakdown)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 2)
        .map(([k]) => k);
    
    const message = await generateOutreachMessage(client, risks);
    setGeneratedDraft(message);
    setLoadingAI(false);
  };

  const handleSaveIntervention = () => {
      if (!selectedClient || !generatedDraft) return;
      const newIntervention: Intervention = {
          id: `i-${Date.now()}`,
          clientId: selectedClient.id,
          reason: 'Auto-detected risk threshold breach',
          generatedMessage: generatedDraft,
          status: 'sent',
          createdAt: Date.now()
      };
      setState(prev => ({
          ...prev,
          interventions: [...prev.interventions, newIntervention]
      }));
      setGeneratedDraft(null);
  };

  if (!selectedClient) return <div className="flex h-screen items-center justify-center">Loading...</div>;

  return (
    <div className="flex h-screen bg-slate-50 font-sans text-slate-900">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col">
        <div className="p-6 border-b border-slate-100">
          <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <Activity className="text-brand-600" />
            ChurnGuard
          </h1>
          <p className="text-xs text-slate-500 mt-1">Predictive Health Monitor</p>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Clients</div>
          {state.clients.map(client => (
            <button
              key={client.id}
              onClick={() => handleClientSelect(client.id)}
              className={`w-full text-left p-3 rounded-lg flex items-center justify-between transition-colors ${
                state.selectedClientId === client.id 
                  ? 'bg-brand-50 border-brand-200 border' 
                  : 'hover:bg-slate-50 border border-transparent'
              }`}
            >
              <div>
                <div className="font-medium text-slate-700">{client.name}</div>
                <div className="text-xs text-slate-500">{client.company}</div>
              </div>
              <div className={`w-3 h-3 rounded-full ${
                client.riskLevel === RiskLevel.GREEN ? 'bg-green-500' : 
                client.riskLevel === RiskLevel.YELLOW ? 'bg-yellow-500' : 'bg-red-500'
              }`} />
            </button>
          ))}
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        <header className="bg-white border-b border-slate-200 px-8 py-5 flex items-center justify-between sticky top-0 z-10">
            <div>
                <h2 className="text-2xl font-bold text-slate-800">{selectedClient.name}</h2>
                <div className="flex items-center gap-3 mt-1 text-sm text-slate-500">
                    <span>{selectedClient.company}</span>
                    <span>•</span>
                    <span>{selectedClient.segment}</span>
                </div>
            </div>
            <div className="flex items-center gap-4">
                <button 
                  onClick={() => handleSimulateEvent('ticket_sentiment_negative')}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md text-sm font-medium transition flex items-center gap-2"
                >
                    <Plus size={16}/> Bad Ticket
                </button>
                <button 
                  onClick={() => handleSimulateEvent('meeting_missed')}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md text-sm font-medium transition flex items-center gap-2"
                >
                   <Plus size={16}/> Missed Mtg
                </button>
            </div>
        </header>

        <div className="p-8 space-y-8 max-w-7xl mx-auto">
            
            {/* Top Cards Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Health Score Card */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col justify-between">
                    <div className="flex justify-between items-start">
                        <div>
                            <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wide">Health Score</h3>
                            <div className="mt-2 flex items-baseline gap-2">
                                <span className={`text-5xl font-bold ${
                                    selectedClient.healthScore > 75 ? 'text-green-600' : 
                                    selectedClient.healthScore > 50 ? 'text-yellow-600' : 'text-red-600'
                                }`}>
                                    {selectedClient.healthScore}
                                </span>
                                <span className="text-slate-400">/ 100</span>
                            </div>
                        </div>
                        <StatusBadge level={selectedClient.riskLevel} />
                    </div>
                    <div className="h-24 mt-4 -mx-2">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={selectedClient.scoreHistory}>
                                <Line 
                                    type="monotone" 
                                    dataKey="score" 
                                    stroke={
                                        selectedClient.healthScore > 75 ? '#16a34a' : 
                                        selectedClient.healthScore > 50 ? '#ca8a04' : '#dc2626'
                                    } 
                                    strokeWidth={3} 
                                    dot={false} 
                                />
                                <Tooltip 
                                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                    cursor={{ stroke: '#cbd5e1' }}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Risk Breakdown Card */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 col-span-2">
                     <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-6">Risk Factor Breakdown</h3>
                     <div className="h-48">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart 
                                data={[
                                    { name: 'Email Response', value: selectedClient.riskBreakdown.email },
                                    { name: 'Meetings', value: selectedClient.riskBreakdown.meetings },
                                    { name: 'Payments', value: selectedClient.riskBreakdown.payment },
                                    { name: 'Support', value: selectedClient.riskBreakdown.support },
                                    { name: 'Adoption', value: selectedClient.riskBreakdown.adoption },
                                ]}
                                layout="vertical"
                                margin={{ top: 5, right: 30, left: 40, bottom: 5 }}
                            >
                                <XAxis type="number" domain={[0, 1]} hide />
                                <YAxis type="category" dataKey="name" width={100} tick={{fontSize: 12, fill: '#64748b'}} />
                                <Tooltip 
                                    formatter={(value: number) => [`${(value * 100).toFixed(0)}% Risk`, 'Risk Level']}
                                    cursor={{fill: '#f1f5f9'}}
                                />
                                <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={20}>
                                    {
                                        [
                                            selectedClient.riskBreakdown.email,
                                            selectedClient.riskBreakdown.meetings,
                                            selectedClient.riskBreakdown.payment,
                                            selectedClient.riskBreakdown.support,
                                            selectedClient.riskBreakdown.adoption
                                        ].map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry > 0.6 ? '#ef4444' : entry > 0.3 ? '#eab308' : '#cbd5e1'} />
                                        ))
                                    }
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                     </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* Intervention Panel */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                            <Layers className="text-slate-400" size={20} />
                            Active Interventions
                        </h3>
                        {selectedClient.healthScore < 65 && !generatedDraft && (
                             <button 
                                onClick={() => handleGenerateIntervention(selectedClient)}
                                disabled={loadingAI}
                                className="text-sm text-brand-600 hover:text-brand-700 font-medium flex items-center gap-1 disabled:opacity-50"
                             >
                                <RefreshCw size={14} className={loadingAI ? 'animate-spin' : ''} />
                                {loadingAI ? 'Generating...' : 'Generate Outreach'}
                             </button>
                        )}
                    </div>

                    {generatedDraft && (
                        <div className="mb-6 p-4 bg-brand-50 border border-brand-100 rounded-lg">
                            <h4 className="text-sm font-semibold text-brand-900 mb-2 flex items-center gap-2">
                                <CheckCircle size={16} /> Draft Generated (Gemini)
                            </h4>
                            <div className="text-sm text-brand-800 whitespace-pre-wrap font-mono bg-white p-3 rounded border border-brand-100 mb-3">
                                {generatedDraft}
                            </div>
                            <div className="flex gap-2">
                                <button onClick={handleSaveIntervention} className="px-3 py-1.5 bg-brand-600 text-white text-xs font-semibold rounded shadow-sm hover:bg-brand-700">
                                    Approve & Log
                                </button>
                                <button onClick={() => setGeneratedDraft(null)} className="px-3 py-1.5 bg-white text-brand-700 text-xs font-semibold rounded border border-brand-200 hover:bg-brand-50">
                                    Discard
                                </button>
                            </div>
                        </div>
                    )}

                    <div className="space-y-4">
                        {clientInterventions.length === 0 ? (
                            <p className="text-sm text-slate-400 italic">No interventions yet.</p>
                        ) : (
                            clientInterventions.map(i => (
                                <div key={i.id} className="border-l-4 border-slate-200 pl-4 py-1">
                                    <div className="flex justify-between items-start">
                                        <span className="text-sm font-medium text-slate-900">{i.reason}</span>
                                        <span className={`text-[10px] uppercase font-bold px-1.5 rounded ${i.status === 'sent' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'}`}>
                                            {i.status}
                                        </span>
                                    </div>
                                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">{i.generatedMessage}</p>
                                    <p className="text-xs text-slate-400 mt-2">
                                        {new Date(i.createdAt).toLocaleDateString()}
                                    </p>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* Recent Events Log */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                    <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
                        <Activity className="text-slate-400" size={20} />
                        Live Signal Log
                    </h3>
                    <div className="overflow-hidden">
                        <table className="min-w-full text-left text-sm">
                            <thead className="bg-slate-50 text-slate-500 font-medium border-b border-slate-100">
                                <tr>
                                    <th className="py-2 pl-2">Event</th>
                                    <th className="py-2">Value</th>
                                    <th className="py-2 text-right pr-2">Time</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {clientEvents.slice(0, 6).map(e => (
                                    <tr key={e.id} className="hover:bg-slate-50 group">
                                        <td className="py-3 pl-2 flex items-center gap-2">
                                            {e.type === 'email_response_hours' && <Mail size={14} className="text-blue-400" />}
                                            {e.type === 'meeting_canceled' && <Calendar size={14} className="text-red-400" />}
                                            {e.type === 'meeting_attended' && <Calendar size={14} className="text-green-400" />}
                                            {e.type === 'payment_days_to_pay' && <CreditCard size={14} className="text-purple-400" />}
                                            {e.type === 'ticket_sentiment' && <MessageSquare size={14} className={e.value < 0 ? 'text-red-500' : 'text-green-500'} />}
                                            <span className="text-slate-700 capitalize">
                                                {e.type.replace(/_/g, ' ')}
                                            </span>
                                        </td>
                                        <td className="py-3 text-slate-600 font-mono text-xs">
                                            {e.type === 'ticket_sentiment' ? e.value.toFixed(2) : e.value}
                                        </td>
                                        <td className="py-3 text-right pr-2 text-slate-400 text-xs">
                                            {new Date(e.timestamp).toLocaleDateString()}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

            </div>
        </div>
      </main>
    </div>
  );
}