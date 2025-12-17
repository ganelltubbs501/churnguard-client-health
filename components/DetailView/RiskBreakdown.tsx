import React from 'react';
import { RiskBreakdown } from '../../types';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from 'recharts';

export function RiskBreakdownChart({ breakdown }: { breakdown: RiskBreakdown }) {
  const data = [
    { name: 'Email Response', value: breakdown.email },
    { name: 'Meetings', value: breakdown.meetings },
    { name: 'Payments', value: breakdown.payment },
    { name: 'Support', value: breakdown.support },
    { name: 'Adoption', value: breakdown.adoption },
  ];

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 col-span-2 h-full">
         <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-6">Risk Factor Breakdown</h3>
         <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
                <BarChart 
                    data={data}
                    layout="vertical"
                    margin={{ top: 5, right: 30, left: 40, bottom: 5 }}
                >
                    <XAxis type="number" domain={[0, 1]} hide />
                    <YAxis type="category" dataKey="name" width={100} tick={{fontSize: 12, fill: '#64748b'}} />
                    <Tooltip 
                        formatter={(value: number) => [`${(value * 100).toFixed(0)}% Risk`, 'Risk Level']}
                        cursor={{fill: '#f1f5f9'}}
                    />
                    <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={20} isAnimationActive={false}>
                        {data.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.value > 0.6 ? '#ef4444' : entry.value > 0.3 ? '#eab308' : '#cbd5e1'} />
                        ))}
                    </Bar>
                </BarChart>
            </ResponsiveContainer>
         </div>
    </div>
  );
}