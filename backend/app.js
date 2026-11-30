// UH Sugar Land Student Center - backend (Node.js + Express)
// Phase 3: serves the front-end and provides a JSON API for room
// availability and bookings. Bookings are kept in a JavaScript object
// in memory (see data.js), so they reset when the server restarts.

"use strict";

const express = require("express");
const path = require("path");
const { ROOMS, HOURS, bookings, addBooking, findClash, formatHour } = require("./data");
const { validateSlot, validateBooking } = require("./validation");

const app = express();
const PORT = process.env.PORT || 8080;

// ----- Middleware -----
app.use(express.json({ limit: "10kb" }));                     // JSON request bodies (fetch)
app.use(express.urlencoded({ extended: false, limit: "10kb" })); // classic form posts

// Log each API request to the terminal: method, path, status, time taken.
app.use("/api", (req, res, next) => {
  const t0 = Date.now();
  res.on("finish", () => {
    console.log(`${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - t0} ms)`);
  });
  next();
});

// Serve everything in the frontend folder (index.html, FAQ.html, etc.)
app.use(express.static(path.join(__dirname, "..", "frontend")));

// Public view of a booking: no name, email or phone is ever sent back in lists.
function publicBooking(b) {
  return { id: b.id, room: b.room, date: b.date, start: b.start, end: b.end };
}

// ----- API routes -----

// GET /api/rooms -> the five rooms and the opening hours
app.get("/api/rooms", (req, res) => {
  res.json({ rooms: ROOMS, hours: HOURS });
});

// GET /api/availability?room=brazos&date=2026-12-07&start=10&hours=2
// -> { available: true/false, message: "..." }
app.get("/api/availability", (req, res) => {
  const { room, date, start, hours } = req.query;
  const slot = validateSlot({ room, date, start, hours });
  if (Object.keys(slot.errors).length > 0) {
    return res.status(400).json({
      available: false,
      message: Object.values(slot.errors)[0],
      errors: slot.errors,
    });
  }

  const clash = findClash(slot.room.id, slot.date, slot.start, slot.end);
  if (clash) {
    return res.json({
      available: false,
      message: `Already booked ${formatHour(clash.start)} – ${formatHour(clash.end)} that day.`,
    });
  }
  res.json({ available: true, message: "This room is available for that time." });
});

// GET /api/bookings?room=brazos&date=2026-12-07 (both filters optional)
// -> list of booked time slots (no personal details)
app.get("/api/bookings", (req, res) => {
  const { room, date } = req.query;
  const list = Object.values(bookings)
    .filter((b) => (!room || b.room === room) && (!date || b.date === date))
    .sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start)
    .map(publicBooking);
  res.json({ count: list.length, bookings: list });
});

// GET /api/bookings/:id -> one booking's confirmation details
app.get("/api/bookings/:id", (req, res) => {
  const b = bookings[req.params.id];
  if (!b) return res.status(404).json({ success: false, message: "Booking not found." });
  const room = ROOMS.find((r) => r.id === b.room);
  res.json({ success: true, booking: { ...publicBooking(b), roomName: room.name, attendees: b.attendees } });
});

// POST /api/bookings -> validate the form, check availability, store the booking
//   201 { success: true, message, booking }      confirmed
//   400 { success: false, message, errors }      invalid fields
//   409 { success: false, message }              room already booked (declined)
app.post("/api/bookings", (req, res) => {
  const { errors, clean } = validateBooking(req.body);
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, message: "Please fix the highlighted fields and try again.", errors });
  }

  const room = ROOMS.find((r) => r.id === clean.room);
  const clash = findClash(clean.room, clean.date, clean.start, clean.end);
  if (clash) {
    return res.status(409).json({
      success: false,
      message: `Sorry, ${room.name} is already booked ${formatHour(clash.start)} – ${formatHour(clash.end)} that day. Try another time or room.`,
    });
  }

  const booking = addBooking(clean);
  res.status(201).json({
    success: true,
    message: `Booking ${booking.id} confirmed.`,
    booking: { ...publicBooking(booking), roomName: room.name, fullName: booking.fullName, email: booking.email, attendees: booking.attendees },
  });
});

// Unknown API route -> JSON 404 (instead of an HTML page)
app.use("/api", (req, res) => {
  res.status(404).json({ success: false, message: "API route not found." });
});

// Malformed JSON or any other error -> JSON error instead of a stack trace
app.use((err, req, res, _next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ success: false, message: "Request body is not valid JSON." });
  }
  if (err.type === "entity.too.large") {
    return res.status(413).json({ success: false, message: "Request body is too large." });
  }
  console.error(err);
  res.status(500).json({ success: false, message: "Something went wrong on the server." });
});

// Only start listening when run directly (node backend/app.js), so the
// app can also be imported for testing.
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Student Center site running at http://localhost:${PORT}`);
  });
}

module.exports = app;
