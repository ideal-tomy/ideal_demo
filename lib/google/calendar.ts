import { google } from "googleapis";

type GoogleAuthClient = NonNullable<Parameters<typeof google.calendar>[0]["auth"]>;

export type CalendarEventSummary = {
  id: string;
  summary: string;
  start: string;
  end: string;
};

export async function fetchUpcomingEvents(
  auth: GoogleAuthClient,
  days = 3,
): Promise<CalendarEventSummary[]> {
  const calendar = google.calendar({ version: "v3", auth });
  const now = new Date();
  const timeMax = new Date(now);
  timeMax.setDate(timeMax.getDate() + days);

  const { data } = await calendar.events.list({
    calendarId: "primary",
    timeMin: now.toISOString(),
    timeMax: timeMax.toISOString(),
    singleEvents: true,
    orderBy: "startTime",
    maxResults: 50,
  });

  return (data.items ?? [])
    .filter((event) => event.id && event.start)
    .map((event) => ({
      id: event.id!,
      summary: event.summary ?? "(予定)",
      start: event.start?.dateTime ?? `${event.start?.date}T00:00:00.000Z`,
      end: event.end?.dateTime ?? `${event.end?.date}T23:59:59.000Z`,
    }));
}

export async function createEventFromTask(
  auth: GoogleAuthClient,
  params: { title: string; dueDate: string; description?: string | null },
) {
  const calendar = google.calendar({ version: "v3", auth });
  const start = new Date(params.dueDate);
  const end = new Date(start.getTime() + 60 * 60 * 1000);

  const { data } = await calendar.events.insert({
    calendarId: "primary",
    requestBody: {
      summary: params.title,
      description: params.description ?? undefined,
      start: { dateTime: start.toISOString() },
      end: { dateTime: end.toISOString() },
    },
  });

  return data.id ?? null;
}
