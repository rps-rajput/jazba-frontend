import { useState, type FormEvent } from "react";

import { ApiClientError } from "../../services/apiClient";
import { createPlatformGym } from "../../services/platformService";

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

type Props = {
  onCreated: () => void;
  onCancel?: () => void;
};

export function PlatformAddGymForm({ onCreated, onCancel }: Props) {
  const [name, setName] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");
  const [ownerFullName, setOwnerFullName] = useState("");
  const [ownerPhone, setOwnerPhone] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [addressLine, setAddressLine] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [pinCode, setPinCode] = useState("");
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [currencyCode, setCurrencyCode] = useState("INR");
  const [financialYearStartMonth, setFinancialYearStartMonth] = useState(4);
  const [openingDate, setOpeningDate] = useState("");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    if (!reason.trim()) {
      setError("A non-empty reason is required.");
      return;
    }
    setSubmitting(true);
    try {
      const result = await createPlatformGym({
        name: name.trim(),
        owner_email: ownerEmail.trim(),
        owner_full_name: ownerFullName.trim() || undefined,
        owner_phone: ownerPhone.trim() || undefined,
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
        reason: reason.trim(),
      });
      const inviteNote = result.data.invite_email_sent
        ? " Owner invite email was sent."
        : result.data.invite_email_error
          ? ` Gym created, but invite email failed: ${result.data.invite_email_error}`
          : " Owner account was linked without a new invite email.";
      setMessage(`${result.data.name} created.${inviteNote}`);
      setName("");
      setOwnerEmail("");
      setOwnerFullName("");
      setOwnerPhone("");
      setPhone("");
      setEmail("");
      setAddressLine("");
      setCity("");
      setState("");
      setPinCode("");
      setReason("");
      setOpeningDate("");
      onCreated();
    } catch (err: unknown) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to create gym.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="platform__dialog" onSubmit={(event) => void onSubmit(event)}>
      <h3>Add gym</h3>
      <p className="platform__muted">
        Creates an operationally active gym and assigns a gym owner. You stay on the Super Admin
        account — this does not switch you into that gym.
      </p>
      {error && <p className="platform__error">{error}</p>}
      {message && <p className="platform__ok">{message}</p>}

      <div className="platform__field">
        <label htmlFor="add-gym-name">Gym name</label>
        <input
          id="add-gym-name"
          required
          maxLength={200}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </div>
      <div className="platform__field">
        <label htmlFor="add-owner-email">Owner email</label>
        <input
          id="add-owner-email"
          type="email"
          required
          maxLength={320}
          value={ownerEmail}
          onChange={(event) => setOwnerEmail(event.target.value)}
        />
      </div>
      <div className="platform__field">
        <label htmlFor="add-owner-name">Owner full name</label>
        <input
          id="add-owner-name"
          maxLength={200}
          value={ownerFullName}
          onChange={(event) => setOwnerFullName(event.target.value)}
        />
      </div>
      <div className="platform__field">
        <label htmlFor="add-owner-phone">Owner phone</label>
        <input
          id="add-owner-phone"
          maxLength={20}
          value={ownerPhone}
          onChange={(event) => setOwnerPhone(event.target.value)}
        />
      </div>
      <div className="platform__field">
        <label htmlFor="add-gym-phone">Gym phone</label>
        <input
          id="add-gym-phone"
          maxLength={20}
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
        />
      </div>
      <div className="platform__field">
        <label htmlFor="add-gym-email">Gym email</label>
        <input
          id="add-gym-email"
          type="email"
          maxLength={320}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </div>
      <div className="platform__field">
        <label htmlFor="add-address">Address</label>
        <input
          id="add-address"
          maxLength={300}
          value={addressLine}
          onChange={(event) => setAddressLine(event.target.value)}
        />
      </div>
      <div className="platform__field">
        <label htmlFor="add-city">City</label>
        <input
          id="add-city"
          maxLength={100}
          value={city}
          onChange={(event) => setCity(event.target.value)}
        />
      </div>
      <div className="platform__field">
        <label htmlFor="add-state">State</label>
        <input
          id="add-state"
          maxLength={100}
          value={state}
          onChange={(event) => setState(event.target.value)}
        />
      </div>
      <div className="platform__field">
        <label htmlFor="add-pin">PIN code</label>
        <input
          id="add-pin"
          maxLength={20}
          value={pinCode}
          onChange={(event) => setPinCode(event.target.value)}
        />
      </div>
      <div className="platform__field">
        <label htmlFor="add-timezone">Timezone</label>
        <input
          id="add-timezone"
          required
          value={timezone}
          onChange={(event) => setTimezone(event.target.value)}
        />
      </div>
      <div className="platform__field">
        <label htmlFor="add-currency">Currency</label>
        <input
          id="add-currency"
          required
          maxLength={3}
          value={currencyCode}
          onChange={(event) => setCurrencyCode(event.target.value)}
        />
      </div>
      <div className="platform__field">
        <label htmlFor="add-fy">Financial year start</label>
        <select
          id="add-fy"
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
      <div className="platform__field">
        <label htmlFor="add-opening">Opening date</label>
        <input
          id="add-opening"
          type="date"
          value={openingDate}
          onChange={(event) => setOpeningDate(event.target.value)}
        />
      </div>
      <div className="platform__field">
        <label htmlFor="add-reason">Reason</label>
        <textarea
          id="add-reason"
          required
          rows={3}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
      </div>
      <div className="platform__actions">
        <button className="platform__button" type="submit" disabled={submitting}>
          Create gym
        </button>
        {onCancel && (
          <button
            className="platform__button platform__button--ghost"
            type="button"
            disabled={submitting}
            onClick={onCancel}
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
