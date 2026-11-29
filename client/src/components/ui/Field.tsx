import React, { forwardRef, useId } from 'react';
import { cn } from '../../utils/cn';

interface FieldExtras {
  label?: string;
  error?: string;
  hint?: string;
  containerClassName?: string;
}

const FieldLabel: React.FC<{
  htmlFor: string;
  label?: string;
  required?: boolean;
}> = ({ htmlFor, label, required }) => {
  if (!label) return null;

  return (
    <label htmlFor={htmlFor} className="label">
      {label}
      {required && (
        <span aria-hidden="true" className="ml-1 text-danger">
          *
        </span>
      )}
    </label>
  );
};

const FieldMessages: React.FC<{
  id: string;
  error?: string;
  hint?: string;
}> = ({ id, error, hint }) => {
  if (error) {
    return (
      <p id={`${id}-error`} className="error-text">
        {error}
      </p>
    );
  }

  if (hint) {
    return (
      <p id={`${id}-hint`} className="hint">
        {hint}
      </p>
    );
  }

  return null;
};

const describedBy = (id: string, error?: string, hint?: string): string | undefined => {
  if (error) return `${id}-error`;
  if (hint) return `${id}-hint`;
  return undefined;
};

export type InputProps = React.InputHTMLAttributes<HTMLInputElement> &
  FieldExtras & {
    trailing?: React.ReactNode;
    leading?: React.ReactNode;
  };

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      error,
      hint,
      containerClassName,
      className,
      id,
      required,
      trailing,
      leading,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const inputId = id || generatedId;

    return (
      <div className={containerClassName}>
        <FieldLabel htmlFor={inputId} label={label} required={required} />
        <div className="relative">
          {leading && (
            <span className="pointer-events-none absolute inset-y-0 left-1.5 flex items-center">
              {leading}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            required={required}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy(inputId, error, hint)}
            className={cn(
              'input',
              leading && 'pl-10',
              trailing && 'pr-11',
              error && 'input-error',
              className
            )}
            {...props}
          />
          {trailing && (
            <span className="absolute inset-y-0 right-1.5 flex items-center">{trailing}</span>
          )}
        </div>
        <FieldMessages id={inputId} error={error} hint={hint} />
      </div>
    );
  }
);

Input.displayName = 'Input';

export type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement> & FieldExtras;

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  (
    { label, error, hint, containerClassName, className, id, required, children, ...props },
    ref
  ) => {
    const generatedId = useId();
    const selectId = id || generatedId;

    return (
      <div className={containerClassName}>
        <FieldLabel htmlFor={selectId} label={label} required={required} />
        <select
          ref={ref}
          id={selectId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(selectId, error, hint)}
          className={cn('select', error && 'input-error', className)}
          {...props}
        >
          {children}
        </select>
        <FieldMessages id={selectId} error={error} hint={hint} />
      </div>
    );
  }
);

Select.displayName = 'Select';

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement> & FieldExtras;

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    { label, error, hint, containerClassName, className, id, required, ...props },
    ref
  ) => {
    const generatedId = useId();
    const textareaId = id || generatedId;

    return (
      <div className={containerClassName}>
        <FieldLabel htmlFor={textareaId} label={label} required={required} />
        <textarea
          ref={ref}
          id={textareaId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(textareaId, error, hint)}
          className={cn('textarea', error && 'input-error', className)}
          {...props}
        />
        <FieldMessages id={textareaId} error={error} hint={hint} />
      </div>
    );
  }
);

Textarea.displayName = 'Textarea';
