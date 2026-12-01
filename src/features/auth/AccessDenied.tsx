import { Link } from "react-router-dom";

type Props = {
  title?: string;
  message: string;
  homeTo?: string;
};

/** Inline access-denied panel for route guards and page-level gates. */
export function AccessDenied({
  title = "Access denied",
  message,
  homeTo = "/",
}: Props) {
  return (
    <section className="access-denied" aria-live="polite">
      <h2>{title}</h2>
      <p>{message}</p>
      <p>
        <Link to={homeTo}>Back to dashboard</Link>
      </p>
    </section>
  );
}
