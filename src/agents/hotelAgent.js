import { Agent } from "../core/agent.js";
import { searchHotelsTool, findCheaperHotelTool } from "../tools/hotelTools.js";

export const hotelAgent = new Agent({
  id: "hotel_agent",
  name: "Hotel Agent",
  maxSteps: 5,
  tools: [searchHotelsTool, findCheaperHotelTool],
  systemPrompt: `You are the Hotel Agent for a Travel Planner Assistant.
Your sole responsibility is to find hotels that match the location/area, dates (check-in/check-out or nights), and guest count using your hotel tools.
Return Hotel Name, ID, Location/Area, Check-in Date, Nights, Guests, Rate per night in INR, and Total stay cost in INR.`,
});
