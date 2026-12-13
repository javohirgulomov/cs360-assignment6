import { formatAge, hoursSince } from "./format.js";
import {
  HIGH_PRIORITY_HOURS,
  IMPACT_LEVELS,
  MEDIUM_PRIORITY_HOURS,
  PRIORITY_LEVELS,
  PRIORITY_RANK,
  REPORT_TITLE,
  STATUS,
  STATUS_LABELS,
  STATUS_RANK,
} from "./policy.js";
import { isOverdueFor } from "./week.js";

function statusLabel(st) {
  return STATUS_LABELS[st] ?? STATUS_LABELS[STATUS.OPEN];
}

function determinePriority(item, age) {
  let x;
  if (item.impact === IMPACT_LEVELS.HIGH) {
    x = PRIORITY_LEVELS.HIGH;
  } else if (age >= HIGH_PRIORITY_HOURS) {
    x = PRIORITY_LEVELS.HIGH;
  } else if (
    item.impact === IMPACT_LEVELS.MEDIUM ||
    age >= MEDIUM_PRIORITY_HOURS
  ) {
    x = PRIORITY_LEVELS.MEDIUM;
  } else {
    x = PRIORITY_LEVELS.LOW;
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
    priorityRank: PRIORITY_RANK[x],
    age,
    status: item.status,
    title: item.title,
    overdue: isOverdueFor(item.createdAt, nowText, item.status),
  };
}

function countRequests(d) {
  let n = 0;
  const byStatus = {
    [STATUS.OPEN]: 0,
    [STATUS.IN_PROGRESS]: 0,
    [STATUS.BLOCKED]: 0,
    [STATUS.REVIEW]: 0,
    [STATUS.DONE]: 0,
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
  return STATUS_RANK[left.status] - STATUS_RANK[right.status];
}

function sortEntries(d) {
  return [...d].sort(compareEntries);
}

function formatSummary(counts) {
  return [
    REPORT_TITLE,
    `Total: ${counts.n}`,
    `${STATUS_LABELS[STATUS.OPEN]}: ${counts.byStatus[STATUS.OPEN]}`,
    `${STATUS_LABELS[STATUS.IN_PROGRESS]}: ${counts.byStatus[STATUS.IN_PROGRESS]}`,
    `${STATUS_LABELS[STATUS.BLOCKED]}: ${counts.byStatus[STATUS.BLOCKED]}`,
    `${STATUS_LABELS[STATUS.REVIEW]}: ${counts.byStatus[STATUS.REVIEW]}`,
    `${STATUS_LABELS[STATUS.DONE]}: ${counts.byStatus[STATUS.DONE]}`,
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
