import React from 'react';
import { Client, RiskLevel } from '../../types';
import { StatusBadge } from '../Common/StatusBadge';
import { LineChart, Line, ResponsiveContainer, Tooltip } from 'recharts';

export function MetricsSection({ client }: { client: Client }) {
  // Color based on confidence
  const confColor = client.confidenceScore > 75 ? 'bg-blue-500' : client.confidenceScore > 40 ? 'bg-yellow-500' : 'bg-red-500';

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col h-full">
        <div className="flex justify-between items-start mb-4">
            <div>
                <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wide">Health Score</h3>
                <div className="mt-2 flex items-baseline gap-2">
                    <span className={`text-5xl font-bold ${
                        client.healthScore > 75 ? 'text-green-600' : 
                        client.healthScore > 50 ? 'text-yellow-600' : 'text-red-600'
                    }`}>
                        {client.healthScore}
                    </span>
                    <span className="text-slate-400">/ 100</span>
                </div>
            </div>
            <div className="flex flex-col items-end gap-2">
                <StatusBadge level={client.riskLevel} />
                <div className="flex items-center gap-1.5 text-xs text-slate-500" title="Based on data volume in last 30 days">
                    <span className="font-medium">Conf:</span>
                    <div className="w-12 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className={`h-full ${confColor}`} style={{ width: `${client.confidenceScore}%` }} />
                    </div>
                    <span>{client.confidenceScore}%</span>
                </div>
            </div>
        </div>

        <div className="flex-1 min-h-0">
            <ResponsiveContainer width="100%" height="100%">
                <LineChart data={client.scoreHistory}>
                    <Line 
                        type="monotone" 
                        dataKey="score" 
                        stroke={
                            client.healthScore > 75 ? '#16a34a' : 
                            client.healthScore > 50 ? '#ca8a04' : '#dc2626'
                        } 
                        strokeWidth={3} 
                        dot={false} 
                        isAnimationActive={false}
                    />
                    <Tooltip 
                        contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                        cursor={{ stroke: '#cbd5e1' }}
                    />
                </LineChart>
            </ResponsiveContainer>
        </div>
    </div>
  );
}
