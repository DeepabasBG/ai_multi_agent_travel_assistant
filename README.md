# AI Multi-Agent Travel Assistant (Node.js + Cohere)

An AI-powered Travel Assistant built using **Node.js, Express, Cohere LLM (`CohereClientV2`), and a Multi-Agent Architecture**.

The application helps users plan trips by searching for flights and hotels, validating travel budgets, suggesting cheaper alternatives, and generating a final travel itinerary.

It also supports real-time AI responses using **Server-Sent Events (SSE)** and email delivery using **Nodemailer**.

---

## 1. Project Overview

The Travel Assistant uses three intelligent agents:

1. **Supervisor Agent** – Understands user requests, splits travel requirements into tasks, coordinates specialist agents, validates the budget, and generates the final response.
2. **Flight Agent** – Searches and recommends flights based on route, travel date, passenger count, and preferred time.
3. **Hotel Agent** – Searches and recommends hotels based on destination, check-in date, number of nights, and guest count.

The application uses a budget validation mechanism to ensure that recommended travel options match the customer's budget.

### Key Features

- Multi-agent AI architecture.
- Cohere LLM integration using `CohereClientV2`.
- Intelligent flight and hotel task delegation.
- Flight-only and hotel-only request handling.
- Flight and hotel search tools.
- Cheaper alternative recommendations.
- Automatic travel budget calculation.
- Maximum two budget retry attempts.
- Real-time response streaming using SSE.
- Email itinerary delivery using Nodemailer.
- Sample flight and hotel inventory.
- Interactive browser-based chat UI.

---

## 2. Technology Stack

| Technology | Purpose |
|---|---|
| Node.js | Backend runtime |
| Express.js | REST API |
| Cohere AI | LLM integration |
| CohereClientV2 | AI agent communication |
| JavaScript | Application development |
| Server-Sent Events | Real-time streaming |
| Nodemailer | Email delivery |
| HTML | Chat interface |
| CSS | UI styling |
| dotenv | Environment configuration |

---

## 3. Multi-Agent Architecture

The application follows a Supervisor-Based Multi-Agent Architecture.

### Architecture Diagram

```text
                 USER
                  |
                  v
          TRAVEL CHAT UI
           HTML / CSS / JS
                  |
                  v
       POST /api/plan/stream
                  |
                  v
          EXPRESS SERVER
                  |
                  v
          SUPERVISOR AGENT
           (Cohere LLM)
                  |
          Task Identification
                  |
          +-------+-------+
          |               |
          v               v
     FLIGHT AGENT     HOTEL AGENT
          |               |
          v               v
     Flight Tools      Hotel Tools
          |               |
          v               v
    Flight Results    Hotel Results
          |               |
          +-------+-------+
                  |
                  v
          BUDGET VALIDATION
         calculate_trip_budget
                  |
            Is budget OK?
             /       \
           YES        NO
            |          |
            |      Retry Search
            |      (Maximum 2)
            |          |
            |<---------+
            |
            v
       FINAL RESPONSE
            |
       +----+-----+
       |          |
       v          v
    SSE UI     NODEMAILER
               EMAIL
```

---

## 4. Workflow

