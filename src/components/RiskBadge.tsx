import React from 'react';
import { CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { cn } from '../lib/utils';

interface RiskBadgeProps {
  risk: 'SAFE' | 'SUSPICIOUS' | 'DANGER';
  className?: string;
}

export default function RiskBadge({ risk, className }: RiskBadgeProps) {
  const configs = {
    SAFE: {
      color: 'bg-success-green/10 text-success-green border-success-green/20',
      icon: CheckCircle2,
      label: 'SAFE',
    },
    SUSPICIOUS: {
      color: 'bg-warning-yellow/10 text-warning-yellow border-warning-yellow/20',
      icon: AlertTriangle,
      label: 'SUSPICIOUS',
    },
    DANGER: {
      color: 'bg-danger-red/10 text-danger-red border-danger-red/20',
      icon: XCircle,
      label: 'HIGH RISK',
    },
  };

  const config = configs[risk];
  const Icon = config.icon;

  return (
    <div className={cn(
      "inline-flex items-center space-x-1.5 px-3 py-1 rounded-full border text-xs font-bold tracking-wider",
      config.color,
      className
    )}>
      <Icon className="w-3.5 h-3.5" />
      <span>{config.label}</span>
    </div>
  );
}
