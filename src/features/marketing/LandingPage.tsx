import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router-dom";

import { WhatsAppGlyph } from "../../layouts/MarketingShell";
import {
  BENEFITS,
  CONTACT,
  FAQ,
  FEATURES,
  HERO,
  PRICING,
  PROBLEMS,
  STEPS,
  TRUST,
  monthlyPrice,
  type FeatureIcon,
} from "./content";
import { useReveal } from "./useReveal";
import "./LandingPage.scss";

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const stagger = (i: number) => ({ "--i": i }) as CSSProperties;

export function LandingPage() {
  useReveal();

  useEffect(() => {
    document.title = "JAZBA — Gym management software for independent gyms";
    return () => {
      document.title = "JAZBA by RUVIQ";
    };
  }, []);

  return (
    <>
      <Hero />
      <Problems />
      <Features />
      <HowItWorks />
      <Benefits />
      <Trust />
      <Pricing />
      <Faq />
      <FinalCta />
    </>
  );
}

function SectionHead({ eyebrow, title, sub }: { eyebrow: string; title: ReactNode; sub?: string }) {
  return (
    <div className="mk-section__head" data-reveal>
      <span className="mk-eyebrow">{eyebrow}</span>
      <h2>{title}</h2>
      {sub && <p>{sub}</p>}
    </div>
  );
}

/* ---------------- Hero ---------------- */

