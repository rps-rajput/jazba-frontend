import { useState } from "react";

import { useAuth } from "../features/auth/useAuth";
import {
  dueSoonRemindedKey,
  isRemindedToday,
  markRemindedOn,
} from "../lib/dueSoonReminded";
import { localDateInZone } from "../lib/gymTime";
import {
  fillWhatsappTemplate,
  readWhatsappTemplate,
  whatsappDigits,
  whatsappHref,
  type WhatsappTemplateVars,
} from "../lib/whatsapp";

import "./WhatsAppNotify.scss";

type WhatsAppNotifyButtonProps = {
  phone: string | null | undefined;
  vars: WhatsappTemplateVars;
  reminderId: string;
  template?: string;
  testId?: string;
};

export function WhatsAppNotifyButton({
  phone,
  vars,
  reminderId,
  template,
  testId,
}: WhatsAppNotifyButtonProps) {
  const { profile } = useAuth();
  const gymId = profile?.current_gym?.id;
  const today = localDateInZone(profile?.current_gym?.timezone ?? "Asia/Kolkata");
  const storageKey = dueSoonRemindedKey(profile?.user.id, gymId);
  const [reminded, setReminded] = useState(() =>
    isRemindedToday(storageKey, reminderId, today),
  );
  const message = fillWhatsappTemplate(template ?? readWhatsappTemplate(gymId), vars);
  const digits = whatsappDigits(phone);

  if (!digits) {
    return (
      <button
        type="button"
        className="button button--ghost button--sm"
        disabled
        title="No phone on file"
      >
        WhatsApp
      </button>
    );
  }

  return (
    <span className="whatsapp-notify">
      <a
        className="button button--sm"
        href={whatsappHref(digits, message)}
        target="_blank"
        rel="noopener noreferrer"
        data-testid={testId}
        onClick={() => {
          markRemindedOn(storageKey, reminderId, today);
          setReminded(true);
        }}
      >
        WhatsApp
      </a>
      {reminded ? <span className="whatsapp-notify__reminded">Reminded today</span> : null}
    </span>
  );
}
