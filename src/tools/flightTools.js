import { FLIGHTS } from "../data/inventory.js";

function getNightsBetween(checkIn, checkOut) {
  if (!checkIn || !checkOut) return 1;
  const start = new Date(`${checkIn}T00:00:00Z`);
  const end = new Date(`${checkOut}T00:00:00Z`);
  const diffDays = Math.round((end - start) / (1000 * 60 * 60 * 24));
  return diffDays > 0 ? diffDays : 1;
}

export const searchFlightsTool = {
  name: "search_flights",
  description:
    "Finds the cheapest flights matching origin (optional), destination, travel date, and time preference (morning, afternoon, evening, night, or any).",
  parameters: {
    type: "object",
    properties: {
      origin: { type: "string", description: "Optional departure city, e.g., Bangalore or Chennai" },
      destination: { type: "string", description: "Destination city, e.g., Goa" },
      date: { type: "string", description: "Travel date in YYYY-MM-DD format" },
      timePreference: {
        type: "string",
        description: "Time preference: morning, afternoon, evening, night, or any",
      },
      passengers: {
        type: "number",
        description: "Number of travelers/passengers (default 1)",
      },
    },
    required: ["destination", "date"],
  },
  execute: async ({ origin, destination, date, timePreference = "any", passengers = 1 }) => {
    const destLower = destination.toLowerCase();
    const origLower = origin ? origin.toLowerCase() : null;
    const prefLower = (timePreference || "any").toLowerCase();
    const pax = Math.max(1, Number(passengers) || 1);

    let matches = FLIGHTS.filter((f) => {
      const destOk = f.to.toLowerCase().includes(destLower);
      const origOk = !origLower || f.from.toLowerCase().includes(origLower);
      return destOk && origOk;
    });

    const exactDateMatches = date ? matches.filter((f) => f.date === date) : matches;
    if (exactDateMatches.length > 0) {
      matches = exactDateMatches;
    } else if (date) {
      matches = matches.map((f) => ({ ...f, date }));
    }

    let matchedTimePreference = true;
    if (prefLower !== "any") {
      const timeMatches = matches.filter((f) => f.timeOfDay === prefLower);
      if (timeMatches.length > 0) {
        matches = timeMatches;
      } else {
        matchedTimePreference = false;
      }
    }

    const withTotals = matches
      .map((f) => ({
        ...f,
        passengers: pax,
        totalPriceInr: f.priceInr * pax,
      }))
      .sort((a, b) => a.totalPriceInr - b.totalPriceInr);

    return {
      date,
      timePreference: prefLower,
      matchedTimePreference,
      count: withTotals.length,
      cheapestFlight: withTotals[0] || null,
      allMatchingFlights: withTotals,
    };
  },
};

export const findCheaperFlightTool = {
  name: "find_cheaper_flight",
  description:
    "Relaxes time preference to find the cheapest flight on the given date and route.",
  parameters: {
    type: "object",
    properties: {
      origin: { type: "string" },
      destination: { type: "string" },
      date: { type: "string" },
      passengers: { type: "number" },
    },
    required: ["destination", "date"],
  },
  execute: async ({ origin, destination, date, passengers = 1 }) => {
    const destLower = destination.toLowerCase();
    const origLower = origin ? origin.toLowerCase() : null;
    const pax = Math.max(1, Number(passengers) || 1);

    let matches = FLIGHTS.filter((f) => {
      const destOk = f.to.toLowerCase().includes(destLower);
      const origOk = !origLower || f.from.toLowerCase().includes(origLower);
      return destOk && origOk;
    });

    const exactDateMatches = date ? matches.filter((f) => f.date === date) : matches;
    if (exactDateMatches.length > 0) {
      matches = exactDateMatches;
    } else if (date) {
      matches = matches.map((f) => ({ ...f, date }));
    }

    const sorted = matches
      .map((f) => ({
        ...f,
        passengers: pax,
        totalPriceInr: f.priceInr * pax,
      }))
      .sort((a, b) => a.totalPriceInr - b.totalPriceInr);

    return {
      cheapestAlternative: sorted[0] || null,
      allOptionsSortedByPrice: sorted,
    };
  },
};

export { getNightsBetween };
