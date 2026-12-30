import { useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Award,
  BookOpen,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Plus,
  Settings,
  Sparkles,
  Target,
  UserRound,
  Users,
  Waves,
  X,
  Zap,
} from 'lucide-react';
import { Logo } from './Logo';
import { ElementalAvatar } from './ElementalAvatar';
import { useAuth } from '../context/AuthContext';
import { ScrollVineIndicator } from './nature/GrowingVine';
import { WaterRippleButton } from './nature/WaterRippleButton';
import { NatureBackground, type NatureEnvironment } from './nature/NatureBackground';

interface AppLayoutProps {
  children: ReactNode;
  onQuickLog?: () => void;
}

export function AppLayout({ children, onQuickLog }: AppLayoutProps) {
  const { user, isDemoMode, logout } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const environment: NatureEnvironment = location.pathname.startsWith('/app/coach')
    ? 'greenhouse'
    : location.pathname.startsWith('/app/simulator') || location.pathname.startsWith('/app/map')
    ? 'water'
    : location.pathname.startsWith('/app/challenges')
    ? 'canopy'
    : location.pathname.startsWith('/app/profile') || location.pathname.startsWith('/app/settings')
    ? 'garden'
    : location.pathname.startsWith('/app/communities') || location.pathname.startsWith('/app/activities')
    ? 'urban-green'
    : 'forest';

  const navItems = [
    { to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/app/coach', label: 'AI Eco Coach', icon: Sparkles },
    { to: '/app/activities', label: 'Activities', icon: Activity },
    { to: '/app/communities', label: 'Communities', icon: Users },
    { to: '/app/map', label: 'Ripple Map', icon: MapPin },
    { to: '/app/challenges', label: 'Challenges & Ranks', icon: Target },
    { to: '/app/achievements', label: 'Achievements', icon: Award },
    { to: '/app/simulator', label: 'Ripple Simulator', icon: Waves },
    { to: '/sdgs', label: 'Explore SDGs', icon: BookOpen },
  ];

  const bottomItems = [
    { to: '/app/profile', label: 'Profile', icon: UserRound },
    { to: '/app/settings', label: 'Settings', icon: Settings },
  ];

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <div className="min-h-screen bg-[#F7F5EA] text-[#17251E] flex relative">
      <NatureBackground environment={environment} />
      <ScrollVineIndicator />
      {/* Desktop & Mobile Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-[#E5EAE2] flex flex-col transition-transform duration-200 lg:translate-x-0 ${
          drawerOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-[#EEF1EC]">
          <Link to="/" onClick={() => setDrawerOpen(false)}>
            <Logo />
          </Link>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="lg:hidden p-2 rounded-lg text-[#68776D] min-w-[40px] min-h-[40px] grid place-items-center"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Authenticated navigation">
          <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#68776D]">EcoPulse Action</div>
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setDrawerOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors min-h-[44px] ${
                  isActive
                    ? 'bg-[#E8F5EC] text-[#123D30] font-bold'
                    : 'text-[#68776D] hover:bg-[#F7F8F3] hover:text-[#123D30]'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}

          <div className="px-3 pt-4 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#68776D]">Account</div>
          {bottomItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setDrawerOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors min-h-[44px] ${
                  isActive
                    ? 'bg-[#E8F5EC] text-[#123D30] font-bold'
                    : 'text-[#68776D] hover:bg-[#F7F8F3] hover:text-[#123D30]'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-[#EEF1EC] space-y-2">
          <Link to="/app/profile" onClick={() => setDrawerOpen(false)} className="flex items-center gap-3 px-2 py-1.5 rounded-xl hover:bg-[#F7F8F3] transition-colors">
            <ElementalAvatar avatarUrl={user?.avatarUrl} name={user?.name || 'You'} size="sm" />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-[#123D30] truncate">{user?.name}</div>
              <div className="text-[11px] text-[#68776D] flex items-center gap-1">
                <Award className="w-3 h-3 text-[#25834D]" /> {user?.level?.name || 'Seedling'}
              </div>
            </div>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-[#68776D] hover:bg-red-50 hover:text-red-700 transition-colors min-h-[40px]"
          >
            <LogOut className="w-4 h-4" /> Sign out
          </button>
        </div>
      </aside>

      {drawerOpen && (
        <button
          type="button"
          aria-label="Close menu backdrop"
          onClick={() => setDrawerOpen(false)}
          className="fixed inset-0 z-30 bg-[#123D30]/40 lg:hidden"
        />
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 bg-white/90 backdrop-blur-md border-b border-[#E5EAE2] px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-[#E5EAE2] text-[#123D30] min-w-[44px] min-h-[44px] grid place-items-center"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-bold text-[#123D30] hidden sm:inline">EcoPulse Action</span>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFFDF6] border border-[#F0ECE0] text-xs font-bold text-[#9C722B]">
              <Zap className="w-3.5 h-3.5 fill-current" />
              <span>{(user?.ecoPoints ?? 0).toLocaleString()}</span>
              <span className="font-normal text-[#68776D]">pts</span>
            </div>
            {onQuickLog && (
              <WaterRippleButton
                type="button"
                variant="primary"
                onClick={onQuickLog}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold min-h-[40px]"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">Log Activity</span>
              </WaterRippleButton>
            )}
          </div>
        </header>

        {isDemoMode && (
          <div className="bg-[#FFF8E6] border-b border-[#F2DFB3] px-4 sm:px-6 py-2 text-xs text-[#7A571A] flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>Demo Mode Active:</strong> Sample figures and illustrative estimates are shown. Connect PostgreSQL & sign in to persist real activities.
            </span>
            <Link to="/register" className="font-bold underline hover:text-[#123D30]">
              Create Real Account
            </Link>
          </div>
        )}

        <main className="relative z-10 flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
