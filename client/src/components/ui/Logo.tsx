import React from 'react';
import { cn } from '../../utils/cn';

interface LogoMarkProps {
  className?: string;
}

export const LogoMark: React.FC<LogoMarkProps> = ({ className }) => (
  <span
    aria-hidden="true"
    className={cn(
      'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-coral shadow-sm',
      className
    )}
  >
    <svg viewBox="0 0 40 40" fill="none" className="h-full w-full">
      <path d="M12 28V22" stroke="#040512" strokeWidth="3" strokeLinecap="round" />
      <path d="M20 28V17" stroke="#040512" strokeWidth="3" strokeLinecap="round" />
      <path d="M28 28V12" stroke="#040512" strokeWidth="3" strokeLinecap="round" />
      <circle cx="28" cy="9" r="2" fill="#040512" />
    </svg>
  </span>
);

interface LogoProps {
  className?: string;
  markClassName?: string;
  wordmarkClassName?: string;
  subtitle?: string;
  subtitleClassName?: string;
}

export const Logo: React.FC<LogoProps> = ({
  className,
  markClassName,
  wordmarkClassName,
  subtitle,
  subtitleClassName,
}) => (
  <span className={cn('inline-flex min-w-0 items-center gap-3', className)}>
    <LogoMark className={markClassName} />
    <span className="min-w-0 leading-none">
      <span
        className={cn(
          'block truncate font-display text-[1.1rem] font-semibold tracking-tight',
          wordmarkClassName
        )}
      >
        Expense Tracker
      </span>
      {subtitle && (
        <span
          className={cn(
            'mt-1 block text-[10px] font-bold uppercase tracking-[0.22em]',
            subtitleClassName
          )}
        >
          {subtitle}
        </span>
      )}
    </span>
  </span>
);
