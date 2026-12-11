import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../auth/useAuth";
import { ApiClientError } from "../../services/apiClient";
import { createGym } from "../../services/gymService";

import "./OnboardingPage.scss";

const MONTHS = [
  { value: 1, label: "January" },
  { value: 2, label: "February" },
  { value: 3, label: "March" },
  { value: 4, label: "April" },
  { value: 5, label: "May" },
  { value: 6, label: "June" },
  { value: 7, label: "July" },
  { value: 8, label: "August" },
  { value: 9, label: "September" },
  { value: 10, label: "October" },
  { value: 11, label: "November" },
  { value: 12, label: "December" },
];

export function OnboardingPage() {
  const { profile, refreshProfile } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [ownerFullName, setOwnerFullName] = useState(profile?.user.full_name ?? "");
  const [phone, setPhone] = useState(profile?.user.phone ?? "");
  const [email, setEmail] = useState(profile?.user.email ?? "");
  const [addressLine, setAddressLine] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [pinCode, setPinCode] = useState("");
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [currencyCode, setCurrencyCode] = useState("INR");
  const [financialYearStartMonth, setFinancialYearStartMonth] = useState(4);
  const [openingDate, setOpeningDate] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await createGym({
        name: name.trim(),
        owner_full_name: ownerFullName.trim() || undefined,
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        address_line: addressLine.trim() || undefined,
        city: city.trim() || undefined,
        state: state.trim() || undefined,
        pin_code: pinCode.trim() || undefined,
        timezone: timezone.trim() || "Asia/Kolkata",
        currency_code: currencyCode.trim().toUpperCase() || "INR",
        financial_year_start_month: financialYearStartMonth,
        opening_date: openingDate || null,
      });
      await refreshProfile();
      navigate("/app", { replace: true });
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to create gym.";
      setError(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="onboarding">
      <h2>Set up your gym</h2>
      <p className="onboarding__intro">
        Create your gym profile to unlock the dashboard. Defaults match common India settings and
        can be changed later.
      </p>

      {error && <p className="onboarding__error">{error}</p>}

      <form className="onboarding__form" onSubmit={onSubmit}>
        <fieldset className="onboarding__fieldset">
          <legend>Gym</legend>
          <div className="onboarding__field">
            <label htmlFor="gym-name">Gym name</label>
            <input
              id="gym-name"
              required
              maxLength={200}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </div>
          <div className="onboarding__field">
            <label htmlFor="owner-name">Owner full name</label>
            <input
              id="owner-name"
              maxLength={200}
              value={ownerFullName}
              onChange={(event) => setOwnerFullName(event.target.value)}
            />
          </div>
          <div className="onboarding__row">
            <div className="onboarding__field">
              <label htmlFor="gym-phone">Mobile</label>
              <input
                id="gym-phone"
                type="tel"
                maxLength={20}
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
              />
            </div>
            <div className="onboarding__field">
              <label htmlFor="gym-email">Contact email</label>
              <input
                id="gym-email"
                type="email"
                maxLength={320}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>
          </div>
        </fieldset>

        <fieldset className="onboarding__fieldset">
          <legend>Address</legend>
          <div className="onboarding__field">
            <label htmlFor="address-line">Address</label>
            <input
              id="address-line"
              maxLength={300}
              value={addressLine}
              onChange={(event) => setAddressLine(event.target.value)}
            />
          </div>
          <div className="onboarding__row">
            <div className="onboarding__field">
              <label htmlFor="city">City</label>
              <input
                id="city"
                maxLength={100}
                value={city}
                onChange={(event) => setCity(event.target.value)}
              />
            </div>
            <div className="onboarding__field">
              <label htmlFor="state">State</label>
              <input
                id="state"
                maxLength={100}
                value={state}
                onChange={(event) => setState(event.target.value)}
              />
            </div>
            <div className="onboarding__field">
              <label htmlFor="pin-code">PIN code</label>
              <input
                id="pin-code"
                maxLength={20}
                value={pinCode}
                onChange={(event) => setPinCode(event.target.value)}
              />
            </div>
          </div>
        </fieldset>

        <fieldset className="onboarding__fieldset">
          <legend>Defaults</legend>
          <div className="onboarding__row">
            <div className="onboarding__field">
              <label htmlFor="timezone">Timezone</label>
              <input
                id="timezone"
                required
                maxLength={64}
                value={timezone}
                onChange={(event) => setTimezone(event.target.value)}
              />
            </div>
            <div className="onboarding__field">
              <label htmlFor="currency">Currency</label>
              <input
                id="currency"
                required
                minLength={3}
                maxLength={3}
                value={currencyCode}
                onChange={(event) => setCurrencyCode(event.target.value.toUpperCase())}
              />
            </div>
            <div className="onboarding__field">
              <label htmlFor="fy-month">Financial year start</label>
              <select
                id="fy-month"
                value={financialYearStartMonth}
                onChange={(event) => setFinancialYearStartMonth(Number(event.target.value))}
              >
                {MONTHS.map((month) => (
                  <option key={month.value} value={month.value}>
                    {month.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="onboarding__field">
              <label htmlFor="opening-date">Opening date</label>
              <input
                id="opening-date"
                type="date"
                value={openingDate}
                onChange={(event) => setOpeningDate(event.target.value)}
              />
            </div>
          </div>
        </fieldset>

        <button className="onboarding__submit" type="submit" disabled={submitting || !name.trim()}>
          {submitting ? "Creating gym…" : "Create gym"}
        </button>
      </form>
    </section>
  );
}
