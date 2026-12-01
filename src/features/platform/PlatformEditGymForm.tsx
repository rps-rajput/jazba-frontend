import { useState, type FormEvent } from "react";

import { ApiClientError } from "../../services/apiClient";
import {
  updatePlatformGym,
  type PlatformGym,
  type PlatformGymUpdateResult,
} from "../../services/platformService";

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
  gym: PlatformGym;
  onSaved: (gym: PlatformGymUpdateResult) => void;
  onCancel: () => void;
};

export function PlatformEditGymForm({ gym, onSaved, onCancel }: Props) {
  const [name, setName] = useState(gym.name);
  const [ownerEmail, setOwnerEmail] = useState(gym.owner?.email ?? "");
  const [ownerFullName, setOwnerFullName] = useState(gym.owner?.full_name ?? "");
  const [ownerPhone, setOwnerPhone] = useState(gym.owner?.phone ?? "");
  const [phone, setPhone] = useState(gym.phone ?? "");
  const [email, setEmail] = useState(gym.email ?? "");
  const [addressLine, setAddressLine] = useState(gym.address_line ?? "");
  const [city, setCity] = useState(gym.city ?? "");
  const [state, setState] = useState(gym.state ?? "");
  const [pinCode, setPinCode] = useState(gym.pin_code ?? "");
  const [timezone, setTimezone] = useState(gym.timezone || "Asia/Kolkata");
  const [currencyCode, setCurrencyCode] = useState(gym.currency_code || "INR");
  const [financialYearStartMonth, setFinancialYearStartMonth] = useState(
    gym.financial_year_start_month ?? 4,
  );
  const [openingDate, setOpeningDate] = useState(gym.opening_date ?? "");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (!reason.trim()) {
      setError("A non-empty reason is required.");
      return;
    }
    if (!name.trim()) {
      setError("Gym name is required.");
      return;
    }
    setSubmitting(true);
    try {
      const result = await updatePlatformGym(gym.id, {
        reason: reason.trim(),
        name: name.trim(),
        phone: phone.trim() || null,
        email: email.trim() || null,
        address_line: addressLine.trim() || null,
        city: city.trim() || null,
        state: state.trim() || null,
        pin_code: pinCode.trim() || null,
        timezone: timezone.trim() || "Asia/Kolkata",
        currency_code: currencyCode.trim().toUpperCase() || "INR",
        financial_year_start_month: financialYearStartMonth,
        opening_date: openingDate || null,
        owner_full_name: ownerFullName.trim() || null,
        owner_phone: ownerPhone.trim() || null,
        owner_email: ownerEmail.trim() || null,
      });
      onSaved(result.data);
    } catch (err: unknown) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to update gym.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="platform__dialog" onSubmit={(event) => void onSubmit(event)}>
      <h3>Edit gym details</h3>
      <p className="platform__muted">
        Correct gym profile and owner contact. Operational status is unchanged. If the owner invite
        is still pending, changing the owner email will resend the invite to the new address.
      </p>
      {error && <p className="platform__error">{error}</p>}

      <div className="platform__field">
        <label htmlFor="edit-gym-name">Gym name</label>
        <input
          id="edit-gym-name"
          required
          maxLength={200}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </div>
      <div className="platform__field">
        <label htmlFor="edit-owner-email">Owner email</label>
        <input
          id="edit-owner-email"
          type="email"
          maxLength={320}
          value={ownerEmail}
          onChange={(event) => setOwnerEmail(event.target.value)}
        />
      </div>
      <div className="platform__field">
        <label htmlFor="edit-owner-name">Owner full name</label>
        <input
          id="edit-owner-name"
          maxLength={200}
          value={ownerFullName}
          onChange={(event) => setOwnerFullName(event.target.value)}
        />
      </div>
      <div className="platform__field">
        <label htmlFor="edit-owner-phone">Owner phone</label>
        <input
          id="edit-owner-phone"
          maxLength={20}
          value={ownerPhone}
          onChange={(event) => setOwnerPhone(event.target.value)}
        />
      </div>
      <div className="platform__field">
        <label htmlFor="edit-gym-phone">Gym phone</label>
        <input
          id="edit-gym-phone"
          maxLength={20}
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
        />
      </div>
      <div className="platform__field">
        <label htmlFor="edit-gym-email">Gym email</label>
        <input
          id="edit-gym-email"
          type="email"
          maxLength={320}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </div>
      <div className="platform__field">
        <label htmlFor="edit-address">Address</label>
        <input
          id="edit-address"
          maxLength={300}
          value={addressLine}
          onChange={(event) => setAddressLine(event.target.value)}
        />
      </div>
      <div className="platform__field">
        <label htmlFor="edit-city">City</label>
        <input
          id="edit-city"
          maxLength={100}
          value={city}
          onChange={(event) => setCity(event.target.value)}
        />
      </div>
      <div className="platform__field">
        <label htmlFor="edit-state">State</label>
        <input
          id="edit-state"
          maxLength={100}
          value={state}
          onChange={(event) => setState(event.target.value)}
        />
      </div>
      <div className="platform__field">
        <label htmlFor="edit-pin">PIN code</label>
        <input
          id="edit-pin"
          maxLength={20}
          value={pinCode}
          onChange={(event) => setPinCode(event.target.value)}
        />
      </div>
      <div className="platform__field">
        <label htmlFor="edit-timezone">Timezone</label>
        <input
          id="edit-timezone"
          required
          value={timezone}
          onChange={(event) => setTimezone(event.target.value)}
        />
      </div>
      <div className="platform__field">
        <label htmlFor="edit-currency">Currency</label>
        <input
          id="edit-currency"
          required
          maxLength={3}
          value={currencyCode}
          onChange={(event) => setCurrencyCode(event.target.value)}
        />
      </div>
      <div className="platform__field">
        <label htmlFor="edit-fy">Financial year start</label>
        <select
          id="edit-fy"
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
        <label htmlFor="edit-opening">Opening date</label>
        <input
          id="edit-opening"
          type="date"
          value={openingDate}
          onChange={(event) => setOpeningDate(event.target.value)}
        />
      </div>
      <div className="platform__field">
        <label htmlFor="edit-reason">Reason</label>
        <textarea
          id="edit-reason"
          required
          rows={3}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
      </div>
      <div className="platform__actions">
        <button className="platform__button" type="submit" disabled={submitting}>
          Save changes
        </button>
        <button
          className="platform__button platform__button--ghost"
          type="button"
          disabled={submitting}
          onClick={onCancel}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
