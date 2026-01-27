import { useState, useEffect, useRef, type CSSProperties } from 'react';
import { ChevronLeft, ChevronRight, Calendar, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { fetchCalendarEvents, formatDate, formatTime, isEventInProgress, type CalendarEvent } from '@/lib/calendar';

export function RoomBooking() {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [currentTime, setCurrentTime] = useState(new Date());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const isInitialLoadRef = useRef(true);
  const resetTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const checkMidnight = () => {
      const now = new Date();
      if (now.getDate() !== selectedDate.getDate()) {
        setSelectedDate(new Date());
      }
    };
    const timer = setInterval(checkMidnight, 60000);
    return () => clearInterval(timer);
  }, [selectedDate]);

  useEffect(() => {
    const loadEvents = async () => {
      if (isInitialLoadRef.current) {
        setLoading(true);
      }
      const calendarEvents = await fetchCalendarEvents(selectedDate);
      setEvents(calendarEvents);
      setLoading(false);
      isInitialLoadRef.current = false;
    };
    loadEvents();
    const refreshInterval = parseInt(import.meta.env.VITE_REFRESH_INTERVAL || '120000');
    const timer = setInterval(loadEvents, refreshInterval);
    return () => clearInterval(timer);
  }, [selectedDate]);

  // Auto-reset timer when user navigates away from today
  useEffect(() => {
    if (resetTimerRef.current) {
      clearTimeout(resetTimerRef.current);
    }

    const isNotToday = selectedDate.toDateString() !== new Date().toDateString();
    if (isNotToday) {
      const resetDelay = parseInt(import.meta.env.VITE_RESET_TIMER || '120000');
      resetTimerRef.current = setTimeout(() => {
        setSelectedDate(new Date());
      }, resetDelay);
    }

    return () => {
      if (resetTimerRef.current) {
        clearTimeout(resetTimerRef.current);
      }
    };
  }, [selectedDate]);

  const goToPreviousDay = () => {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() - 1);
    setSelectedDate(newDate);
  };

  const goToNextDay = () => {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() + 1);
    setSelectedDate(newDate);
  };

  const goToToday = () => {
    setSelectedDate(new Date());
  };

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Header - Fixed Height */}
      <div className="flex-shrink-0 border-b border-gray-200 px-6 py-4 bg-white">
        <div className="flex items-center justify-between">
          <Button onClick={goToPreviousDay} variant="outline" size="sm" className="flex items-center gap-1">
            <ChevronLeft className="w-4 h-4" />
            Previous
          </Button>
          <div className="text-center">
            <h1 className="text-xl font-bold text-gray-800">{formatDate(selectedDate)}</h1>
          </div>
          <div className="flex items-center gap-2">
            {selectedDate.toDateString() !== new Date().toDateString() && (
              <Button onClick={goToToday} variant="outline" size="sm" className="flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                Today
              </Button>
            )}
            <Button onClick={goToNextDay} variant="outline" size="sm" className="flex items-center gap-1">
              Next
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Calendar - fills remaining space, no scrollbar */}
      <div className="flex-1 overflow-hidden flex flex-col">
        {loading ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-lg text-gray-500">Loading schedule...</div>
          </div>
        ) : (
          <DayPlannerView events={events} currentTime={currentTime} selectedDate={selectedDate} />
        )}
      </div>

      {/* Footer - Fixed Height */}
      <div className="flex-shrink-0 border-t border-gray-200 px-6 py-3 bg-gray-100">
        <div className="flex items-center gap-2 justify-center">
          <Info className="w-4 h-4 text-gray-600" />
          <p className="text-sm text-gray-700">
            To book this room, send a calendar invite to <span className="font-semibold">meet@rumsan.net</span>
          </p>
        </div>
      </div>
    </div>
  );
}

interface DayPlannerViewProps {
  events: CalendarEvent[];
  currentTime: Date;
  selectedDate: Date;
}