function Hero() {
  return (
    <section className="mk-hero" id="top">
      <div className="mk-hero__bg" aria-hidden="true">
        <span className="mk-blob mk-blob--a" />
        <span className="mk-blob mk-blob--b" />
        <span className="mk-blob mk-blob--c" />
        <span className="mk-grid-lines" />
      </div>

      <div className="mk-container mk-hero__inner">
        <div className="mk-hero__copy">
          <span className="mk-eyebrow mk-anim" style={stagger(0)}>
            {HERO.eyebrow}
          </span>
          <h1 className="mk-anim" style={stagger(1)}>
            {HERO.title}
            <br />
            <span className="mk-gradient-text">{HERO.titleAccent}</span>
          </h1>
          <p className="mk-hero__sub mk-anim" style={stagger(2)}>
            {HERO.subtitle}
          </p>
          <div className="mk-hero__ctas mk-anim" style={stagger(3)}>
            <a className="mk-btn mk-btn--primary mk-btn--lg" href="#demo">
              Book a free demo
            </a>
            <a
              className="mk-btn mk-btn--wa mk-btn--lg"
              href={CONTACT.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <WhatsAppGlyph size={20} /> WhatsApp us
            </a>
          </div>
          <p className="mk-hero__login mk-anim" style={stagger(4)}>
            Already a customer? <Link to="/login">Login →</Link>
          </p>
          <ul className="mk-hero__trust mk-anim" style={stagger(5)}>
            {HERO.trust.map((t) => (
              <li key={t}>
                <CheckIcon /> {t}
              </li>
            ))}
          </ul>
        </div>

        <div className="mk-hero__visual mk-anim" style={stagger(2)}>
          <DashboardMock />
        </div>
      </div>
    </section>
  );
}

function DashboardMock() {
  const tiles = [
    { label: "Active members", value: "128", tone: "brand" },
    { label: "Expiring in 7 days", value: "9", tone: "warn" },
    { label: "Pending fees", value: "₹14,500", tone: "danger" },
    { label: "Collected this month", value: "₹86,200", tone: "ok" },
  ];
  const bars = [42, 58, 51, 70, 64, 82, 95];
  return (
    <div
      className="mk-mock"
      aria-label="Illustration of the JAZBA dashboard with sample data"
      role="img"
    >
      <div className="mk-mock__glow" />
      <div className="mk-mock__window">
        <div className="mk-mock__bar">
          <span />
          <span />
          <span />
          <em>Dashboard · sample data</em>
        </div>
        <div className="mk-mock__body">
          <div className="mk-mock__tiles">
            {tiles.map((t, i) => (
              <div key={t.label} className={`mk-mock__tile is-${t.tone}`} style={stagger(i)}>
                <small>{t.label}</small>
                <strong>{t.value}</strong>
              </div>
            ))}
          </div>
          <div className="mk-mock__chart">
            <small>Collections — last 7 months</small>
            <div className="mk-mock__bars">
              {bars.map((h, i) => (
                <span key={i} style={{ ...stagger(i), "--h": `${h}%` } as CSSProperties} />
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="mk-mock__float mk-mock__float--a">
        <span className="mk-dot mk-dot--ok" /> Payment recorded · ₹1,500 UPI
      </div>
      <div className="mk-mock__float mk-mock__float--b">
        <WhatsAppGlyph size={16} /> Renewal reminder ready
      </div>
      <div className="mk-mock__float mk-mock__float--c">
        <QrMini /> Checked in · 6:42 AM
      </div>
    </div>
  );
}

/* ---------------- Problems ---------------- */

function Problems() {
  return (
    <section className="mk-section mk-section--tint">
      <div className="mk-container">
        <SectionHead
          eyebrow="Sound familiar?"
          title="The register worked — until your gym grew."
          sub="Most independent gyms still run on a diary, Excel or memory. That costs money every month."
        />
        <div className="mk-problems">
          {PROBLEMS.map((p, i) => (
            <article key={p.title} className="mk-problem" data-reveal style={stagger(i)}>
              <span className="mk-problem__x" aria-hidden="true">
                ✕
              </span>
              <h3>{p.title}</h3>
              <p>{p.text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- Features ---------------- */

function Features() {
  return (
    <section className="mk-section" id="features">
      <div className="mk-container">
        <SectionHead
          eyebrow="Features"
          title={
            <>
              Everything a gym owner needs.{" "}
              <span className="mk-gradient-text">Nothing you don't.</span>
            </>
          }
          sub="Simple screens built for busy owners and front-desk staff — on mobile or laptop."
        />
        <div className="mk-features">
          {FEATURES.map((f, i) => (
            <article key={f.title} className="mk-feature" data-reveal style={stagger(i)}>
              <div className="mk-feature__icon">
                <FeatureGlyph name={f.icon} />
              </div>
              <h3>{f.title}</h3>
              <ul>
                {f.points.map((p) => (
                  <li key={p}>
                    <CheckIcon /> {p}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- How it works ---------------- */

function HowItWorks() {
  return (
    <section className="mk-section mk-section--dark" id="how-it-works">
      <div className="mk-container">
        <SectionHead
          eyebrow="How it works"
          title="Up and running in a day."
          sub="No installation, no hardware. Just your phone, a printed QR and your members."
        />
        <ol className="mk-steps" data-reveal>
          {STEPS.map((s, i) => (
            <li key={s.title} className="mk-step" style={stagger(i)}>
              <span className="mk-step__num">{i + 1}</span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ---------------- Benefits ---------------- */

function Benefits() {
  return (
    <section className="mk-section" id="why-jazba">
      <div className="mk-container">
        <SectionHead
          eyebrow="Why JAZBA"
          title="Built to grow your gym business."
          sub="JAZBA isn't just record-keeping. It helps you collect more, retain more and worry less."
        />
        <div className="mk-benefits">
          {BENEFITS.map((b, i) => (
            <article key={b.title} className="mk-benefit" data-reveal style={stagger(i)}>
              <span className="mk-benefit__bar" aria-hidden="true" />
              <h3>{b.title}</h3>
              <p>{b.text}</p>
            </article>
          ))}
        </div>
        <div className="mk-made-for" data-reveal>
          <img src="/brand/jazba-gritty-badge.png" alt="" width={88} height={88} loading="lazy" />
          <div>
            <h3>Made for independent gyms</h3>
            <p>
              Single location, owner-run, maybe one front-desk staff member. Your gym's currency,
              time zone and financial year are set once and used everywhere.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- Trust ---------------- */

function Trust() {
  return (
    <section className="mk-section mk-section--tint">
      <div className="mk-container">
        <SectionHead eyebrow="Trust & security" title="Your gym's data stays yours." />
        <div className="mk-trust">
          {TRUST.map((t, i) => (
            <article key={t.title} className="mk-trust__item" data-reveal style={stagger(i)}>
              <ShieldIcon />
              <h3>{t.title}</h3>
              <p>{t.text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- Pricing ---------------- */

function Pricing() {
  const [members, setMembers] = useState(80);
  const price = monthlyPrice(members);
  const extra = Math.max(0, members - PRICING.includedMembers);

  return (
    <section className="mk-section" id="pricing">
      <div className="mk-container">
        <SectionHead
          eyebrow="Pricing"
          title="One simple plan. Every feature included."
          sub="Pay for the size of your gym — nothing more. Hosting and updates included, no hidden charges."
        />
        <div className="mk-pricing" data-reveal>
          <div className="mk-price-card">
            <span className="mk-price-card__badge">Free trial available</span>
            <h3>JAZBA Standard</h3>
            <div className="mk-price-card__amount">
              <strong>{inr(PRICING.basePrice)}</strong>
              <span>/ month</span>
            </div>
            <p className="mk-price-card__note">
              Up to {PRICING.includedMembers} active members. Above that, just{" "}
              <b>{inr(PRICING.perExtraMember)} per additional active member</b> per month.
            </p>
            <ul>
              {[
                "All features — members, fees, WhatsApp, QR attendance",
                "Expenses, stock and money reports",
                "Staff access with permissions",
                "Hosting, backups and updates included",
              ].map((x) => (
                <li key={x}>
                  <CheckIcon /> {x}
                </li>
              ))}
            </ul>
            <a className="mk-btn mk-btn--primary mk-btn--lg mk-btn--block" href="#demo">
              Book a free demo
            </a>
          </div>

          <div className="mk-calc">
            <h3>Estimate your monthly price</h3>
            <label htmlFor="mk-members">
              Active members: <b>{members}</b>
            </label>
            <input
              id="mk-members"
              type="range"
              min={10}
              max={400}
              step={5}
              value={members}
              onChange={(e) => setMembers(Number(e.target.value))}
              style={{ "--fill": `${((members - 10) / 390) * 100}%` } as CSSProperties}
            />
            <div className="mk-calc__scale">
              <span>10</span>
              <span>100</span>
              <span>400</span>
            </div>
            <div className="mk-calc__result">
              <span>Your price</span>
              <strong key={price} className="mk-pop">
                {inr(price)}
                <small> / month</small>
              </strong>
              <em>
                {extra > 0
                  ? `${inr(PRICING.basePrice)} + ${extra} × ${inr(PRICING.perExtraMember)}`
                  : `Flat ${inr(PRICING.basePrice)} up to ${PRICING.includedMembers} members`}
              </em>
            </div>
            <p className="mk-calc__fine">
              "Active member" means a member with a currently running membership — not every record
              you have ever added.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- FAQ ---------------- */

function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section className="mk-section mk-section--tint" id="faq">
      <div className="mk-container mk-container--narrow">
        <SectionHead eyebrow="FAQ" title="Questions gym owners ask us." />
        <div className="mk-faq" data-reveal>
          {FAQ.map((item, i) => {
            const isOpen = open === i;
            return (
              <div
                key={item.q}
                className={`mk-faq__item${isOpen ? " is-open" : ""}`}
                style={stagger(i % 4)}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`mk-faq-${i}`}
                  onClick={() => setOpen(isOpen ? null : i)}
                >
                  <span>{item.q}</span>
                  <span className="mk-faq__plus" aria-hidden="true" />
                </button>
                <div className="mk-faq__panel" id={`mk-faq-${i}`} role="region">
                  <div>
                    <p>{item.a}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ---------------- Final CTA ---------------- */

function FinalCta() {
  return (
    <section className="mk-cta" id="demo">
      <div className="mk-cta__bg" aria-hidden="true">
        <span className="mk-blob mk-blob--a" />
        <span className="mk-blob mk-blob--b" />
      </div>
      <div className="mk-container mk-cta__inner" data-reveal>
        <img
          className="mk-cta__logo"
          src="/brand/jazba-gritty-badge.png"
          alt="JAZBA"
          width={120}
          height={120}
          loading="lazy"
        />
        <h2>Ready to leave the register behind?</h2>
        <p>Book a free demo. We'll set up your gym and start your free trial.</p>
        <div className="mk-hero__ctas mk-hero__ctas--center">
          <a
            className="mk-btn mk-btn--wa mk-btn--lg"
            href={CONTACT.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <WhatsAppGlyph size={20} /> WhatsApp {CONTACT.whatsappDisplay}
          </a>
          <a className="mk-btn mk-btn--light mk-btn--lg" href={CONTACT.demoMailto}>
            Email {CONTACT.email}
          </a>
        </div>
        <p className="mk-cta__login">
          Already using JAZBA? <Link to="/login">Login to your gym →</Link>
        </p>
      </div>
    </section>
  );
}

/* ---------------- Icons ---------------- */

function CheckIcon() {
  return (
    <svg className="mk-check" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M5 12.5l4.2 4.2L19 7"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg className="mk-shield" width="32" height="32" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 3l7 3v5.5c0 4.4-3 8.3-7 9.5-4-1.2-7-5.1-7-9.5V6l7-3z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M8.8 12.2l2.2 2.2 4.4-4.6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function QrMini() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M3 3h8v8H3V3zm2 2v4h4V5H5zm8-2h8v8h-8V3zm2 2v4h4V5h-4zM3 13h8v8H3v-8zm2 2v4h4v-4H5zm8-2h2v2h-2v-2zm4 0h4v2h-4v-2zm-4 4h2v4h-2v-4zm4 0h2v2h-2v-2zm2 2h2v2h-2v-2z" />
    </svg>
  );
}

function FeatureGlyph({ name }: { name: FeatureIcon }) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  const paths: Record<FeatureIcon, ReactNode> = {
    members: (
      <>
        <circle cx="9" cy="8" r="3.5" {...common} />
        <path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5" {...common} />
        <path d="M16 4.8a3.3 3.3 0 0 1 0 6.4M18 14.7c1.8.7 3 2.4 3.5 5.3" {...common} />
      </>
    ),
    fees: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2.5" {...common} />
        <path d="M3 9.5h18M7 15h4" {...common} />
      </>
    ),
    whatsapp: (
      <>
        <path d="M4 20l1.3-3.9A8 8 0 1 1 8 18.8L4 20z" {...common} />
        <path d="M9 9.5c.3 2.3 2.2 4.2 4.5 4.5" {...common} />
      </>
    ),
    qr: (
      <>
        <rect x="3.5" y="3.5" width="6" height="6" rx="1" {...common} />
        <rect x="14.5" y="3.5" width="6" height="6" rx="1" {...common} />
        <rect x="3.5" y="14.5" width="6" height="6" rx="1" {...common} />
        <path d="M14.5 14.5h2.5v2.5M20.5 14.5v6h-3M14.5 20.5v-1.5" {...common} />
      </>
    ),
    money: (
      <>
        <path d="M4 19V10M10 19V5M16 19v-7M22 19H2" {...common} />
      </>
    ),
    dashboard: (
      <>
        <rect x="3" y="3" width="7.5" height="9" rx="1.5" {...common} />
        <rect x="13.5" y="3" width="7.5" height="5" rx="1.5" {...common} />
        <rect x="13.5" y="11" width="7.5" height="10" rx="1.5" {...common} />
        <rect x="3" y="15" width="7.5" height="6" rx="1.5" {...common} />
      </>
    ),
  };
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}
