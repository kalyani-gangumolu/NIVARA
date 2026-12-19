import { Hourglass, Send, Eye, Check, TriangleAlert, BellRing } from "lucide-react";
import type { ReminderResponseStatus } from "../types/api";

const STATUS_META: Record<ReminderResponseStatus, { icon: typeof Eye; label: string; tone: string }> = {
  PENDING: { icon: Hourglass, label: "Pending", tone: "neutral" },
  SENT: { icon: Send, label: "Sent", tone: "neutral" },
  SEEN: { icon: Eye, label: "Seen", tone: "warning" },
  COMPLETED: { icon: Check, label: "Confirmed", tone: "success" },
  MISSED: { icon: TriangleAlert, label: "Missed", tone: "danger" },
  ESCALATED: { icon: BellRing, label: "Escalated", tone: "danger" },
};

/** Icon + text status, never color alone (accessibility requirement). */
export function StatusPill({ status }: { status: ReminderResponseStatus }) {
  const meta = STATUS_META[status];
  return (
    <span className={`status-pill ${meta.tone}`}>
      <meta.icon aria-hidden="true" size={15} />
      {meta.label}
    </span>
  );
}
