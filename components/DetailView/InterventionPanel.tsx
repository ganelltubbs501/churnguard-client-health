import React, { useState } from 'react';
import { Intervention, Client } from '../../types';
import { Layers, CheckCircle, RefreshCw } from 'lucide-react';
import { useGeminiAnalysis } from '../../hooks/useGeminiAnalysis';

interface Props {
  client: Client;
  interventions: Intervention[];
  onSave: (msg: string) => void;
}

export function InterventionPanel({ client, interventions, onSave }: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  const { loading, generateMessage } = useGeminiAnalysis();

  const handleGenerate = async () => {
    const risks = Object.entries(client.riskBreakdown)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 2)
      .map(([k]) => k);
    
    const msg = await generateMessage(client, risks);
    if (msg) setDraft(msg);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 h-full flex flex-col">
        <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                <Layers className="text-slate-400" size={20} />
                Active Interventions
            </h3>
            {client.healthScore < 65 && !draft && (
                 <button 
                    onClick={handleGenerate}
                    disabled={loading}
                    className="text-sm text-brand-600 hover:text-brand-700 font-medium flex items-center gap-1 disabled:opacity-50"
                 >
                    <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
                    {loading ? 'Generating...' : 'Generate Outreach'}
                 </button>
            )}
        </div>

        {draft && (
            <div className="mb-6 p-4 bg-brand-50 border border-brand-100 rounded-lg">
                <h4 className="text-sm font-semibold text-brand-900 mb-2 flex items-center gap-2">
                    <CheckCircle size={16} /> Draft Generated (Gemini)
                </h4>
                <div className="text-sm text-brand-800 whitespace-pre-wrap font-mono bg-white p-3 rounded border border-brand-100 mb-3">
                    {draft}
                </div>
                <div className="flex gap-2">
                    <button onClick={() => { onSave(draft); setDraft(null); }} className="px-3 py-1.5 bg-brand-600 text-white text-xs font-semibold rounded shadow-sm hover:bg-brand-700">
                        Approve & Log
                    </button>
                    <button onClick={() => setDraft(null)} className="px-3 py-1.5 bg-white text-brand-700 text-xs font-semibold rounded border border-brand-200 hover:bg-brand-50">
                        Discard
                    </button>
                </div>
            </div>
        )}

        <div className="space-y-4 overflow-y-auto flex-1 max-h-64">
            {interventions.length === 0 ? (
                <p className="text-sm text-slate-400 italic">No interventions yet.</p>
            ) : (
                interventions.map(i => (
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
  );
}