import React from 'react';
import { cn } from '../lib/utils';

export default function LoadingSpinner({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center space-y-4", className)}>
      <div className="w-12 h-12 border-4 border-primary-cyan/30 border-t-primary-cyan rounded-full animate-spin" />
      <p className="text-primary-cyan font-bold animate-pulse">Processing...</p>
    </div>
  );
}
