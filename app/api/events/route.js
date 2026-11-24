
import clientPromise from "@/lib/mongodb";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const getDateKey = (date) => {
  if (!date) return null;

  return new Date(date).toLocaleDateString("en-CA", {
    timeZone: "Asia/Kolkata",
  });
};

export async function GET() {
  try {
    const client = await clientPromise;
    const db = client.db("kayakalap");

    const eventsCol = db.collection("events");

    // Current date in India
    const today = getDateKey(new Date());

    // Fetch published events
    const events = await eventsCol
      .find({ status: "published" })
      .sort({ createdAt: -1 })
      .toArray();

    // Format events
    const formattedEvents = events.map((event) => {
      // Sort event dates
      const eventDates = (event.dates || [])
        .map((item) => item.date)
        .filter(Boolean)
        .sort((a, b) => new Date(a) - new Date(b));

      const startDate = eventDates[0] || null;
      const endDate =
        eventDates[eventDates.length - 1] || startDate;

      // Active tickets
      const activeTickets = (event.tickets || []).filter(
        (ticket) => ticket.isActive !== false
      );

      // Get all valid ticket prices in ascending order
      const prices = activeTickets
        .map((ticket) => Number(ticket.price))
        .filter(
          (price) =>
            Number.isFinite(price) && price >= 0
        )
        .sort((a, b) => a - b);

      // Second lowest price
      // Fallback to lowest if only one price exists
      const priceFrom =
        prices.length >= 2
          ? prices[1]
          : prices.length === 1
          ? prices[0]
          : null;

      // Event status based on end date
      const isUpcoming =
        endDate && getDateKey(endDate) >= today;

      return {
        id: event._id.toString(),
        slug: event.slug || event._id.toString(),

        // Basic information
        title: event.title || "",
        subtitle: event.subtitle || "",
        tagline: event.subtitle || "",

        // Category
        category:
          event.genre ||
          event.tags?.[0] ||
          "Event",

        tags: event.tags || [],

        // Dates
        date: startDate,
        endDate,
        dates: event.dates || [],

        // Location
        venue: event.venue || "",
        city: event.location || "",
        location: event.location || "",
        mapsLink: event.mapsLink || "",

        // Image
        image: event.imageUrl || "",
        imageUrl: event.imageUrl || "",

        // Pricing
        priceFrom,

        // Interested count
        interested: event.interestedCount || 0,

        // Availability status
        status: activeTickets.length
          ? "On sale"
          : "Sold out",

        // Other event information
        duration: event.duration || "",
        ageLimit: event.ageLimit || "",
        language: event.language || "",
        genre: event.genre || "",
        totalSlots: event.totalSlots || 0,

        // Active ticket details
        tickets: activeTickets.map((ticket) => ({
          id: ticket._id?.toString(),
          name: ticket.name || "",
          price: ticket.price ?? 0,
          slots: ticket.slots ?? 0,
          description: ticket.description || "",
          bookingUrl: ticket.bookingUrl || "",
          details: ticket.details || null,
        })),

        // Default booking URL
        bookingUrl:
          activeTickets[0]?.bookingUrl || "",

        // Event description
        details: event.details || null,

        // Timestamps
        createdAt: event.createdAt || null,
        updatedAt: event.updatedAt || null,

        // Attendance not available in current schema
        attended: null,

        // Upcoming / past
        isUpcoming: Boolean(isUpcoming),
      };
    });

    // Upcoming events
    const upcoming = formattedEvents
      .filter((event) => event.isUpcoming)
      .sort(
        (a, b) =>
          new Date(a.date) - new Date(b.date)
      );

    // Past events
    const past = formattedEvents
      .filter((event) => !event.isUpcoming)
      .sort(
        (a, b) =>
          new Date(b.endDate) - new Date(a.endDate)
      );

    // Response
    return NextResponse.json(
      {
        success: true,

        data: {
          upcoming,
          past,
        },

        counts: {
          total: formattedEvents.length,
          upcoming: upcoming.length,
          past: past.length,
        },
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("EVENT API ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch events",
      },
      { status: 500 }
    );
  }
}
