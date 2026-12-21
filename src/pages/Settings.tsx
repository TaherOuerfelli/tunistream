import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';
import { useAuth } from '../context/AuthContext';
import { useUserData } from '../context/UserDataContext';

type SectionId = 'appearance' | 'language' | 'playback' | 'account';

interface ThemeOption {
  id: string;
  label: string;
  description: string;
}

interface LanguageOption {
  code: string;
  label: string;
  nativeLabel: string;
  available: boolean;
  dir?: 'ltr' | 'rtl';
}

const THEME_OPTIONS: ThemeOption[] = [
  { id: 'dark', label: 'Default', description: 'Dark' },
  { id: 'nord', label: 'Light', description: 'Nord' },
  { id: 'black', label: 'Black', description: 'OLED' },
  { id: 'sunset', label: 'Sunset', description: 'Warm' },
  { id: 'cyberpunk', label: 'Cyberpunk', description: 'Bold' },
  { id: 'synthwave', label: 'Synthwave', description: 'Neon' },
  { id: 'aqua', label: 'Aqua', description: 'Ocean' },
];

const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'en', label: 'English', nativeLabel: 'English', available: true, dir: 'ltr' },
  { code: 'ar', label: 'Arabic', nativeLabel: 'العربية', available: false, dir: 'rtl' },
  { code: 'fr', label: 'French', nativeLabel: 'Français', available: false, dir: 'ltr' },
];

const NAV_ITEMS: { id: SectionId; label: string; icon: React.ReactNode }[] = [
  {
    id: 'appearance',
    label: 'Appearance',
    icon: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-4 h-4 shrink-0"
        aria-hidden="true"
      >
        <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
        <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
        <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
        <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
        <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z" />
      </svg>
    ),
  },
  {
    id: 'language',
    label: 'Language',
    icon: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-4 h-4 shrink-0"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="10" />
        <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
        <path d="M2 12h20" />
      </svg>
    ),
  },
  {
    id: 'playback',
    label: 'Playback',
    icon: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-4 h-4 shrink-0"
        aria-hidden="true"
      >
        <rect x="2" y="4" width="20" height="16" rx="2" />
        <path d="M7 15h4M15 15h2M7 11h2M13 11h4" />
      </svg>
    ),
  },
  {
    id: 'account',
    label: 'Account & Sync',
    icon: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-4 h-4 shrink-0"
        aria-hidden="true"
      >
        <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
      </svg>
    ),
  },
];

