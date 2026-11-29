import React from 'react';
import { cn } from '../../utils/cn';
import { clamp } from '../../utils/format';

export type ProgressTone = 'primary' | 'success' | 'warning' | 'danger' | 'accent';

export interface ProgressBarProps {
  value: number;
  max?: number;
  tone?: ProgressTone;
  label?: string;
  valueLabel?: string;
  showValue?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}

const toneClasses: Record<ProgressTone, string> = {
  primary: 'bg-primary',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
  accent: 'bg-accent',
};

export const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  max = 100,
  tone = 'primary',
  label,
  valueLabel,
  showValue = false,
  size = 'md',
  className,
}) => {
  const safeMax = max > 0 ? max : 100;
  const percent = clamp((value / safeMax) * 100, 0, 100);
  const displayValue = valueLabel ?? `${Math.round((value / safeMax) * 100)}%`;

  return (
    <div className={className}>
      {(label || showValue) && (
        <div className="mb-1.5 flex items-center justify-between gap-3 text-xs">
          {label && <span className="font-medium text-muted">{label}</span>}
          {showValue && <span className="numeric font-semibold text-ink">{displayValue}</span>}
        </div>
      )}
      <div
        role="progressbar"
        aria-label={label || 'Progress'}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuenow={clamp(value, 0, safeMax)}
        className={cn(
          'overflow-hidden rounded-full border border-line/60 bg-elevated',
          size === 'sm' ? 'h-1.5' : 'h-2.5'
        )}
      >
        <div
          className={cn('h-full rounded-full transition-all duration-500', toneClasses[tone])}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
};
