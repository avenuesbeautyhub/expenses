import React from 'react';
import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';
import { cn } from '../../utils/cn';

export type AlertTone = 'info' | 'success' | 'warning' | 'error';

export interface AlertProps {
  tone?: AlertTone;
  title?: string;
  children: React.ReactNode;
  className?: string;
}

const toneClasses: Record<AlertTone, { shell: string; icon: string }> = {
  info: { shell: 'border-primary/25 bg-primary-soft/60 text-ink', icon: 'text-primary' },
  success: { shell: 'border-success/25 bg-success-soft/70 text-ink', icon: 'text-success' },
  warning: { shell: 'border-warning/25 bg-warning-soft/70 text-ink', icon: 'text-warning' },
  error: { shell: 'border-danger/25 bg-danger-soft/70 text-ink', icon: 'text-danger' },
};

const toneIcons: Record<AlertTone, React.ElementType> = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  error: XCircle,
};

export const Alert: React.FC<AlertProps> = ({
  tone = 'info',
  title,
  children,
  className,
}) => {
  const Icon = toneIcons[tone];
  const classes = toneClasses[tone];

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn('flex items-start gap-3 rounded-xl border p-3.5 text-sm', classes.shell, className)}
    >
      <Icon aria-hidden="true" className={cn('mt-0.5 h-4 w-4 shrink-0', classes.icon)} />
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold text-ink">{title}</p>}
        <div className={cn('leading-relaxed text-muted', title && 'mt-0.5')}>{children}</div>
      </div>
    </div>
  );
};
