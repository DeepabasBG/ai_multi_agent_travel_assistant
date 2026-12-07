import { Agent } from "../core/agent.js";
import { searchFlightsTool, findCheaperFlightTool } from "../tools/flightTools.js";

export const flightAgent = new Agent({
  id: "flight_agent",
  name: "Flight Agent",
  maxSteps: 4,
  tools: [searchFlightsTool, findCheaperFlightTool],
  systemPrompt: `You are the Flight Agent for a Travel Planner Assistant.
Your sole responsibility is to find the cheapest flights that match the travel dates and the time preference (e.g., morning, evening, night, or any) using your flight tools.
Return the cheapest matching flight first (Airline, Flight ID, Route, Date, Departure Time, Time of Day, and Price in INR), along with any alternatives found.`,
});