const Settings: React.FC = () => {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { theme, setTheme, bookmarks, mediaData, syncing } = useUserData();

  const [activeSection, setActiveSection] = useState<SectionId>('appearance');
  const [selectedLang, setSelectedLang] = useState<string>('en');
  const [langMenuOpen, setLangMenuOpen] = useState<boolean>(false);

  const langMenuRef = useRef<HTMLDivElement>(null);
  const isManualScrollRef = useRef<boolean>(false);
  const scrollLockTimeoutRef = useRef<number | null>(null);
  const sectionRefs = useRef<Record<SectionId, HTMLElement | null>>({
    appearance: null,
    language: null,
    playback: null,
    account: null,
  });

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  // Track active section while scrolling
  useEffect(() => {
    let ticking = false;
    const sectionOrder: SectionId[] = ['appearance', 'language', 'playback', 'account'];

    const updateActiveSection = () => {
      ticking = false;
      if (isManualScrollRef.current) return;

      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24;
      if (atBottom) {
        setActiveSection('account');
        return;
      }

      let current: SectionId = 'appearance';
      for (const id of sectionOrder) {
        const el = sectionRefs.current[id];
        if (!el) continue;
        if (el.getBoundingClientRect().top <= 160) {
          current = id;
        }
      }
      setActiveSection(current);
    };

    const handleScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateActiveSection);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    updateActiveSection();

    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (scrollLockTimeoutRef.current !== null) {
        window.clearTimeout(scrollLockTimeoutRef.current);
      }
    };
  }, []);

  // Close language menu on outside click or Escape key
  useEffect(() => {
    if (!langMenuOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(event.target as Node)) {
        setLangMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setLangMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [langMenuOpen]);

  const scrollToSection = (id: SectionId) => {
    setActiveSection(id);
    isManualScrollRef.current = true;
    if (scrollLockTimeoutRef.current !== null) {
      window.clearTimeout(scrollLockTimeoutRef.current);
    }
    const el = sectionRefs.current[id];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    scrollLockTimeoutRef.current = window.setTimeout(() => {
      isManualScrollRef.current = false;
    }, 700);
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/Home', { replace: true });
  };

  const activeTheme = THEME_OPTIONS.find((t) => t.id === theme) ?? THEME_OPTIONS[0];
  const currentLang = LANGUAGE_OPTIONS.find((l) => l.code === selectedLang) ?? LANGUAGE_OPTIONS[0];
  const historyCount = Object.keys(mediaData).length;
  const avatarInitial = (user?.email?.[0] || 'U').toUpperCase();

  return (
    <div className="drawer">
      <input id="my-drawer" type="checkbox" className="drawer-toggle" />
      <div className="drawer-content min-h-screen flex flex-col bg-base-100 text-base-content">
        <Header surface="base" />

        <div className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          {/* Page Header */}
          <div className="mb-6 sm:mb-8">
            <Link
              to="/Home"
              className="inline-flex items-center gap-1.5 text-sm text-base-content/60 hover:text-base-content transition-colors mb-3"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-4 h-4"
                aria-hidden="true"
              >
                <path d="m15 18-6-6 6-6" />
              </svg>
              Back to Home
            </Link>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">Settings</h1>
            <p className="text-sm sm:text-base text-base-content/70 mt-1.5">
              Customize your appearance, language, playback, and account preferences.
            </p>
          </div>

          {/* Mobile horizontal quick-nav */}
          <nav
            aria-label="Settings sections"
            className="flex md:hidden gap-2 overflow-x-auto pb-1 mb-6 -mx-1 px-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollToSection(item.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors border ${
                    isActive
                      ? 'bg-primary text-primary-content border-primary'
                      : 'bg-base-200 text-base-content/75 border-base-content/10 hover:text-base-content'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Main layout */}
          <div className="flex flex-col md:flex-row gap-6 lg:gap-8 items-start">
            {/* Desktop sidebar navigation */}
            <aside className="hidden md:block w-56 lg:w-64 shrink-0 sticky top-24">
              <nav
                aria-label="Settings sections"
                className="bg-base-200 border border-base-content/10 rounded-2xl p-2 shadow-sm"
              >
                <ul className="flex flex-col gap-1">
                  {NAV_ITEMS.map((item) => {
                    const isActive = activeSection === item.id;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => scrollToSection(item.id)}
                          aria-current={isActive ? 'location' : undefined}
                          className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors text-left ${
                            isActive
                              ? 'bg-primary/15 text-primary'
                              : 'text-base-content/75 hover:bg-base-300/70 hover:text-base-content'
                          }`}
                        >
                          {item.icon}
                          <span>{item.label}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </nav>
            </aside>

            {/* Content panels */}
            <div className="flex-1 min-w-0 w-full space-y-6">
              {/* Appearance Section */}
              <section
                id="appearance"
                ref={(el) => {
                  sectionRefs.current.appearance = el;
                }}
                aria-labelledby="appearance-heading"
                className="bg-base-200 border border-base-content/10 rounded-2xl p-5 sm:p-7 shadow-sm scroll-mt-24"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 mb-5 border-b border-base-content/10">
                  <div>
                    <h2 id="appearance-heading" className="text-xl sm:text-2xl font-bold">
                      Appearance
                    </h2>
                    <p className="text-sm text-base-content/70 mt-1">
                      Choose a color theme for the interface.
                      {user ? ' Synced to your account.' : ' Saved on this device.'}
                    </p>
                  </div>
                  <span className="badge bg-primary/15 text-primary border border-primary/25 text-xs font-medium px-3 py-2.5">
                    Active: {activeTheme.label}
                  </span>
                </div>

                <div
                  role="radiogroup"
                  aria-label="Color theme"
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5"
                >
                  {THEME_OPTIONS.map((option) => {
                    const isSelected = theme === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => setTheme(option.id)}
                        className={`group text-left rounded-xl p-3 border transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                          isSelected
                            ? 'bg-base-100 border-primary ring-2 ring-primary/30 shadow-md'
                            : 'bg-base-300/40 border-base-content/10 hover:border-base-content/30 hover:bg-base-100/70'
                        }`}
                      >
                        {/* Scoped live DaisyUI theme preview */}
                        <div
                          data-theme={option.id}
                          className="rounded-lg overflow-hidden border border-base-content/10 bg-base-100 mb-3"
                        >
                          <div className="grid grid-cols-12 h-14">
                            <div className="col-span-3 bg-base-300 p-1.5 flex flex-col justify-between">
                              <div className="w-full h-1.5 rounded-full bg-base-content/25" />
                              <div className="space-y-1">
                                <div className="w-4/5 h-1 rounded-full bg-primary" />
                                <div className="w-3/5 h-1 rounded-full bg-base-content/20" />
                              </div>
                            </div>
                            <div className="col-span-9 bg-base-100 p-2 flex flex-col justify-between">
                              <div className="flex items-center justify-between">
                                <div className="w-10 h-1.5 rounded-full bg-base-content/70" />
                                <div className="flex gap-1">
                                  <span className="w-2.5 h-2.5 rounded-full bg-primary" />
                                  <span className="w-2.5 h-2.5 rounded-full bg-secondary" />
                                  <span className="w-2.5 h-2.5 rounded-full bg-accent" />
                                  <span className="w-2.5 h-2.5 rounded-full bg-neutral" />
                                </div>
                              </div>
                              <div className="grid grid-cols-3 gap-1">
                                <div className="h-3.5 rounded bg-base-200" />
                                <div className="h-3.5 rounded bg-base-200" />
                                <div className="h-3.5 rounded bg-base-200" />
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 px-0.5">
                          <div className="min-w-0">
                            <div className="font-semibold text-sm leading-tight truncate">
                              {option.label}
                            </div>
                            <div className="text-xs text-base-content/60 mt-0.5">
                              {option.description}
                            </div>
                          </div>
                          <span
                            className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                              isSelected
                                ? 'bg-primary text-primary-content'
                                : 'border border-base-content/25 bg-transparent'
                            }`}
                            aria-hidden="true"
                          >
                            {isSelected && (
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="3"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className="w-3 h-3"
                              >
                                <polyline points="20 6 9 17 4 12" />
                              </svg>
                            )}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Language Section */}
              <section
                id="language"
                ref={(el) => {
                  sectionRefs.current.language = el;
                }}
                aria-labelledby="language-heading"
                className="bg-base-200 border border-base-content/10 rounded-2xl p-5 sm:p-7 shadow-sm scroll-mt-24"
              >
                <div className="pb-4 mb-5 border-b border-base-content/10">
                  <h2 id="language-heading" className="text-xl sm:text-2xl font-bold">
                    Language
                  </h2>
                  <p className="text-sm text-base-content/70 mt-1">
                    Select the display language for the application.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="font-medium text-sm sm:text-base">Display language</p>
                    <p className="text-xs sm:text-sm text-base-content/60 mt-0.5">
                      Additional languages are currently being translated.
                    </p>
                  </div>

                  <div ref={langMenuRef} className="relative w-full sm:w-56">
                    <button
                      type="button"
                      onClick={() => setLangMenuOpen((prev) => !prev)}
                      aria-haspopup="listbox"
                      aria-expanded={langMenuOpen}
                      className={`flex items-center justify-between w-full h-11 px-4 rounded-xl border bg-base-100 text-base-content hover:bg-base-300/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors text-sm font-medium ${
                        langMenuOpen
                          ? 'border-primary ring-2 ring-primary/25'
                          : 'border-base-content/20 hover:border-base-content/40'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="w-4 h-4 opacity-75"
                          aria-hidden="true"
                        >
                          <circle cx="12" cy="12" r="10" />
                          <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
                          <path d="M2 12h20" />
                        </svg>
                        <span>{currentLang.nativeLabel}</span>
                      </span>
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className={`w-4 h-4 opacity-60 transition-transform duration-150 ${
                          langMenuOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      >
                        <path d="m6 9 6 6 6-6" />
                      </svg>
                    </button>

                    {langMenuOpen && (
                      <ul
                        role="listbox"
                        aria-label="Available languages"
                        className="absolute right-0 mt-2 w-full z-30 rounded-xl bg-base-100 border border-base-content/15 shadow-xl p-1.5 space-y-0.5"
                      >
                        {LANGUAGE_OPTIONS.map((lang) => {
                          const isSelected = lang.code === selectedLang;
                          return (
                            <li key={lang.code} role="option" aria-selected={isSelected}>
                              <button
                                type="button"
                                disabled={!lang.available}
                                onClick={() => {
                                  if (lang.available) {
                                    setSelectedLang(lang.code);
                                    setLangMenuOpen(false);
                                  }
                                }}
                                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                                  !lang.available
                                    ? 'opacity-50 cursor-not-allowed'
                                    : isSelected
                                    ? 'bg-primary/15 text-primary font-semibold'
                                    : 'hover:bg-base-200 text-base-content'
                                }`}
                              >
                                <span dir={lang.dir}>{lang.nativeLabel}</span>
                                {isSelected && (
                                  <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.5"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    className="w-4 h-4 text-primary shrink-0"
                                    aria-hidden="true"
                                  >
                                    <polyline points="20 6 9 17 4 12" />
                                  </svg>
                                )}
                                {!lang.available && (
                                  <span className="text-[0.65rem] uppercase tracking-wide px-1.5 py-0.5 rounded bg-base-content/10 text-base-content/70 font-medium">
                                    Soon
                                  </span>
                                )}
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                </div>
              </section>

              {/* Playback & Subtitles Section */}
              <section
                id="playback"
                ref={(el) => {
                  sectionRefs.current.playback = el;
                }}
                aria-labelledby="playback-heading"
                className="bg-base-200 border border-base-content/10 rounded-2xl p-5 sm:p-7 shadow-sm scroll-mt-24"
              >
                <div className="pb-4 mb-5 border-b border-base-content/10">
                  <h2 id="playback-heading" className="text-xl sm:text-2xl font-bold">
                    Playback & Subtitles
                  </h2>
                  <p className="text-sm text-base-content/70 mt-1">
                    Configure video player and subtitle styling preferences.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl bg-base-300/40 border border-base-content/10 p-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-base-100 border border-base-content/10 flex items-center justify-center shrink-0 text-base-content/70">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="w-5 h-5"
                        aria-hidden="true"
                      >
                        <rect x="2" y="4" width="20" height="16" rx="2" />
                        <path d="M7 15h4M15 15h2M7 11h2M13 11h4" />
                      </svg>
                    </div>
                    <div>
                      <p className="font-medium text-sm sm:text-base">Subtitle appearance</p>
                      <p className="text-xs sm:text-sm text-base-content/60 mt-0.5">
                        Font size, text color, and background opacity customization for the video player.
                      </p>
                    </div>
                  </div>
                  <span className="badge badge-outline border-base-content/20 text-base-content/65 uppercase tracking-wide text-[0.65rem] font-semibold px-2.5 py-2.5 self-start sm:self-center shrink-0">
                    Coming soon
                  </span>
                </div>
              </section>

              {/* Account & Cloud Sync Section */}
              <section
                id="account"
                ref={(el) => {
                  sectionRefs.current.account = el;
                }}
                aria-labelledby="account-heading"
                className="bg-base-200 border border-base-content/10 rounded-2xl p-5 sm:p-7 shadow-sm scroll-mt-24"
              >
                <div className="pb-4 mb-5 border-b border-base-content/10">
                  <h2 id="account-heading" className="text-xl sm:text-2xl font-bold">
                    Account & Sync
                  </h2>
                  <p className="text-sm text-base-content/70 mt-1">
                    Manage cloud sync for your theme, bookmarks, and watch history.
                  </p>
                </div>

                {user ? (
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl bg-base-300/40 border border-base-content/10 p-4">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="avatar placeholder shrink-0">
                          <div className="bg-primary text-primary-content rounded-full w-12 text-lg font-bold">
                            <span>{avatarInitial}</span>
                          </div>
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-sm sm:text-base truncate">
                            {user.email}
                          </p>
                          <div className="flex flex-wrap items-center gap-2 mt-1">
                            {syncing ? (
                              <span className="badge badge-info badge-sm gap-1.5">
                                <span className="loading loading-spinner loading-xs" />
                                Syncing...
                              </span>
                            ) : (
                              <span className="badge badge-success badge-sm">
                                Cloud Sync Active
                              </span>
                            )}
                            <span className="text-xs text-base-content/60">
                              {bookmarks.length} bookmarks · {historyCount} watched
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2 shrink-0">
                        <Link to="/profile" className="btn btn-sm btn-outline border-base-content/20">
                          View Profile
                        </Link>
                        <button
                          type="button"
                          onClick={() => void handleSignOut()}
                          className="btn btn-sm btn-error btn-outline"
                        >
                          Sign Out
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl bg-base-300/40 border border-base-content/10 p-4">
                    <div>
                      <p className="font-medium text-sm sm:text-base">Using local storage</p>
                      <p className="text-xs sm:text-sm text-base-content/60 mt-0.5">
                        Sign in to sync your theme, {bookmarks.length} bookmarks, and {historyCount}{' '}
                        watched titles across devices.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2 shrink-0">
                      <Link to="/login" className="btn btn-sm btn-primary">
                        Sign In
                      </Link>
                      <Link to="/signup" className="btn btn-sm btn-outline border-base-content/20">
                        Create Account
                      </Link>
                    </div>
                  </div>
                )}
              </section>
            </div>
          </div>
        </div>

        <Footer />
      </div>

      {/* Mobile navigation drawer */}
      <div className="drawer-side z-50">
        <label htmlFor="my-drawer" aria-label="close sidebar" className="drawer-overlay"></label>
        <ul className="menu p-4 w-64 min-h-full bg-base-200 text-base-content gap-1">
          <li className="menu-title px-2 pb-1 text-base font-bold text-base-content">Menu</li>
          <div className="divider my-0"></div>
          <li>
            <Link to="/Home" className="text-lg font-medium">
              Home
            </Link>
          </li>
          {user ? (
            <>
              <li className="menu-title mt-2 truncate">{user.email}</li>
              <li>
                <Link to="/profile" className="text-lg font-medium">
                  Profile
                </Link>
              </li>
              <li>
                <Link to="/Settings" className="text-lg font-medium active">
                  Settings
                </Link>
              </li>
              <div className="divider my-1"></div>
              <li>
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="text-lg font-medium text-error"
                >
                  Log out
                </button>
              </li>
            </>
          ) : (
            <>
              <li>
                <Link to="/login" className="text-lg font-medium">
                  Sign In
                </Link>
              </li>
              <li>
                <Link to="/signup" className="text-lg font-medium">
                  Create Account
                </Link>
              </li>
              <li>
                <Link to="/Settings" className="text-lg font-medium active">
                  Settings
                </Link>
              </li>
            </>
          )}
        </ul>
      </div>
    </div>
  );
};

export default Settings;
