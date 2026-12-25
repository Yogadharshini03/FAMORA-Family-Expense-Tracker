import React, { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeftRight,
  Bell,
  Bot,
  CalendarDays,
  CreditCard,
  Eye,
  EyeOff,
  FileBarChart2,
  Landmark,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  PiggyBank,
  Plus,
  Search,
  Settings,
  Sun,
  Target,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { api } from '../services/api';
import { FamoraLogo } from './ui';
import { cx, formatCurrency } from '../utils/format';

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/transactions', label: 'Transactions', icon: ArrowLeftRight },
      { to: '/ai-assistant', label: 'AI Assistant', icon: Bot, badge: 'AI' },
    ],
  },
  {
    label: 'Wealth & Planning',
    items: [
      { to: '/budgets', label: 'Smart Budgets', icon: PiggyBank },
      { to: '/savings', label: 'Savings Goals', icon: Target },
      { to: '/loans', label: 'Loans & EMIs', icon: Landmark },
      { to: '/bills', label: 'Bills & Subs', icon: CreditCard },
    ],
  },
  {
    label: 'Household',
    items: [
      { to: '/family', label: 'Family Hub', icon: Users },
      { to: '/reports', label: 'Reports', icon: FileBarChart2 },
      { to: '/calendar', label: 'Calendar', icon: CalendarDays },
    ],
  },
  {
    label: 'System',
    items: [
      { to: '/notifications', label: 'Notifications', icon: Bell },
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

const MOBILE_NAV = [
  { to: '/dashboard', label: 'Home', icon: LayoutDashboard },
  { to: '/transactions', label: 'Txns', icon: ArrowLeftRight },
  { to: '/ai-assistant', label: 'AI', icon: Bot },
  { to: '/budgets', label: 'Budgets', icon: PiggyBank },
  { to: '/settings', label: 'More', icon: Settings },
];

export default function AppShell() {
  const { user, family, currency, hideAmounts, setHideAmounts, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('famora_sidebar_collapsed') === '1');
  const [unreadCount, setUnreadCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef(null);

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('famora_sidebar_collapsed', next ? '1' : '0');
      return next;
    });
  };

  useEffect(() => { setDrawerOpen(false); }, [location.pathname]);

  useEffect(() => {
    api.get('/notifications')
      .then((d) => setUnreadCount(d?.unreadCount || 0))
      .catch(() => {});
  }, [location.pathname]);

  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) { setSearchResults(null); return; }
    const timer = setTimeout(() => {
      api.get(`/search?q=${encodeURIComponent(q)}`)
        .then((d) => { setSearchResults(d); setSearchOpen(true); })
        .catch(() => {});
    }, 220);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    const onDocClick = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const hasResults =
    searchResults &&
    (searchResults.transactions?.length ||
      searchResults.bills?.length ||
      searchResults.goals?.length ||
      searchResults.loans?.length);

  const SidebarBody = ({ isMobile = false }) => {
    const mini = !isMobile && collapsed;
    return (
      <div className="flex h-full flex-col">
        {/* Brand Header */}
        <div className={cx('flex h-16 items-center border-b border-slate-200/70 dark:border-white/[0.06]', mini ? 'justify-center px-2' : 'justify-between px-5')}>
          <FamoraLogo size="sm" showTagline={!mini} collapsed={mini} />
          {isMobile ? (
            <button onClick={() => setDrawerOpen(false)} className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10">
              <X className="h-5 w-5" />
            </button>
          ) : !mini && (
            <button
              onClick={toggleCollapse}
              title="Collapse sidebar"
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/[0.06] dark:hover:text-white"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Workspace Pill */}
        {!mini && (
          <div className="px-4 pt-4 pb-1">
            <div className="rounded-xl border border-emerald-500/20 bg-gradient-to-br from-emerald-500/[0.09] via-transparent to-violet-500/[0.09] px-3.5 py-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[9.5px] font-bold uppercase tracking-[0.12em] text-emerald-500">Workspace</span>
                <span className="rounded bg-white/60 px-1.5 py-0.5 text-[9.5px] font-bold text-slate-600 dark:bg-white/[0.07] dark:text-slate-300">
                  {currency}
                </span>
              </div>
              <div className="mt-1 truncate text-sm font-bold text-slate-900 dark:text-white">
                {family?.name || 'My Family'}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {user?.role === 'ADMIN' ? 'Family Admin' : 'Member'}
              </div>
            </div>
          </div>
        )}

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              {!mini && (
                <div className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400 dark:text-slate-500">
                  {group.label}
                </div>
              )}
              <div className="space-y-0.5">
                {group.items.map(({ to, label, icon: Icon, badge }) => (
                  <NavLink
                    key={to}
                    to={to}
                    title={mini ? label : undefined}
                    className={({ isActive }) =>
                      cx(
                        'relative group flex items-center rounded-xl py-2.5 text-[13.5px] font-medium transition-all duration-150',
                        mini ? 'justify-center px-2' : 'justify-between px-3',
                        isActive
                          ? 'text-emerald-600 dark:text-emerald-300 bg-emerald-500/[0.11] ring-1 ring-emerald-500/20'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.04] dark:hover:text-white'
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <motion.span
                            layoutId={isMobile ? 'mob-active-bar' : 'desk-active-bar'}
                            className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-emerald-500"
                          />
                        )}
                        <span className="flex items-center gap-3">
                          <Icon className="h-[18px] w-[18px] shrink-0" />
                          {!mini && <span>{label}</span>}
                        </span>
                        {!mini && badge && (
                          <span className="rounded-md bg-violet-500/15 px-1.5 py-0.5 text-[9.5px] font-bold text-violet-500 dark:text-violet-300">
                            {badge}
                          </span>
                        )}
                        {to === '/notifications' && unreadCount > 0 && (
                          <span
                            className={cx(
                              'flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-500 px-1 text-[9.5px] font-bold text-white',
                              mini && 'absolute right-1.5 top-1.5'
                            )}
                          >
                            {unreadCount}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        {/* Expand button when collapsed */}
        {mini && (
          <div className="flex justify-center pb-2">
            <button
              onClick={toggleCollapse}
              title="Expand sidebar"
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/[0.06] dark:hover:text-white"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* User Footer */}
        <div className="border-t border-slate-200/70 dark:border-white/[0.06] p-3">
          <div className={cx('flex items-center gap-2.5 rounded-xl px-2 py-2', mini && 'justify-center')}>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-violet-600 text-xs font-bold text-white shadow-sm">
              {(user?.fullName || 'U').slice(0, 2).toUpperCase()}
            </div>
            {!mini && (
              <>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-bold text-slate-900 dark:text-white">
                    {user?.fullName}
                  </div>
                  <div className="truncate text-[10.5px] text-slate-500 dark:text-slate-400">
                    {user?.email}
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  title="Sign out"
                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-500"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#F6F8FC] dark:bg-[#050A18] famora-mesh flex">
      {/* Desktop Sidebar */}
      <aside
        className={cx(
          'no-print hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 z-30 border-r border-slate-200/80 bg-white/85 backdrop-blur-xl transition-all duration-200 dark:border-white/[0.06] dark:bg-[#060C1D]/90',
          collapsed ? 'lg:w-[76px]' : 'lg:w-[260px]'
        )}
      >
        <SidebarBody />
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
              className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', damping: 28, stiffness: 320 }}
              className="relative z-10 h-full w-72 max-w-[82vw] border-r border-white/10 bg-white dark:bg-[#060C1D]"
            >
              <SidebarBody isMobile />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Column */}
      <div className={cx('flex-1 flex flex-col min-w-0 transition-all duration-200', collapsed ? 'lg:pl-[76px]' : 'lg:pl-[260px]')}>
        <header className="no-print sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/80 px-4 sm:px-6 backdrop-blur-xl dark:border-white/[0.06] dark:bg-[#050A18]/80">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden rounded-xl border border-slate-200 p-2 text-slate-600 dark:border-white/10 dark:text-slate-300"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div ref={searchRef} className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => searchResults && setSearchOpen(true)}
                placeholder="Search transactions, bills, goals..."
                className="w-full rounded-xl border border-slate-200 bg-slate-100/70 py-2 pl-10 pr-4 text-sm text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-emerald-500 focus:bg-white dark:border-white/[0.07] dark:bg-white/[0.04] dark:text-slate-100 dark:focus:bg-[#0A1329]"
              />
              <AnimatePresence>
                {searchOpen && searchQuery.trim() && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    className="absolute left-0 right-0 mt-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl dark:border-white/10 dark:bg-[#0A1329] z-50 max-h-96 overflow-y-auto"
                  >
                    {!hasResults ? (
                      <div className="py-6 text-center text-xs text-slate-500">No matches for "{searchQuery}"</div>
                    ) : (
                      <div className="space-y-3">
                        {['transactions', 'bills', 'goals', 'loans'].map((group) => {
                          const list = searchResults[group] || [];
                          if (!list.length) return null;
                          return (
                            <div key={group}>
                              <div className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">{group}</div>
                              {list.map((item) => (
                                <button
                                  key={`${group}-${item.id}`}
                                  onClick={() => {
                                    setSearchOpen(false);
                                    setSearchQuery('');
                                    navigate(item.href || item.route || '/dashboard');
                                  }}
                                  className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-sm transition hover:bg-slate-100 dark:hover:bg-white/[0.05]"
                                >
                                  <span className="truncate font-medium">{item.title}</span>
                                  <span className="ml-2 shrink-0 text-xs font-semibold text-emerald-500 tabular-nums">
                                    {formatCurrency(item.amount, currency)}
                                  </span>
                                </button>
                              ))}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate('/transactions')}
              className="hidden sm:inline-flex btn-primary !py-2 !px-3.5 !text-xs"
            >
              <Plus className="h-3.5 w-3.5" /> Quick Add
            </button>
            <button
              onClick={() => setHideAmounts((v) => !v)}
              title={hideAmounts ? 'Show amounts' : 'Hide amounts'}
              className="rounded-xl border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100 dark:border-white/[0.09] dark:text-slate-300 dark:hover:bg-white/[0.06]"
            >
              {hideAmounts ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
            <button
              onClick={toggleTheme}
              title="Toggle theme"
              className="rounded-xl border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100 dark:border-white/[0.09] dark:text-slate-300 dark:hover:bg-white/[0.06]"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              onClick={() => navigate('/notifications')}
              title="Notifications"
              className="relative rounded-xl border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100 dark:border-white/[0.09] dark:text-slate-300 dark:hover:bg-white/[0.06]"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-500 px-1 text-[9px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-10 max-w-[1520px] w-full mx-auto">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="no-print fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-slate-200 bg-white/95 py-2 backdrop-blur-xl lg:hidden dark:border-white/[0.08] dark:bg-[#060C1D]/95">
        {MOBILE_NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cx(
                'flex flex-col items-center gap-0.5 rounded-xl px-3 py-1 text-[10px] font-semibold transition',
                isActive ? 'text-emerald-500' : 'text-slate-500 dark:text-slate-400'
              )
            }
          >
            <Icon className="h-5 w-5" />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
