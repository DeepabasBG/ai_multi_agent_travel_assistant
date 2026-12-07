import { HOTELS } from "../data/inventory.js";

function normalizeArea(val) {
  if (!val) return "";
  const lower = val.toLowerCase().trim();
  if (lower.includes("panji") || lower.includes("panaji")) return "panjim";
  if (lower.includes("calangute")) return "calangute";
  if (lower.includes("miramar")) return "miramar beach";
  return lower;
}

function computeNights(checkIn, checkOut, nights) {
  if (typeof nights === "number" && nights > 0) return Math.round(nights);
  if (checkIn && checkOut) {
    const start = new Date(`${checkIn}T00:00:00Z`);
    const end = new Date(`${checkOut}T00:00:00Z`);
    const diff = Math.round((end - start) / (1000 * 60 * 60 * 24));
    if (diff > 0) return diff;
  }
  return 1;
}

export const searchHotelsTool = {
  name: "search_hotels",
  description:
    "Finds hotels matching location/area, dates (checkIn and checkOut or nights), and guest count.",
  parameters: {
    type: "object",
    properties: {
      location: { type: "string", description: "City or area, e.g., Goa, Panjim, Calangute, Miramar Beach" },
      checkIn: { type: "string", description: "Check-in date in YYYY-MM-DD format" },
      checkOut: { type: "string", description: "Optional check-out date in YYYY-MM-DD format" },
      nights: { type: "number", description: "Number of nights (default 1)" },
      guests: { type: "number", description: "Number of guests (default 1)" },
    },
    required: ["location"],
  },
  execute: async ({ location, checkIn, checkOut, nights = 1, guests = 1 }) => {
    const targetNorm = normalizeArea(location);
    const locLower = (location || "").toLowerCase().trim();
    const safeGuests = Math.max(1, Number(guests) || 1);
    const safeNights = computeNights(checkIn, checkOut, nights);

    let matches = HOTELS.filter((h) => {
      if (h.maxGuests < safeGuests) return false;
      const areaNorm = normalizeArea(h.area);
      const areaMatch =
        targetNorm &&
        (areaNorm === targetNorm ||
          areaNorm.includes(targetNorm) ||
          targetNorm.includes(areaNorm));
      const locMatch =
        h.location.toLowerCase().includes(locLower) ||
        h.area.toLowerCase().includes(locLower);
      return areaMatch || locMatch;
    });

    if (["panjim", "calangute", "miramar beach"].includes(targetNorm)) {
      const strictArea = matches.filter((h) => normalizeArea(h.area) === targetNorm);
      if (strictArea.length > 0) {
        matches = strictArea;
      }
    }

    const availableOnCheckIn = checkIn
      ? matches.filter((h) => !h.availableDates || h.availableDates.includes(checkIn))
      : matches;
    if (availableOnCheckIn.length > 0) {
      matches = availableOnCheckIn;
    }

    const enriched = matches
      .map((h) => ({
        ...h,
        checkIn: checkIn || h.availableDates?.[0] || "2027-01-15",
        checkOut: checkOut || null,
        nights: safeNights,
        guests: safeGuests,
        computedTotalInr: h.pricePerNightInr * safeNights,
      }))
      .sort((a, b) => a.computedTotalInr - b.computedTotalInr || a.distanceKm - b.distanceKm);

    return {
      location,
      checkIn: checkIn || null,
      checkOut: checkOut || null,
      nights: safeNights,
      guests: safeGuests,
      count: enriched.length,
      bestMatch: enriched[0] || null,
      allMatchingHotels: enriched,
    };
  },
};

export const findCheaperHotelTool = {
  name: "find_cheaper_hotel",
  description:
    "Finds the lowest-cost hotel matching location/area, dates, and guest count.",
  parameters: {
    type: "object",
    properties: {
      location: { type: "string" },
      checkIn: { type: "string" },
      checkOut: { type: "string" },
      nights: { type: "number" },
      guests: { type: "number" },
    },
    required: ["location"],
  },
  execute: async ({ location, checkIn, checkOut, nights = 1, guests = 1 }) => {
    const res = await searchHotelsTool.execute({
      location,
      checkIn,
      checkOut,
      nights,
      guests,
    });
    return {
      cheapestHotel: res.bestMatch,
      allOptionsSortedByPrice: res.allMatchingHotels,
    };
  },
};
