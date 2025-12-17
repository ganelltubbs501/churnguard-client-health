import React from 'react';
import { RefreshCw } from 'lucide-react';

export function LoadingSpinner() {
  return (
    <div className="flex items-center justify-center p-8 text-slate-400">
      <RefreshCw className="animate-spin w-8 h-8" />
    </div>
  );
}