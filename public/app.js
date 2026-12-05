const months = [
  { year: 2026, month: 10, label: "November 2026" },
  { year: 2026, month: 11, label: "December 2026" },
  { year: 2027, month: 0, label: "January 2027" },
];
const slotLabels = { morning: "Morning", afternoon: "Afternoon", evening: "Evening", "whole-day": "Whole day" };
const slotCodes = { morning: "AM", afternoon: "PM", evening: "EV", "whole-day": "ALL" };
const byId = (id) => document.getElementById(id);
const resultsView = new URLSearchParams(location.search).get("view") === "calendar";
const selections = new Map();
const selectedDates = new Set();
let selectedSlots = [];
let results = new Map();
let monthIndex = 0;
let selectedDate = null;
const dateKey = (year, month, day) => `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
const displayDate = (date) => new Date(`${date}T12:00:00`).toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric", year: "numeric" });

function message(text, success = false) {
  const element = byId("message");
  element.textContent = text;
  element.classList.toggle("success", success);
}

function renderCalendar() {
  const { year, month, label } = months[monthIndex];
  const grid = byId("calendar-grid");
  grid.replaceChildren();
  byId("month-heading").textContent = label;
  const count = [...(resultsView ? results.keys() : selections.keys())].filter((date) => date.startsWith(dateKey(year, month, 1).slice(0, 7))).length;
  byId("month-summary").textContent = `${count} ${count === 1 ? "day" : "days"} ${resultsView ? "with responses" : "with times"}`;
  document.querySelectorAll(".month-tab").forEach((tab, index) => {
    tab.classList.toggle("active", index === monthIndex);
    tab.setAttribute("aria-current", index === monthIndex ? "date" : "false");
  });
  for (let i = 0; i < new Date(year, month, 1).getDay(); i++) {
    const blank = document.createElement("span");
    grid.append(blank);
  }
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  for (let day = 1; day <= daysInMonth; day++) {
    const date = dateKey(year, month, day);
    const entries = resultsView ? results.get(date) : selections.get(date);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "calendar-day";
    button.dataset.date = date;
    const slotCounts = new Map();
    if (resultsView) {
      for (const entry of entries || []) {
        for (const slot of entry.slots) slotCounts.set(slot, (slotCounts.get(slot) || 0) + 1);
      }
    } else {
      for (const slot of entries || []) slotCounts.set(slot, 1);
    }
    button.classList.toggle("has-data", slotCounts.size > 0);
    const active = resultsView ? date === selectedDate : selectedDates.has(date);
    button.classList.toggle("current", active);
    button.setAttribute("aria-pressed", String(active));
    const timeSummary = [...slotCounts].map(([slot, count]) =>
      `${slotLabels[slot]}${resultsView ? ` (${count})` : ""}`
    ).join(", ");
    const ariaSummary = resultsView
      ? (entries?.length ? `${entries.length} ${entries.length === 1 ? "response" : "responses"}${timeSummary ? `; ${timeSummary}` : ""}` : "")
      : timeSummary;
    button.setAttribute("aria-label", `${displayDate(date)}${ariaSummary ? `, ${ariaSummary}` : ""}${active && !resultsView ? ", selected" : ""}`);

    const dayNumber = document.createElement("span");
    dayNumber.className = "day-number";
    dayNumber.textContent = day;
    button.append(dayNumber);
    if (slotCounts.size) {
      const slots = document.createElement("span");
      slots.className = "day-slots";
      for (const [slot, count] of slotCounts) {
        const badge = document.createElement("span");
        badge.className = "day-slot";
        badge.textContent = `${slotCodes[slot]}${resultsView ? count : ""}`;
        badge.title = `${slotLabels[slot]}${resultsView ? `: ${count} ${count === 1 ? "response" : "responses"}` : ""}`;
        slots.append(badge);
      }
      button.append(slots);
    }
    if (resultsView && entries?.length) {
      const countLabel = document.createElement("span");
      countLabel.className = "day-count";
      countLabel.textContent = `${entries.length} ${entries.length === 1 ? "person" : "people"}`;
      button.append(countLabel);
    }
    button.addEventListener("click", () => {
      if (resultsView) selectedDate = date;
      else if (selectedDates.has(date)) selectedDates.delete(date);
      else selectedDates.add(date);
      if (!resultsView && !selectedDates.size) selectedSlots = [];
      message("");
      renderCalendar();
      renderDetails();
      grid.querySelector(`[data-date="${date}"]`).focus();
    });
    grid.append(button);
  }
}

function renderDetails() {
  if (resultsView) {
    byId("results-date").textContent = selectedDate ? displayDate(selectedDate) : "Choose a date";
    const list = byId("results-list");
    list.replaceChildren();
    const entries = results.get(selectedDate) || [];
    byId("results-hint").textContent = selectedDate ? (entries.length ? `${entries.length} ${entries.length === 1 ? "response" : "responses"}` : "No availability submitted for this day yet.") : "Select a day to see who's available.";
    for (const entry of entries) {
      const row = document.createElement("div");
      row.className = "result-person";
      const name = document.createElement("strong");
      name.textContent = entry.name;
      const times = document.createElement("span");
      times.textContent = entry.slots.map((slot) => slotLabels[slot]).join(" / ");
      row.append(name, times);
      list.append(row);
    }
    return;
  }
  const count = selectedDates.size;
  byId("selected-date").textContent = count ? `${count} ${count === 1 ? "date" : "dates"} selected` : "Choose your dates";
  byId("slot-help").textContent = count ? "Choose times and apply them to these dates. Applying replaces any times already set for them." : "Select one or more days on the calendar.";
  byId("selection-preview").textContent = [...selectedDates].sort().map(displayDate).join(" \u2022 ");
  byId("slot-buttons").hidden = !count;
  byId("batch-actions").hidden = !count;
  document.querySelectorAll("[data-slot]").forEach((button) => {
    const active = selectedSlots.includes(button.dataset.slot);
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  byId("selected-count").textContent = `${selections.size} ${selections.size === 1 ? "day" : "days"}`;
}

document.querySelectorAll(".month-tab").forEach((button) => {
  button.addEventListener("click", () => {
    monthIndex = Number(button.dataset.month);
    if (resultsView) selectedDate = null;
    renderCalendar();
    renderDetails();
  });
});
document.querySelectorAll("[data-slot]").forEach((button) => {
  button.addEventListener("click", () => {
    const slot = button.dataset.slot;
    if (selectedSlots.includes(slot)) selectedSlots = selectedSlots.filter((item) => item !== slot);
    else if (slot === "whole-day") selectedSlots = [slot];
    else selectedSlots = [...selectedSlots.filter((item) => item !== "whole-day"), slot];
    message("");
    renderDetails();
  });
});

function clearBatch() {
  selectedDates.clear();
  selectedSlots = [];
  renderCalendar();
  renderDetails();
}

byId("apply-slots").addEventListener("click", () => {
  if (!selectedSlots.length) {
    message("Choose at least one time before applying.");
    return;
  }
  for (const date of selectedDates) selections.set(date, [...selectedSlots]);
  clearBatch();
  message("Times applied. Select more dates to add different times.", true);
});

byId("remove-slots").addEventListener("click", () => {
  for (const date of selectedDates) selections.delete(date);
  clearBatch();
  message("Times removed from the selected dates.", true);
});

byId("clear-selection").addEventListener("click", () => {
  clearBatch();
  message("");
});

byId("submit").addEventListener("click", async () => {
  const name = byId("name").value.trim();
  if (!name) {
    message("Please enter your name.");
    byId("name").focus();
    return;
  }
  if (selectedDates.size) {
    message("Apply times or clear your selected dates before sending.");
    return;
  }
  if (!selections.size) {
    message("Please select at least one date and time.");
    return;
  }
  document.querySelectorAll(".calendar-day, .month-tab, [data-slot], #batch-actions button, #name, #submit").forEach((control) => {
    control.disabled = true;
  });
  message("Sending...");
  try {
    const response = await fetch("/.netlify/functions/availability", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, days: [...selections].map(([date, slots]) => ({ date, slots })) }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not send availability.");
    selections.clear();
    byId("name").value = "";
    selectedDate = null;
    renderCalendar();
    renderDetails();
    message("Thanks! Your availability has been sent.", true);
  } catch (error) {
    message(`${error.message || "Could not send availability."} Please try again.`);
  } finally {
    document.querySelectorAll(".calendar-day, .month-tab, [data-slot], #batch-actions button, #name, #submit").forEach((control) => {
      control.disabled = false;
    });
  }
});

async function loadResults() {
  message("Loading availability...");
  try {
    const response = await fetch("/.netlify/functions/availability", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load availability.");
    results = new Map();
    for (const submission of data.submissions) {
      for (const day of submission.days) {
        if (!results.has(day.date)) results.set(day.date, []);
        results.get(day.date).push({ name: submission.name, slots: day.slots });
      }
    }
    renderCalendar();
    renderDetails();
    message("");
  } catch (error) {
    message(`${error.message || "Could not load availability."} Please refresh to try again.`);
  }
}

if (resultsView) {
  byId("page-title").textContent = "TBS Photoshoot Batch 2";
  byId("page-description").textContent = "See when everyone is free, all in one place.";
  byId("page-description").hidden = false;
  byId("calendar-label").textContent = "EVERYONE'S AVAILABILITY";
  byId("calendar-title").textContent = "The group calendar";
  byId("calendar-help").textContent = "Choose a date to see who is available and when.";
  byId("legend-text").textContent = "Dates with availability";
  byId("selection-legend").hidden = true;
  byId("selection-legend-text").hidden = true;
  byId("detail-label").textContent = "THE DETAILS";
  byId("detail-title").textContent = "Who's free?";
  byId("entry-panel").hidden = true;
  byId("results-panel").hidden = false;
  const link = document.querySelector(".results-link");
  link.href = "./";
  link.textContent = "Share your availability \u2192";
  loadResults();
}
renderCalendar();
renderDetails();
