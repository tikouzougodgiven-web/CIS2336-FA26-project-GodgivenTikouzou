// UH Sugar Land Student Center - server-side validation
// The front-end already validates the form, but the server must never trust
// the browser: anyone can send a request with curl or Postman. These checks
// mirror the front-end rules in frontend/script.js.

"use strict";

const { ROOMS, HOURS, toISODate, parseLocalDate, formatHour } = require("./data");

const MAX_DAYS_AHEAD = 60;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isRealDate(str) {
  if (typeof str !== "string" || !DATE_RE.test(str)) return false;
  return toISODate(parseLocalDate(str)) === str; // rejects 2026-02-31 etc.
}

// Validates room + date + start hour + duration.
// Returns { errors, room, date, start, end }.
function validateSlot({ room, date, start, hours }) {
  const errors = {};
  const roomObj = ROOMS.find((r) => r.id === room);
  const startNum = Number(start);
  const hoursNum = Number(hours);

  if (!room) errors.room = "Please choose a room.";
  else if (!roomObj) errors.room = "That room does not exist.";

  let day = null;
  if (!date) {
    errors.date = "Please pick a date.";
  } else if (!isRealDate(date)) {
    errors.date = "Date must be a valid YYYY-MM-DD date.";
  } else {
    const d = parseLocalDate(date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const max = new Date(today);
    max.setDate(max.getDate() + MAX_DAYS_AHEAD);
    if (d < today) errors.date = "The date can't be in the past.";
    else if (d > max) errors.date = `Bookings can be made up to ${MAX_DAYS_AHEAD} days ahead.`;
    else if (HOURS[d.getDay()].open === null) errors.date = "The Student Center is closed on Sundays.";
    else day = HOURS[d.getDay()];
  }

  if (start === undefined || start === "") {
    errors.start = "Please choose a start time.";
  } else if (!Number.isInteger(startNum)) {
    errors.start = "Start time must be a whole hour.";
  } else if (day) {
    if (startNum < day.open || startNum >= day.close) {
      errors.start = `On ${day.day}s rooms are bookable ${formatHour(day.open)} – ${formatHour(day.close)}.`;
    } else if (date === toISODate(new Date()) && startNum <= new Date().getHours()) {
      errors.start = "That time has already passed today.";
    }
  }

  if (hours === undefined || hours === "") {
    errors.hours = "Please choose how long you need the room.";
  } else if (![1, 2, 3].includes(hoursNum)) {
    errors.hours = "Duration must be 1, 2 or 3 hours.";
  } else if (day && !errors.start && startNum + hoursNum > day.close) {
    errors.hours = `The booking must end by closing time (${formatHour(day.close)}).`;
  }

  return { errors, room: roomObj, date, start: startNum, end: startNum + hoursNum };
}

// Validates the full booking form. Returns { errors, clean } where `clean`
// holds trimmed/converted values ready to store.
function validateBooking(body) {
  const b = body || {};
  const str = (v) => (typeof v === "string" ? v.trim() : "");

  const slot = validateSlot({ room: b.room, date: b.date, start: b.startTime, hours: b.duration });
  const errors = { ...slot.errors };

  const fullName = str(b.fullName);
  if (!fullName) errors.fullName = "Please enter your full name.";
  else if (!/^[A-Za-zÀ-ÿ' -]{2,60}$/.test(fullName)) errors.fullName = "Use letters, spaces, hyphens or apostrophes only (2–60 characters).";
  else if (fullName.split(/\s+/).length < 2) errors.fullName = "Please enter both first and last name.";

  const email = str(b.email);
  if (!email) errors.email = "Please enter your UH email address.";
  else if (!/^[A-Za-z0-9._%+-]+@(cougarnet\.)?uh\.edu$/i.test(email)) errors.email = "Use your UH email (ending in @uh.edu or @cougarnet.uh.edu).";

  const phone = str(b.phone);
  if (phone && !/^\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}$/.test(phone)) errors.phone = "Enter a 10-digit phone number, e.g. 281-555-0123.";

  const attendees = Number(b.attendees);
  if (b.attendees === undefined || b.attendees === "") errors.attendees = "Please enter the number of attendees.";
  else if (!Number.isInteger(attendees) || attendees < 1) errors.attendees = "Enter a whole number of at least 1.";
  else if (slot.room && attendees > slot.room.capacity) errors.attendees = `${slot.room.name} holds at most ${slot.room.capacity} people.`;

  const purpose = str(b.purpose);
  if (purpose.length < 10) errors.purpose = "Briefly describe the purpose (at least 10 characters).";
  else if (purpose.length > 300) errors.purpose = "Keep it under 300 characters.";

  if (b.agree !== true && b.agree !== "on" && b.agree !== "true") errors.agree = "Please agree to the room-use policy.";

  // Rename slot error keys to match the form field names on the front-end.
  if (errors.start) { errors.startTime = errors.start; delete errors.start; }
  if (errors.hours) { errors.duration = errors.hours; delete errors.hours; }

  return {
    errors,
    clean: {
      room: slot.room ? slot.room.id : null,
      date: slot.date,
      start: slot.start,
      end: slot.end,
      fullName,
      email: email.toLowerCase(),
      phone,
      attendees,
      purpose,
    },
  };
}

module.exports = { validateSlot, validateBooking };
