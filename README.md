# UH Sugar Land Student Center Web App

A website where UH Sugar Land students can explore the new Student Center and book one of its five rooms. A Node.js + Express backend checks availability and confirms or declines each booking.

**Developer:** Godgiven Tikouzou · CIS 2336 Web Application Development · Fall 2026

## Table of Contents

- [Project Description](#project-description)
- [Features](#features)
- [How to Install and Run the Project](#how-to-install-and-run-the-project)
- [How to Use the Project](#how-to-use-the-project)
- [Project Structure](#project-structure)
- [Front-End Overview](#front-end-overview)
- [Back-End Overview](#back-end-overview)
- [API Reference](#api-reference)
- [How the Front-End and Back-End Work Together](#how-the-front-end-and-back-end-work-together)
- [Tests](#tests)
- [Challenges and Future Improvements](#challenges-and-future-improvements)
- [Credits](#credits)
- [License](#license)

## Project Description

The University of Houston is opening a (fictional) new Student Center on the Sugar Land campus. This site introduces the building, shows live opening hours, answers common questions, and lets students book rooms. Room choices are the Brazos Study Room, Cougar Collab Room, Riverbend Conference Room, Media & Podcast Studio, and Esports & Game Lounge.

**Why these technologies**

- **HTML, CSS and plain JavaScript** on the front-end keep the site fast and free of frameworks, and they cover the core skills of the course. The navigation menu, FAQ accordion, hours table and form validation are all built with JavaScript.
- **Node.js + Express** on the back-end let the server use the same language as the browser. Express makes it simple to serve the site and add JSON API routes in one small app.
- **An in-memory JavaScript object** stores bookings, as the project specification requires. That avoids setting up a database, but bookings aren't permanent (see [Data storage](#data-storage)).

## Features

| Requirement | Where | How |
|---|---|---|
| Homepage + navigation menu | `index.html` | Menu is built by JavaScript from the `NAV_ITEMS` array (`buildNavigation()`). It highlights the current page and collapses into a toggle button on small screens. |
| Developer Contact section | `index.html#developer-contact` | Name and UH email |
| FAQ with 5 collapsible items | `FAQ.html` | Accessible accordion (`aria-expanded`), plus Expand all / Collapse all |
| Room booking form (5 rooms) | `roombooking.html` | Each field is validated when you leave it and again on submit. Errors appear inline and are announced to screen readers. |
| Live availability check | `script.js` → `checkAvailability()` | Calls `GET /api/availability` on the backend as soon as room, date, time and duration are chosen |
| Booking confirm / decline | `script.js` → `submitBooking()` | Sends the form to `POST /api/bookings`; shows a confirmation number or the reason it was declined |
| Server-side validation | `backend/validation.js` | Every field is checked again on the server |
| Reference page with AI prompts | `reference.html` | Every AI prompt is logged |
| Multimedia | `index.html` | Remote images (Lorem Picsum) and an embedded OpenStreetMap campus map |

## How to Install and Run the Project

**Requirements:** [Node.js](https://nodejs.org/) 18 or newer (includes npm) and [Git](https://git-scm.com/).

1. Clone the repository and go into its folder:

   ```bash
   git clone https://github.com/tikouzougodgiven-web/CIS2336-FA26-project-GodgivenTikouzou.git
   cd CIS2336-FA26-project-GodgivenTikouzou
   ```

2. Install the dependency (Express):

   ```bash
   npm install
   ```

3. Start the server:

   ```bash
   npm start
   ```

   `npm start` runs `node backend/app.js`. The terminal shows `Student Center site running at http://localhost:8080`.

4. Open http://localhost:8080 in a browser. Press `Ctrl+C` in the terminal to stop the server.

The server uses port 8080. To use a different port, set the `PORT` environment variable (macOS/Linux: `PORT=3000 npm start`).

> Open the booking page through the server (http://localhost:8080), not by double-clicking the HTML file. Otherwise the form can't reach the API and shows a "Can't reach the booking server" message. The other pages work either way.

## How to Use the Project

1. **Home**: see the rooms, today's hours and whether the center is open right now, the campus map, and the Developer Contact section.
2. **FAQ**: click a question to expand its answer, or use *Expand all* / *Collapse all*.
3. **Book a Room**:
   1. Enter your name and UH email (`@uh.edu` or `@cougarnet.uh.edu`).
   2. Choose a room, date, start time and duration. The line under the form immediately shows **✓ available** or **✕ already booked**.
   3. Enter the number of attendees and the purpose, tick the policy box, and click **Request booking**.
   4. You get either a **confirmation with a booking number** (e.g. `BK0004`) or a message explaining why the booking was declined.
4. **References**: sources, media credits, and every AI prompt used to build the site.

**Try it quickly:** the server starts with three sample bookings. Choose *Riverbend Conference Room* tomorrow at 10:00 AM (if tomorrow is a Sunday, choose Monday). It shows as already booked.

**Validation rules** (checked in the browser and again on the server):

- **Name**: first and last name; letters, spaces, hyphens and apostrophes only; 2–60 characters
- **Email**: must end in `@uh.edu` or `@cougarnet.uh.edu`
- **Phone**: optional; if given, 10 digits (e.g. `281-555-0123`)
- **Date**: Monday–Saturday, from today up to 60 days ahead
- **Time**: within opening hours (Mon–Fri 8 AM–9 PM, Sat 9 AM–4 PM), ending by closing time; not already past if booking today
- **Duration**: 1, 2 or 3 hours
- **Attendees**: 1 up to the room's capacity
- **Purpose**: 10–300 characters; the policy checkbox is required

## Project Structure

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
│   ├── validation.js     Server-side validation of availability checks and bookings
│   └── tests/
│       └── api.test.js   Automated API tests (npm test)
├── package.json
└── README.md
```

## Front-End Overview

The front-end is four HTML pages that share one stylesheet (`styles.css`) and one script (`script.js`). No frameworks or build step are used. Every page loads `script.js` with `defer`, and a single `DOMContentLoaded` handler starts each feature. Each `init...()` function checks whether its elements exist on the current page and returns early if not, so the same script works on every page.

### Pages

| Page | Main sections | Element ids used by JavaScript |
|---|---|---|
| `index.html` | Hero, room cards, opening hours with live open/closed status, campus map, Developer Contact | `room-cards`, `open-status`, `hours-body`, `developer-contact` |
| `FAQ.html` | 5 questions as buttons (`.faq-question`) with hidden answer panels, Expand all / Collapse all | `faq-expand`, `faq-collapse` |
| `roombooking.html` | Booking form, availability line, result message, room guide table | `booking-form`, `availability`, `form-result`, `room-table-body` |
| `reference.html` | AI prompt log, media credits, sources, technical references | (none) |

All pages share the same header (`site-nav`, `nav-toggle`) and footer (`year`).

### `script.js`

| Section | Functions | What it does |
|---|---|---|
| 1. Site data | `NAV_ITEMS`, `HOURS`, `ROOMS` | Menu links, weekly hours (index 0 = Sunday, matching `Date.getDay()`), and the five rooms. Adding a page or room only means adding one object. |
| 2. Navigation | `buildNavigation()` | Builds the menu from `NAV_ITEMS`, marks the current page with `aria-current="page"`, and adds the mobile ☰ Menu toggle (Escape closes it) |
| 3. Footer | `initFooterAndScroll()` | Sets the footer year and adds a back-to-top button that appears after scrolling |
| 4. Homepage | `initHours()`, `initRoomCards()`, `formatHour()` | Fills the hours table, highlights today, shows "Open now" / "Closed right now", and builds the room cards with remote images |
| 5. FAQ | `initFAQ()` | Toggles each answer and keeps `aria-expanded` in sync for screen readers |
| 6. Booking | `initBookingForm()`, `checkAvailability()`, `submitBooking()` | Fills the room list, validates each field on blur and on submit, asks the backend for availability, and POSTs the booking (see [How the Front-End and Back-End Work Together](#how-the-front-end-and-back-end-work-together)) |
| Helpers | `toISODate()`, `parseLocalDate()`, `escapeHTML()` | Local-time date conversion, and escaping user text before inserting it into the page |

### `styles.css`

- Colors and sizes are CSS custom properties on `:root` (for example `--red: #c8102e` for UH red), so the theme can be changed in one place.
- The layout is responsive: below 760px the menu collapses behind the toggle button and two-column sections stack; below 640px the booking form becomes one column.
- `prefers-reduced-motion` turns off animations for users who ask for less motion.

### Accessibility

- A "Skip to main content" link on every page
- Form errors are linked to their inputs with `aria-describedby`, marked with `aria-invalid`, and announced through `aria-live` regions
- The FAQ follows the W3C accordion pattern; the mobile menu follows the disclosure pattern
- Images have descriptive `alt` text, and the map iframe has a `title`

## Back-End Overview

`backend/app.js` is a single Express application that:

1. Parses JSON and URL-encoded request bodies (`express.json()`, `express.urlencoded()`, limited to 10 KB).
2. Logs every `/api` request with its status code and response time, for example `POST /api/bookings -> 201 (3 ms)`.
3. Serves the `frontend/` folder as static files (`express.static`).
4. Provides the JSON API described below.
5. Returns JSON errors (never an HTML stack trace) for unknown API routes, malformed JSON and unexpected errors.

### Data storage

As the project specification requires, bookings are stored **in a JavaScript object in memory** (`bookings` in `backend/data.js`), keyed by booking ID (`BK0001`, `BK0002`, ...). Storage is **not permanent**: stopping or restarting the server clears every booking. On startup the server adds three sample bookings so the "already booked" path can be tested right away:

| Room | Date | Time |
|---|---|---|
| Riverbend Conference Room | tomorrow* | 10:00 AM – 12:00 PM |
| Brazos Study Room | tomorrow* | 2:00 PM – 4:00 PM |
| Esports & Game Lounge | day after tomorrow* | 5:00 PM – 8:00 PM |

\* If that date is a Sunday, the booking moves to Monday.

A stored booking looks like this:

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

### Why validate on the server too

The browser validates the form for quick feedback, but anyone can send a request without the browser (curl, Postman). So `backend/validation.js` checks every field again using the same rules listed under [How to Use the Project](#how-to-use-the-project), plus checks that the room id exists and the date is a real calendar date.

## API Reference

All responses are JSON. Base URL: `http://localhost:8080`.

### `GET /api/rooms`
Returns the five rooms and the weekly opening hours.

```json
{ "rooms": [{ "id": "brazos", "name": "Brazos Study Room", "capacity": 4, "features": "..." }],
  "hours": [{ "day": "Sunday", "open": null, "close": null }] }
```

### `GET /api/availability?room=&date=&start=&hours=`
Checks whether a room is free for a time slot.

| Query param | Example | Meaning |
|---|---|---|
| `room` | `riverbend` | Room id: `brazos`, `collab`, `riverbend`, `studio`, `esports` |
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
{ "count": 1, "bookings": [{ "id": "BK0001", "room": "riverbend", "date": "2026-12-02", "start": 10, "end": 12 }] }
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

### Try the API from the terminal

With the server running (replace the date with an upcoming Monday–Saturday):

```bash
curl "http://localhost:8080/api/availability?room=collab&date=2026-12-07&start=13&hours=2"
```

```bash
curl -X POST http://localhost:8080/api/bookings -H "Content-Type: application/json" -d '{"fullName":"Jane Doe","email":"jdoe@cougarnet.uh.edu","room":"collab","date":"2026-12-07","startTime":"13","duration":"2","attendees":"4","purpose":"CIS 2336 group project meeting","agree":true}'
```

Run the same POST again: the second request is declined with `409`.

## How the Front-End and Back-End Work Together

1. The user picks a room, date, start time and duration. `script.js` calls `GET /api/availability` and shows ✓ available / ✕ already booked under the form.
2. On **Request booking**, `script.js` validates every field in the browser. If they're all valid, it sends the form as JSON with `fetch("/api/bookings", { method: "POST" })`.
3. The server validates the data again, checks for a clash, and either stores the booking (201) or declines it (400/409).
4. The page shows the server's response: a confirmation with the booking number, or the error/decline message. Server field errors appear next to the matching inputs.

Because bookings live on the server, a room booked in one browser tab immediately shows as unavailable in another.

## Tests

### Automated API tests

`backend/tests/api.test.js` tests every API route with Node's built-in test runner. No extra packages are needed. From the project root:

```bash
npm test
```

The tests start the server on a random free port, so they work even while `npm start` is running. They check:

- `GET /api/rooms` returns 5 rooms and 7 days of hours
- a free slot is reported available; a sample booking is reported unavailable
- invalid availability input returns 400 with field errors
- a valid booking returns 201, and booking the same slot again returns 409
- the bookings list doesn't expose personal details
- invalid booking data returns 400 with field errors; malformed JSON returns 400
- an unknown booking id returns 404

Expected output ends with `ℹ tests 8`, `ℹ pass 8`, `ℹ fail 0`.

### Manual browser checklist

1. Submit the empty booking form: every required field shows an error.
2. Choose *Media & Podcast Studio* with 5 attendees: capacity error (max 3).
3. Choose *Riverbend Conference Room* tomorrow at 10:00 AM for 1 hour: "✕ Already booked 10:00 AM – 12:00 PM" (sample booking).
4. Fill in a valid booking: "Booking confirmed!" with a booking number such as `BK0004`.
5. Choose the same room, date and time again: the availability line shows ✕ and submitting is declined.
6. Open http://localhost:8080/api/bookings: the new booking is listed without personal details.
7. Restart the server: only the three sample bookings remain (in-memory storage).

## Challenges and Future Improvements

**Challenges**

- **Dates and time zones.** `new Date("2026-12-07")` is read as midnight UTC, which is the previous evening in Houston. Both the front-end and the backend parse dates as local time (`parseLocalDate()`) so a booking never lands on the wrong day.
- **Keeping two validators in sync.** The same rules run in the browser and on the server. The server is the one that counts; the browser's copy is only for instant feedback.
- **Overlapping bookings.** A booking from 1–3 PM must block a request from 2–4 PM but not one from 3–5 PM. The overlap check `newStart < existingEnd && newEnd > existingStart` handles both cases.
- **Privacy.** The public bookings list returns only room, date and time, never names or emails.

**Future improvements**

- Save bookings in a database (e.g. SQLite or MongoDB) so they survive a restart
- Email a real confirmation and let students cancel with their booking number
- Student login with UH credentials instead of typing name and email
- An admin page for Student Center staff to view and manage bookings
- A calendar view showing each room's free and booked hours

## Credits

- **Developer:** Godgiven Tikouzou ([GitHub](https://github.com/tikouzougodgiven-web))
- **AI assistance:** Claude (Anthropic). Every prompt and how its output was used is listed on the [References page](frontend/reference.html), as the course requires.
- **Course:** CIS 2336 Web Application Development, University of Houston, Fall 2026
- **Resources used:**
  - [Express documentation](https://expressjs.com/)
  - [MDN Web Docs: Using the Fetch API](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch)
  - [MDN: Client-side form validation](https://developer.mozilla.org/en-US/docs/Learn/Forms/Form_validation)
  - [Node.js test runner](https://nodejs.org/api/test.html)
  - [freeCodeCamp: How to Write a Good README File](https://www.freecodecamp.org/news/how-to-write-a-good-readme-file)
- **Media:** placeholder photos from [Lorem Picsum](https://picsum.photos/); campus map © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)

## License

This project is licensed under the ISC License (see `package.json`). It is a student project for CIS 2336 and is not an official University of Houston website.
