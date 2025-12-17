import React from 'react';
import { ClientEvent } from '../../types';
import { Activity, Mail, Calendar, CreditCard, MessageSquare } from 'lucide-react';

export function SignalLog({ events }: { events: ClientEvent[] }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 h-full flex flex-col">
        <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
            <Activity className="text-slate-400" size={20} />
            Live Signal Log
        </h3>
        <div className="overflow-y-auto flex-1 max-h-64">
            <table className="min-w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-500 font-medium border-b border-slate-100 sticky top-0">
                    <tr>
                        <th className="py-2 pl-2">Event</th>
                        <th className="py-2">Value</th>
                        <th className="py-2 text-right pr-2">Time</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                    {events.slice(0, 10).map(e => (
                        <tr key={e.id} className={`hover:bg-slate-50 group transition-colors duration-500 ${Date.now() - e.timestamp < 3000 ? 'bg-blue-50/50' : ''}`}>
                            <td className="py-3 pl-2 flex items-center gap-2">
                                {e.type === 'email_response_hours' && <Mail size={14} className="text-blue-400" />}
                                {e.type === 'meeting_canceled' && <Calendar size={14} className="text-red-400" />}
                                {e.type === 'meeting_attended' && <Calendar size={14} className="text-green-400" />}
                                {e.type === 'payment_days_to_pay' && <CreditCard size={14} className="text-purple-400" />}
                                {e.type === 'ticket_sentiment' && <MessageSquare size={14} className={e.value < 0 ? 'text-red-500' : 'text-green-500'} />}
                                {e.type === 'feature_used' && <Activity size={14} className="text-slate-400" />}
                                <span className="text-slate-700 capitalize truncate max-w-[120px]">
                                    {e.type.replace(/_/g, ' ')}
                                </span>
                            </td>
                            <td className="py-3 text-slate-600 font-mono text-xs">
                                {e.type === 'ticket_sentiment' ? e.value.toFixed(2) : e.value.toFixed(1)}
                            </td>
                            <td className="py-3 text-right pr-2 text-slate-400 text-xs whitespace-nowrap">
                                {new Date(e.timestamp).toLocaleTimeString([], { hour: '2-digit', minute:'2-digit', second: '2-digit' })}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    </div>
  );
}