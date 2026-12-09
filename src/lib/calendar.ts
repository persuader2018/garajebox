function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

function toIcsDate(isoDate: string): string {
  return isoDate.slice(0, 10).replace(/-/g, "");
}

export function downloadIcsReminder(params: {
  title: string;
  description: string;
  dateIso: string;
  filename?: string;
}) {
  const dateCompact = toIcsDate(params.dateIso);
  const uid = `garajebox-${Date.now()}@garajebox.app`;
  const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";

  const content = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//GarajeBox//Recordatorio Vehiculo//ES",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${dateCompact}`,
    `DTEND;VALUE=DATE:${dateCompact}`,
    `SUMMARY:${escapeIcsText(params.title)}`,
    `DESCRIPTION:${escapeIcsText(params.description)}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "DESCRIPTION:Recordatorio GarajeBox",
    "TRIGGER:-P7D",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = params.filename || `recordatorio-${dateCompact}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function buildGoogleCalendarUrl(params: {
  title: string;
  description: string;
  dateIso: string;
}): string {
  const d = toIcsDate(params.dateIso);
  const url = new URL("https://calendar.google.com/calendar/render");
  url.searchParams.set("action", "TEMPLATE");
  url.searchParams.set("text", params.title);
  url.searchParams.set("dates", `${d}/${d}`);
  url.searchParams.set("details", params.description);
  return url.toString();
}

export function downloadAllAlertsIcs(
  alerts: Array<{
    title: string;
    vehicleTitle: string;
    detail: string;
    dueDate?: string;
  }>
) {
  const dated = alerts.filter((a) => Boolean(a.dueDate));
  if (dated.length === 0) return;

  const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const events = dated.map((a, idx) => {
    const dateCompact = toIcsDate(a.dueDate!);
    return [
      "BEGIN:VEVENT",
      `UID:garajebox-batch-${Date.now()}-${idx}@garajebox.app`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${dateCompact}`,
      `DTEND;VALUE=DATE:${dateCompact}`,
      `SUMMARY:${escapeIcsText(`${a.vehicleTitle}: ${a.title}`)}`,
      `DESCRIPTION:${escapeIcsText(a.detail)}`,
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      "DESCRIPTION:Recordatorio GarajeBox",
      "TRIGGER:-P7D",
      "END:VALARM",
      "END:VEVENT",
    ].join("\r\n");
  });

  const content = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//GarajeBox//Recordatorios Garaje//ES",
    "CALSCALE:GREGORIAN",
    ...events,
    "END:VCALENDAR",
  ].join("\r\n");

  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `garajebox-avisos-${new Date().toISOString().slice(0, 10)}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function getNotificationPermissionState():
  | "granted"
  | "denied"
  | "default"
  | "unsupported" {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  return Notification.permission;
}

export async function requestBrowserNotifications(): Promise<
  "granted" | "denied" | "unsupported"
> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  if (Notification.permission === "granted") return "granted";
  try {
    const result = await Notification.requestPermission();
    return result === "granted" ? "granted" : "denied";
  } catch {
    return "denied";
  }
}

export async function showBrowserNotification(
  title: string,
  body: string,
  tag = "garajebox-alert"
) {
  if (
    typeof window === "undefined" ||
    !("Notification" in window) ||
    Notification.permission !== "granted"
  ) {
    return;
  }
  try {
    if ("serviceWorker" in navigator) {
      const reg = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 1200)),
      ]);
      if (reg && typeof reg.showNotification === "function") {
        await reg.showNotification(title, {
          body,
          icon: "/icon-garajebox.svg",
          badge: "/icon-garajebox.svg",
          tag,
        });
        return;
      }
    }
    new Notification(title, {
      body,
      icon: "/icon-garajebox.svg",
      tag,
    });
  } catch {
    // Silencioso en WebViews restringidos
  }
}
