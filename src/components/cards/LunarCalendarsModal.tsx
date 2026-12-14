import { useEffect, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, RotateCcw, X } from 'lucide-react';

interface LunarCalendarsModalProps {
  initialTab?: string;
  onClose: () => void;
}

function formatCalendar(date: Date, calendar: string, locale = 'en-US'): string {
  try {
    return new Intl.DateTimeFormat(`${locale}-u-ca-${calendar}`, {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(date);
  } catch {
    return date.toDateString();
  }
}

export function LunarCalendarsModal({ initialTab = 'all', onClose }: LunarCalendarsModalProps) {
  const [dayOffset, setDayOffset] = useState(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Backspace') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setDayOffset((d) => d - 1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setDayOffset((d) => d + 1);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        setDayOffset(0);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const targetDate = new Date(Date.now() + dayOffset * 86400 * 1000);

  const cards = [
    {
      id: 'jewish-calendar',
      name: 'Jewish Calendar',
      pkg: 'com.lionlev.tv.jewishcalendar',
      accent: 'border-sky-400/35 bg-sky-500/10',
      value: formatCalendar(targetDate, 'hebrew', 'en'),
      sub: targetDate.getDay() === 5 ? 'Erev Shabbat · Candle lighting this evening' : targetDate.getDay() === 6 ? 'Shabbat Shalom' : 'Offline Hebrew & Gregorian date',
    },
    {
      id: 'hindu-calendar',
      name: 'Hindu Panchang · Indian Civil',
      pkg: 'io.github.yourvoldemort.panchang',
      accent: 'border-amber-400/35 bg-amber-500/10',
      value: formatCalendar(targetDate, 'indian', 'en'),
      sub: 'Saka / Vikram calendar · Offline astronomical computation',
    },
    {
      id: 'lich-van-nien',
      name: 'Lunar Almanac · Lịch Vạn Niên',
      pkg: 'com.tungpv.lichvannien',
      accent: 'border-emerald-400/35 bg-emerald-500/10',
      value: formatCalendar(targetDate, 'chinese', 'en'),
      sub: 'East Asian lunisolar cycle · Offline UTC+7 almanac',
    },
    {
      id: 'prayer-times',
      name: 'Hijri Calendar',
      pkg: 'com.majnioui.tv.prayer',
      accent: 'border-violet-400/35 bg-violet-500/10',
      value: formatCalendar(targetDate, 'islamic-umalqura', 'en'),
      sub: 'Umm al-Qura Hijri date alongside local prayer schedule',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xl p-6"
      onClick={onClose}
      role="dialog"
      aria-label="Offline TV Calendars"
    >
      <div
        className="w-full max-w-3xl rounded-3xl bg-neutral-900/95 border border-white/15 p-8 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-amber-300 font-medium">
              Offline Module Cards · {initialTab === 'all' ? 'World & Lunar Calendars' : initialTab}
            </p>
            <h2 className="text-3xl font-light text-white mt-1">
              {targetDate.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white/80 hover:text-white"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-2 mb-6">
          <button
            onClick={() => setDayOffset((d) => d - 1)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/15 text-xs text-white"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Previous Day</span>
          </button>
          <button
            onClick={() => setDayOffset(0)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/15 text-xs text-white"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Today {dayOffset !== 0 ? `(${dayOffset > 0 ? `+${dayOffset}` : dayOffset}d)` : ''}</span>
          </button>
          <button
            onClick={() => setDayOffset((d) => d + 1)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/15 text-xs text-white"
          >
            <span>Next Day</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {cards.map((c) => (
            <div key={c.id} className={`rounded-2xl border p-5 ${c.accent}`}>
              <div className="flex items-center justify-between text-xs text-white/60 mb-1.5">
                <span className="flex items-center gap-1.5 font-medium text-white/85">
                  <Calendar className="w-3.5 h-3.5" />
                  {c.name}
                </span>
                <span className="font-mono text-[10px] text-white/45">{c.pkg}</span>
              </div>
              <div className="text-lg font-normal text-white leading-snug">{c.value}</div>
              <p className="text-xs text-white/60 mt-2">{c.sub}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
