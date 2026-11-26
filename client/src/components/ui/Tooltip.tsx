import React from 'react';
import { cn } from '../../utils/cn';

export interface TooltipProps {
  label: string;
  children: React.ReactNode;
  side?: 'top' | 'bottom' | 'left' | 'right';
  className?: string;
}

const sideClasses = {
  top: 'bottom-full left-1/2 mb-2 -translate-x-1/2',
  bottom: 'top-full left-1/2 mt-2 -translate-x-1/2',
  left: 'right-full top-1/2 mr-2 -translate-y-1/2',
  right: 'left-full top-1/2 ml-2 -translate-y-1/2',
};

export const Tooltip: React.FC<TooltipProps> = ({
  label,
  children,
  side = 'top',
  className,
}) => (
  <span className={cn('group relative inline-flex', className)} title={label}>
    {children}
    <span
      role="tooltip"
      aria-hidden="true"
      className={cn('tooltip-content', sideClasses[side])}
    >
      {label}
    </span>
  </span>
);
