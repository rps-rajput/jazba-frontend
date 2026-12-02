import { useEffect, useId, useRef, type ReactNode } from "react";

import "./Modal.scss";

type ModalProps = {
  title: string;
  onClose: () => void;
  children: ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
  labelledBy?: string;
};

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function Modal({
  title,
  onClose,
  children,
  size = "md",
  labelledBy,
}: ModalProps) {
  const autoId = useId();
  const titleId = labelledBy ?? autoId;
  const cardRef = useRef<HTMLDivElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const card = cardRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusable = card
      ? Array.from(card.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR))
      : [];
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const preferredField = card?.querySelector<HTMLElement>(
      "input:not([disabled]), select:not([disabled]), textarea:not([disabled])",
    );
    const preferredAction = focusable.find(
      (el) => !el.classList.contains("jazba-modal__close"),
    );
    (preferredField ?? preferredAction ?? focusable[0] ?? card)?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab" || focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, []);

  return (
    <div
      className="jazba-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <button
        type="button"
        className="jazba-modal__backdrop"
        aria-label="Close dialog"
        onClick={onClose}
      />
      <div
        ref={cardRef}
        className={`jazba-modal__card jazba-modal__card--${size}`}
        tabIndex={-1}
      >
        <div className="jazba-modal__header">
          <h3 id={titleId} className="jazba-modal__title">
            {title}
          </h3>
          <button
            type="button"
            className="jazba-modal__close button button--ghost"
            aria-label="Close"
            onClick={onClose}
          >
            ×
          </button>
        </div>
        <div className="jazba-modal__body">{children}</div>
      </div>
    </div>
  );
}
