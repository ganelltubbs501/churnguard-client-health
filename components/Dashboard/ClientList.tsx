import React from 'react';
import { Client, RiskLevel } from '../../types';
import { Activity, Download } from 'lucide-react';
import { telemetry } from '../../services/telemetry';

interface Props {
  clients: Client[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export function ClientList({ clients, selectedId, onSelect }: Props) {
  
  const handleExport = () => {
    try {
      const headers = ['ID,Name,Company,Segment,Health Score,Risk Level,Explanation'];
      const rows = clients.map(c => 
        `${c.id},"${c.name}","${c.company}",${c.segment},${c.healthScore},${c.riskLevel},"${c.scoreExplanation}"`
      );
      
      const csvContent = "data:text/csv;charset=utf-8," + [headers, ...rows].join("\n");
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", `churn_guard_export_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      telemetry.logEvent('client_list_exported', { count: clients.length });
    } catch (e) {
      telemetry.logError(e as Error, { context: 'CSV Export' });
      alert('Failed to export CSV');
    }
  };

  return (
    <aside className="w-64 bg-white border-r border-slate-200 flex flex-col h-full">
      <div className="p-6 border-b border-slate-100">
        <div className="flex justify-between items-start">
           <div>
             <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2">
               <Activity className="text-brand-600" />
               ChurnGuard
             </h1>
             <p className="text-xs text-slate-500 mt-1">Predictive Health Monitor</p>
           </div>
        </div>
        
        <button 
           onClick={handleExport}
           className="mt-4 w-full flex items-center justify-center gap-2 text-xs font-medium text-slate-600 bg-slate-50 hover:bg-slate-100 border border-slate-200 py-1.5 rounded transition-colors"
           title="Download Client Risk Report"
        >
           <Download size={12} />
           Export CSV
        </button>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Clients</div>
        {clients.map(client => (
          <button
            key={client.id}
            onClick={() => onSelect(client.id)}
            className={`w-full text-left p-3 rounded-lg flex items-center justify-between transition-colors ${
              selectedId === client.id 
                ? 'bg-brand-50 border-brand-200 border' 
                : 'hover:bg-slate-50 border border-transparent'
            }`}
          >
            <div className="min-w-0">
              <div className="flex items-center justify-between gap-2">
                  <div className="font-medium text-slate-700 truncate">{client.name}</div>
              </div>
              <div className="text-xs text-slate-500 truncate">{client.company}</div>
            </div>
            <div className="flex flex-col items-end gap-1 ml-2">
                <span className={`text-[10px] font-bold ${
                    client.healthScore > 75 ? 'text-green-600' : 
                    client.healthScore > 50 ? 'text-yellow-600' : 'text-red-600'
                }`}>
                    {client.healthScore}
                </span>
                <div className={`w-2 h-2 rounded-full ${
                    client.riskLevel === RiskLevel.GREEN ? 'bg-green-500' : 
                    client.riskLevel === RiskLevel.YELLOW ? 'bg-yellow-500' : 'bg-red-500'
                }`} />
            </div>
          </button>
        ))}
      </div>
    </aside>
  );
}