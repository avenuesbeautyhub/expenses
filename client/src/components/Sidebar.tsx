import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  LayoutDashboard,
  Lightbulb,
  LogOut,
  Menu,
  PieChart,
  Settings,
  Target,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useBackendStatus } from '../context/BackendStatusContext';
import { Logo } from './ui/Logo';
import { Tooltip } from './ui/Tooltip';
import { cn } from '../utils/cn';
import { getInitials } from '../utils/format';

interface NavItem {
  path: string;
  label: string;
  icon: React.ElementType;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const navGroups: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      { path: '/', label: 'Dashboard', icon: LayoutDashboard },
      { path: '/reports', label: 'Reports', icon: BarChart3 },
      { path: '/insights', label: 'Insights', icon: Lightbulb },
    ],
  },
  {
    label: 'Money',
    items: [
      { path: '/expenses', label: 'Expenses', icon: Wallet },
      { path: '/income', label: 'Income', icon: TrendingUp },
      { path: '/budgets', label: 'Budgets', icon: PieChart },
      { path: '/debts', label: 'Debts', icon: ArrowLeftRight },
    ],
  },
  {
    label: 'Planning',
    items: [
      { path: '/savings-goals', label: 'Savings Goals', icon: Target },
      { path: '/reminders', label: 'Reminders', icon: Bell },
    ],
  },
  {
    label: 'Account',
    items: [{ path: '/settings', label: 'Settings', icon: Settings }],
  },
];

const SidebarContent: React.FC<{
  onNavigate: () => void;
  onClose?: () => void;
  drawerId?: string;
}> = ({ onNavigate, onClose, drawerId }) => {
  const location = useLocation();
  const { user, logout } = useAuth();
  const { status } = useBackendStatus();

  const statusConfig = {
    connected: { dot: 'bg-success', label: 'All systems connected' },
    connecting: { dot: 'bg-warning animate-pulse', label: 'Connecting to server…' },
    disconnected: { dot: 'bg-danger', label: 'Server unreachable' },
  }[status];

  return (
    <div id={drawerId} className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between gap-3 px-5 pb-5 pt-6">
        <Link to="/" onClick={onNavigate} className="min-w-0 rounded-xl focus-visible:outline-none">
          <Logo subtitle="Personal ledger" subtitleClassName="text-sidebar-muted" />
        </Link>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="rounded-lg p-2 text-sidebar-muted transition-colors hover:bg-white/10 hover:text-sidebar-foreground"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav
        aria-label="Main navigation"
        className="scrollbar-thin min-h-0 flex-1 overflow-y-auto px-3 pb-4"
      >
        {navGroups.map((group) => (
          <div key={group.label} className="mb-5 last:mb-0">
            <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.22em] text-sidebar-muted/60">
              {group.label}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive =
                  item.path === '/'
                    ? location.pathname === '/'
                    : location.pathname.startsWith(item.path);

                return (
                  <li key={item.path}>
                    <Link
                      to={item.path}
                      onClick={onNavigate}
                      aria-current={isActive ? 'page' : undefined}
                      className={cn(
                        'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-white/10 text-sidebar-foreground'
                          : 'text-sidebar-muted hover:bg-white/5 hover:text-sidebar-foreground'
                      )}
                    >
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-sidebar-active"
                        />
                      )}
                      <Icon
                        aria-hidden="true"
                        className={cn(
                          'h-[18px] w-[18px] shrink-0 transition-colors',
                          isActive
                            ? 'text-sidebar-active'
                            : 'text-sidebar-muted group-hover:text-sidebar-foreground'
                        )}
                      />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 p-3 safe-bottom">
        <div className="mb-2 flex items-center gap-2 px-3 py-1.5 text-[11px] font-medium text-sidebar-muted">
          <span aria-hidden="true" className={cn('h-2 w-2 shrink-0 rounded-full', statusConfig.dot)} />
          <span className="truncate">{statusConfig.label}</span>
        </div>
        <div className="flex items-center gap-3 rounded-xl bg-white/5 p-3">
          <span
            aria-hidden="true"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-sidebar-active text-xs font-bold text-midnight"
          >
            {getInitials(user?.name || 'User')}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-sidebar-foreground">
              {user?.name || 'Your account'}
            </p>
            <p className="truncate text-[11px] text-sidebar-muted">{user?.email}</p>
          </div>
          <Tooltip label="Sign out" side="top">
            <button
              type="button"
              onClick={logout}
              aria-label="Sign out"
              className="rounded-lg p-2 text-sidebar-muted transition-colors hover:bg-white/10 hover:text-sidebar-foreground"
            >
              <LogOut aria-hidden="true" className="h-4 w-4" />
            </button>
          </Tooltip>
        </div>
      </div>
    </div>
  );
};

const Sidebar: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const drawerRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();

  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };

    document.addEventListener('keydown', handleKeyDown);
    const focusTimer = window.setTimeout(() => {
      drawerRef.current?.querySelector<HTMLElement>('a, button')?.focus();
    }, 0);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      window.clearTimeout(focusTimer);
    };
  }, [isOpen]);

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-40 flex h-16 items-center justify-between gap-3 border-b border-line bg-surface/95 px-4 backdrop-blur lg:hidden">
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open navigation"
          aria-expanded={isOpen}
          aria-controls="mobile-navigation"
          className="rounded-xl border border-line bg-surface p-2 text-ink shadow-sm"
        >
          <Menu aria-hidden="true" className="h-5 w-5" />
        </button>
        <Link to="/" className="min-w-0 rounded-lg">
          <Logo markClassName="h-8 w-8 rounded-lg" wordmarkClassName="text-[1rem]" />
        </Link>
        <Link
          to="/settings"
          aria-label="Open settings"
          className="grid h-9 w-9 place-items-center rounded-full bg-primary-soft text-xs font-bold text-primary-strong"
        >
          {getInitials(user?.name || 'User')}
        </Link>
      </header>

      <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 flex-col border-r border-white/5 bg-sidebar text-sidebar-foreground shadow-sidebar lg:flex">
        <SidebarContent onNavigate={() => undefined} />
      </aside>

      {isOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-midnight/60 backdrop-blur-sm animate-fade-in"
            onClick={() => setIsOpen(false)}
            aria-hidden="true"
          />
          <div
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Navigation"
            className="absolute inset-y-0 left-0 w-[min(20rem,88vw)] border-r border-white/5 bg-sidebar text-sidebar-foreground shadow-lift animate-slide-in-left"
          >
            <SidebarContent
              onNavigate={() => setIsOpen(false)}
              onClose={() => setIsOpen(false)}
              drawerId="mobile-navigation"
            />
          </div>
        </div>
      )}
    </>
  );
};

export default Sidebar;
