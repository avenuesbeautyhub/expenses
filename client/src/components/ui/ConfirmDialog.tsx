import React from 'react';
import { AlertTriangle, Info } from 'lucide-react';
import Modal from '../Modal';
import { Button } from './Button';
import { cn } from '../../utils/cn';

export interface ConfirmDialogProps {
  open?: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open = true,
  title,
  description,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  tone = 'danger',
  loading = false,
  onConfirm,
  onClose,
}) => {
  if (!open) return null;

  const handleClose = () => {
    if (!loading) onClose();
  };

  const Icon = tone === 'danger' ? AlertTriangle : Info;

  return (
    <Modal
      onClose={handleClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={handleClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button
            variant={tone === 'danger' ? 'danger' : 'primary'}
            onClick={onConfirm}
            loading={loading}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex gap-3">
        <span
          className={cn(
            'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
            tone === 'danger' ? 'bg-danger-soft text-danger' : 'bg-primary-soft text-primary'
          )}
        >
          <Icon aria-hidden="true" className="h-5 w-5" />
        </span>
        <p className="pt-1 text-sm leading-relaxed text-muted">
          {description || 'This action cannot be undone.'}
        </p>
      </div>
    </Modal>
  );
};
