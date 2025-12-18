import React from 'react';
import { Client } from '../../types';
import { BrainCircuit, TrendingUp, TrendingDown, Minus, ArrowRight } from 'lucide-react';

export function ExplainabilityPanel({ client }: { client: Client }) {
  // Calculate delta (current score - score 7 days ago)
  const currentScore = client.healthScore;
  const historyLength = client.scoreHistory.length;
  // Assuming daily history, look back 7 days
  const sevenDaysAgoIndex = historyLength > 7 ? historyLength - 8 : 0;
  const scoreSevenDaysAgo = client.scoreHistory[sevenDaysAgoIndex]?.score || currentScore;
  const delta = currentScore - scoreSevenDaysAgo;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 h-full flex flex-col">
       <div className="flex items-center gap-2 mb-4">
          <BrainCircuit className="text-brand-600" size={20} />
          <h3 className="text-lg font-semibold text-slate-800">AI Analysis</h3>
       </div>

       <div className="flex-1 flex flex-col gap-4 overflow-y-auto">
          <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
            <span className="text-xs font-semibold text-slate-500 uppercase block mb-1">Reasoning</span>
            <p className="text-sm text-slate-700 leading-relaxed">
              {client.scoreExplanation}
            </p>
          </div>

          <div>
             <span className="text-xs font-semibold text-slate-500 uppercase block mb-2">Key Drivers</span>
             <div className="space-y-2">
                {client.scoreDrivers.length > 0 ? (
                    client.scoreDrivers.slice(0, 3).map((driver, idx) => {
                        return (
                           <div key={idx} className="flex items-center justify-between text-xs p-2 rounded border border-slate-100 bg-white">
                              <span className="text-slate-700 truncate mr-2" title={driver}>{driver}</span>
                              <ArrowRight size={12} className="text-slate-300" />
                           </div>
                        );
                    })
                ) : (
                    <div className="text-xs text-slate-400 italic p-2">No significant drivers detected.</div>
                )}
             </div>
          </div>
          
          <div className="mt-auto pt-4 border-t border-slate-100 flex items-center justify-between">
             <span className="text-xs text-slate-500 font-medium">7-Day Change</span>
             <div className={`flex items-center gap-1 text-sm font-bold ${
                 delta > 0 ? 'text-green-600' : delta < 0 ? 'text-red-600' : 'text-slate-400'
             }`}>
                 {delta > 0 ? <TrendingUp size={14} /> : delta < 0 ? <TrendingDown size={14} /> : <Minus size={14} />}
                 <span>{delta > 0 ? '+' : ''}{Math.round(delta)} pts</span>
             </div>
          </div>
       </div>
    </div>
  );
}
