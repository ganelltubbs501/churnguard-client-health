import React from 'react';

interface Props {
  message: string;
  onRetry?: () => void;
}

export function ErrorMessage({ message, onRetry }: Props) {
  return (
    <div className="bg-red-50 border border-red-200 rounded-lg p-4 m-4">
      <p className="text-red-800 font-semibold">Error</p>
      <p className="text-red-700 mt-2 text-sm">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-4 bg-white text-red-600 border border-red-200 px-3 py-1.5 rounded text-sm hover:bg-red-50"
        >
          Retry
        </button>
      )}
    </div>
  );
}