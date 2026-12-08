import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Logo } from './Logo';
import { HeaderSearch, SearchOverlay } from './SearchBar';
import { useAuth } from '../context/AuthProvider';
import { API_URL, NAV_LINKS } from '../lib/config';
import { cn, initials } from '../lib/utils';
import { useLockBodyScroll } from '../hooks';
import {
  BookmarkIcon,
  ChevronDownIcon,
  ClockIcon,
  CloseIcon,
  ExternalLinkIcon,
  EyeIcon,
  LogOutIcon,
  MenuIcon,
  SearchIcon,
  UserIcon,
} from './icons';

const userLinks = [
  { label: 'My Library', to: '/library', icon: <BookmarkIcon className="h-4 w-4" /> },
  { label: 'Watchlist', to: '/library?tab=watchlist', icon: <BookmarkIcon className="h-4 w-4" /> },
  { label: 'Watched', to: '/library?tab=watched', icon: <EyeIcon className="h-4 w-4" /> },
  { label: 'History', to: '/library?tab=history', icon: <ClockIcon className="h-4 w-4" /> },
];

export function Header() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, loading, signOut } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [overlayOpen, setOverlayOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [drawerQuery, setDrawerQuery] = useState('');
  const menuRef = useRef<HTMLDivElement>(null);

  useLockBodyScroll(drawerOpen);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setDrawerOpen(false);
    setMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onPointerDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const solid = scrolled || location.pathname !== '/';

  const handleSignOut = async () => {
    setMenuOpen(false);
    setDrawerOpen(false);
    await signOut();
    navigate('/');
  };

  return (
    <header
      className={cn(
        'safe-top fixed inset-x-0 top-0 z-50 transition-colors duration-300',
        solid
          ? 'border-b border-white/10 bg-ink/85 backdrop-blur-xl'
          : 'bg-gradient-to-b from-black/80 via-black/30 to-transparent'
      )}
    >
      <div className="container-px flex h-16 items-center gap-2 lg:h-[72px] lg:gap-4">
        <Logo />

        <nav className="ml-4 hidden items-center gap-1 lg:flex" aria-label="Main">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) =>
                cn(
                  'rounded-lg px-3 py-2 text-sm font-medium transition',
                  isActive ? 'text-white' : 'text-zinc-400 hover:bg-white/[0.05] hover:text-white'
                )
              }
            >
              {link.label}
            </NavLink>
          ))}
          <a
            href={API_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-zinc-400 transition hover:bg-white/[0.05] hover:text-white"
          >
            API
            <ExternalLinkIcon className="h-3.5 w-3.5" />
          </a>
        </nav>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <div className="hidden md:block">
            <HeaderSearch />
          </div>
          <button
            type="button"
            onClick={() => setOverlayOpen(true)}
            aria-label="Search"
            className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-300 transition hover:bg-white/10 hover:text-white md:hidden"
          >
            <SearchIcon className="h-[18px] w-[18px]" />
          </button>

          {loading ? (
            <div className="skeleton h-9 w-9 rounded-full" />
          ) : user ? (
            <div ref={menuRef} className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                aria-label="Account menu"
                className="flex items-center gap-1.5 rounded-full p-0.5 transition hover:bg-white/10"
              >
                <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-accent text-xs font-bold text-white">
                  {user.avatar ? (
                    <img src={user.avatar} alt="" className="h-full w-full object-cover" />
                  ) : (
                    initials(user.username)
                  )}
                </span>
                <ChevronDownIcon className="hidden h-3.5 w-3.5 text-zinc-400 sm:block" />
              </button>

              <AnimatePresence>
                {menuOpen ? (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.15 }}
                    role="menu"
                    className="absolute right-0 top-11 w-60 overflow-hidden rounded-2xl border border-white/10 bg-surface p-1.5 shadow-card"
                  >
                    <div className="flex items-center gap-3 rounded-xl px-3 py-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent/15 text-sm font-bold text-accent">
                        {initials(user.username)}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-white">{user.username}</span>
                        <span className="block truncate text-[11px] text-zinc-500">{user.email}</span>
                      </span>
                    </div>
                    <div className="my-1 h-px bg-white/10" />
                    {userLinks.map((link) => (
                      <Link
                        key={link.to}
                        to={link.to}
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-zinc-300 transition hover:bg-white/[0.06] hover:text-white"
                      >
                        {link.icon}
                        {link.label}
                      </Link>
                    ))}
                    <div className="my-1 h-px bg-white/10" />
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleSignOut}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-zinc-300 transition hover:bg-white/[0.06] hover:text-white"
                    >
                      <LogOutIcon className="h-4 w-4" />
                      Logout
                    </button>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          ) : (
            <>
              <Link to="/login" className="btn-ghost hidden h-9 px-3 sm:inline-flex">
                Login
              </Link>
              <Link to="/signup" className="btn-primary h-9 px-3.5 text-xs sm:px-4 sm:text-sm">
                Sign up
              </Link>
            </>
          )}

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
            className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-200 transition hover:bg-white/10 lg:hidden"
          >
            <MenuIcon />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {drawerOpen ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-[75] lg:hidden"
          >
            <button
              type="button"
              aria-label="Close menu"
              className="absolute inset-0 bg-black/70 backdrop-blur-sm"
              onClick={() => setDrawerOpen(false)}
            />
            <motion.nav
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'tween', duration: 0.24, ease: 'easeOut' }}
              aria-label="Mobile"
              className="absolute inset-y-0 right-0 flex w-[86%] max-w-sm flex-col border-l border-white/10 bg-surface"
            >
              <div className="safe-top">
                <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
                  <Logo onClick={() => setDrawerOpen(false)} />
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(false)}
                    aria-label="Close menu"
                    className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-300 hover:bg-white/10 hover:text-white"
                  >
                    <CloseIcon />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto px-5 py-5 pb-[max(2rem,env(safe-area-inset-bottom))]">
                <form
                  role="search"
                  onSubmit={(event) => {
                    event.preventDefault();
                    const value = drawerQuery.trim();
                    setDrawerOpen(false);
                    setDrawerQuery('');
                    if (value) navigate(`/search?q=${encodeURIComponent(value)}`);
                  }}
                  className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-surface2 px-4 py-2.5"
                >
                  <SearchIcon className="h-4 w-4 shrink-0 text-zinc-400" />
                  <input
                    value={drawerQuery}
                    onChange={(event) => setDrawerQuery(event.target.value)}
                    placeholder="Search movies and shows"
                    aria-label="Search movies and shows"
                    type="search"
                    enterKeyHint="search"
                    className="h-8 w-full bg-transparent text-sm text-white placeholder:text-zinc-500 focus:outline-none"
                  />
                </form>

                <div className="mt-6 space-y-1">
                  {NAV_LINKS.map((link) => (
                    <NavLink
                      key={link.to}
                      to={link.to}
                      end={link.to === '/'}
                      onClick={() => setDrawerOpen(false)}
                      className={({ isActive }) =>
                        cn(
                          'block rounded-xl px-3 py-3 text-lg font-semibold transition',
                          isActive ? 'bg-white/[0.06] text-white' : 'text-zinc-300 hover:bg-white/[0.04] hover:text-white'
                        )
                      }
                    >
                      {link.label}
                    </NavLink>
                  ))}
                  <a
                    href={API_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 rounded-xl px-3 py-3 text-lg font-semibold text-zinc-300 transition hover:bg-white/[0.04] hover:text-white"
                  >
                    API
                    <ExternalLinkIcon className="h-4 w-4" />
                  </a>
                </div>

                <div className="mt-6 border-t border-white/10 pt-6">
                  {user ? (
                    <div>
                      <div className="mb-4 flex items-center gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-accent/15 text-sm font-bold text-accent">
                          {initials(user.username)}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-white">{user.username}</span>
                          <span className="block truncate text-xs text-zinc-500">{user.email}</span>
                        </span>
                      </div>
                      <div className="space-y-1">
                        {userLinks.map((link) => (
                          <Link
                            key={`drawer-${link.to}`}
                            to={link.to}
                            onClick={() => setDrawerOpen(false)}
                            className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-zinc-300 hover:bg-white/[0.05] hover:text-white"
                          >
                            {link.icon}
                            {link.label}
                          </Link>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={handleSignOut}
                        className="mt-2 flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-zinc-300 hover:bg-white/[0.05] hover:text-white"
                      >
                        <LogOutIcon className="h-4 w-4" />
                        Logout
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <Link to="/login" onClick={() => setDrawerOpen(false)} className="btn-secondary w-full">
                        <UserIcon className="h-4 w-4" />
                        Login
                      </Link>
                      <Link to="/signup" onClick={() => setDrawerOpen(false)} className="btn-primary w-full">
                        Create an account
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            </motion.nav>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <SearchOverlay open={overlayOpen} onClose={() => setOverlayOpen(false)} />
    </header>
  );
}
