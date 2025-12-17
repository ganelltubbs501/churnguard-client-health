import React from 'react';
import { RiskLevel } from '../../types';

export const StatusBadge = ({ level }: { level: RiskLevel }) => {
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