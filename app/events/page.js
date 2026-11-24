
"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import {
  motion,
  animate,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
} from "framer-motion";

/* ---------------- Design Tokens ---------------- */

const T = {
  primary: "#FFD200",
  primaryHover: "#E6B800",
  canvas: "#F8F7F4",
  ink: "#000000",
  body: "#111111",
  muted: "#0E1728",
  navy: "#003460",
  footer: "#161616",
  line: "#E5E5E5",
};

/* ---------------- API ---------------- */

const fetchEvents = async () => {
  const response = await fetch("/api/events", {
    method: "GET",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Failed to fetch events");
  }

  const result = await response.json();

  if (!result.success) {
    throw new Error(result.message || "Unable to load events");
  }

  return result.data;
};

/* ---------------- Helpers ---------------- */

const fmtDay = (d) =>
  new Date(d).toLocaleDateString("en-IN", {
    day: "2-digit",
    timeZone: "Asia/Kolkata",
  });

const fmtMonth = (d) =>
  new Date(d).toLocaleDateString("en-IN", {
    month: "short",
    timeZone: "Asia/Kolkata",
  });

const fmtWeekday = (d) =>
  new Date(d).toLocaleDateString("en-IN", {
    weekday: "short",
    timeZone: "Asia/Kolkata",
  });

const fmtTime = (d) => {
  if (!d) return "";

  return new Date(d).toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  });
};

const fmtFullDate = (d) =>
  new Date(d).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });

const compact = (n) =>
  new Intl.NumberFormat("en-IN", {
    notation: "compact",
  }).format(n || 0);

const rupees = (n) =>
  n == null
    ? "Price unavailable"
    : `₹${Number(n).toLocaleString("en-IN")}`;

const getEventDateRange = (event) => {
  if (!event.date) return "";

  if (
    event.endDate &&
    new Date(event.endDate).getTime() !==
      new Date(event.date).getTime()
  ) {
    return `${fmtFullDate(event.date)} – ${fmtFullDate(
      event.endDate
    )}`;
  }

  return fmtFullDate(event.date);
};

/* ---------------- Fonts ---------------- */

