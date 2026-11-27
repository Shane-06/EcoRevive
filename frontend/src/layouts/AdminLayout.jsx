import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { ArrowUpRight, ClipboardCheck, LayoutDashboard, LogOut, MapPin, Sparkles, Sprout } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

const workspaceLinks = [
  { to: '/admin/dashboard', label: 'Overview', Icon: LayoutDashboard },
  { to: '/admin/verifications', label: 'Verifications', Icon: ClipboardCheck },
];

const resourceLinks = [
  { to: '/map', label: 'Map', Icon: MapPin },
  { to: '/ecoguide', label: 'EcoGuide', Icon: Sparkles },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function signOut() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#f4f6ef] text-charcoal-900">
      <header className="border-b border-[#284c39] bg-[#132d21] text-white">
        <div className="mx-auto flex min-h-[4.5rem] max-w-[100rem] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Link to="/admin/dashboard" className="flex min-w-0 items-center gap-3 rounded-lg focus-visible:outline-forest-200" aria-label="EcoRevive admin overview">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#dbe9cc] text-[#234632] shadow-card">
              <Sprout size={22} aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block font-serif text-2xl font-semibold leading-none tracking-tight">EcoRevive</span>
              <span className="mt-1 block text-xs font-medium text-[#cbdcc7]">Admin workspace</span>
            </span>
          </Link>
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <span className="hidden max-w-40 truncate text-sm text-forest-100 sm:block" title={user?.name}>{user?.name}</span>
            <button
              type="button"
              onClick={signOut}
              className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-white/30 px-3 text-sm font-semibold transition-colors hover:bg-white/10 focus-visible:outline-forest-200"
            >
              <LogOut size={16} aria-hidden="true" /> Sign out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-[100rem] flex-1 lg:grid-cols-[14rem_minmax(0,1fr)]">
        <aside className="border-b border-[#d5dfd0] bg-[#eaf0e4] lg:border-b-0 lg:border-r lg:bg-transparent">
          <nav aria-label="Admin navigation" className="grid gap-1.5 px-4 py-3 sm:grid-cols-2 sm:px-6 lg:sticky lg:top-0 lg:grid-cols-1 lg:px-4 lg:py-7">
            <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-1">
              {workspaceLinks.map(({ to, label, Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end
                  className={({ isActive }) => `flex min-h-11 items-center gap-2.5 rounded-xl border px-3 text-sm font-semibold transition-colors ${isActive ? 'border-[#b7ccaf] bg-[#dce9d4] text-[#183b28] shadow-subtle' : 'border-transparent text-forest-800 hover:bg-forest-100'}`}
                >
                  <Icon size={17} className="shrink-0" aria-hidden="true" /> {label}
                </NavLink>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-1.5 border-t border-[#d5dfd0] pt-1.5 sm:border-l sm:border-t-0 sm:pl-2 sm:pt-0 lg:mt-3 lg:grid-cols-1 lg:border-l-0 lg:border-t lg:pl-0 lg:pt-3">
              {resourceLinks.map(({ to, label, Icon }) => (
                <Link key={to} to={to} className="flex min-h-11 items-center gap-2.5 rounded-xl px-3 text-sm font-semibold text-forest-800 transition-colors hover:bg-forest-100">
                  <Icon size={17} className="shrink-0" aria-hidden="true" />
                  <span className="flex-1">{label}</span>
                  <ArrowUpRight size={14} className="text-forest-700" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </nav>
        </aside>

        <main className="min-w-0 px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
