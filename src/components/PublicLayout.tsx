import { useState, type ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ArrowRight, Menu, Sparkles, X } from 'lucide-react';
import { Logo } from './Logo';
import { useAuth } from '../context/AuthContext';
import { ScrollVineIndicator } from './nature/GrowingVine';
import { WaterRippleButton } from './nature/WaterRippleButton';
import { usePageTransition } from './nature/GlobalPageTransition';
import { LeafSilhouette } from './nature/LeafShapes';
import { motion, useReducedMotion } from 'framer-motion';

export function PublicLayout({ children }: { children: ReactNode }) {
  const reducedMotion = useReducedMotion();
  const [menuOpen, setMenuOpen] = useState(false);
  const { user } = useAuth();
  const { navigateWithLeaves } = usePageTransition();

  const navItems = [
    { to: '/', label: 'Home' },
    { to: '/about', label: 'About' },
    { to: '/how-it-works', label: 'How It Works' },
    { to: '/sdgs', label: 'Explore SDGs' },
    { to: '/community', label: 'Community' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5EA] text-[#17251E]">
      <ScrollVineIndicator />

      <header className="sticky top-0 z-40 bg-[#F7F5EA]/85 backdrop-blur-md border-b border-[#DCE8D5] overflow-visible">
        <svg aria-hidden="true" viewBox="0 0 1200 28" preserveAspectRatio="none" className="pointer-events-none absolute -top-2 left-0 z-50 h-5 w-full overflow-visible">
          <motion.path d="M-8 21 C120 4 196 30 310 14 S520 5 624 18 810 28 918 10 1080 8 1208 17" fill="none" stroke="#527d45" strokeWidth="2.4" strokeLinecap="round" initial={{ pathLength: reducedMotion ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: reducedMotion ? 0 : 2.4, ease: 'easeInOut' }} />
          {[145, 315, 485, 665, 830, 1000, 1120].map((x, i) => <motion.path key={x} d={`M${x} 15 q${i % 2 ? 8 : -8} -12 17 -9 q-3 10 -17 9`} fill="#6f9e58" stroke="#456d40" strokeWidth=".7" style={{ transformOrigin: `${x}px 15px` }} initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: .94, rotate: i % 2 ? 5 : -5 }} transition={{ duration: reducedMotion ? 0 : .5, delay: reducedMotion ? 0 : .35 + i * .18, ease: 'backOut' }} />)}
        </svg>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-18 flex items-center justify-between gap-4">
          <Link to="/" className="shrink-0" aria-label="EcoPulse Home">
            <Logo />
          </Link>

          <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `relative px-3.5 py-2 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? 'text-[#163D2B] font-bold bg-[#DCE8D5]/60'
                      : 'text-[#5C6E63] hover:text-[#163D2B] hover:bg-[#DCE8D5]/35'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span>{item.label}</span>
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-1 left-3 right-3 h-0.5 rounded-full bg-gradient-to-r from-[#245A3B] to-[#65A765]"
                      />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="hidden lg:flex items-center gap-3">
            {user ? (
              <WaterRippleButton
                type="button"
                variant="primary"
                onClick={() => navigateWithLeaves('/app')}
                className="px-4 py-2.5 rounded-xl text-sm font-semibold min-h-[44px]"
              >
                Open Dashboard <ArrowRight className="w-4 h-4" />
              </WaterRippleButton>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2.5 rounded-xl text-sm font-semibold text-[#163D2B] hover:bg-[#DCE8D5]/50 transition-colors min-h-[44px] inline-flex items-center"
                >
                  Login
                </Link>
                <WaterRippleButton
                  type="button"
                  variant="primary"
                  onClick={() => navigateWithLeaves('/register')}
                  className="px-4 py-2.5 rounded-xl text-sm font-semibold min-h-[44px]"
                >
                  Get Started <ArrowRight className="w-4 h-4" />
                </WaterRippleButton>
              </>
            )}
          </div>

          <button
            type="button"
            className="lg:hidden p-2.5 rounded-xl border border-[#DCE8D5] bg-white/80 text-[#163D2B] min-w-[44px] min-h-[44px] grid place-items-center"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {menuOpen && (
          <div className="lg:hidden border-t border-[#DCE8D5] bg-[#F7F5EA] px-4 py-4 space-y-1.5">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `block px-4 py-3 rounded-xl text-base font-medium min-h-[44px] ${
                    isActive ? 'bg-[#DCE8D5] text-[#163D2B] font-bold' : 'text-[#17251E] hover:bg-white/70'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <div className="pt-3 border-t border-[#DCE8D5] flex flex-col gap-2">
              {user ? (
                <Link
                  to="/app"
                  onClick={() => setMenuOpen(false)}
                  className="w-full text-center py-3 rounded-xl bg-[#163D2B] text-white font-semibold min-h-[44px]"
                >
                  Open Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMenuOpen(false)}
                    className="w-full text-center py-3 rounded-xl border border-[#DCE8D5] bg-white text-[#163D2B] font-semibold min-h-[44px]"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMenuOpen(false)}
                    className="w-full text-center py-3 rounded-xl bg-[#245A3B] text-white font-semibold min-h-[44px]"
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* Returning to the Forest Footer */}
      <footer className="relative overflow-hidden bg-gradient-to-b from-[#163D2B] to-[#0F2A1D] text-white mt-16">
        <div className="pointer-events-none absolute -top-8 -right-8 w-44 h-44 opacity-15 wind-sway-slow" aria-hidden="true">
          <LeafSilhouette variant={0} color="#B9D9A8" className="w-full h-full" />
        </div>
        <div className="pointer-events-none absolute bottom-4 -left-10 w-36 h-36 opacity-15 wind-sway" aria-hidden="true">
          <LeafSilhouette variant={3} color="#65A765" className="w-full h-full" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
            <div className="md:col-span-1 space-y-4">
              <Logo dark />
              <p className="text-sm text-[#DCE8D5] leading-relaxed">
                Small Actions. Massive Impact. A community-powered sustainability platform turning everyday habits into collective progress.
              </p>
              <p className="inline-flex items-center gap-2 text-xs text-[#B9D9A8] font-medium">
                <Sparkles className="w-3.5 h-3.5" /> Together, we can make every action count.
              </p>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#B9D9A8] mb-4">Platform</h3>
              <ul className="space-y-2.5 text-sm text-[#DCE8D5]">
                <li><Link to="/" className="eco-link hover:text-white">Home</Link></li>
                <li><Link to="/about" className="eco-link hover:text-white">About EcoPulse</Link></li>
                <li><Link to="/how-it-works" className="eco-link hover:text-white">How It Works</Link></li>
                <li><Link to="/sdgs" className="eco-link hover:text-white">Explore SDGs</Link></li>
                <li><Link to="/community" className="eco-link hover:text-white">Community Highlights</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#B9D9A8] mb-4">Features</h3>
              <ul className="space-y-2.5 text-sm text-[#DCE8D5]">
                <li><Link to="/app/coach" className="eco-link hover:text-white">AI Eco Coach</Link></li>
                <li><Link to="/sdgs/quiz" className="eco-link hover:text-white">SDG Knowledge Quiz</Link></li>
                <li><Link to="/app/simulator" className="eco-link hover:text-white">Ripple Simulator</Link></li>
                <li><Link to="/app/map" className="eco-link hover:text-white">Interactive Ripple Map</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#B9D9A8] mb-4">Trust & Legal</h3>
              <ul className="space-y-2.5 text-sm text-[#DCE8D5]">
                <li><Link to="/privacy" className="eco-link hover:text-white">Privacy Policy</Link></li>
                <li><Link to="/terms" className="eco-link hover:text-white">Terms of Service</Link></li>
                <li><Link to="/about#methodology" className="eco-link hover:text-white">Impact Methodology</Link></li>
              </ul>
            </div>
          </div>

          <div className="mt-12 pt-6 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#B9D9A8]">
            <span>© {new Date().getFullYear()} EcoPulse. All rights reserved.</span>
            <span>Environmental figures are transparent, factor-based estimates — not independently verified offsets.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
