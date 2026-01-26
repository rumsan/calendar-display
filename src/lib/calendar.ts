export interface CalendarEvent {
  id: string;
  summary: string;
  description?: string;
  start: string;
  end: string;
  organizer?: {
    email: string;
    displayName?: string;
  };
  attendees?: Array<{
    email: string;
    displayName?: string;
  }>;
  guestCount?: number;
}

interface CalendarAPIResponse {
  date: string;
  timezone: string;
  calendarId: string;
  include_guests: boolean;
  count: number;
  events: Array<{
    id: string;
    title: string;
    description: string;
    location: string;
    isAllDay: boolean;
    organizer: string;
    guests: string[];
    guestsCount: number;
    start: string;
    end: string;
    startTime: string;
    endTime: string;
    startEpochMs: number;
    endEpochMs: number;
  }>;
}

export async function fetchCalendarEvents(date: Date): Promise<CalendarEvent[]> {
  const apiUrl = import.meta.env.VITE_CALENDAR_API_URL;

  if (!apiUrl) {
    console.error("Calendar API URL not configured. Please set VITE_CALENDAR_API_URL");
    return [];
  }

  // Format date as YYYY-MM-DD
  const dateString = date.toISOString().split('T')[0];

  try {
    const response = await fetch(`${apiUrl}?date=${dateString}`);

    if (!response.ok) {
      throw new Error(`Calendar API error: ${response.status} ${response.statusText}`);
    }

    const data: CalendarAPIResponse = await response.json();

    return (data.events || []).map((event) => ({
      id: event.id,
      summary: event.title || "Untitled Event",
      description: event.description,
      start: event.start,
      end: event.end,
      organizer: event.organizer ? {
        email: event.organizer,
        displayName: event.organizer,
      } : undefined,
      attendees: event.guests?.map((guest) => ({
        email: guest,
        displayName: guest,
      })),
      guestCount: event.guestsCount,
    }));
  } catch (error) {
    console.error("Failed to fetch calendar events:", error);
    return [];
  }
}

export function formatTime(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function isEventInProgress(event: CalendarEvent, now: Date): boolean {
  const start = new Date(event.start);
  const end = new Date(event.end);
  return now >= start && now <= end;
}
