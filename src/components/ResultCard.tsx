import React, { ReactNode } from 'react';
import RiskBadge from './RiskBadge';
import { cn } from '../lib/utils';

interface ResultCardProps {
  risk: 'SAFE' | 'SUSPICIOUS' | 'DANGER';
  title: string;
  description: string;
  children?: ReactNode;
  className?: string;
}

export default function ResultCard({ risk, title, description, children, className }: ResultCardProps) {
  return (
    <div className={cn("space-y-6", className)}>
      <div className={cn(
        "p-6 rounded-2xl border flex items-center space-x-4",
        risk === 'SAFE' && "bg-success-green/10 border-success-green/20 text-success-green",
        risk === 'SUSPICIOUS' && "bg-warning-yellow/10 border-warning-yellow/20 text-warning-yellow",
        risk === 'DANGER' && "bg-danger-red/10 border-danger-red/20 text-danger-red"
      )}>
        <div className="flex-1">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xl font-bold">{title}</h3>
            <RiskBadge risk={risk} />
          </div>
          <p className="text-sm opacity-80">{description}</p>
        </div>
      </div>
      {children}
    </div>
  );
}
