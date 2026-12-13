import { hoursSince } from "./format.js";
import { OVERDUE_HOURS, STATUS } from "./policy.js";

export function isOverdueFor(createdAt, nowText, status) {
  if (status === STATUS.DONE) {
    return false;
  }

  const elapsedHours = hoursSince(createdAt, nowText);
  if (Number.isNaN(elapsedHours)) {
    return false;
  }

  return elapsedHours >= OVERDUE_HOURS;
}
