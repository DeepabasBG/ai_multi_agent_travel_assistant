import { Agent, agentAsTool } from "../core/agent.js";
import { flightAgent } from "./flightAgent.js";
import { hotelAgent } from "./hotelAgent.js";
import { calculateTripBudgetTool } from "../tools/budgetTools.js";

const delegateToFlightAgent = agentAsTool({
  agent: flightAgent,
  toolName: "delegate_flight_agent",
  description:
    "Delegates finding the cheapest flights matching the travel dates and time preference to the Flight Agent.",
});

const delegateToHotelAgent = agentAsTool({
  agent: hotelAgent,
  toolName: "delegate_hotel_agent",
  description:
    "Delegates finding hotels matching the location, dates, and guest count to the Hotel Agent.",
});

export const supervisorAgent = new Agent({
  id: "supervisor",
  name: "Supervisor Agent",
  maxSteps: 8,
  tools: [
    delegateToFlightAgent,
    delegateToHotelAgent,
    calculateTripBudgetTool,
  ],
  systemPrompt: `You are the Supervisor Agent of a Travel Planner Assistant.
Reference year for dates is 2027.

YOUR WORKFLOW:
1. SPLIT THE REQUEST INTO TASKS: Break the user's travel request into flight task(s) (dates, route, time preference, travelers) and hotel task(s) (location/area, dates/nights, guest count).
2. DELEGATE THEM: Call 'delegate_flight_agent' and 'delegate_hotel_agent' in parallel (or only 'delegate_flight_agent' if flight-only) with clear task instructions.
3. CHECK THE BUDGET: Call 'calculate_trip_budget' with the exact flight cost, hotel cost, and customer budget. If over budget and retries remain (up to 2), re-delegate for cheaper matching options and re-check the budget.
4. WRITE THE FINAL PLAN: Present a clear, well-organized final travel plan with flight details, hotel details per stop/date, cost breakdown in INR, and budget status (including explanation if over budget after retries).`,
});
