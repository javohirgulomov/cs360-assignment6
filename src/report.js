import { formatAge, hoursSince } from "./format.js";
import { isOverdueFor } from "./week.js";

const statusRank = {
  open: 1,
  "in-progress": 2,
  blocked: 3,
  review: 4,
  done: 5,
};

function statusLabel(st) {
  if (st === "in-progress") {
    return "In progress";
  }
  if (st === "blocked") {
    return "Blocked";
  }
  if (st === "review") {
    return "Review";
  }
  if (st === "done") {
    return "Done";
  }
  return "Open";
}

function determinePriority(item, age) {
  let x;
  if (item.impact === "high") {
    x = "HIGH";
  } else if (age >= 72) {
    x = "HIGH";
  } else if (item.impact === "medium" || age >= 24) {
    x = "MEDIUM";
  } else {
    x = "LOW";
  }
  return x;
}

function buildEntry(item, nowText) {
  const age = hoursSince(item.createdAt, nowText);
  if (Number.isNaN(age)) {
    throw new Error(`Invalid date in request ${item.id}`);
  }

  const x = determinePriority(item, age);
  return {
    id: item.id,
    priority: x,
    priorityRank: x === "HIGH" ? 3 : x === "MEDIUM" ? 2 : 1,
    age,
    status: item.status,
    title: item.title,
    overdue: isOverdueFor(item.createdAt, nowText, item.status),
  };
}

function countRequests(d) {
  let n = 0;
  const byStatus = {
    open: 0,
    "in-progress": 0,
    blocked: 0,
    review: 0,
    done: 0,
  };
  let overdue = 0;

  for (const item of d) {
    n += 1;
    if (Object.hasOwn(byStatus, item.status)) {
      byStatus[item.status] += 1;
    }
    if (item.overdue) {
      overdue += 1;
    }
  }

  return { n, byStatus, overdue };
}

function compareEntries(left, right) {
  if (left.priorityRank !== right.priorityRank) {
    return right.priorityRank - left.priorityRank;
  }
  if (left.age !== right.age) {
    return right.age - left.age;
  }
  return statusRank[left.status] - statusRank[right.status];
}

function sortEntries(d) {
  return [...d].sort(compareEntries);
}

function formatSummary(counts) {
  return [
    "MAINTENANCE REPORT",
    `Total: ${counts.n}`,
    `Open: ${counts.byStatus.open}`,
    `In progress: ${counts.byStatus["in-progress"]}`,
    `Blocked: ${counts.byStatus.blocked}`,
    `Review: ${counts.byStatus.review}`,
    `Done: ${counts.byStatus.done}`,
    `Overdue: ${counts.overdue}`,
    "--",
  ];
}

function formatEntry(item) {
  return [
    item.id,
    item.priority,
    statusLabel(item.status),
    formatAge(item.age),
    item.title,
  ].join(" | ");
}

function formatReport(counts, d) {
  return [...formatSummary(counts), ...d.map(formatEntry)].join("\n");
}

export function buildMaintenanceReport(requests, nowText) {
  if (!Array.isArray(requests)) {
    throw new TypeError("requests must be an array");
  }

  const d = requests.map((item) => buildEntry(item, nowText));
  const counts = countRequests(d);
  const sorted = sortEntries(d);

  return formatReport(counts, sorted);
}
