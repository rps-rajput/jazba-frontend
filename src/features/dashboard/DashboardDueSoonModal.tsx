import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { Modal } from "../../components/Modal";
import { WhatsAppNotifyButton } from "../../components/WhatsAppNotifyButton";
import { WhatsAppTemplateEditor } from "../../components/WhatsAppTemplateEditor";
import { useAuth } from "../auth/useAuth";
import { usePermission } from "../auth/usePermission";
import { formatCalendarDate, localDateInZone } from "../../lib/gymTime";
import { useIsPhone } from "../../lib/useIsPhone";
import {
  dueWhatsappVars,
  readWhatsappTemplate,
  type WhatsappTemplateVars,
} from "../../lib/whatsapp";
import { authorizationErrorMessage } from "../auth/authorizationMessage";
import { listPaymentDues } from "../../services/paymentService";
import type { PaymentDueItem } from "../../types/payments";

export const DUE_SOON_WINDOW_DAYS = 7;
export const DUE_SOON_WINDOW_OPTIONS = [3, 7, 14, 30] as const;

function formatDueRelative(endDate: string, today: string): string {
  const start = Date.parse(`${today}T00:00:00`);
  const end = Date.parse(`${endDate}T00:00:00`);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return endDate;
  const days = Math.round((end - start) / 86_400_000);
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days > 1) return `In ${days} days`;
  if (days === -1) return "Yesterday";
  return `${Math.abs(days)} days overdue`;
}

function money(currency: string, amount: string): string {
  return `${currency} ${amount}`;
}

function rowVars(
  row: PaymentDueItem,
  gymName: string,
  currency: string,
): WhatsappTemplateVars {
  return dueWhatsappVars({
    fullName: row.full_name,
    gymName,
    currency,
    amount: row.amount_outstanding,
    planName: row.plan_name,
    endDate: row.end_date,
  });
}

type DashboardDueSoonModalProps = {
  gymId: string;
  gymName: string;
  currency: string;
  timeZone: string;
  windowDays?: number;
  onClose: () => void;
};

