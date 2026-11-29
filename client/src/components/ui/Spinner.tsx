import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/cn';
import { LogoMark } from './Logo';

interface SpinnerProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  label?: string;
}

const sizeClasses = {
  sm: 'h-4 w-4',
  md: 'h-6 w-6',
  lg: 'h-9 w-9',
};

export const Spinner: React.FC<SpinnerProps> = ({ className, size = 'md', label }) => (
  <span role={label ? 'status' : undefined} className="inline-flex items-center gap-2">
    <Loader2
      aria-hidden="true"
      className={cn('animate-spin text-primary', sizeClasses[size], className)}
    />
    {label && <span className="text-sm text-muted">{label}</span>}
  </span>
);

export const PageLoader: React.FC<{ label?: string; fullScreen?: boolean }> = ({
  label = 'Loading your workspace…',
  fullScreen = false,
}) => (
  <div
    role="status"
    aria-live="polite"
    className={cn(
      'flex flex-col items-center justify-center gap-4 text-center',
      fullScreen ? 'min-h-screen bg-canvas' : 'min-h-[50vh]'
    )}
  >
    <LogoMark className="h-12 w-12 animate-pulse" />
    <div className="flex items-center gap-2 text-sm font-medium text-muted">
      <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin text-primary" />
      {label}
    </div>
  </div>
);
