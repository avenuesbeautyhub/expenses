import React from 'react';
import { Loader2, RefreshCw, WifiOff } from 'lucide-react';
import { useBackendStatus } from '../context/BackendStatusContext';
import { Button } from './ui/Button';

const BackendStatusIndicator: React.FC = () => {
  const { status, lastChecked, checkBackend } = useBackendStatus();

  if (status === 'connected') return null;

  const isConnecting = status === 'connecting';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed left-1/2 top-20 z-[80] flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-3 rounded-full border border-line bg-surface px-3.5 py-2 shadow-lift lg:bottom-4 lg:left-4 lg:top-auto lg:translate-x-0"
    >
      {isConnecting ? (
        <Loader2 aria-hidden="true" className="h-4 w-4 shrink-0 animate-spin text-primary" />
      ) : (
        <WifiOff aria-hidden="true" className="h-4 w-4 shrink-0 text-danger" />
      )}
      <div className="min-w-0">
        <p className="truncate text-xs font-semibold text-ink">
          {isConnecting ? 'Connecting to server…' : 'Server unreachable'}
        </p>
        {!isConnecting && lastChecked && (
          <p className="text-[10px] text-muted">
            Last checked {lastChecked.toLocaleTimeString()}
          </p>
        )}
      </div>
      {!isConnecting && (
        <Button
          variant="ghost"
          size="sm"
          onClick={checkBackend}
          aria-label="Retry server connection"
          className="shrink-0"
        >
          <RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />
          Retry
        </Button>
      )}
    </div>
  );
};

export default BackendStatusIndicator;
