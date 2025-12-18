import React, { useState, useEffect } from 'react';
import { Intervention, Client, RiskBreakdown } from '../../types';
import { Layers, CheckCircle, RefreshCw, ThumbsUp, ThumbsDown, Lightbulb, AlertTriangle } from 'lucide-react';
import { useGeminiAnalysis } from '../../hooks/useGeminiAnalysis';

interface Props {
  client: Client;
  interventions: Intervention[];
  onSave: (msg: string, playbook: string) => void;
  onOutcome: (id: string, outcome: 'positive' | 'negative') => void;
}

const PLAYBOOKS = {
    'email': ['Re-engagement Drip', 'Exec Sponsor Outreach'],
    'meetings': ['Executive Alignment', 'QBR Scheduling'],
    'payment': ['Billing Review', 'Payment Plan Offer'],
    'support': ['Technical Escalation', 'Training Session'],
    'adoption': ['Feature Demo', 'Best Practices Workshop']
};

export function InterventionPanel({ client, interventions, onSave, onOutcome }: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  const [selectedPlaybook, setSelectedPlaybook] = useState<string>('');
  const [recommendedPlaybook, setRecommendedPlaybook] = useState<string>('');
  
  const { loading, error, generateMessage } = useGeminiAnalysis();

  // Lightweight stub mapping function as requested
  const getRecommendedStrategy = (breakdown: RiskBreakdown): string => {
      const risks = Object.entries(breakdown).sort(([, a], [, b]) => (b as number) - (a as number));
      const topRisk = risks[0][0];

      switch(topRisk) {
          case 'support': return 'Save';            // High negative sentiment
          case 'email': return 'Re-Engage';         // Ghosting
          case 'adoption': return 'Train';          // Low usage
          case 'payment': return 'Billing Assist';  // Late payment
          case 'meetings': return 'Exec Reset';     // Cancellations
          default: return 'General Check-in';
      }
  };

  useEffect(() => {
    // Use the local stub mapping for the recommendation
    const recommended = getRecommendedStrategy(client.riskBreakdown);
    setRecommendedPlaybook(recommended);
    setSelectedPlaybook(recommended);
    setDraft(null);
  }, [client]);

  const handleGenerate = async () => {
    const risks = Object.entries(client.riskBreakdown).sort(([, a], [, b]) => (b as number) - (a as number));
    const topRisk = risks[0][0]; 
    const msg = await generateMessage(client, topRisk, selectedPlaybook);
    if (msg) setDraft(msg);
  };

  const getAvailablePlaybooks = () => {
      // Sort risks by severity (descending)
      const sortedRisks = Object.entries(client.riskBreakdown)
        .sort(([, a], [, b]) => (b as number) - (a as number));

      // Take top 3 risk keys
      const topRiskKeys = sortedRisks.slice(0, 3).map(([key]) => key);

      const options: string[] = [];

      // 1. Prioritize the AI recommended playbook (Highest Risk Strategy)
      if (recommendedPlaybook) {
          options.push(recommendedPlaybook);
      }

      // 2. Add playbooks for the top 3 risks in order of severity
      topRiskKeys.forEach(key => {
          const playbookKey = key as keyof typeof PLAYBOOKS;
          const strategies = PLAYBOOKS[playbookKey];
          if (strategies) {
              options.push(...strategies);
          }
      });

      // 3. Ensure uniqueness while preserving order
      const uniqueOptions = Array.from(new Set(options));
      
      return uniqueOptions.length > 0 ? uniqueOptions : ['General Outreach'];
  };

  const isRateLimited = error && (error.includes('Rate limit') || error.includes('429'));

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 h-full flex flex-col">
        <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                <Layers className="text-slate-400" size={20} />
                Interventions
            </h3>
        </div>

        {/* Generator Controls */}
        {client.healthScore < 80 && !draft && (
            <div className="mb-4 flex flex-col gap-3">
                <div className="flex items-center gap-2 px-3 py-2 bg-blue-50 border border-blue-100 rounded text-xs text-blue-700">
                    <Lightbulb size={14} className="text-blue-500" />
                    <span>Recommended Strategy: <strong>{recommendedPlaybook}</strong></span>
                </div>

                {isRateLimited && (
                   <div className="flex items-center gap-2 px-3 py-2 bg-amber-50 border border-amber-200 rounded text-xs text-amber-800">
                      <AlertTriangle size={14} className="text-amber-600" />
                      <span><strong>System Busy:</strong> AI rate limit reached. Retrying automatically or try again in a moment.</span>
                   </div>
                )}

                <div className="flex gap-2">
                    <select 
                        className="flex-1 text-sm border border-slate-200 rounded px-2 py-1.5 bg-slate-50"
                        value={selectedPlaybook}
                        onChange={(e) => setSelectedPlaybook(e.target.value)}
                    >
                        {getAvailablePlaybooks().map(pb => (
                            <option key={pb} value={pb}>{pb}</option>
                        ))}
                    </select>
                    <button 
                        onClick={handleGenerate}
                        disabled={loading}
                        className="px-3 py-1.5 bg-brand-600 text-white text-sm font-medium rounded hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                        <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
                        {loading ? 'Generating...' : 'Generate'}
                    </button>
                </div>
            </div>
        )}

        {draft && (
            <div className="mb-6 p-4 bg-brand-50 border border-brand-100 rounded-lg">
                <h4 className="text-sm font-semibold text-brand-900 mb-2 flex items-center gap-2">
                    <CheckCircle size={16} /> Draft: {selectedPlaybook}
                </h4>
                <div className="text-sm text-brand-800 whitespace-pre-wrap font-mono bg-white p-3 rounded border border-brand-100 mb-3 max-h-40 overflow-y-auto">
                    {draft}
                </div>
                <div className="flex gap-2">
                    <button onClick={() => { onSave(draft, selectedPlaybook); setDraft(null); }} className="px-3 py-1.5 bg-brand-600 text-white text-xs font-semibold rounded shadow-sm hover:bg-brand-700">
                        Approve & Log
                    </button>
                    <button onClick={() => setDraft(null)} className="px-3 py-1.5 bg-white text-brand-700 text-xs font-semibold rounded border border-brand-200 hover:bg-brand-50">
                        Discard
                    </button>
                </div>
            </div>
        )}

        {/* History Log */}
        <div className="space-y-4 overflow-y-auto flex-1 max-h-64 border-t border-slate-100 pt-4">
            {interventions.length === 0 ? (
                <p className="text-sm text-slate-400 italic">No interventions yet.</p>
            ) : (
                interventions.map(i => (
                    <div key={i.id} className="border-l-4 border-slate-200 pl-4 py-1 relative group">
                        <div className="flex justify-between items-start">
                            <div>
                                <span className="text-sm font-medium text-slate-900">{i.playbook || i.reason}</span>
                                <span className="ml-2 text-xs text-slate-400">{new Date(i.createdAt).toLocaleDateString()}</span>
                            </div>
                            
                            {!i.outcome ? (
                                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button onClick={() => onOutcome(i.id, 'positive')} className="p-1 hover:bg-green-100 rounded text-slate-400 hover:text-green-600" title="Success">
                                        <ThumbsUp size={12} />
                                    </button>
                                    <button onClick={() => onOutcome(i.id, 'negative')} className="p-1 hover:bg-red-100 rounded text-slate-400 hover:text-red-600" title="Failure">
                                        <ThumbsDown size={12} />
                                    </button>
                                </div>
                            ) : (
                                <span className={`text-[10px] uppercase font-bold px-1.5 rounded ${i.outcome === 'positive' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                    {i.outcome}
                                </span>
                            )}
                        </div>
                        <p className="text-xs text-slate-500 mt-1 line-clamp-2">{i.generatedMessage}</p>
                    </div>
                ))
            )}
        </div>
    </div>
  );
}