import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Award, ClipboardCheck, HeartPulse, LayoutDashboard, LogOut, MapPin, Sparkles, Sprout, Trees } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { ROLES } from '../utils/constants';
import { getRoleLandingRoute } from '../utils/navigation';
import { workspaceAppearance } from '../components/workspace/appearance';

const workspaces = {
  [ROLES.ADMIN]: {
    label: 'Admin', Icon: Sprout, resources: '/admin', links: [
      { to: '/admin/dashboard', label: 'Overview', Icon: LayoutDashboard },
      { to: '/admin/verifications', label: 'Verifications', Icon: ClipboardCheck },
    ],
  },
  [ROLES.CONTRIBUTOR]: {
    label: 'Contributor', Icon: Sprout, resources: '', links: [
      { to: '/dashboard', label: 'Overview', Icon: LayoutDashboard },
      { to: '/trees', label: 'My Plantations', Icon: Trees },
      { to: '/rewards', label: 'Rewards', Icon: Award },
    ],
  },
  [ROLES.CARETAKER]: {
    label: 'Caretaker', Icon: HeartPulse, resources: '', links: [
      { to: '/monitor', label: 'Tree monitoring', Icon: HeartPulse },
    ],
  },
};

const resourceLinks = [
  { to: '/map', label: 'Map', Icon: MapPin },
  { to: '/ecoguide', label: 'EcoGuide', Icon: Sparkles },
];

function WorkspaceNavLink({ to, label, Icon }) {
  return (
    <NavLink
      to={to}
      end
      className={({ isActive }) => `flex min-h-11 items-center gap-2 rounded-xl border px-2.5 text-sm font-semibold transition-colors sm:gap-2.5 sm:px-3 ${isActive ? 'border-[var(--workspace-active-border)] bg-[var(--workspace-active)] text-forest-900 shadow-subtle' : 'border-transparent text-forest-800 hover:bg-[var(--workspace-active)]'}`}
    >
      <Icon size={17} className="shrink-0" aria-hidden="true" /> {label}
    </NavLink>
  );
}

export default function WorkspaceLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const role = user.role;
  const { label, links, resources, Icon } = workspaces[role];
  const colors = workspaceAppearance[role];

  function signOut() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <div
      className="flex min-h-screen flex-col bg-[var(--workspace-canvas)] text-charcoal-900"
      style={{
        '--workspace-canvas': colors.canvas,
        '--workspace-shell': colors.shell,
        '--workspace-sidebar': colors.sidebar,
        '--workspace-rule': colors.rule,
        '--workspace-active': colors.active,
        '--workspace-active-border': colors.activeBorder,
      }}
    >
      <header className="border-b border-white/15 bg-[var(--workspace-shell)] text-white">
        <div className="mx-auto flex min-h-[4.5rem] max-w-[100rem] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Link to={getRoleLandingRoute(role)} className="flex min-w-0 items-center gap-3 rounded-lg focus-visible:outline-forest-200" aria-label={`EcoRevive ${label.toLowerCase()} overview`}>
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-[#234632] shadow-card" style={{ backgroundColor: colors.emblem }}>
              <Icon size={22} aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block font-serif text-2xl font-semibold leading-none tracking-tight">EcoRevive</span>
              <span className="mt-1 block text-xs font-medium text-[#cbdcc7]">{label} workspace</span>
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
        <aside className="border-b border-[var(--workspace-rule)] bg-[var(--workspace-sidebar)] lg:border-b-0 lg:border-r lg:bg-transparent">
          <nav aria-label={`${label} navigation`} className="grid gap-1.5 px-4 py-3 sm:grid-cols-[3fr_2fr] sm:px-6 lg:sticky lg:top-0 lg:grid-cols-1 lg:px-4 lg:py-7">
            <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-1">
              {links.map((link) => <WorkspaceNavLink key={link.to} {...link} />)}
            </div>
            <div className="grid grid-cols-2 gap-1.5 border-t border-[var(--workspace-rule)] pt-1.5 sm:border-l sm:border-t-0 sm:pl-2 sm:pt-0 lg:mt-3 lg:grid-cols-1 lg:border-l-0 lg:border-t lg:pl-0 lg:pt-3">
              {resourceLinks.map((link) => <WorkspaceNavLink key={link.to} {...link} to={`${resources}${link.to}`} />)}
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
