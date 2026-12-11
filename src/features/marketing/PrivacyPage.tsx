import { useEffect } from "react";
import { Link } from "react-router-dom";

import { CONTACT } from "./content";
import "./LandingPage.scss";

const LAST_UPDATED = "December 2026";

export function PrivacyPage() {
  useEffect(() => {
    document.title = "Privacy Policy — JAZBA by RUVIQ";
    return () => {
      document.title = "JAZBA by RUVIQ";
    };
  }, []);

  return (
    <section className="mk-legal">
      <div className="mk-container mk-container--narrow">
        <span className="mk-eyebrow">Legal</span>
        <h1>JAZBA Privacy Policy</h1>
        <p className="mk-legal__meta">Last updated: {LAST_UPDATED}</p>

        <h2>1. Introduction</h2>
        <p>
          This policy explains how RUVIQ ("we", "us") handles information in JAZBA, our
          gym-management software available at jazba.ruviq.com. It applies to this website and the
          JAZBA application. For the RUVIQ company website and our other products, please see the{" "}
          <a href="https://www.ruviq.com/privacy" target="_blank" rel="noopener noreferrer">
            RUVIQ Privacy Policy
          </a>
          .
        </p>
        <p>
          JAZBA is used by gyms to manage their own members. For member records entered by a gym,
          the gym decides what is collected and why; we process that information on the gym's behalf
          to provide the service.
        </p>

        <h2>2. Information we collect</h2>
        <ul>
          <li>
            <b>Gym account information:</b> gym name, owner and staff names, email address, mobile
            number, gym address and settings.
          </li>
          <li>
            <b>Member records entered by the gym:</b> member name, mobile number, optional email,
            membership plans, payments, dues, attendance and optional notes. JAZBA does not ask for
            medical or health data.
          </li>
          <li>
            <b>Business records entered by the gym:</b> expenses, bill/receipt uploads, products,
            stock and sales.
          </li>
          <li>
            <b>QR check-in:</b> when a member checks in using a gym's QR code, we record the Member
            ID entered and the server time of check-in. Basic request data may be used to prevent
            abuse.
          </li>
          <li>
            <b>Demo enquiries:</b> details you share with us on WhatsApp or by email.
          </li>
          <li>
            <b>Technical data:</b> IP address, browser and device type, and logs needed to run and
            secure the service.
          </li>
        </ul>
        <p>We do not sell personal information.</p>

        <h2>3. How we use information</h2>
        <ul>
          <li>
            To provide JAZBA to gyms: member management, payments, reminders, attendance and
            reports.
          </li>
          <li>To secure accounts, prevent misuse and keep an audit trail of important actions.</li>
          <li>To respond to demo requests and support questions.</li>
          <li>To manage the gym's JAZBA subscription and billing.</li>
          <li>To improve the product using aggregated usage information.</li>
          <li>To comply with legal obligations.</li>
        </ul>

        <h2>4. Data protection and security</h2>
        <p>
          Each gym's data is logically isolated so that one gym cannot access another gym's records.
          Access inside a gym is limited to the owner and the staff they invite, with permissions
          set by the owner. Connections are encrypted (HTTPS), uploaded receipts are stored
          privately, and our service providers are bound by contractual obligations. No system is
          completely secure, but we work to protect your information using reasonable
          administrative, technical and physical safeguards.
        </p>

        <h2>5. Sharing of information</h2>
        <p>
          We share information only with trusted service providers that help us run JAZBA (for
          example, hosting, database and authentication providers), when required by law, or to
          protect the rights and safety of our users and RUVIQ. We do not sell or rent personal
          information. RUVIQ platform staff access a gym's data only through authorised, audited
          support workflows.
        </p>
        <p>
          WhatsApp reminders are opened on the gym's own device; the gym chooses whether to send
          them through WhatsApp, which is governed by WhatsApp's own terms and privacy policy.
        </p>

        <h2>6. Your rights</h2>
        <p>
          Gym owners can access and correct their account and member records within JAZBA, and may
          contact us to request export or deletion. Gym members who want to access, correct or
          delete their information should contact their gym first, as the gym controls those
          records; we will assist the gym as needed. You may opt out of marketing messages at any
          time. To exercise these rights, email{" "}
          <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>.
        </p>

        <h2>7. Cookies and local storage</h2>
        <p>
          JAZBA uses browser storage to keep you signed in and to remember basic preferences. These
          are required for the application to work. You can clear them in your browser, which will
          sign you out.
        </p>

        <h2>8. Third-party links and services</h2>
        <p>
          This site may link to third-party services such as WhatsApp. This policy does not cover
          their practices; please review their policies.
        </p>

        <h2>9. Children's privacy</h2>
        <p>
          JAZBA is a business tool for gym owners and staff and is not directed at children. Gyms
          that record members under 18 are responsible for obtaining any consent required by law. If
          you believe we hold information about a child improperly, contact us and we will help
          remove it.
        </p>

        <h2>10. International users and your rights</h2>
        <p>
          We handle personal information in line with the data-protection laws that apply to our
          users. Depending on where you are located, you may have additional rights, such as access,
          correction, erasure, portability or objection to processing. We will honour these rights
          where applicable; contact us to make a request.
        </p>

        <h2>11. Data retention</h2>
        <p>
          We keep gym data for as long as the gym's account is active and as needed for legal,
          accounting and dispute purposes. Gym, member and payment history is not deleted
          automatically when a trial or subscription ends; a gym owner may request deletion by
          contacting us. Enquiry information is kept for a reasonable period, and technical logs for
          a limited time.
        </p>

        <h2>12. Changes to this policy</h2>
        <p>
          We may update this policy from time to time. Changes will be posted on this page with a
          new "Last updated" date, and material changes may be notified in the application.
          Continued use of JAZBA after an update means you accept the revised policy.
        </p>

        <h2>13. Contact us</h2>
        <p>
          Email: <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
          <br />
          WhatsApp:{" "}
          <a href={CONTACT.whatsappUrl} target="_blank" rel="noopener noreferrer">
            {CONTACT.whatsappDisplay}
          </a>
          <br />
          Website:{" "}
          <a href="https://www.ruviq.com" target="_blank" rel="noopener noreferrer">
            ruviq.com
          </a>
        </p>

        <p className="mk-legal__back">
          <Link to="/">← Back to JAZBA</Link>
        </p>
      </div>
    </section>
  );
}
