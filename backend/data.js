// UH Sugar Land Student Center - backend data
// Rooms, opening hours, and the in-memory booking store.
// Bookings live in a plain JavaScript object, so they are NOT permanent:
// restarting the server clears every booking except the sample ones below.

"use strict";

// The five bookable rooms (same ids as the front-end's ROOMS array).
const ROOMS = [
  { id: "brazos", name: "Brazos Study Room", capacity: 4, features: "Whiteboard wall, 55\" display" },
  { id: "collab", name: "Cougar Collab Room", capacity: 8, features: "Round table, wireless screen sharing" },
  { id: "riverbend", name: "Riverbend Conference Room", capacity: 16, features: "Projector, conference phone" },
  { id: "studio", name: "Media & Podcast Studio", capacity: 3, features: "Mics, sound panels, green screen" },
  { id: "esports", name: "Esports & Game Lounge", capacity: 12, features: "Gaming PCs, consoles, big screen" },
];

// Opening hours. Index 0 = Sunday ... 6 = Saturday (matches Date.getDay()).
// open/close are 24-hour numbers; null = closed all day.
const HOURS = [
  { day: "Sunday", open: null, close: null },
  { day: "Monday", open: 8, close: 21 },
  { day: "Tuesday", open: 8, close: 21 },
  { day: "Wednesday", open: 8, close: 21 },
  { day: "Thursday", open: 8, close: 21 },
  { day: "Friday", open: 8, close: 21 },
  { day: "Saturday", open: 9, close: 16 },
];

// ----- Date helpers (local time, YYYY-MM-DD strings) -----

function toISODate(d) {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

function parseLocalDate(str) {
  // new Date("YYYY-MM-DD") is parsed as UTC; build a local date instead.
  const [y, m, d] = str.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function nextOpenDay(offsetDays) {
  // A date `offsetDays` ahead, moved forward past Sunday (closed).
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  if (d.getDay() === 0) d.setDate(d.getDate() + 1);
  return toISODate(d);
}

function formatHour(h) {
  const suffix = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:00 ${suffix}`;
}

// ----- In-memory booking store -----
// Key = booking id, value = booking object.
const bookings = {};
let nextId = 1;

function addBooking(details) {
  const id = `BK${String(nextId++).padStart(4, "0")}`;
  const booking = { id, createdAt: new Date().toISOString(), ...details };
  bookings[id] = booking;
  return booking;
}

// A few sample bookings so the availability check has something to clash with.
[
  { room: "riverbend", date: nextOpenDay(1), start: 10, end: 12 },
  { room: "brazos", date: nextOpenDay(1), start: 14, end: 16 },
  { room: "esports", date: nextOpenDay(2), start: 17, end: 20 },
].forEach((b) =>
  addBooking({
    ...b,
    fullName: "Sample Booking",
    email: "sample@uh.edu",
    phone: "",
    attendees: 2,
    purpose: "Sample booking created when the server starts",
  })
);

// Returns the first booking that overlaps the requested slot, or undefined.
function findClash(roomId, date, start, end) {
  return Object.values(bookings).find(
    (b) => b.room === roomId && b.date === date && start < b.end && end > b.start
  );
}

module.exports = {
  ROOMS,
  HOURS,
  bookings,
  addBooking,
  findClash,
  toISODate,
  parseLocalDate,
  formatHour,
};
