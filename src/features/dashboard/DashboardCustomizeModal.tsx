import { useState } from "react";

import { Modal } from "../../components/Modal";

import type { DashboardWidgetGroup, DashboardWidgetId } from "./dashboardLayout";

type DashboardCustomizeModalProps = {
  groups: DashboardWidgetGroup[];
  hiddenIds: string[];
  onApply: (hiddenIds: string[]) => void;
  onClose: () => void;
};

function nextHidden(prev: string[], id: DashboardWidgetId, visible: boolean): string[] {
  if (visible) return prev.filter((item) => item !== id);
  return prev.includes(id) ? prev : [...prev, id];
}

export function DashboardCustomizeModal({
  groups,
  hiddenIds,
  onApply,
  onClose,
}: DashboardCustomizeModalProps) {
  const [draftHidden, setDraftHidden] = useState<string[]>(() => [...hiddenIds]);
  const hiddenSet = new Set(draftHidden);

  function setVisible(id: DashboardWidgetId, visible: boolean) {
    setDraftHidden((prev) => nextHidden(prev, id, visible));
  }

  return (
    <Modal title="Customize dashboard" size="lg" onClose={onClose}>
      <p className="dashboard__customize-intro">
        Choose which cards appear on this gym dashboard. Uncheck to remove, check to add back.
        Changes apply when you click Done. Cancel or close to keep the current layout.
      </p>
      <div className="dashboard__customize-grid">
        {groups.map((group) => {
          const ids = group.widgets.map((widget) => widget.id);
          const allVisible = ids.every((id) => !hiddenSet.has(id));
          return (
            <fieldset key={group.id} className="dashboard__customize-group">
              <legend>{group.title}</legend>
              <button
                type="button"
                className="dashboard__customize-group-toggle"
                onClick={() => {
                  setDraftHidden((prev) => {
                    let next = prev;
                    ids.forEach((id) => {
                      next = nextHidden(next, id, !allVisible);
                    });
                    return next;
                  });
                }}
              >
                {allVisible ? "Hide all" : "Show all"}
              </button>
              {group.widgets.map((widget) => {
                const checked = !hiddenSet.has(widget.id);
                return (
                  <label key={widget.id} className="dashboard__customize-check">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(event) => setVisible(widget.id, event.target.checked)}
                      data-testid={`dashboard-customize-${widget.id}`}
                    />
                    {widget.label}
                  </label>
                );
              })}
            </fieldset>
          );
        })}
      </div>
      {groups.length === 0 ? (
        <p className="dashboard__muted">No metrics are available for your role.</p>
      ) : null}
      <div className="dashboard__customize-actions">
        <button
          type="button"
          className="button button--ghost"
          onClick={() => setDraftHidden([])}
        >
          Reset defaults
        </button>
        <button type="button" className="button button--secondary" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="button"
          onClick={() => onApply(draftHidden)}
        >
          Done
        </button>
      </div>
    </Modal>
  );
}
