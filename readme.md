# Rider Simulation with WebSockets

A real-time rider/driver simulation using Node.js, Express, and WebSockets. The backend brokers trips between users and drivers; two simple frontend pages simulate each role.

- Backend: Node.js (Express + ws)
- Frontend: Plain HTML/JS for driver and user
- Protocol: Custom WebSocket events defined in backend/schema/events.js

## Repository Structure

- backend/
  - server.js: WebSocket + HTTP server, trip orchestration
  - package.json: dependencies and scripts
  - schema/events.js: shared event type constants
- frontend/
  - driver/: driver.html, driver.js
  - user/: user.html, user.js
- design.md: notes/design

## Features

- Register drivers and users over WebSocket
- Match a free driver when a user creates a trip
- Stream driver location updates to the matched user
- Mark trip completed and free up the driver
- Handle disconnects and trip failure notifications

## System Architecture & Flow

1. Connection
   - Client connects to WebSocket
   - Server sends a JOIN message (informational)
   - Client sends JOIN with role: "driver" or "user"; server assigns an ID (D####/U####)
2. Trip Creation (user)
   - User sends CREATE_TRIP with source, destination, routePoints
   - Server selects first available (free, connected) driver
   - Server sends START_TRIP to that driver and TRIP_ASSIGNED to user
3. Live Tracking (driver -> user)
   - Driver sends LOCATION_UPDATE with tripId, currentPosition, timestamp
   - Server relays LOCATION_UPDATE to the matched user
4. Completion
   - Driver sends TRIP_COMPLETED; server notifies user and frees driver
5. Disconnect Handling
   - If driver disconnects mid-trip, server sends TRIP_FAILED to user and clears trip

## WebSocket Event Contract

Event types (EVENT_TYPE) used by both backend and frontend:
- JOIN
  - Client -> Server: { type: JOIN, role: "driver" | "user" }
  - Server -> Client: { type: INIT, message, role, Id }
- CREATE_TRIP (user -> server)
  - { type: CREATE_TRIP, source, destination, routePoints }
- TRIP_ASSIGNED (server -> user)
  - { type: TRIP_ASSIGNED, message: "trip_assigned", tripId, driverId }
- START_TRIP (server -> driver)
  - { type: START_TRIP, tripId, source, destination, routePoints }
- LOCATION_UPDATE (driver -> server, relayed server -> user)
  - Driver -> Server: { type: LOCATION_UPDATE, tripId, currentPosition, timestamp }
  - Server -> User: { type: LOCATION_UPDATE, currentPosition, timestamp, driverId }
- TRIP_COMPLETED (driver -> server, relayed server -> user)
  - { type: TRIP_COMPLETED, tripId }
- TRIP_FAILED (server -> user)
  - { type: TRIP_FAILED, tripId?, reason?: string, message?: string }
- INIT (server -> client)
  - { type: INIT, message, role, Id }

Notes:
- IDs are generated server-side: drivers D####, users U####; trip IDs are 5-digit numbers
- Driver status toggles between "free" and "busy" on assignment and completion

## Quick Start

> Note: Generate your API_KEY from google console for map. and add it to user.html script tag


1) Install backend dependencies
- cd backend
- npm install

2) Configure environment (optional)
- Create .env at repository root or export variables
- PORT=3000

3) Start backend server
- cd backend
- node server.js
- Server runs on http://localhost:3000 and exposes WebSocket on the same origin

4) Open frontends
- Open frontend/driver/driver.html in a browser
- Open frontend/user/user.html in another tab/window
- Each page will connect to ws://localhost:3000 and exchange events

Tip: If you serve the frontend via a static server, ensure it can reach the backend at ws://localhost:3000 (or your configured PORT).

## Development Scripts

- From backend:
  - npm start: node server.js (if defined in package.json)
  - npm run dev: use nodemon (if added)

To add nodemon:
- npm install --save-dev nodemon
- package.json scripts:
  - "dev": "nodemon server.js"

## Future Improvements

- Authentication and authorization per role
- Persistence (DB) for trips and driver states
- Better driver selection strategy (nearest, load balancing)
- Reconnection and resume flows
- Frontend UI/UX polish

## License

MIT 