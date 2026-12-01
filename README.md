# UH Sugar Land Student Center Web App

**Developer:** Godgiven Tikouzou · CIS 2336 Web Application Development · Fall 2026

A website for a (fictional) new Student Center on the UH Sugar Land campus. Students can browse the five bookable rooms, check hours, read the FAQ, and book a room. The front-end is HTML, CSS and JavaScript. The back-end is a Node.js + Express server that checks room availability and stores bookings.

## Project structure

```text
CIS2336-FA26-project-GodgivenTikouzou/
├── frontend/
│   ├── index.html        Homepage: dynamic menu, rooms, live hours, map, Developer Contact
│   ├── FAQ.html          5 collapsible FAQ items (accordion)
│   ├── roombooking.html  Room booking form (5 rooms) with validation
│   ├── reference.html    Sources, media credits and AI prompts
│   ├── styles.css        Shared styles (responsive, mobile menu)
│   └── script.js         Shared JavaScript (calls the backend API with fetch)
├── backend/
│   ├── app.js            Express server: static files + JSON API routes
│   ├── data.js           Rooms, opening hours, in-memory booking store
│   └── validation.js     Server-side validation of availability checks and bookings
├── package.json
└── README.md
```

## How to run

Requires [Node.js](https://nodejs.org/) 18 or newer. In a terminal, from the project root (the folder that contains `frontend` and `backend`):

```bash
npm install
npm start
```

(`npm start` runs `node backend/app.js`.) Then open http://localhost:8080. The terminal logs each API request, for example `POST /api/bookings -> 201 (3 ms)`. Press `Ctrl+C` to stop the server.

The server uses port 8080. To use a different port, set the `PORT` environment variable (macOS/Linux: `PORT=3000 npm start`).

> The booking page must be opened through the server (http://localhost:8080), not by double-clicking the HTML file. Otherwise the form can't reach the API and shows a "Can't reach the booking server" message. The other pages work either way.

## Back-end overview

`backend/app.js` is a single Express application that:

1. Parses JSON and URL-encoded request bodies (`express.json()`, `express.urlencoded()`, limited to 10 KB).
2. Logs every `/api` request with its status code and response time.
3. Serves the `frontend/` folder as static files (`express.static`).
4. Provides the JSON API below.
5. Returns JSON errors (never an HTML stack trace) for unknown API routes, malformed JSON and unexpected errors.

### Data storage

As the project specification requires, bookings are stored **in a JavaScript object in memory** (`bookings` in `backend/data.js`), keyed by booking ID (`BK0001`, `BK0002`, ...). Storage is **not permanent**: stopping or restarting the server clears every booking. On startup the server adds three sample bookings so the "already booked" path can be tested right away:

| Room | Date | Time |
|---|---|---|
| Riverbend Conference Room | tomorrow* | 10:00 AM – 12:00 PM |
| Brazos Study Room | tomorrow* | 2:00 PM – 4:00 PM |
| Esports & Game Lounge | day after tomorrow* | 5:00 PM – 8:00 PM |

\* If that date is a Sunday, the booking moves to Monday.

A booking record looks like this:

```json
{
  "id": "BK0004",
  "createdAt": "2026-12-01T15:04:05.000Z",
  "room": "collab",
  "date": "2026-12-07",
  "start": 13,
  "end": 15,
  "fullName": "Jane Doe",
  "email": "jdoe@cougarnet.uh.edu",
  "phone": "281-555-0123",
  "attendees": 4,
  "purpose": "CIS 2336 group project meeting"
}
```

`start` and `end` are 24-hour clock hours. Two bookings clash when they're for the same room and date and their time ranges overlap (`newStart < existingEnd && newEnd > existingStart`).

### Validation

The browser validates the form for quick feedback, but a request can be sent without the browser (curl, Postman), so **the server checks every field again** (`backend/validation.js`). The rules match the front-end:

- **fullName**: first and last name, letters, spaces, hyphens and apostrophes only, 2–60 characters
- **email**: must end in `@uh.edu` or `@cougarnet.uh.edu`
- **phone**: optional; if given, 10 digits (e.g. `281-555-0123`)
- **room**: one of `brazos`, `collab`, `riverbend`, `studio`, `esports`
- **date**: a real `YYYY-MM-DD` date, Monday–Saturday, from today up to 60 days ahead
- **startTime**: a whole hour within opening hours (Mon–Fri 8 AM–9 PM, Sat 9 AM–4 PM); if the booking is for today, the hour must not have passed
- **duration**: 1, 2 or 3 hours, ending by closing time
- **attendees**: a whole number from 1 to the room's capacity
- **purpose**: 10–300 characters
- **agree**: must be `true` (room-use policy checkbox)

## API reference

All responses are JSON. Base URL: `http://localhost:8080`.

### `GET /api/rooms`
Returns the five rooms and the weekly opening hours.

```json
{ "rooms": [{ "id": "brazos", "name": "Brazos Study Room", "capacity": 4, "features": "..." }, ...],
  "hours": [{ "day": "Sunday", "open": null, "close": null }, ...] }
```

### `GET /api/availability?room=&date=&start=&hours=`
Checks whether a room is free for a time slot. The booking page calls this whenever room, date, start time and duration are all filled in.

| Query param | Example | Meaning |
|---|---|---|
| `room` | `riverbend` | Room id |
| `date` | `2026-12-07` | YYYY-MM-DD |
| `start` | `10` | Start hour (24h) |
| `hours` | `2` | Duration, 1–3 |

| Status | Body |
|---|---|
| 200 | `{ "available": true, "message": "This room is available for that time." }` |
| 200 | `{ "available": false, "message": "Already booked 10:00 AM – 12:00 PM that day." }` |
| 400 | `{ "available": false, "message": "...", "errors": { "date": "..." } }` (invalid input) |

### `GET /api/bookings?room=&date=`
Lists booked time slots, sorted by date and time. Both filters are optional. **No names, emails or phone numbers are returned.**

```json
{ "count": 1, "bookings": [{ "id": "BK0001", "room": "riverbend", "date": "2026-12-01", "start": 10, "end": 12 }] }
```

### `GET /api/bookings/:id`
Returns one booking's confirmation details (room, date, time, attendees), or `404 { "success": false, "message": "Booking not found." }`.

### `POST /api/bookings`
Creates a booking. Send JSON (`Content-Type: application/json`) using the form's field names:

```json
{
  "fullName": "Jane Doe",
  "email": "jdoe@cougarnet.uh.edu",
  "phone": "281-555-0123",
  "room": "collab",
  "date": "2026-12-07",
  "startTime": "13",
  "duration": "2",
  "attendees": "4",
  "purpose": "CIS 2336 group project meeting",
  "agree": true
}
```

| Status | Meaning | Body |
|---|---|---|
| **201** | Confirmed and stored | `{ "success": true, "message": "Booking BK0004 confirmed.", "booking": { "id", "room", "roomName", "date", "start", "end", "fullName", "email", "attendees" } }` |
| **400** | One or more fields are invalid | `{ "success": false, "message": "Please fix the highlighted fields and try again.", "errors": { "email": "Use your UH email ..." } }` |
| **409** | Declined: the room is already booked then | `{ "success": false, "message": "Sorry, Riverbend Conference Room is already booked 10:00 AM – 12:00 PM that day. Try another time or room." }` |

The front-end shows the 201 confirmation (with the booking number) or the decline message, and places each 400 error next to the matching form field.

### Try the API from the terminal

With the server running (replace the dates with an upcoming Monday–Saturday):

```bash
curl "http://localhost:8080/api/availability?room=collab&date=2026-12-07&start=13&hours=2"
```

```bash
curl -X POST http://localhost:8080/api/bookings -H "Content-Type: application/json" -d '{"fullName":"Jane Doe","email":"jdoe@cougarnet.uh.edu","room":"collab","date":"2026-12-07","startTime":"13","duration":"2","attendees":"4","purpose":"CIS 2336 group project meeting","agree":true}'
```

Run the same POST again: the second request is declined with `409`.

## How the front-end and back-end work together

1. The user picks a room, date, start time and duration. `script.js` calls `GET /api/availability` and shows ✓ available / ✕ already booked under the form.
2. On **Request booking**, `script.js` validates every field in the browser. If they're all valid, it sends the form as JSON with `fetch("/api/bookings", { method: "POST" })`.
3. The server validates the data again, checks for a clash, and either stores the booking (201) or declines it (400/409).
4. The page shows the server's response: a confirmation with the booking number, or the error/decline message.

Because bookings live on the server, a room booked in one browser tab immediately shows as unavailable in another.

## Testing checklist

1. Submit the empty form: every required field shows an error.
2. Choose *Media & Podcast Studio* with 5 attendees: capacity error (max 3).
3. Choose *Riverbend Conference Room* tomorrow at 10:00 AM for 1 hour: "✕ Already booked 10:00 AM – 12:00 PM" (sample booking).
4. Fill in a valid booking: "Booking confirmed!" with a booking number such as `BK0004`.
5. Fill in the same room, date and time again: the availability line shows ✕ and submitting is declined.
6. Open http://localhost:8080/api/bookings: the new booking is listed without personal details.
7. Restart the server: only the three sample bookings remain (in-memory storage).

## Front-end features (Phase 2)

| Requirement | Where | How |
|---|---|---|
| Homepage + navigation menu | `index.html` | Menu is built by JavaScript from the `NAV_ITEMS` array (`buildNavigation()`). It highlights the current page and collapses into a toggle button on small screens. |
| Developer Contact section | `index.html#developer-contact` | Name and UH email |
| FAQ with 5 collapsible items | `FAQ.html` | Accessible accordion (`aria-expanded`), plus Expand all / Collapse all |
| Room booking form (5 rooms) | `roombooking.html` | Rooms come from the `ROOMS` array. Each field is validated when you leave it and again on submit. Errors appear inline and are announced to screen readers. |
| Availability check | `script.js` → `checkAvailability()` | Calls `GET /api/availability` on the backend (Phase 3) |
| Reference page with AI prompts | `reference.html` | Every AI prompt is logged |
| Multimedia | `index.html` | Remote images (Lorem Picsum) and an embedded OpenStreetMap campus map |