export function DashboardDueSoonModal({
  gymId,
  gymName,
  currency,
  timeZone,
  windowDays = DUE_SOON_WINDOW_DAYS,
  onClose,
}: DashboardDueSoonModalProps) {
  const { profile } = useAuth();
  const canRecordPayment = usePermission("payments.record");
  const isPhone = useIsPhone();
  const today = localDateInZone(timeZone);
  const [tab, setTab] = useState<"soon" | "overdue">("soon");
  const [days, setDays] = useState(windowDays);
  const [template, setTemplate] = useState(() => readWhatsappTemplate(gymId));
  const [editMessage, setEditMessage] = useState(false);
  const [items, setItems] = useState<PaymentDueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    listPaymentDues(
      gymId,
      tab === "overdue"
        ? { pageSize: 100, overdue: true }
        : { pageSize: 100, dueWithinDays: days },
      controller.signal,
    )
      .then((response) => setItems(response.data.items))
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(authorizationErrorMessage(err, "Unable to load dues."));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [gymId, tab, days]);

  const previewVars = useMemo<WhatsappTemplateVars>(
    () =>
      items[0]
        ? rowVars(items[0], gymName, currency)
        : dueWhatsappVars({
            fullName: profile?.user.full_name ?? "Member",
            gymName,
            currency,
            amount: "0.00",
            planName: "membership",
            endDate: today,
          }),
    [items, gymName, currency, profile?.user.full_name, today],
  );

  const title =
    tab === "overdue" ? "Overdue fees" : `Fees due in next ${days} days`;

  function rowActions(row: PaymentDueItem) {
    return (
      <div className="dashboard-dues__actions">
        <WhatsAppNotifyButton
          phone={row.phone}
          vars={rowVars(row, gymName, currency)}
          reminderId={row.membership_id}
          template={template}
          testId={`dashboard-dues-whatsapp-${row.membership_id}`}
        />
        {canRecordPayment ? (
          <Link
            className="button button--secondary button--sm"
            to={`/members/${row.member_id}?pay=${row.membership_id}`}
          >
            Record payment
          </Link>
        ) : null}
      </div>
    );
  }

  return (
    <Modal title={title} size="xl" onClose={onClose}>
      <div className="dashboard-dues__tabs">
        <button
          type="button"
          className={`dashboard-dues__tab${tab === "soon" ? " is-active" : ""}`}
          onClick={() => setTab("soon")}
        >
          Due soon
        </button>
        <button
          type="button"
          className={`dashboard-dues__tab${tab === "overdue" ? " is-active" : ""}`}
          onClick={() => setTab("overdue")}
        >
          Overdue
        </button>
      </div>
      <p className="dashboard-dues__intro">
        {tab === "overdue"
          ? "Unpaid memberships whose end date has already passed."
          : `Members with unpaid fees due today through the next ${days} days.`}{" "}
        WhatsApp opens a draft — send it yourself.
      </p>
      {tab === "soon" && (
        <div className="whatsapp-window" role="group" aria-label="Due window">
          {DUE_SOON_WINDOW_OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              className={`whatsapp-window__chip${days === option ? " is-active" : ""}`}
              onClick={() => setDays(option)}
            >
              {option} days
            </button>
          ))}
        </div>
      )}
      <button
        type="button"
        className="button button--ghost button--sm dashboard-dues__edit-msg"
        onClick={() => setEditMessage((value) => !value)}
      >
        {editMessage ? "Hide message" : "Edit message"}
      </button>
      {editMessage ? (
        <WhatsAppTemplateEditor
          gymId={gymId}
          template={template}
          previewVars={previewVars}
          onChange={setTemplate}
        />
      ) : null}

      {error && <p className="dashboard__error">{error}</p>}
      {loading && <p className="dashboard__muted">Loading…</p>}
      {!loading && items.length === 0 && !error && (
        <p className="dashboard__muted">
          {tab === "overdue"
            ? "No overdue fees."
            : `No fees due in the next ${days} days.`}
        </p>
      )}
      {!loading && items.length > 0 && isPhone && (
        <ul className="jazba-cards dashboard-dues__cards">
          {items.map((row) => (
            <li key={row.membership_id} className="jazba-card">
              <div className="jazba-card__title">
                <Link className="dashboard-dues__link" to={`/members/${row.member_id}`}>
                  {row.full_name ?? "—"}
                </Link>
              </div>
              <div className="jazba-card__meta">
                {row.member_code ?? "—"} · {row.phone ?? "No phone"}
              </div>
              <dl>
                <div className="jazba-card__row">
                  <dt>Due</dt>
                  <dd>
                    {formatDueRelative(row.end_date, today)}
                    <div className="dashboard-dues__due-date">
                      {formatCalendarDate(row.end_date)}
                    </div>
                  </dd>
                </div>
                <div className="jazba-card__row">
                  <dt>Outstanding</dt>
                  <dd>{money(currency, row.amount_outstanding)}</dd>
                </div>
                <div className="jazba-card__row">
                  <dt>Plan</dt>
                  <dd>{row.plan_name}</dd>
                </div>
              </dl>
              {rowActions(row)}
            </li>
          ))}
        </ul>
      )}
      {!loading && items.length > 0 && !isPhone && (
        <div className="dashboard-dues__table-wrap">
          <table className="dashboard-dues__table">
            <thead>
              <tr>
                <th>Member</th>
                <th>Due</th>
                <th>Outstanding</th>
                <th>Plan</th>
                <th>Notify</th>
              </tr>
            </thead>
            <tbody>
              {items.map((row) => (
                <tr key={row.membership_id}>
                  <td>
                    <Link className="dashboard-dues__link" to={`/members/${row.member_id}`}>
                      {row.full_name ?? "—"}
                    </Link>
                    <div className="dashboard-dues__meta">
                      {row.member_code ?? "—"} · {row.phone ?? "No phone"}
                    </div>
                  </td>
                  <td>
                    <div className="dashboard-dues__due-rel">
                      {formatDueRelative(row.end_date, today)}
                    </div>
                    <div className="dashboard-dues__due-date">
                      {formatCalendarDate(row.end_date)}
                    </div>
                  </td>
                  <td className="dashboard-dues__amount">
                    {money(currency, row.amount_outstanding)}
                  </td>
                  <td>{row.plan_name}</td>
                  <td>{rowActions(row)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="dashboard-dues__footer">
        <Link className="button button--ghost" to="/payments/dues">
          View all dues
        </Link>
        <button type="button" className="button" onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  );
}
