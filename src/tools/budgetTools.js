export const calculateTripBudgetTool = {
  name: "calculate_trip_budget",
  description:
    "Checks the trip budget by summing flight cost and hotel cost, comparing against customer budget, and tracking retry attempts (max 2 retries).",
  parameters: {
    type: "object",
    properties: {
      flightCostInr: {
        type: "number",
        description: "Total flight cost in INR",
      },
      hotelCostInr: {
        type: "number",
        description: "Total hotel cost in INR across all requested nights/stops",
      },
      customerBudgetInr: {
        type: "number",
        description: "Customer total budget in INR (0 if no budget specified)",
      },
    },
    required: ["flightCostInr", "hotelCostInr", "customerBudgetInr"],
  },
  execute: async (
    { flightCostInr = 0, hotelCostInr = 0, customerBudgetInr = 0 },
    context
  ) => {
    const totalCostInr = Number(flightCostInr) + Number(hotelCostInr);
    const hasBudget = Number(customerBudgetInr) > 0;
    const differenceInr = hasBudget
      ? Number(customerBudgetInr) - totalCostInr
      : 0;
    const withinBudget = !hasBudget || totalCostInr <= Number(customerBudgetInr);

    if (!context.retryState) {
      context.retryState = { count: 0, maxRetries: 2 };
    }

    if (!withinBudget) {
      context.retryState.count += 1;
    }

    const canRetry = !withinBudget && context.retryState.count <= context.retryState.maxRetries;

    const result = {
      flightCostInr: Number(flightCostInr),
      hotelCostInr: Number(hotelCostInr),
      totalCostInr,
      customerBudgetInr: hasBudget ? Number(customerBudgetInr) : null,
      withinBudget,
      varianceInr: differenceInr,
      retryCount: context.retryState.count,
      maxRetries: context.retryState.maxRetries,
      canRetry,
      instruction: withinBudget
        ? "Budget check passed. Write the final travel plan."
        : canRetry
        ? `Over budget by ₹${Math.abs(differenceInr)}. Retry ${context.retryState.count}/${context.retryState.maxRetries}: Ask Flight Agent and/or Hotel Agent for cheaper matching options.`
        : `Over budget by ₹${Math.abs(differenceInr)} and max 2 retries reached. Stop retrying and write the final plan with the lowest-cost matching options.`,
    };

    context.emitTrace?.(
      "supervisor",
      withinBudget ? "done" : "retry",
      `Budget Check: Total ₹${totalCostInr.toLocaleString("en-IN")} vs Budget ${
        hasBudget ? "₹" + Number(customerBudgetInr).toLocaleString("en-IN") : "Not Specified"
      }`,
      { toolName: "budget_summary", output: result }
    );

    return result;
  },
};
