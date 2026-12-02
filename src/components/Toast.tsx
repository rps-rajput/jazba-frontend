import { useEffect } from "react";

import "./Toast.scss";

export type ToastTone = "success" | "danger";

type ToastProps = {
  message: string;
  tone?: ToastTone;
  durationMs?: number;
  onDismiss: () => void;
};

export function Toast({
  message,
  tone = "success",
  durationMs = 4000,
  onDismiss,
}: ToastProps) {
  useEffect(() => {
    const timer = window.setTimeout(onDismiss, durationMs);
    return () => window.clearTimeout(timer);
  }, [durationMs, onDismiss, message]);

  return (
    <div className="jazba-toast" aria-live="polite">
      <p
        className={`jazba-toast__item jazba-toast__item--${tone}`}
        role="status"
      >
        {message}
      </p>
    </div>
  );
}
