import { NavLink } from "react-router-dom";

type Props = {
  isOwner: boolean;
};

export function AttendanceTabs({ isOwner }: Props) {
  return (
    <nav className="attendance__tabs" aria-label="Attendance">
      <NavLink to="/attendance" end className={({ isActive }) => (isActive ? "is-active" : undefined)}>
        Today
      </NavLink>
      <NavLink
        to="/attendance/reports"
        className={({ isActive }) => (isActive ? "is-active" : undefined)}
      >
        Reports
      </NavLink>
      {isOwner && (
        <NavLink
          to="/attendance/qr"
          className={({ isActive }) => (isActive ? "is-active" : undefined)}
        >
          QR code
        </NavLink>
      )}
    </nav>
  );
}