function DayPlannerView({ events, currentTime, selectedDate }: DayPlannerViewProps) {
  const startHour = parseInt(import.meta.env.VITE_DAY_START_HOUR || '10');
  const endHour = parseInt(import.meta.env.VITE_DAY_END_HOUR || '18');
  const intervalMinutes = 60;
  const safeStartHour = Number.isFinite(startHour) ? startHour : 10;
  const safeEndHour = Number.isFinite(endHour) && endHour > safeStartHour ? endHour : 18;
  const isToday = selectedDate.toDateString() === new Date().toDateString();
  const currentHour = currentTime.getHours();
  const currentMinute = currentTime.getMinutes();
  const dayStartMinutes = safeStartHour * 60;
  const dayEndMinutes = safeEndHour * 60;
  const dayDurationMinutes = dayEndMinutes - dayStartMinutes;
  
  // Create time slots in hourly intervals
  const timeSlots: Array<{ hour: number; minute: number; label: string }> = [];
  for (let hour = safeStartHour; hour < safeEndHour; hour++) {
    for (let minute = 0; minute < 60; minute += intervalMinutes) {
      timeSlots.push({
        hour,
        minute,
        label: formatTimeSlotLabel(hour, minute),
      });
    }
  }
  const slotHeightPercent = 100 / timeSlots.length;

  // Calculate current time position for the red line
  const currentTimePosition = isToday && currentHour >= safeStartHour && currentHour < safeEndHour
    ? ((currentHour - safeStartHour + currentMinute / 60) / (safeEndHour - safeStartHour)) * 100 : null;
  const currentTimeLabel = currentTime.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });

  const isPast = (hour: number, minute: number) => {
    if (!isToday) return false;
    return currentHour > hour || (currentHour === hour && currentMinute > minute + intervalMinutes);
  };

  const eventBlocks = events
    .map(event => {
      const eventStart = new Date(event.start);
      const eventEnd = new Date(event.end);
      const eventStartMinutes = eventStart.getHours() * 60 + eventStart.getMinutes();
      const eventEndMinutes = eventEnd.getHours() * 60 + eventEnd.getMinutes();

      if (eventEndMinutes <= dayStartMinutes || eventStartMinutes >= dayEndMinutes) return null;

      const clampedStart = Math.max(eventStartMinutes, dayStartMinutes);
      const clampedEnd = Math.min(eventEndMinutes, dayEndMinutes);
      const topPercent = ((clampedStart - dayStartMinutes) / dayDurationMinutes) * 100;
      const heightPercent = ((clampedEnd - clampedStart) / dayDurationMinutes) * 100;

      return {
        event,
        topPercent,
        heightPercent,
        isInProgress: isEventInProgress(event, currentTime),
      };
    })
    .filter((block): block is NonNullable<typeof block> => Boolean(block));

  return (
    <div className="relative h-full flex flex-col">
      <div className="flex-1 relative bg-gray-50">
        <div className="absolute inset-0">
          {timeSlots.map(({ hour, minute, label }, index) => {
            const isSlotPast = isPast(hour, minute);
            const isAlt = index % 2 === 1;

            return (
              <div 
                key={`${hour}-${minute}`} 
                className={`flex items-stretch border-b border-gray-200 ${isAlt ? 'bg-gray-100' : 'bg-gray-50'} ${isSlotPast ? 'opacity-60' : ''}`}
                style={{ height: `${slotHeightPercent}%` }}
              >
                <div className="w-20 flex-shrink-0 py-2 px-2 text-right text-xs text-gray-500 whitespace-nowrap">
                  {label}
                </div>
                <div className="flex-1" />
              </div>
            );
          })}
        </div>
        <div className="absolute inset-y-0 left-20 right-0 pointer-events-none">
          {eventBlocks.map(block => (
            <EventCard
              key={block.event.id}
              event={block.event}
              isInProgress={block.isInProgress}
              style={{ top: `${block.topPercent}%`, height: `${block.heightPercent}%` }}
            />
          ))}
        </div>
        {currentTimePosition !== null && (
          <div
            className="absolute left-0 right-0 pointer-events-none z-20"
            style={{ top: `${currentTimePosition}%` }}
          >
            <div className="h-px bg-red-400" />
            <div className="absolute left-1/2 -top-3 -translate-x-1/2 bg-red-400 text-white px-2.5 py-0.5 text-sm font-semibold rounded-full shadow-sm">
              {currentTimeLabel}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function formatTimeSlotLabel(hour: number, minute: number): string {
  const period = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour;
  const displayMinute = minute.toString().padStart(2, '0');
  return `${displayHour}:${displayMinute} ${period}`;
}

interface EventCardProps {
  event: CalendarEvent;
  isInProgress: boolean;
  style?: CSSProperties;
}

function EventCard({ event, isInProgress, style }: EventCardProps) {
  const guestCount = event.guestCount ?? event.attendees?.length ?? 0;
  const organizerName = event.organizer?.displayName || event.organizer?.email;

  return (
    <div
      style={style}
      className={`absolute left-2 right-4 p-2 border-l-4 border ${isInProgress ? 'bg-green-50 border-green-300' : 'bg-blue-50 border-blue-200'}`}
    >
      <div className="h-full flex items-center px-3">
        <div className="flex items-center justify-between w-full">
          <div className="flex-1 min-w-0">
            <h3 className="text-base font-semibold text-gray-900 truncate">{event.summary}</h3>
            <div className="text-xs text-gray-600 flex flex-wrap items-center gap-x-2">
              <span>{formatTime(event.start)} - {formatTime(event.end)}</span>
              <span className="text-gray-300">|</span>
              <span className="truncate">Organizer: {organizerName || 'Unknown'}</span>
              <span className="text-gray-300">|</span>
              <span>Guests: {guestCount}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
