import { hoursSince } from "./format.js";

export function isOverdueFor(createdAt, nowText, status) {
  if (status === "done") {
    return false;
  }

  const elapsedHours = hoursSince(createdAt, nowText);
  if (Number.isNaN(elapsedHours)) {
    return false;
  }

  return elapsedHours >= 24;
}
