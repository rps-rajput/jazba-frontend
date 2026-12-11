import { useEffect, useRef, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";

import { CONTACT, NAV } from "../features/marketing/content";
import { useAuth } from "../features/auth/useAuth";
import "./MarketingShell.scss";

const YEAR = new Date().getFullYear();

export function MarketingShell() {
  const { status } = useAuth();
  const loggedIn = status === "ready";
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const onHome = pathname === "/";
  const anchor = (href: string) => (onHome ? href : `/${href}`);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (!window.location.hash) window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="mk">
      <header className={`mk-header${scrolled || menuOpen ? " is-solid" : ""}`}>
        <div className="mk-container mk-header__inner">
          <Link to="/" className="mk-brand" aria-label="JAZBA home">
            <img src="/brand/jazba-gritty-badge.png" alt="" width={44} height={44} />
            <span>
              JAZBA <small>by RUVIQ</small>
            </span>
          </Link>

          <nav className={`mk-nav${menuOpen ? " is-open" : ""}`} aria-label="Main">
            {NAV.map((item) => (
              <a key={item.href} href={anchor(item.href)} onClick={() => setMenuOpen(false)}>
                {item.label}
              </a>
            ))}
            <div className="mk-nav__actions">
              {loggedIn ? (
                <Link className="mk-btn mk-btn--ghost" to="/app">
                  Go to dashboard
                </Link>
              ) : (
                <Link className="mk-btn mk-btn--ghost" to="/login">
                  Login
                </Link>
              )}
              <a
                className="mk-btn mk-btn--primary"
                href={anchor("#demo")}
                onClick={() => setMenuOpen(false)}
              >
                Book a demo
              </a>
            </div>
          </nav>

          <button
            type="button"
            className={`mk-burger${menuOpen ? " is-open" : ""}`}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </header>

      <main>
        <Outlet />
      </main>

      <footer className="mk-footer">
        <div className="mk-container mk-footer__grid">
          <div>
            <div className="mk-brand mk-brand--footer">
              <img src="/brand/jazba-gritty-badge.png" alt="" width={48} height={48} />
              <span>
                JAZBA <small>by RUVIQ</small>
              </span>
            </div>
            <p className="mk-footer__tag">Simple gym management for independent gyms.</p>
          </div>
          <div>
            <h4>Product</h4>
            <a href={anchor("#features")}>Features</a>
            <a href={anchor("#pricing")}>Pricing</a>
            <a href={anchor("#faq")}>FAQ</a>
            <Link to="/login">Login</Link>
          </div>
          <div>
            <h4>Contact</h4>
            <a href={CONTACT.whatsappUrl} target="_blank" rel="noopener noreferrer">
              WhatsApp {CONTACT.whatsappDisplay}
            </a>
            <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
          </div>
          <div>
            <h4>Legal</h4>
            <Link to="/privacy">JAZBA Privacy Policy</Link>
            <a href="https://www.ruviq.com/privacy" target="_blank" rel="noopener noreferrer">
              RUVIQ Privacy Policy
            </a>
          </div>
        </div>
        <div className="mk-container mk-footer__bottom">
          <span>© {YEAR} RUVIQ. All rights reserved.</span>
          <a href="https://www.ruviq.com" target="_blank" rel="noopener noreferrer">
            ruviq.com
          </a>
        </div>
      </footer>

      <a
        className="mk-wa-float"
        href={CONTACT.whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with us on WhatsApp"
      >
        <WhatsAppGlyph />
      </a>
    </div>
  );
}

export function WhatsAppGlyph({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21h.01c5.46 0 9.91-4.45 9.91-9.91A9.85 9.85 0 0 0 12.04 2Zm0 18.15h-.01a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24a8.2 8.2 0 0 1 8.24 8.25c0 4.54-3.7 8.23-8.24 8.23Zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.13-.17.24-.64.8-.79.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.13-.15.17-.25.25-.42.08-.17.04-.31-.02-.43-.06-.13-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.42h-.48a.92.92 0 0 0-.66.31c-.23.25-.87.85-.87 2.07 0 1.22.89 2.4 1.01 2.56.13.17 1.75 2.67 4.24 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.15-1.18-.06-.1-.23-.16-.48-.29Z" />
    </svg>
  );
}
