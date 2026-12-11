import { Link, Outlet } from "react-router-dom";

import { CONTACT } from "../features/marketing/content";
import "./AuthShell.scss";

const HIGHLIGHTS = [
  { title: "Members & renewals", text: "See who's active, expiring this week, or overdue." },
  { title: "Fees & dues", text: "Record full or partial payments with instant receipts." },
  { title: "QR attendance", text: "Members check in by scanning your gym's QR code." },
  { title: "Money reports", text: "Collections, expenses and earnings at a glance." },
];

export function AuthShell() {
  return (
    <div className="auth-shell">
      <aside className="auth-shell__brand" aria-label="About JAZBA">
        <div className="auth-shell__blob auth-shell__blob--a" aria-hidden="true" />
        <div className="auth-shell__blob auth-shell__blob--b" aria-hidden="true" />

        <Link to="/" className="auth-shell__home">
          ← Back to website
        </Link>

        <div className="auth-shell__brand-body">
          <img
            className="auth-shell__logo"
            src="/brand/jazba-gritty-badge.png"
            alt="JAZBA by RUVIQ"
            width={112}
            height={112}
          />
          <h1 className="auth-shell__headline">
            Run your gym,
            <br />
            <span>not your diary.</span>
          </h1>
          <p className="auth-shell__tagline">
            Gym management for growing fitness businesses — members, fees, attendance and
            expenses in one place.
          </p>

          <ul className="auth-shell__highlights">
            {HIGHLIGHTS.map((h, i) => (
              <li key={h.title} style={{ animationDelay: `${300 + i * 120}ms` }}>
                <span className="auth-shell__tick" aria-hidden="true">
                  <svg width="14" height="14" viewBox="0 0 24 24">
                    <path
                      d="M5 12.5l4.2 4.2L19 7"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                <div>
                  <strong>{h.title}</strong>
                  <small>{h.text}</small>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="auth-shell__brand-foot">© RUVIQ · JAZBA</p>
      </aside>

      <section className="auth-shell__panel">
        <header className="auth-shell__mobile-header">
          <Link to="/">
            <img src="/brand/jazba-gritty-badge.png" alt="JAZBA" width={64} height={64} />
          </Link>
          <p>Gym management for growing fitness businesses</p>
        </header>

        <main className="auth-shell__main">
          <Outlet />
        </main>

        <div className="auth-shell__help">
          <p>
            New to JAZBA?{" "}
            <a href={CONTACT.whatsappUrl} target="_blank" rel="noopener noreferrer">
              Book a free demo
            </a>
          </p>
          <p>
            Need help signing in? <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
          </p>
          <p className="auth-shell__legal">
            <Link to="/privacy">Privacy Policy</Link>
            <span aria-hidden="true">·</span>
            <Link to="/">jazba.ruviq.com</Link>
          </p>
        </div>
      </section>
    </div>
  );
}
