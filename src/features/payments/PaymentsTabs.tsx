import { NavLink } from "react-router-dom";

export function PaymentsTabs() {
  return (
    <nav className="payments__tabs" aria-label="Payments">
      <NavLink to="/payments/dues" className={({ isActive }) => (isActive ? "is-active" : undefined)}>
        Dues
      </NavLink>
      <NavLink
        to="/payments/history"
        className={({ isActive }) => (isActive ? "is-active" : undefined)}
      >
        History
      </NavLink>
    </nav>
  );
}
