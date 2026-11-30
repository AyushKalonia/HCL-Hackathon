import {
  AlertTriangle,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Shield,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../app/AuthContext';
import { Button } from '../components/ui';

const ADMIN_NAV_ITEMS = [
  { to: '/admin/dashboard', label: 'Operations Dashboard', icon: LayoutDashboard },
  { to: '/admin/applications', label: 'Application Queue', icon: ClipboardList },
  { to: '/admin/issues', label: 'Issue Queue', icon: AlertTriangle },
];

export function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/auth/login');
  };

  const renderNavLinks = (onNavigate) => (
    <nav className="space-y-1">
      {ADMIN_NAV_ITEMS.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          onClick={onNavigate}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
              isActive
                ? 'bg-teal-500/15 text-teal-300 border border-teal-500/30'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`
          }
        >
          <Icon className="h-4 w-4 shrink-0" />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-slate-100 lg:flex lg:h-screen lg:overflow-hidden">
      {/* Desktop Sidebar (Fixed Dark Operations Console) */}
      <aside className="hidden lg:flex lg:h-full lg:w-64 lg:shrink-0 lg:flex-col lg:bg-slate-900 lg:text-slate-100">
        <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-500 text-slate-950 shadow-sm">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <p className="text-base font-bold tracking-tight text-white">EduVector</p>
              <p className="text-[11px] font-medium uppercase tracking-wider text-teal-400">
                Admin Console
              </p>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-4">{renderNavLinks()}</div>

        <div className="border-t border-slate-800 p-4 space-y-3">
          <div className="rounded-lg border border-slate-800 bg-slate-800/60 px-3 py-2">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-teal-400">
              Human Review Authority
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">
              AI assists only. Reviewers make all decisions.
            </p>
          </div>
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-white">
                {user?.fullName || 'Reviewer'}
              </p>
              <p className="truncate text-xs text-slate-400">{user?.email}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              aria-label="Sign out"
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Header */}
      <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-800 bg-slate-900 px-4 text-white lg:hidden">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-500 text-slate-950">
            <Shield className="h-4 w-4" />
          </div>
          <span className="text-sm font-bold">EduVector Admin</span>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation menu"
          className="rounded-lg p-2 text-slate-300 hover:bg-slate-800"
        >
          <Menu className="h-5 w-5" />
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 flex lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileOpen(false);
          }}
        >
          <div className="fixed inset-0 bg-slate-950/60" onClick={() => setMobileOpen(false)} />
          <div className="relative z-50 flex w-72 max-w-[85vw] flex-col bg-slate-900 text-slate-100 shadow-xl">
            <div className="flex h-14 items-center justify-between border-b border-slate-800 px-4">
              <span className="text-sm font-bold text-white">Admin Console</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3">
              {renderNavLinks(() => setMobileOpen(false))}
            </div>
            <div className="border-t border-slate-800 p-4 space-y-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-white">
                  {user?.fullName || 'Reviewer'}
                </p>
                <p className="truncate text-xs text-slate-400">{user?.email}</p>
              </div>
              <Button variant="outline" size="sm" onClick={handleLogout} className="w-full bg-white">
                <LogOut className="h-4 w-4" />
                Sign out
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content (Independently Scrollable) */}
      <main className="flex-1 min-w-0 lg:h-full lg:overflow-y-auto">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