```mermaid
flowchart TD
    A[User opens the Travel Chat UI] --> B[Enter trip request in chat]
    B --> C[Client-side validation]
    C -->|Invalid| D[Inline error shown in UI]
    C -->|Valid| E[POST /api/plan/stream via fetch stream]
    E --> F[Server-side payload validation]
    F -->|Invalid| G[400 error or SSE error event]
    F -->|Valid| H[Supervisor Agent: Cohere LLM parses request]
    H --> I{Which tasks are needed?}
    I -->|Flight only| J[Flight Agent]
    I -->|Hotel only| K[Hotel Agent]
    I -->|Full trip| L[Flight Agent + Hotel Agent]
    J --> M[search_flights]
    K --> N[search_hotels]
    L --> M
    L --> N
    M --> O{Matching flights found?}
    N --> P{Matching hotels found?}
    O -->|No| Q[SSE error: no matching flights]
    P -->|No| R[SSE error: no matching hotels]
    O -->|Yes| S[Flight results]
    P -->|Yes| T[Hotel results]
    S --> U{Budget provided and both results available?}
    T --> U
    U -->|No budget or single-agent request| Z[Supervisor builds final response]
    U -->|Yes| V[calculate_trip_budget]
    V --> W{Within budget?}
    W -->|Yes| Z
    W -->|No| X{Retry count below 2?}
    X -->|Yes| Y[Increment retry counter, call find_cheaper_flight / find_cheaper_hotel]
    Y --> V
    X -->|No| AA[Use lowest-cost matching options, explain budget difference]
    AA --> Z
    Z --> AB[Stream trace events and final event over SSE]
    AB --> AC[UI shows itinerary, costs, budget status, retry info]
    AC --> AD{User clicks Send Email?}
    AD -->|No| AH[End]
    AD -->|Yes| AE[POST /api/email]
    AE --> AF[Validate email address and payload]
    AF -->|Invalid| AG[400 error shown in UI]
    AF -->|Valid| AI[Nodemailer sends via SMTP or Ethereal]
    AI -->|Success| AJ[UI: Email sent badge]
    AI -->|Failure| AK[UI: Email failed error]
```

---

## 5. Project Structure

```text
ai_multi_agent_cohere_node/
│
├── server.js
├── package.json
├── package-lock.json
├── .env
├── .env.example
├── README.md
│
├── public/
│   ├── index.html
│   ├── styles.css
│   └── app.js
│
└── src/
    │
    ├── core/
    │   ├── agent.js
    │   └── eventBus.js
    │
    ├── agents/
    │   ├── supervisorAgent.js
    │   ├── flightAgent.js
    │   └── hotelAgent.js
    │
    ├── tools/
    │   ├── flightTools.js
    │   ├── hotelTools.js
    │   └── budgetTools.js
    │
    ├── data/
    │   └── inventory.js
    │
    └── services/
        └── mailer.js
```

### Folder Responsibilities

**server.js**
- Initializes the Express application.
- Configures middleware.
- Registers API endpoints.
- Starts the HTTP server.

