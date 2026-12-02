import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { useAuth } from "../auth/useAuth";
import { useModuleEnabled, usePermission } from "../auth/usePermission";
import { ApiClientError } from "../../services/apiClient";
import {
  fetchCashFlowReport,
  fetchEarningsReport,
  fetchInventoryValuationReport,
  fetchProductProfitReport,
} from "../../services/reportsService";
import type {
  CashFlowReport,
  EarningsReport,
  InventoryValuationReport,
  ProductProfitReport,
} from "../../types/reports";

import { localDateInZone, monthStartInZone } from "../../lib/gymTime";

import "./ReportsPage.scss";

type TabKey = "cash-flow" | "earnings" | "inventory";

export function ReportsPage() {
  const { profile } = useAuth();
  const gymId = profile?.current_gym?.id;
  const currency = profile?.current_gym?.currency_code ?? "INR";
  const gymTimezone = profile?.current_gym?.timezone ?? "Asia/Kolkata";
  const [searchParams, setSearchParams] = useSearchParams();
  const requested = searchParams.get("tab");
  const canCash = usePermission("reports.cash_flow.view");
  const canEarnings = usePermission("reports.earnings.view");
  const canCosts = usePermission("inventory.costs.view");
  const inventoryOn = useModuleEnabled("inventory");
  const canInventory =
    usePermission("reports.inventory_valuation.view") && canCosts && inventoryOn;
  const canProductProfit = canEarnings && canCosts && inventoryOn;
  const reportsModuleOn = useModuleEnabled("financial_reports");

  const availableTabs = useMemo(() => {
    const tabs: Array<{ key: TabKey; label: string }> = [];
    if (canCash) tabs.push({ key: "cash-flow", label: "Cash flow" });
    if (canEarnings) tabs.push({ key: "earnings", label: "Earnings" });
    if (canInventory) tabs.push({ key: "inventory", label: "Inventory valuation" });
    return tabs;
  }, [canCash, canEarnings, canInventory]);

  const activeTab: TabKey =
    availableTabs.find((tab) => tab.key === requested)?.key ??
    availableTabs[0]?.key ??
    "cash-flow";

  const [from, setFrom] = useState(() => monthStartInZone(gymTimezone));
  const [to, setTo] = useState(() => localDateInZone(gymTimezone));
  const [asOf, setAsOf] = useState(() => localDateInZone(gymTimezone));
  const [showProductProfit, setShowProductProfit] = useState(false);
  const [cashFlow, setCashFlow] = useState<CashFlowReport | null>(null);
  const [earnings, setEarnings] = useState<EarningsReport | null>(null);
  const [valuation, setValuation] = useState<InventoryValuationReport | null>(null);
  const [productProfit, setProductProfit] = useState<ProductProfitReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const needsRange = activeTab === "cash-flow" || activeTab === "earnings";
  const rangeError = !needsRange
    ? null
    : !from || !to
      ? "Choose both a From and a To date."
      : to < from
        ? "The To date cannot be before the From date."
        : null;

  useEffect(() => {
    if (!gymId || !reportsModuleOn || availableTabs.length === 0) return;
    if (rangeError) return;
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    const load = async () => {
      if (activeTab === "cash-flow") {
        const response = await fetchCashFlowReport(
          gymId,
          { from, to },
          controller.signal,
        );
        setCashFlow(response.data);
      } else if (activeTab === "earnings") {
        const [earningsResponse, profitResponse] = await Promise.all([
          fetchEarningsReport(gymId, { from, to, as_of: asOf }, controller.signal),
          showProductProfit
            ? fetchProductProfitReport(gymId, { from, to }, controller.signal)
            : Promise.resolve(null),
        ]);
        setEarnings(earningsResponse.data);
        setProductProfit(profitResponse ? profitResponse.data : null);
      } else if (activeTab === "inventory") {
        const response = await fetchInventoryValuationReport(gymId, controller.signal);
        setValuation(response.data);
      }
    };

    load()
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(
          err instanceof ApiClientError
            ? err.message
            : err instanceof Error
              ? err.message
              : "Unable to load report.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [
    gymId,
    reportsModuleOn,
    availableTabs.length,
    activeTab,
    from,
    to,
    asOf,
    showProductProfit,
    rangeError,
  ]);

  if (!gymId) {
    return (
      <section className="reports">
        <h2>Reports</h2>
        <p className="reports__muted">No gym is selected.</p>
      </section>
    );
  }

  if (!reportsModuleOn || availableTabs.length === 0) {
    return (
      <section className="reports">
        <h2>Reports</h2>
        <p className="reports__muted">You do not have access to financial reports.</p>
      </section>
    );
  }

  return (
    <section className="reports">
      <h2>Financial reports</h2>
      <p className="reports__intro">
        Cash flow is money movement. Earnings shows Estimated Operating Surplus. Inventory
        valuation is a current snapshot only.
      </p>

      <div className="reports__tabs">
        {availableTabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            className={`button button--sm${activeTab === tab.key ? "" : " button--ghost"}`}
            onClick={() => setSearchParams({ tab: tab.key })}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {(activeTab === "cash-flow" || activeTab === "earnings") && (
        <div className="reports__filters">
          <label className="reports__field">
            <span>From</span>
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label className="reports__field">
            <span>To</span>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </label>
          {activeTab === "earnings" && (
            <label className="reports__field">
              <span>As of</span>
              <input type="date" value={asOf} onChange={(e) => setAsOf(e.target.value)} />
            </label>
          )}
          {activeTab === "earnings" && canProductProfit && (
            <label className="reports__field">
              <span>Product profit</span>
              <button
                type="button"
                className="button button--ghost button--sm"
                onClick={() => setShowProductProfit((value) => !value)}
              >
                {showProductProfit ? "Hide sub-view" : "Show sub-view"}
              </button>
            </label>
          )}
        </div>
      )}

      {rangeError && (
        <p className="reports__error" role="alert">
          {rangeError}
        </p>
      )}
      {!rangeError && error && (
        <p className="reports__error" role="alert">
          {error}
        </p>
      )}
      {!rangeError && loading && <p className="reports__muted">Loading report…</p>}

      {!rangeError && !loading && !error && activeTab === "cash-flow" && cashFlow && (
        <>
          <div className="reports__totals">
            <div className="reports__total">
              <span className="reports__total-label">Net cash</span>
              <span className="reports__total-value">
                {currency} {cashFlow.totals.net_cash}
              </span>
            </div>
            <div className="reports__total">
              <span className="reports__total-label">Membership receipts</span>
              <span className="reports__total-value">
                {currency} {cashFlow.totals.membership_receipts}
              </span>
            </div>
            <div className="reports__total">
              <span className="reports__total-label">Product sales</span>
              <span className="reports__total-value">
                {currency} {cashFlow.totals.product_sales}
              </span>
            </div>
            <div className="reports__total">
              <span className="reports__total-label">Outflows</span>
              <span className="reports__total-value">
                {currency}{" "}
                {(
                  Number(cashFlow.totals.product_purchases) +
                  Number(cashFlow.totals.operating_expenses) +
                  Number(cashFlow.totals.membership_refunds)
                ).toFixed(2)}
              </span>
            </div>
          </div>
          <div className="reports__table-wrap">
            <table className="reports__table">
              <thead>
                <tr>
                  <th>Month</th>
                  <th>Receipts</th>
                  <th>Sales</th>
                  <th>Purchases</th>
                  <th>Expenses</th>
                  <th>Refunds</th>
                  <th>Net</th>
                </tr>
              </thead>
              <tbody>
                {cashFlow.months.map((row) => (
                  <tr key={row.month}>
                    <td>{row.month}</td>
                    <td>{row.membership_receipts}</td>
                    <td>{row.product_sales}</td>
                    <td>{row.product_purchases}</td>
                    <td>{row.operating_expenses}</td>
                    <td>{row.membership_refunds}</td>
                    <td>{row.net_cash}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="reports__notes">
            {cashFlow.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
          <p className="reports__note">Generated {cashFlow.generated_at}</p>
        </>
      )}

      {!rangeError && !loading && !error && activeTab === "earnings" && earnings && (
        <>
          <div className="reports__totals">
            <div className="reports__total">
              <span className="reports__total-label">
                {earnings.surplus_partial
                  ? "Partial operating surplus"
                  : "Estimated Operating Surplus"}
              </span>
              <span className="reports__total-value">
                {currency}{" "}
                {earnings.surplus_partial
                  ? (earnings.totals.partial_operating_surplus ?? "—")
                  : (earnings.totals.estimated_operating_surplus ?? "—")}
              </span>
            </div>
            <div className="reports__total">
              <span className="reports__total-label">Net Membership Earnings</span>
              <span className="reports__total-value">
                {currency} {earnings.totals.net_membership_earnings}
              </span>
            </div>
            <div className="reports__total">
              <span className="reports__total-label">Gross Membership Earnings</span>
              <span className="reports__total-value">
                {currency} {earnings.totals.gross_membership_earnings}
              </span>
            </div>
            <div className="reports__total">
              <span className="reports__total-label">Membership Refunds</span>
              <span className="reports__total-value">
                {currency} {earnings.totals.membership_refunds}
              </span>
            </div>
          </div>
          <div className="reports__table-wrap">
            <table className="reports__table">
              <thead>
                <tr>
                  <th>Month</th>
                  <th>Net membership</th>
                  <th>Product sales</th>
                  <th>COGS</th>
                  <th>Expenses</th>
                  <th>Stock loss</th>
                  <th>Surplus</th>
                </tr>
              </thead>
              <tbody>
                {earnings.months.map((row) => (
                  <tr key={row.month}>
                    <td>{row.month}</td>
                    <td>{row.net_membership_earnings}</td>
                    <td>{row.product_sales}</td>
                    <td>{row.sale_cogs ?? "—"}</td>
                    <td>{row.operating_expenses}</td>
                    <td>{row.stock_loss ?? "—"}</td>
                    <td>
                      {earnings.surplus_partial
                        ? (row.partial_operating_surplus ?? "—")
                        : (row.estimated_operating_surplus ?? "—")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="reports__note">
            As of {earnings.as_of}. Costs included: {earnings.costs_included ? "yes" : "no"}
            {earnings.surplus_partial
              ? ". Full estimated surplus withheld without inventory cost access."
              : "."}
          </p>
          <ul className="reports__notes">
            {earnings.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>

          {showProductProfit && productProfit && (
            <>
              <h3>Product profit (earnings sub-view)</h3>
              <div className="reports__totals">
                <div className="reports__total">
                  <span className="reports__total-label">Gross profit</span>
                  <span className="reports__total-value">
                    {currency} {productProfit.totals.gross_profit}
                  </span>
                </div>
                <div className="reports__total">
                  <span className="reports__total-label">Revenue</span>
                  <span className="reports__total-value">
                    {currency} {productProfit.totals.revenue}
                  </span>
                </div>
                <div className="reports__total">
                  <span className="reports__total-label">COGS</span>
                  <span className="reports__total-value">
                    {currency} {productProfit.totals.cogs}
                  </span>
                </div>
              </div>
              {productProfit.items.length === 0 ? (
                <p className="reports__muted">No product sales in this period.</p>
              ) : (
                <div className="reports__table-wrap">
                  <table className="reports__table">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Qty</th>
                        <th>Revenue</th>
                        <th>COGS</th>
                        <th>Profit</th>
                      </tr>
                    </thead>
                    <tbody>
                      {productProfit.items.map((item) => (
                        <tr key={item.product_id}>
                          <td>
                            <Link to={`/products/${item.product_id}`}>{item.name}</Link>
                          </td>
                          <td>{item.quantity_sold}</td>
                          <td>{item.revenue}</td>
                          <td>{item.cogs}</td>
                          <td>{item.gross_profit}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </>
      )}

      {!loading && !error && activeTab === "inventory" && valuation && (
        <>
          <p className="reports__intro">{valuation.label}</p>
          <div className="reports__totals">
            <div className="reports__total">
              <span className="reports__total-label">Stock value</span>
              <span className="reports__total-value">
                {currency} {valuation.totals.stock_value}
              </span>
            </div>
            <div className="reports__total">
              <span className="reports__total-label">Units on hand</span>
              <span className="reports__total-value">{valuation.totals.quantity_on_hand}</span>
            </div>
          </div>
          {valuation.items.length === 0 ? (
            <p className="reports__muted">No products yet.</p>
          ) : (
            <div className="reports__table-wrap">
              <table className="reports__table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Qty</th>
                    <th>Avg cost</th>
                    <th>Stock value</th>
                  </tr>
                </thead>
                <tbody>
                  {valuation.items.map((item) => (
                    <tr key={item.product_id}>
                      <td>
                        <Link to={`/products/${item.product_id}`}>{item.name}</Link>
                      </td>
                      <td>{item.quantity_on_hand}</td>
                      <td>{item.average_cost ?? "—"}</td>
                      <td>{item.stock_value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <ul className="reports__notes">
            {valuation.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
          <p className="reports__note">Generated {valuation.generated_at}</p>
        </>
      )}
    </section>
  );
}
