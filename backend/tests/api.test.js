// Automated API tests for the Student Center backend.
// Run from the project root with:  npm test
// Uses only Node's built-in test runner (node:test) and fetch, so no extra
// packages are needed. Each run starts the server on a random free port.

"use strict";

const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const app = require("../app");

let server;
let base;

// YYYY-MM-DD for a date `offset` days ahead, moved past Sunday (closed).
function openDay(offset) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  if (d.getDay() === 0) d.setDate(d.getDate() + 1);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const DATE = openDay(7);
const validBooking = {
  fullName: "Test Student",
  email: "tstudent@cougarnet.uh.edu",
  phone: "281-555-0123",
  room: "collab",
  date: DATE,
  startTime: "13",
  duration: "2",
  attendees: "4",
  purpose: "Automated test booking",
  agree: true,
};

function post(body) {
  return fetch(`${base}/api/bookings`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  base = `http://localhost:${server.address().port}`;
});

after(() => server.close());

test("GET /api/rooms returns the five rooms and the opening hours", async () => {
  const res = await fetch(`${base}/api/rooms`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.rooms.length, 5);
  assert.equal(data.hours.length, 7);
});

test("GET /api/availability reports a free slot as available", async () => {
  const res = await fetch(`${base}/api/availability?room=studio&date=${DATE}&start=10&hours=1`);
  assert.equal(res.status, 200);
  assert.equal((await res.json()).available, true);
});

test("GET /api/availability reports a sample booking as unavailable", async () => {
  const res = await fetch(`${base}/api/availability?room=riverbend&date=${openDay(1)}&start=10&hours=1`);
  const data = await res.json();
  assert.equal(data.available, false);
  assert.match(data.message, /Already booked/);
});

test("GET /api/availability rejects invalid input with 400", async () => {
  const res = await fetch(`${base}/api/availability?room=nope&date=2026-02-31&start=3&hours=9`);
  assert.equal(res.status, 400);
  const data = await res.json();
  assert.ok(data.errors.room && data.errors.date && data.errors.hours);
});

test("POST /api/bookings confirms a valid booking (201), then declines the same slot (409)", async () => {
  const first = await post(validBooking);
  assert.equal(first.status, 201);
  const created = await first.json();
  assert.equal(created.success, true);
  assert.match(created.booking.id, /^BK\d{4}$/);

  const second = await post(validBooking);
  assert.equal(second.status, 409);
  assert.equal((await second.json()).success, false);

  // The new booking is listed, without personal details
  const list = await (await fetch(`${base}/api/bookings?room=collab&date=${DATE}`)).json();
  assert.equal(list.count, 1);
  assert.equal(list.bookings[0].email, undefined);
});

test("POST /api/bookings returns field errors (400) for invalid data", async () => {
  const res = await post({ ...validBooking, email: "someone@gmail.com", attendees: "99", agree: false });
  assert.equal(res.status, 400);
  const { errors } = await res.json();
  assert.ok(errors.email);
  assert.ok(errors.attendees);
  assert.ok(errors.agree);
});

test("POST /api/bookings rejects malformed JSON with 400", async () => {
  const res = await post("{oops");
  assert.equal(res.status, 400);
});

test("GET /api/bookings/:id returns 404 for an unknown booking", async () => {
  const res = await fetch(`${base}/api/bookings/BK9999`);
  assert.equal(res.status, 404);
});
