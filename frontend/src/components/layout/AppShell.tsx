import React, { useState } from 'react';
import { Cpu, LogIn, Menu, Moon, Sparkles, Sun, User as UserIcon, X } from 'lucide-react';
import { CATEGORIES } from '../../data/catalog';
import { useAiTutor } from '../../features/ai-tutor/AiTutorContext';
import { AiTutorDrawer } from '../../features/ai-tutor/AiTutorDrawer';
import { useAuth } from '../../features/auth/AuthContext';

interface AppShellProps {
  currentPath: string;
  onNavigate: (route: string) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  children: React.ReactNode;
}

const NAV_LINKS = [
  { label: 'Home', route: '/' },
  { label: 'Basics', route: '/level-0' },
  { label: 'Analog', route: '/analog' },
  { label: 'Digital', route: '/digital' },
  { label: 'Mini Projects', route: '/mini-projects' },
  { label: 'Electro-Ground', route: '/electro-ground' },
];

export const AppShell: React.FC<AppShellProps> = ({
  currentPath,
  onNavigate,
  isDark,
  onToggleTheme,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { isOpen: tutorOpen, toggleTutor } = useAiTutor();
  const { user } = useAuth();

  const isActiveLink = (route: string) => {
    if (route === '/') return currentPath === '/';
    return currentPath === route || currentPath.startsWith(`${route}/`);
  };

  const handleLinkClick = (e: React.MouseEvent, route: string) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    onNavigate(route);
  };

  const userLabel = user?.displayName?.split(' ')[0] || user?.email?.split('@')[0] || 'Account';

  return (
    <div className="relative min-h-screen flex flex-col overflow-x-clip bg-[#eef3f9] text-slate-900 dark:bg-[#040812] dark:text-slate-100 transition-colors duration-300">
      {/* Innovative Illuminated Silicon & Copper PCB Substrate Backdrop */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        {/* Base directional substrate lighting (Ceramic Blueprint in Light / Deep Silicon + Copper in Dark) */}
        <div
          className="absolute inset-0 opacity-100 dark:opacity-0 transition-opacity duration-300"
          style={{
            background:
              'radial-gradient(ellipse 75% 55% at 15% 0%, rgba(14,165,233,0.14), transparent 65%), radial-gradient(ellipse 65% 50% at 88% 12%, rgba(245,158,11,0.11), transparent 60%), radial-gradient(ellipse 70% 55% at 50% 100%, rgba(16,185,129,0.09), transparent 65%)',
          }}
        />
        <div
          className="absolute inset-0 opacity-0 dark:opacity-100 transition-opacity duration-300"
          style={{
            background:
              'radial-gradient(ellipse 70% 55% at 12% 4%, rgba(6,182,212,0.18), transparent 62%), radial-gradient(ellipse 62% 52% at 90% 88%, rgba(245,158,11,0.14), transparent 58%), radial-gradient(ellipse 55% 48% at 72% 10%, rgba(16,185,129,0.11), transparent 60%)',
          }}
        />

        {/* Subtle Drifting Thermal/Oscilloscope Glow */}
        <div className="pcb-glow-drift absolute -top-28 left-[18%] w-[520px] h-[360px] rounded-full bg-cyan-400/12 dark:bg-cyan-500/12 blur-[120px]" />
        <div className="pcb-glow-drift absolute -bottom-32 right-[8%] w-[520px] h-[380px] rounded-full bg-amber-400/12 dark:bg-amber-500/10 blur-[130px]" />

        {/* Oscilloscope Precision Graticule Grid */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(15,23,42,0.045)_1px,transparent_1px),linear-gradient(to_bottom,rgba(15,23,42,0.045)_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,rgba(148,163,184,0.055)_1px,transparent_1px),linear-gradient(to_bottom,rgba(148,163,184,0.055)_1px,transparent_1px)] [background-size:48px_48px] [mask-image:radial-gradient(ellipse_92%_76%_at_50%_38%,#000_25%,transparent_100%)]" />

        {/* Etched 45° Copper & Cyan PCB Traces with Micro-Vias & Gliding Signal Pulses */}
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 w-full h-full opacity-[0.22] dark:opacity-[0.34]"
        >
          {/* Left Flank Copper/Cyan Bus Traces */}
          <g fill="none" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
            <path
              d="M -20,160 L 130,160 L 185,215 L 185,360 L 130,415 L 40,415"
              className="stroke-cyan-700/45 dark:stroke-cyan-400/35"
            />
            <path
              d="M -20,184 L 118,184 L 165,231 L 165,350 L 114,401"
              className="stroke-slate-500/35 dark:stroke-slate-400/25"
            />
            <path
              d="M 40,680 L 160,680 L 220,620 L 220,520 L 268,472"
              className="stroke-amber-600/45 dark:stroke-amber-400/35"
            />
            <path
              d="M -10,710 L 176,710 L 244,642 L 244,536"
              className="stroke-emerald-600/35 dark:stroke-emerald-400/28"
            />

            {/* Right Flank Copper/Cyan Bus Traces */}
            <path
              d="M 1460,190 L 1300,190 L 1245,245 L 1245,420 L 1315,490 L 1450,490"
              className="stroke-emerald-600/40 dark:stroke-emerald-400/32"
            />
            <path
              d="M 1460,218 L 1312,218 L 1268,262 L 1268,408 L 1326,466"
              className="stroke-slate-500/35 dark:stroke-slate-400/25"
            />
            <path
              d="M 1460,720 L 1285,720 L 1220,655 L 1220,545 L 1165,490"
              className="stroke-amber-600/45 dark:stroke-amber-400/35"
            />
            <path
              d="M 1460,748 L 1272,748 L 1198,674 L 1198,560"
              className="stroke-cyan-700/40 dark:stroke-cyan-400/30"
            />

            {/* Top Subtle Bridge Trace */}
            <path
              d="M 420,-10 L 420,44 L 472,96 L 680,96 L 728,48 L 960,48 L 1012,100"
              className="stroke-cyan-700/30 dark:stroke-cyan-400/22"
            />

            {/* Animated Signal Pulses Gliding Along Etched Traces */}
            <path
              d="M -20,160 L 130,160 L 185,215 L 185,360 L 130,415 L 40,415"
              className="pcb-pulse-a stroke-cyan-500 dark:stroke-cyan-300"
              strokeWidth="2.2"
            />
            <path
              d="M 1460,190 L 1300,190 L 1245,245 L 1245,420 L 1315,490 L 1450,490"
              className="pcb-pulse-b stroke-emerald-500 dark:stroke-emerald-300"
              strokeWidth="2.2"
            />
            <path
              d="M 1460,720 L 1285,720 L 1220,655 L 1220,545 L 1165,490"
              className="pcb-pulse-c stroke-amber-500 dark:stroke-amber-300"
              strokeWidth="2.2"
            />
          </g>

          {/* Precision Solder Pads & Micro-Vias */}
          {[
            { cx: 185, cy: 215, c: 'stroke-cyan-600/60 dark:stroke-cyan-300/60' },
            { cx: 40, cy: 415, c: 'stroke-cyan-600/60 dark:stroke-cyan-300/60' },
            { cx: 114, cy: 401, c: 'stroke-slate-500/50 dark:stroke-slate-400/45' },
            { cx: 268, cy: 472, c: 'stroke-amber-600/65 dark:stroke-amber-300/65' },
            { cx: 244, cy: 536, c: 'stroke-emerald-600/60 dark:stroke-emerald-300/55' },
            { cx: 1245, cy: 245, c: 'stroke-emerald-600/60 dark:stroke-emerald-300/60' },
            { cx: 1326, cy: 466, c: 'stroke-slate-500/50 dark:stroke-slate-400/45' },
            { cx: 1165, cy: 490, c: 'stroke-amber-600/65 dark:stroke-amber-300/65' },
            { cx: 1198, cy: 560, c: 'stroke-cyan-600/60 dark:stroke-cyan-300/60' },
            { cx: 1012, cy: 100, c: 'stroke-cyan-600/55 dark:stroke-cyan-300/50' },
          ].map((via) => (
            <g key={`${via.cx}-${via.cy}`}>
              <circle cx={via.cx} cy={via.cy} r="5.5" fill="none" className={via.c} strokeWidth="1.6" />
              <circle cx={via.cx} cy={via.cy} r="2" className="fill-slate-400/60 dark:fill-slate-300/50" />
            </g>
          ))}
        </svg>
      </div>

      {/* Floating Frosted Glass 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-40 pt-3.5 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto h-16 px-4 sm:px-6 rounded-2xl flex items-center justify-between gap-4 glass-panel">
          {/* Zone 1: Brand Mark + Single-Line Wordmark */}
          <a
            href="/"
            onClick={(e) => handleLinkClick(e, '/')}
            className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 group"
          >
            <span className="w-8 h-8 rounded-xl flex items-center justify-center bg-cyan-500/15 border border-cyan-500/30 dark:border-cyan-400/35 text-cyan-700 dark:text-cyan-300 dark:shadow-[0_0_20px_-4px_rgba(34,211,238,0.55)] transition-colors">
              <Cpu className="w-4 h-4" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-slate-950 dark:text-white">
              FluxLearn
            </span>
          </a>

          {/* Zone 2: Clean Single-Line Navigation Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-6 text-sm font-medium"
          >
            {NAV_LINKS.map((link) => {
              const active = isActiveLink(link.route);
              return (
                <a
                  key={link.route}
                  href={link.route}
                  aria-current={active ? 'page' : undefined}
                  onClick={(e) => handleLinkClick(e, link.route)}
                  className={`py-1.5 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                    active
                      ? 'border-cyan-600 dark:border-cyan-400 text-cyan-700 dark:text-cyan-300'
                      : 'border-transparent text-slate-600 dark:text-slate-300/85 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: AI Tutor, Account, Theme Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTutor}
              aria-label={tutorOpen ? 'Close AI Tutor' : 'Open AI Tutor'}
              aria-expanded={tutorOpen}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                tutorOpen
                  ? 'border-cyan-500/60 bg-cyan-500/18 text-cyan-900 dark:text-cyan-200'
                  : 'border-cyan-500/35 bg-gradient-to-r from-cyan-500/15 to-indigo-500/15 text-cyan-800 dark:text-cyan-200 hover:border-cyan-400/65 hover:from-cyan-500/22 hover:to-indigo-500/22'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-300" />
              <span className="hidden sm:inline">AI Tutor</span>
            </button>

            <a
              href="/login"
              onClick={(e) => handleLinkClick(e, '/login')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all whitespace-nowrap shrink-0 ${
                currentPath === '/login' || currentPath === '/signup'
                  ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-900 dark:text-emerald-200'
                  : 'border-slate-200/90 dark:border-white/[0.12] bg-white/80 dark:bg-white/[0.05] text-slate-800 dark:text-slate-100 hover:border-cyan-400/50'
              }`}
            >
              {user ? (
                <>
                  <UserIcon className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-300" />
                  <span className="hidden sm:inline max-w-[90px] truncate">{userLabel}</span>
                </>
              ) : (
                <>
                  <LogIn className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-300" />
                  <span className="hidden sm:inline">Sign In</span>
                </>
              )}
            </a>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to light glass theme' : 'Switch to dark glass theme'}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200/90 dark:border-white/[0.12] bg-white/80 dark:bg-white/[0.05] text-slate-800 dark:text-slate-100 hover:bg-white dark:hover:bg-white/[0.10] hover:border-cyan-400/50 dark:hover:border-cyan-400/35 transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isDark ? (
                <Sun className="w-3.5 h-3.5 text-amber-300" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-indigo-600" />
              )}
              <span className="hidden xl:inline">{isDark ? 'Light' : 'Dark'}</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden p-2 rounded-xl border border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-200 bg-white/80 dark:bg-white/5 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Responsive Mobile Frosted Glass Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden max-w-7xl mx-auto mt-2 rounded-2xl p-3 space-y-1 backdrop-blur-xl bg-white/90 dark:bg-slate-900/92 border border-slate-200/80 dark:border-white/10 shadow-lg">
            {NAV_LINKS.map((link) => {
              const active = isActiveLink(link.route);
              return (
                <a
                  key={link.route}
                  href={link.route}
                  aria-current={active ? 'page' : undefined}
                  onClick={(e) => handleLinkClick(e, link.route)}
                  className={`block px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                    active
                      ? 'bg-cyan-50 dark:bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-white/5'
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1">{children}</main>

      {/* Harmonized Frosted Glass Footer */}
      <footer className="relative z-10 border-t border-slate-200/70 dark:border-white/[0.08] bg-white/60 dark:bg-slate-950/60 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-2.5">
            <a
              href="/"
              onClick={(e) => handleLinkClick(e, '/')}
              className="font-display text-base font-bold text-slate-950 dark:text-white"
            >
              FluxLearn
            </a>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed max-w-xs">
              Interactive electronics learning and Electro-Ground virtual simulation workspace from Basics of Electronics to Analog &amp; Digital labs.
            </p>
            <div className="pt-1 flex flex-wrap gap-3">
              <a
                href="/electro-ground"
                onClick={(e) => handleLinkClick(e, '/electro-ground')}
                className="text-xs font-semibold text-cyan-700 dark:text-cyan-300 hover:underline"
              >
                Electro-Ground →
              </a>
              <a
                href="/mini-projects"
                onClick={(e) => handleLinkClick(e, '/mini-projects')}
                className="text-xs font-semibold text-amber-700 dark:text-amber-300 hover:underline"
              >
                Mini Projects →
              </a>
            </div>
          </div>

          <div className="space-y-2.5">
            <a
              href="/level-0"
              onClick={(e) => handleLinkClick(e, '/level-0')}
              className="text-xs font-semibold text-slate-900 dark:text-slate-100 hover:text-cyan-700 dark:hover:text-cyan-300 transition-colors"
            >
              Basics of Electronics
            </a>
            <ul className="space-y-1.5">
              <li>
                <a
                  href="/level-0"
                  onClick={(e) => handleLinkClick(e, '/level-0')}
                  className="text-xs text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-slate-100 transition-colors"
                >
                  Interactive Breadboard X-Ray
                </a>
              </li>
              <li>
                <a
                  href="/level-0"
                  onClick={(e) => handleLinkClick(e, '/level-0')}
                  className="text-xs text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-slate-100 transition-colors"
                >
                  Basic Components Encyclopedia
                </a>
              </li>
              <li>
                <a
                  href="/level-0"
                  onClick={(e) => handleLinkClick(e, '/level-0')}
                  className="text-xs text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-slate-100 transition-colors"
                >
                  Resistor Color Code &amp; E12 Series
                </a>
              </li>
            </ul>
          </div>

          {CATEGORIES.filter((cat) => cat.id === 'analog' || cat.id === 'digital').map((cat) => (
            <div key={cat.id} className="space-y-2.5">
              <a
                href={cat.route}
                onClick={(e) => handleLinkClick(e, cat.route)}
                className="text-xs font-semibold text-slate-900 dark:text-slate-100 hover:text-cyan-700 dark:hover:text-cyan-300 transition-colors"
              >
                {cat.title}
              </a>
              <ul className="space-y-1.5">
                {cat.items.map((item) => (
                  <li key={item.id}>
                    <a
                      href={item.route}
                      onClick={(e) => handleLinkClick(e, item.route)}
                      className="text-xs text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-slate-100 transition-colors"
                    >
                      {item.title}
                    </a>
                  </li>
                ))}
                {cat.id === 'digital' ? (
                  <>
                    <li>
                      <a
                        href="/digital/build-logic-diagram"
                        onClick={(e) => handleLinkClick(e, '/digital/build-logic-diagram')}
                        className="text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:underline transition-colors"
                      >
                        Electro-Ground: Logic Gate Diagram →
                      </a>
                    </li>
                    <li>
                      <a
                        href="/digital/build-board-sim"
                        onClick={(e) => handleLinkClick(e, '/digital/build-board-sim')}
                        className="text-xs font-semibold text-cyan-700 dark:text-cyan-300 hover:underline transition-colors"
                      >
                        Electro-Ground: Board Simulation →
                      </a>
                    </li>
                  </>
                ) : (
                  <li>
                    <a
                      href={`${cat.route}/build-your-own`}
                      onClick={(e) => handleLinkClick(e, `${cat.route}/build-your-own`)}
                      className="text-xs font-semibold text-cyan-700 dark:text-cyan-300 hover:underline transition-colors"
                    >
                      Build with Electro-Ground →
                    </a>
                  </li>
                )}
              </ul>
            </div>
          ))}
        </div>

        <div className="border-t border-slate-200/60 dark:border-white/[0.06]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>FluxLearn — Virtual Electronics Learning Platform</span>
            <span>Interactive simulations &amp; Electro-Ground circuit console</span>
          </div>
        </div>
      </footer>

      <AiTutorDrawer />
    </div>
  );
};
