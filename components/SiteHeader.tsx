'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRitual } from './RitualContext';

interface Props {
  variant?: 'default' | 'entrance';
  scrolled?: boolean;
  extraRight?: React.ReactNode;
}

export default function SiteHeader({ variant = 'default', scrolled, extraRight }: Props) {
  const {
    cartCount,
    journal,
    savedCreations,
    soundOn,
    pulseCart,
    toggleSound,
    setDrawerOpen,
    setJournalOpen,
  } = useRitual();

  const [autoScrolled, setAutoScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (scrolled !== undefined) return;
    const onScroll = () => setAutoScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [scrolled]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const isScrolled = scrolled ?? autoScrolled;
  const journalBadge = journal.length + savedCreations.length;

  return (
    <>
      <header
        className={`site-header${variant === 'entrance' ? ' entrance-mode' : ''}${isScrolled ? ' scrolled' : ''}`}
      >
        <div className="header-left">
          {/* Desktop primary nav link */}
          <span className="desktop-only">
            {variant === 'entrance' ? (
              <Link href="/craft" className="pill ghost header-nav-link" aria-label="Craft your cup">
                Craft your cup <span aria-hidden="true">→</span>
              </Link>
            ) : (
              <Link href="/" className="pill ghost header-nav-link" aria-label="Back to Explore">
                <span aria-hidden="true">←</span> Explore
              </Link>
            )}
          </span>

          {/* Mobile minimal menu button */}
          <button
            type="button"
            className="pill header-icon-pill mobile-only"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <line x1="4" y1="7" x2="20" y2="7" />
                <line x1="4" y1="12" x2="16" y2="12" />
                <line x1="4" y1="17" x2="20" y2="17" />
              </svg>
            )}
          </button>
        </div>

        <Link href="/" className="studio-brand" aria-label="Ay Buna Home">
          <span className="brand-am">አይ ቡና</span>
          <span className="brand-sub">Ay Buna</span>
        </Link>

        <div className="header-right">
          {extraRight}
          <button
            type="button"
            className="pill header-icon-pill header-sound"
            aria-pressed={soundOn}
            aria-label={soundOn ? 'Mute ambient coffee audio' : 'Enable ambient coffee audio'}
            onClick={toggleSound}
            title={soundOn ? 'Sound on' : 'Sound off'}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M11 5L6 9H2v6h4l5 4V5z" />
              {soundOn ? (
                <>
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                </>
              ) : (
                <path d="M23 9l-6 6M17 9l6 6" />
              )}
            </svg>
            <span className="hide-lg">{soundOn ? 'On' : 'Sound'}</span>
          </button>

          {/* Desktop Journal button (moves inside menu on mobile) */}
          <button
            type="button"
            className="pill header-journal desktop-only-flex"
            aria-label={`Open Coffee Journal (${journalBadge} entries)`}
            onClick={() => setJournalOpen(true)}
            title="Coffee Journal"
          >
            <span>Journal</span>
            {journalBadge > 0 && <span className="badge muted">{journalBadge}</span>}
          </button>

          <button
            type="button"
            className={`pill header-ritual${pulseCart ? ' pulse' : ''}`}
            onClick={() => setDrawerOpen(true)}
            aria-label={`Open My Ritual (${cartCount} items)`}
            title="My Ritual"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
              <line x1="3" y1="6" x2="21" y2="6" />
              <path d="M16 10a4 4 0 0 1-8 0" />
            </svg>
            <span className="hide-lg">My Ritual</span>
            <span className={`badge${cartCount > 0 ? '' : ' zero'}`}>{cartCount}</span>
          </button>
        </div>
      </header>

      {/* Clean mobile slide-down menu sheet */}
      {menuOpen && (
        <div
          className="mobile-menu-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMenuOpen(false);
          }}
        >
          <nav className="mobile-menu-sheet">
            <Link href="/" className="mobile-menu-item" onClick={() => setMenuOpen(false)}>
              <span>Explore</span>
              <small>The ceremony</small>
            </Link>
            <Link href="/craft" className="mobile-menu-item" onClick={() => setMenuOpen(false)}>
              <span>Craft your cup</span>
              <small>Single-origin studio →</small>
            </Link>
            <button
              type="button"
              className="mobile-menu-item"
              onClick={() => {
                setMenuOpen(false);
                setJournalOpen(true);
              }}
            >
              <span>Coffee Journal</span>
              <small>{journalBadge > 0 ? `${journalBadge} saved` : 'Abol · Tona · Bereka'}</small>
            </button>
            <button
              type="button"
              className="mobile-menu-item"
              onClick={() => {
                toggleSound();
                setMenuOpen(false);
              }}
            >
              <span>Ambient Sound</span>
              <small>{soundOn ? 'On' : 'Off'}</small>
            </button>
            <Link href="/admin" className="mobile-menu-item" onClick={() => setMenuOpen(false)}>
              <span>Staff Operations</span>
              <small>Admin login →</small>
            </Link>
          </nav>
        </div>
      )}
    </>
  );
}
