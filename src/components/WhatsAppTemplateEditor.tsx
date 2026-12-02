import { useRef } from "react";

import {
  DEFAULT_DUE_WHATSAPP_TEMPLATE,
  WHATSAPP_PLACEHOLDERS,
  fillWhatsappTemplate,
  resetWhatsappTemplate,
  writeWhatsappTemplate,
  type WhatsappTemplateVars,
} from "../lib/whatsapp";

import "./WhatsAppNotify.scss";

type WhatsAppTemplateEditorProps = {
  gymId?: string;
  template: string;
  previewVars: WhatsappTemplateVars;
  onChange: (next: string) => void;
};

export function WhatsAppTemplateEditor({
  gymId,
  template,
  previewVars,
  onChange,
}: WhatsAppTemplateEditorProps) {
  const fieldRef = useRef<HTMLTextAreaElement | null>(null);

  function persist(next: string) {
    onChange(next);
    writeWhatsappTemplate(gymId, next);
  }

  function insertToken(token: string) {
    const insert = `{${token}}`;
    const field = fieldRef.current;
    if (!field) {
      persist(template + insert);
      return;
    }
    const start = field.selectionStart;
    const end = field.selectionEnd;
    const next = template.slice(0, start) + insert + template.slice(end);
    persist(next);
    requestAnimationFrame(() => {
      field.focus();
      const pos = start + insert.length;
      field.setSelectionRange(pos, pos);
    });
  }

  return (
    <div className="whatsapp-template" data-testid="whatsapp-template-editor">
      <p className="whatsapp-template__hint">
        This draft opens in WhatsApp. You still send it yourself. Saved on this device for
        this gym.
      </p>
      <div className="whatsapp-template__chips">
        {WHATSAPP_PLACEHOLDERS.map((token) => (
          <button
            key={token}
            type="button"
            className="whatsapp-template__chip"
            onClick={() => insertToken(token)}
          >
            {`{${token}}`}
          </button>
        ))}
      </div>
      <label className="whatsapp-template__label" htmlFor="whatsapp-template-body">
        Message
      </label>
      <textarea
        id="whatsapp-template-body"
        ref={fieldRef}
        className="whatsapp-template__input"
        rows={4}
        value={template}
        onChange={(event) => persist(event.target.value)}
        data-testid="whatsapp-template-input"
      />
      <div className="whatsapp-template__preview-head">
        <span>Preview</span>
        <button
          type="button"
          className="whatsapp-template__reset"
          onClick={() => {
            resetWhatsappTemplate(gymId);
            onChange(DEFAULT_DUE_WHATSAPP_TEMPLATE);
          }}
        >
          Reset default
        </button>
      </div>
      <p className="whatsapp-template__preview" data-testid="whatsapp-template-preview">
        {fillWhatsappTemplate(template, previewVars)}
      </p>
    </div>
  );
}