function Fonts() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&family=Geist:wght@400;500;600;700&display=swap');

      .f-head {
        font-family: 'Manrope', system-ui, sans-serif;
      }

      .f-body {
        font-family: 'Geist', 'Manrope', system-ui, sans-serif;
      }

      .display {
        font-family: 'Manrope', system-ui, sans-serif;
        font-weight: 700;
        letter-spacing: -1.2px;
        line-height: 1.05;
      }

      @media(min-width:768px) {
        .display-xl {
          letter-spacing: -2px;
        }
      }

      .pill-primary {
        background: ${T.primary};
        border: 2px solid ${T.primary};
        color: #171717;
      }

      .pill-primary:hover {
        background: ${T.primaryHover};
      }

      .pill-ink {
        background: ${T.ink};
        border: 2px solid ${T.ink};
        color: #fff;
      }

      .pill-ink:hover {
        border-color: #F9CF01;
      }

      :focus-visible {
        outline: 3px solid ${T.primary};
        outline-offset: 2px;
      }

      .event-card {
        transition: border-color .3s ease;
      }

      .event-card:hover {
        border-color: #d4b000 !important;
      }
    `}</style>
  );
}



/* ---------------- Hero ---------------- */

const MARQUEE = [
  "Wellness Retreats",
  "Fitness",
  "Mindfulness",
  "Workshops",
  "Community",
  "Lifestyle",
];

const NOTCH = 28;

function Corner({ side }) {
  return (
    <span
      aria-hidden
      className="absolute bottom-0"
      style={{
        [side]: -NOTCH,
        width: NOTCH,
        height: NOTCH,
        background: `radial-gradient(circle at ${
          side === "left" ? "0 0" : "100% 0"
        }, transparent ${NOTCH - 0.5}px, ${T.canvas} ${NOTCH}px)`,
      }}
    />
  );
}

function Hero({ events, onEventClick }) {
  const ev = events?.[0];
  const reduce = useReducedMotion();

  if (!ev) return null;

  const items = [...MARQUEE, ...MARQUEE];

  const image = ev.image || "/images/event-placeholder.jpg";

  return (
    <section style={{ background: T.canvas }}>
      <div className="mx-auto max-w-[1376px] px-4 pt-4 md:px-6 lg:px-8">
        <div className="relative h-[550px] overflow-hidden rounded-[2rem] bg-black/10 md:h-[680px]">

          {/* Background Image */}

          <motion.img
            src={image}
            alt={ev.title}
            initial={{ scale: 1.12, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{
              duration: 1.4,
              ease: [0.22, 1, 0.36, 1],
            }}
            onError={(e) => {
              e.currentTarget.src =
                "/images/event-placeholder.jpg";
            }}
            className="absolute inset-0 h-full w-full object-cover"
          />

          <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-transparent via-45% to-black/70" />

          {/* Interested Count */}

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.6 }}
            className="absolute left-6 top-6 text-white md:left-10 md:top-9"
          >
            <div
              className="display display-xl text-6xl md:text-8xl"
              style={{ fontWeight: 800 }}
            >
              {compact(ev.interested)}
            </div>

            <p className="f-body mt-1 max-w-[9rem] text-sm text-white/80">
              people are interested in this event
            </p>
          </motion.div>

          {/* Status */}

          <span
            className="f-head absolute right-6 top-6 rounded-full px-4 py-1.5 text-sm font-semibold text-black md:right-10 md:top-9"
            style={{ background: T.primary }}
          >
            {ev.status}
          </span>

          {/* Event Details */}

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.65, duration: 0.6 }}
            className="absolute bottom-24 right-6 max-w-[19rem] text-right text-white md:bottom-24 md:right-10 md:max-w-md"
          >
            <span className="mb-3 inline-block rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur">
              {ev.category}
            </span>

            <h1
              className="display text-3xl md:text-[2.5rem]"
              style={{ letterSpacing: "-1.2px" }}
            >
              {ev.title}
            </h1>

            {ev.tagline && (
              <p className="f-body mt-3 text-sm text-white/80">
                {ev.tagline}
              </p>
            )}

            <p className="f-body mt-2 text-sm font-medium text-white">
              {getEventDateRange(ev)}
              <br />
              {ev.venue}
              {ev.city ? `, ${ev.city}` : ""}
            </p>
          </motion.div>

          {/* Ticket CTA */}

          <div
            className="absolute bottom-0 left-0 rounded-tr-[28px] pr-4 pt-3"
            style={{ background: T.canvas }}
          >
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => onEventClick(ev)}
              className="f-head pill-primary h-[52px] whitespace-nowrap rounded-full px-6 text-[15px] font-semibold transition-colors"
            >
              {ev.priceFrom != null
                ? `Get tickets · ${rupees(ev.priceFrom)}`
                : "View event"}
            </motion.button>

            <Corner side="right" />
          </div>

          {/* Scrolling Categories */}

          <div
            className="absolute bottom-0 left-1/2 hidden h-16 w-[44%] min-w-[300px] max-w-[480px] -translate-x-1/2 rounded-t-[28px] md:block"
            style={{ background: T.canvas }}
          >
            <div
              className="f-head flex h-full items-center overflow-hidden px-6"
              style={{
                maskImage:
                  "linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent)",
                WebkitMaskImage:
                  "linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent)",
              }}
            >
              <motion.div
                className="flex w-max gap-8"
                animate={
                  reduce
                    ? undefined
                    : { x: ["0%", "-50%"] }
                }
                transition={{
                  repeat: Infinity,
                  ease: "linear",
                  duration: 24,
                }}
              >
                {items.map((category, i) => (
                  <span
                    key={i}
                    className="flex items-center gap-2 whitespace-nowrap text-sm font-bold text-black"
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{
                        background:
                          i % 2 ? T.navy : T.primary,
                      }}
                    />
                    {category}
                  </span>
                ))}
              </motion.div>
            </div>

            <Corner side="left" />
            <Corner side="right" />
          </div>

          {/* Open Details */}

          <div
            className="absolute bottom-0 right-0 rounded-tl-[28px] pl-4 pt-3"
            style={{ background: T.canvas }}
          >
            <motion.button
              whileHover={{ scale: 1.08, rotate: 45 }}
              whileTap={{ scale: 0.94 }}
              onClick={() => onEventClick(ev)}
              aria-label={`View details for ${ev.title}`}
              className="pill-ink grid h-[52px] w-[52px] place-items-center rounded-full"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M7 17L17 7M8 7h9v9" />
              </svg>
            </motion.button>

            <Corner side="left" />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- Slider ---------------- */

function Slider({
  title,
  subtitle,
  count,
  children,
}) {
  const wrapRef = useRef(null);
  const trackRef = useRef(null);
  const dragged = useRef(false);

  const x = useMotionValue(0);

  const [maxDrag, setMaxDrag] = useState(0);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  const measure = useCallback(() => {
    if (!wrapRef.current || !trackRef.current) return;

    const max = Math.max(
      0,
      trackRef.current.scrollWidth -
        wrapRef.current.offsetWidth
    );

    setMaxDrag(max);
    setAtStart(x.get() >= -2);
    setAtEnd(max === 0 || x.get() <= -max + 2);
  }, [x]);

  useEffect(() => {
    measure();

    window.addEventListener("resize", measure);

    return () =>
      window.removeEventListener("resize", measure);
  }, [measure, count]);

  useEffect(() => {
    const observer = new ResizeObserver(measure);

    if (trackRef.current) {
      observer.observe(trackRef.current);
    }

    if (wrapRef.current) {
      observer.observe(wrapRef.current);
    }

    return () => observer.disconnect();
  }, [measure]);

  useMotionValueEvent(x, "change", (v) => {
    setAtStart(v >= -2);
    setAtEnd(v <= -maxDrag + 2);
  });

  const go = (dir) => {
    const step = wrapRef.current
      ? wrapRef.current.offsetWidth * 0.8
      : 320;

    const next = Math.max(
      -maxDrag,
      Math.min(0, x.get() - dir * step)
    );

    animate(x, next, {
      type: "spring",
      stiffness: 260,
      damping: 32,
    });
  };

  const Arrow = ({ dir, disabled }) => (
    <motion.button
      whileTap={{ scale: 0.9 }}
      disabled={disabled}
      onClick={() => go(dir)}
      aria-label={dir > 0 ? "Next" : "Previous"}
      className="grid h-12 w-12 place-items-center rounded-full border-2 border-black bg-transparent text-black transition-colors enabled:hover:bg-[#FFD200] disabled:opacity-30"
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path
          d={
            dir > 0
              ? "M9 5l7 7-7 7"
              : "M15 5l-7 7 7 7"
          }
        />
      </svg>
    </motion.button>
  );

  if (!count) return null;

  return (
    <section className="mx-auto max-w-[1376px] px-4 py-10 md:px-6 md:py-14 lg:px-8">
      <div className="mb-7 flex items-end justify-between gap-4">
        <div>
          <h2
            className="display text-[1.75rem] text-black md:text-[2rem]"
            style={{ letterSpacing: "-0.7px" }}
          >
            {title}
          </h2>

          <p className="f-body mt-2 text-[#595757]">
            {subtitle}
          </p>
        </div>

        <div className="hidden gap-2 sm:flex">
          <Arrow dir={-1} disabled={atStart} />
          <Arrow dir={1} disabled={atEnd} />
        </div>
      </div>

      <div
        ref={wrapRef}
        className="-mx-4 overflow-hidden px-4 pb-8 md:-mx-6 md:px-6 lg:-mx-8 lg:px-8"
      >
        <motion.div
          ref={trackRef}
          style={{ x }}
          drag="x"
          dragConstraints={{
            left: -maxDrag,
            right: 0,
          }}
          dragElastic={0.12}
          onDragStart={() => {
            dragged.current = true;
          }}
          onDragEnd={() => {
            setTimeout(() => {
              dragged.current = false;
            }, 60);
          }}
          onClickCapture={(e) => {
            if (dragged.current) {
              e.stopPropagation();
              e.preventDefault();
            }
          }}
          className="flex w-max cursor-grab gap-5 active:cursor-grabbing"
        >
          {children}
        </motion.div>
      </div>
    </section>
  );
}

/* ---------------- Event Card ---------------- */

function EventCard({
  event,
  past = false,
  onClick,
}) {
  const [imageError, setImageError] = useState(false);

  const image = imageError
    ? "/images/event-placeholder.jpg"
    : event.image || "/images/event-placeholder.jpg";

  return (
    <motion.article
      role="link"
      tabIndex={0}
      aria-label={`View ${event.title}`}
      onClick={() => onClick(event)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick(event);
        }
      }}
      whileHover={{
        y: -8,
        boxShadow: "rgba(0,0,0,0.06) 0px 8px 30px 0px",
      }}
      whileTap={{ scale: 0.98 }}
      transition={{
        type: "spring",
        stiffness: 300,
        damping: 22,
      }}
      className="event-card group relative w-[370px] shrink-0 select-none rounded-2xl border bg-white sm:w-[400px]"
      style={{
        borderColor: T.line,
        boxShadow: "rgba(0,0,0,0.05) 0px 4px 20px -10px",
      }}
    >
      {/* Poster */}

      <div className="relative h-[200px] overflow-hidden rounded-t-2xl sm:h-[220px]">
        <img
          src={image}
          alt={event.title}
          draggable={false}
          onError={() => setImageError(true)}
          className={`h-full w-full object-cover transition duration-700 group-hover:scale-110 ${
            past ? "grayscale group-hover:grayscale-0" : ""
          }`}
        />

        <span className="f-head absolute left-3 top-3 max-w-[75%] truncate rounded-full bg-white px-3 py-1 text-xs font-semibold text-black">
          {event.category}
        </span>

        {past ? (
          <span className="f-head absolute right-3 top-3 rounded-full bg-black px-3 py-1 text-xs font-semibold text-white">
            Ended
          </span>
        ) : (
          event.status !== "On sale" && (
            <span
              className="f-head absolute right-3 top-3 rounded-full px-3 py-1 text-xs font-semibold text-black"
              style={{ background: T.primary }}
            >
              {event.status}
            </span>
          )
        )}
      </div>

      {/* Ticket Perforation */}

      <div className="relative h-0">
        <span
          className="absolute -left-3 -top-3 h-6 w-6 rounded-full border-r"
          style={{
            background: T.canvas,
            borderColor: T.line,
          }}
        />

        <span
          className="absolute -right-3 -top-3 h-6 w-6 rounded-full border-l"
          style={{
            background: T.canvas,
            borderColor: T.line,
          }}
        />

        <div
          className="absolute inset-x-5 top-0 border-t-2 border-dashed"
          style={{ borderColor: T.line }}
        />
      </div>

      {/* Event Details */}

      <div className="flex gap-4 p-5 pt-6">
        <div className="f-head w-12 shrink-0 text-center">
          <div className="text-3xl font-extrabold leading-none tracking-tight text-black">
            {event.date ? fmtDay(event.date) : "--"}
          </div>

          <div
            className="mt-1.5 rounded-full px-2 py-0.5 text-xs font-semibold text-black"
            style={{
              background: past ? "#EEEDEA" : T.primary,
            }}
          >
            {event.date ? fmtMonth(event.date) : "---"}
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <h3
            className="f-head line-clamp-2 text-lg font-bold leading-tight text-black"
            style={{ letterSpacing: "-0.3px" }}
          >
            {event.title}
          </h3>

          <p className="f-body mt-1.5 truncate text-sm text-[#595757]">
            {event.venue}
          </p>

          <p className="f-body mt-1 truncate text-xs text-[#777]">
            {event.city}
          </p>

          <p className="f-body mt-3 text-sm font-bold text-black">
            {past ? (
              <span className="font-medium text-[#666]">
                Event ended
              </span>
            ) : (
              event.priceFrom != null
                ? `From ${rupees(event.priceFrom)}`
                : "Booking unavailable"
            )}
          </p>
        </div>
      </div>
    </motion.article>
  );
}

/* ---------------- Skeleton ---------------- */

function SkeletonRow() {
  return (
    <div className="mx-auto flex max-w-[1376px] gap-5 overflow-hidden px-4 py-14 md:px-6 lg:px-8">
      {Array.from({ length: 5 }).map((_, i) => (
        <motion.div
          key={i}
          animate={{ opacity: [0.4, 0.8, 0.4] }}
          transition={{
            repeat: Infinity,
            duration: 1.4,
            delay: i * 0.12,
          }}
          className="h-[370px] w-[300px] shrink-0 rounded-2xl bg-black/5"
        />
      ))}
    </div>
  );
}

/* ---------------- Empty State ---------------- */

function EmptyState({ title, description }) {
  return (
    <div className="mx-auto max-w-[1376px] px-4 py-20 text-center md:px-6">
      <div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-full bg-[#FFD200]/20">
        <svg
          width="30"
          height="30"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        >
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M16 3v4M8 3v4M3 11h18" />
        </svg>
      </div>

      <h3 className="f-head text-xl font-bold text-black">
        {title}
      </h3>

      <p className="f-body mt-2 text-sm text-[#666]">
        {description}
      </p>
    </div>
  );
}

/* ---------------- Footer ---------------- */

function Footer() {
  return (
    <footer
      className="f-head mt-10 px-4 py-16 text-[#EAEAEA] md:px-12"
      style={{ background: T.footer }}
    >
      <div className="mx-auto flex max-w-[1376px] flex-wrap items-center justify-between gap-6">
        <a
          href="/"
          className="text-xl font-extrabold tracking-tight text-white"
        >
          kayapalat
          <span style={{ color: T.primary }}>.</span>
        </a>

        <nav className="flex flex-wrap gap-6 text-base">
          {["About", "Help", "Terms", "Privacy"].map((item) => (
            <a
              key={item}
              href={`/${item.toLowerCase()}`}
              className="transition-colors hover:text-[#FFD200]"
            >
              {item}
            </a>
          ))}
        </nav>
      </div>

      <div className="mx-auto mt-10 max-w-[1376px] border-t border-white/10 pt-6 text-sm text-white/50">
        © {new Date().getFullYear()} Kayapalat. All rights reserved.
      </div>
    </footer>
  );
}

/* ---------------- Page ---------------- */

export default function DistrictEventsPageLight({
  onEventClick = (event) => {
    console.log("Open event details:", event);

    // Replace with your event details route when available.
    // Example:
    // router.push(`/events/${event.slug}`);
  },
}) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadEvents = useCallback(async () => {
    try {
      setLoading(true);
      setError(false);

      const result = await fetchEvents();

      setData({
        upcoming: result.upcoming || [],
        past: result.past || [],
      });
    } catch (err) {
      console.error("EVENT FETCH ERROR:", err);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let alive = true;

    const load = async () => {
      try {
        const result = await fetchEvents();

        if (alive) {
          setData({
            upcoming: result.upcoming || [],
            past: result.past || [],
          });
        }
      } catch (err) {
        console.error("EVENT FETCH ERROR:", err);

        if (alive) setError(true);
      } finally {
        if (alive) setLoading(false);
      }
    };

    load();

    return () => {
      alive = false;
    };
  }, []);

  return (
    <div
      className="f-body min-h-screen text-[#111]"
      style={{ background: T.canvas }}
    >
      <Fonts />


      {/* Loading */}

      {loading && (
        <>
          <div className="mx-auto h-[550px] max-w-[1376px] px-4 pt-4 md:h-[680px] md:px-6 lg:px-8">
            <div className="h-full animate-pulse rounded-[2rem] bg-black/5" />
          </div>

          <SkeletonRow />
        </>
      )}

      {/* Error */}

      {error && !loading && (
        <div className="mx-auto max-w-[1376px] px-4 py-32 text-center">
          <div className="mb-4 text-4xl">⚠️</div>

          <h2 className="f-head text-2xl font-bold text-black">
            Unable to load events
          </h2>

          <p className="f-body mt-2 text-sm text-[#595757]">
            We couldn't load events. Please check your connection
            and try again.
          </p>

          <button
            onClick={loadEvents}
            className="pill-primary f-head mt-6 rounded-full px-7 py-3 text-sm font-bold"
          >
            Try again
          </button>
        </div>
      )}

      {/* Events */}

      {!loading && !error && data && (
        <>
          {/* Hero */}

          {data.upcoming.length > 0 && (
            <Hero
              events={data.upcoming}
              onEventClick={onEventClick}
            />
          )}

          {/* Upcoming Events */}

          {data.upcoming.length > 0 ? (
            <Slider
              title="Upcoming events"
              subtitle="Discover experiences and book your spot"
              count={data.upcoming.length}
            >
              {data.upcoming.map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                  onClick={onEventClick}
                />
              ))}
            </Slider>
          ) : (
            <EmptyState
              title="No upcoming events"
              description="Stay tuned. Exciting experiences are coming soon!"
            />
          )}

          {/* Past Events */}

          {data.past.length > 0 && (
            <Slider
              title="Past events"
              subtitle="Explore the experiences we've shared"
              count={data.past.length}
            >
              {data.past.map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                  past
                  onClick={onEventClick}
                />
              ))}
            </Slider>
          )}

          {/* No Events At All */}

          {data.upcoming.length === 0 &&
            data.past.length === 0 && (
              <EmptyState
                title="No events available"
                description="We are working on bringing you exciting new events."
              />
            )}
        </>
      )}

      {/* Footer */}

      <Footer />
    </div>
  );
}