**src/core/**
- `agent.js` – Common agent execution and agent-as-tool functionality.
- `eventBus.js` – Manages real-time SSE events.

**src/agents/**
- `supervisorAgent.js` – Coordinates all specialist agents.
- `flightAgent.js` – Handles flight search requests.
- `hotelAgent.js` – Handles hotel search requests.

**src/tools/**
- `flightTools.js` – Flight search and cheaper flight search.
- `hotelTools.js` – Hotel search and cheaper hotel search.
- `budgetTools.js` – Calculates total trip expenses and validates the budget.

**src/data/**
- `inventory.js` – Contains sample flight and hotel data.

**src/services/**
- `mailer.js` – Handles email delivery through Nodemailer.

**public/**
- Contains the frontend chat interface and SSE client.

---

## 6. Application Workflow (Step by Step)

### Step 1: User Request

The user submits a travel question through the chat interface.

Example:

```text
Plan a Goa trip for 2 people.
Travel date: 15 January.
Duration: 3 nights.
Budget: ₹30,000.
```

The frontend sends the request to:

```http
POST /api/plan/stream
Content-Type: application/json
```

### Step 2: Supervisor Agent

The Supervisor Agent receives the user request and identifies the required tasks.

Example task breakdown:

```json
{
  "destination": "Goa",
  "passengers": 2,
  "travelDate": "15 January",
  "nights": 3,
  "customerBudgetInr": 30000,
  "tasks": [
    "search_flights",
    "search_hotels"
  ]
}
```

The Supervisor decides which specialist agents need to execute.

### Step 3: Flight Agent

The Flight Agent searches flights using:

```text
search_flights
find_cheaper_flight
```

It considers:
- Departure location.
- Destination.
- Travel date.
- Passenger count.
- Preferred departure time.
- Flight price.

### Step 4: Hotel Agent

The Hotel Agent searches hotels using:

```text
search_hotels
find_cheaper_hotel
```

It considers:
- Destination.
- Hotel location.
- Check-in date.
- Number of nights.
- Guest count.
- Hotel price.

### Step 5: Budget Validation

The Supervisor Agent invokes:

```text
calculate_trip_budget
```

Budget calculation:

```text
Total Flight Cost = Flight Price × Passengers

Total Hotel Cost = Hotel Price × Nights × Rooms

Total Trip Cost = Total Flight Cost + Total Hotel Cost

Remaining Budget = Customer Budget - Total Trip Cost
```

The actual calculation must use the inventory's pricing model and avoid multiplying prices twice if they are already total prices.

#### Budget Example

| Description | Amount |
|---|---:|
| Flight for 2 passengers | ₹12,000 |
| Hotel for 3 nights | ₹9,000 |
| Total Trip Cost | ₹21,000 |
| Customer Budget | ₹30,000 |
| Remaining Budget | ₹9,000 |

Result:

```text
Budget Status: WITHIN BUDGET
```

### Step 6: Budget Retry Mechanism

If the total trip cost exceeds the customer budget:

1. Increase the retry counter.
2. Ask the relevant agents to find cheaper matching options.
3. Recalculate the trip budget.
4. Repeat until the budget is satisfied or maximum retries are reached.

Configuration:

```javascript
const maxRetries = 2;
```

If the budget is still exceeded after two retries, the Supervisor returns the lowest-cost matching options and explains the difference.

### Step 7: Final Response

The Supervisor Agent generates a response containing:

- Flight recommendations.
- Hotel recommendations.
- Total flight cost.
- Total hotel cost.
- Overall trip cost.
- Customer budget.
- Remaining budget or budget difference.
- Retry information.
- Budget status.

### Step 8: Email Delivery

The user can send the generated travel itinerary through:

```http
POST /api/email
```

Nodemailer handles the email delivery using configured SMTP credentials or an Ethereal test account.

---

## 7. Special Request Handling

The Supervisor Agent should identify which agents are required.

| User Request | Flight Agent | Hotel Agent |
|---|---|---|
| Find a flight to Goa | Yes | No |
| Find a hotel in Chennai | No | Yes |
| Plan a complete Goa trip | Yes | Yes |
| Find a cheaper flight | Yes | No |
| Find a cheaper hotel | No | Yes |

This avoids unnecessary agent execution and reduces LLM calls.

---

## 8. Installation & Setup

### Prerequisites

Install the following:

- Node.js
- npm
- VS Code
- Cohere API Key

### Step 1: Clone or Download the Project

```bash
git clone <your-repository-url>
```

Navigate into the project:

```bash
cd ai_multi_agent_cohere_node
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Configure Environment Variables

Create a `.env` file in the root directory.

Copy the example configuration:

```bash
cp .env.example .env
```

For Windows CMD:

```cmd
copy .env.example .env
```

Add the following configuration:

```env
PORT=3000

COHERE_API_KEY=your_cohere_api_key

COHERE_MODEL=command-a-plus-05-2026

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false

SMTP_USER=your_email@gmail.com
SMTP_PASS=your_gmail_app_password

EMAIL_FROM=your_email@gmail.com
```

**Important:**
- Get your Cohere API key from https://dashboard.cohere.com/
- For Gmail SMTP, use a Google App Password instead of your normal Gmail password.
- Never commit `.env` or expose API keys in GitHub.
- Verify that the selected Cohere model is available to your API key.

### Step 4: Start the Server

```bash
npm start
```

For development:

```bash
npm run dev
```

### Step 5: Open the Application

```text
http://localhost:3000
```

---

## 9. API Documentation

### API 1: Plan Travel

**Endpoint**

```http
POST /api/plan/stream
```

**Purpose**

Accepts travel requirements and streams the AI agent's progress and final response using Server-Sent Events.

**Sample Request**

```json
{
  "question": "Plan a Goa trip for 2 people with a budget of 30000 INR for 3 nights."
}
```

**Expected SSE Events**

```text
event: trace
data: {"message":"Supervisor Agent started"}

event: trace
data: {"message":"Flight Agent searching flights"}

event: trace
data: {"message":"Hotel Agent searching hotels"}

event: trace
data: {"message":"Validating travel budget"}

event: final
data: {"answer":"Your Goa trip plan is ready"}
```

Error event:

```text
event: error
data: {"message":"Unable to generate travel plan"}
```

**Note:** The frontend should use `fetch()` with a readable response stream when posting JSON to this endpoint. Native browser `EventSource` does not support POST requests.

### API 2: Send Travel Plan Email

**Endpoint**

```http
POST /api/email
```

**Sample Request**

```json
{
  "to": "customer@gmail.com",
  "subject": "Your Goa Travel Plan",
  "message": "Your Goa travel itinerary is ready."
}
```

**Expected Response**

```json
{
  "success": true,
  "message": "Email sent successfully"
}
```

The exact response depends on the implementation in `server.js` and `mailer.js`.

---

## 10. Testing Scenarios

Test the following scenarios to verify the complete workflow.

| Test Case | Expected Result |
|---|---|
| Flight-only request | Only Flight Agent executes |
| Hotel-only request | Only Hotel Agent executes |
| Complete trip request | Both agents execute |
| Trip within budget | Final response generated |
| Trip exceeds budget | Cheaper alternatives searched |
| First retry exceeds budget | Second retry executed |
| Second retry exceeds budget | Lowest matching option returned |
| Invalid travel request | Appropriate validation error |
| Invalid Cohere API key | Authentication error handled |
| SMTP failure | Email error handled |
| Successful email | Itinerary delivered |

---

## 11. Error Handling

The application should handle:

- Missing Cohere API key.
- Invalid Cohere credentials.
- Cohere API failures.
- Invalid user input.
- No matching flights.
- No matching hotels.
- Budget validation failures.
- Agent execution failures.
- SSE connection interruptions.
- SMTP authentication failures.
- Email delivery failures.

Errors should be logged on the server and communicated to the frontend through appropriate error responses or SSE error events.

---

## 12. Security Best Practices

1. Store all API keys in environment variables.
2. Never expose Cohere credentials in frontend JavaScript.
3. Validate all incoming API request payloads.
4. Validate email addresses before sending.
5. Configure appropriate CORS policies.
6. Add rate limiting to public endpoints.
7. Handle client disconnections during SSE streaming.
8. Avoid logging passwords, API keys, or sensitive customer information.
9. Use HTTPS in production.
10. Never claim a flight or hotel is booked unless an actual booking provider confirms it.

---

## 13. Future Enhancements

- Integrate real flight booking APIs.
- Integrate hotel booking APIs.
- Add currency conversion.
- Add weather information for destinations.
- Add multi-city and international trip planning.
- Add user authentication.
- Save previous travel plans in MongoDB.
- Add PDF itinerary generation.
- Add booking confirmation and payment integration.
- Add WhatsApp travel notifications.

---

## 14. Learning Outcomes

By completing this project, developers can understand:

1. How to integrate Cohere LLM with Node.js.
2. How to build a Supervisor-Based Multi-Agent Architecture.
3. How to delegate tasks between AI agents.
4. How to implement AI tools and function calling.
5. How to use Server-Sent Events for real-time streaming.
6. How to implement budget validation and retry logic.
7. How to integrate Nodemailer with Gmail SMTP.
8. How to structure a modular AI application.

---

## 15. Conclusion

The AI Multi-Agent Travel Assistant demonstrates how multiple specialized AI agents can collaborate to solve a real-world travel planning problem.

The Supervisor Agent coordinates the workflow, the Flight Agent and Hotel Agent handle their respective tasks, and the Budget Tool validates the final trip cost.

Using Cohere LLM, Node.js, Express, SSE, and Nodemailer, this project provides a practical foundation for developing intelligent AI-powered applications.

**Project:** `ai_multi_agent_cohere_node`

**Backend:** Node.js + Express

**AI Model:** Cohere `CohereClientV2`

**Architecture:** Multi-Agent AI System