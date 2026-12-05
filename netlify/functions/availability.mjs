import { getStore } from "@netlify/blobs";
import { randomUUID } from "node:crypto";

const slots = new Set(["morning", "afternoon", "evening", "whole-day"]);
const validDate = (date) => {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === date &&
    date >= "2026-11-01" && date <= "2027-01-31";
};

function validate(body) {
  if (!body || typeof body !== "object" || typeof body.name !== "string") {
    return "Please enter your name.";
  }
  const name = body.name.trim();
  if (!name || name.length > 100 || /[\u0000-\u001f\u007f]/.test(name)) {
    return "Please enter a name of up to 100 characters.";
  }
  if (!Array.isArray(body.days) || body.days.length < 1 || body.days.length > 92) {
    return "Please select at least one date.";
  }
  const dates = new Set();
  for (const day of body.days) {
    if (!day || !validDate(day.date) || dates.has(day.date) ||
        !Array.isArray(day.slots) || day.slots.length < 1 ||
        day.slots.length > 3 || new Set(day.slots).size !== day.slots.length ||
        day.slots.some((slot) => !slots.has(slot)) ||
        (day.slots.includes("whole-day") && day.slots.length !== 1)) {
      return "One or more selected dates or time slots are invalid.";
    }
    dates.add(day.date);
  }
  return null;
}

const json = (body, status = 200) => Response.json(body, {
  status,
  headers: { "Cache-Control": "no-store" },
});

export default async (request) => {
  if (request.method !== "GET" && request.method !== "POST") {
    return json({ error: "Method not allowed." }, 405);
  }

  try {
    const store = getStore("availability-2026-2027");
    if (request.method === "GET") {
      const { blobs } = await store.list();
      const submissions = await Promise.all(
        blobs.map(({ key }) => store.get(key, { type: "json", consistency: "strong" }))
      );
      if (submissions.some((submission) => !submission)) {
        throw new Error("A listed submission could not be retrieved.");
      }
      return json({ submissions });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "Please send valid submission data." }, 400);
    }
    const error = validate(body);
    if (error) return json({ error }, 400);

    const submission = {
      name: body.name.trim(),
      days: body.days.map(({ date, slots: selected }) => ({ date, slots: selected })),
      submittedAt: new Date().toISOString(),
    };
    await store.setJSON(randomUUID(), submission);
    return json({ ok: true }, 201);
  } catch (error) {
    console.error("Availability storage failed:", error);
    return json({ error: "Could not access availability. Please try again." }, 500);
  }
};
