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

function statusLabel(status) {
  return STATUS_LABELS[status] ?? STATUS_LABELS[STATUS.OPEN];
}

function isHighPriority(request, ageHours) {
  return (
    request.impact === IMPACT_LEVELS.HIGH ||
    ageHours >= HIGH_PRIORITY_HOURS
  );
}

function isMediumPriority(request, ageHours) {
  return (
    request.impact === IMPACT_LEVELS.MEDIUM ||
    ageHours >= MEDIUM_PRIORITY_HOURS
  );
}

function determinePriority(request, ageHours) {
  if (isHighPriority(request, ageHours)) {
    return PRIORITY_LEVELS.HIGH;
  }
  if (isMediumPriority(request, ageHours)) {
    return PRIORITY_LEVELS.MEDIUM;
  }
  return PRIORITY_LEVELS.LOW;
}

function buildEntry(request, nowText) {
  const ageHours = hoursSince(request.createdAt, nowText);
  if (Number.isNaN(ageHours)) {
    throw new Error(`Invalid date in request ${request.id}`);
  }

  const priority = determinePriority(request, ageHours);
  return {
    id: request.id,
    priority,
    priorityRank: PRIORITY_RANK[priority],
    age: ageHours,
    status: request.status,
    title: request.title,
    overdue: isOverdueFor(request.createdAt, nowText, request.status),
  };
}

function countRequests(entries) {
  let totalCount = 0;
  const byStatus = {
    [STATUS.OPEN]: 0,
    [STATUS.IN_PROGRESS]: 0,
    [STATUS.BLOCKED]: 0,
    [STATUS.REVIEW]: 0,
    [STATUS.DONE]: 0,
  };
  let overdueCount = 0;

  for (const entry of entries) {
    totalCount += 1;
    if (Object.hasOwn(byStatus, entry.status)) {
      byStatus[entry.status] += 1;
    }
    if (entry.overdue) {
      overdueCount += 1;
    }
  }

  return { totalCount, byStatus, overdueCount };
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

function sortEntries(entries) {
  return [...entries].sort(compareEntries);
}

function formatSummary(counts) {
  return [
    REPORT_TITLE,
    `Total: ${counts.totalCount}`,
    `${STATUS_LABELS[STATUS.OPEN]}: ${counts.byStatus[STATUS.OPEN]}`,
    `${STATUS_LABELS[STATUS.IN_PROGRESS]}: ${counts.byStatus[STATUS.IN_PROGRESS]}`,
    `${STATUS_LABELS[STATUS.BLOCKED]}: ${counts.byStatus[STATUS.BLOCKED]}`,
    `${STATUS_LABELS[STATUS.REVIEW]}: ${counts.byStatus[STATUS.REVIEW]}`,
    `${STATUS_LABELS[STATUS.DONE]}: ${counts.byStatus[STATUS.DONE]}`,
    `Overdue: ${counts.overdueCount}`,
    "--",
  ];
}

function formatEntry(entry) {
  return [
    entry.id,
    entry.priority,
    statusLabel(entry.status),
    formatAge(entry.age),
    entry.title,
  ].join(" | ");
}

function formatReport(counts, sortedEntries) {
  return [...formatSummary(counts), ...sortedEntries.map(formatEntry)].join("\n");
}

export function buildMaintenanceReport(requests, nowText) {
  if (!Array.isArray(requests)) {
    throw new TypeError("requests must be an array");
  }

  const entries = requests.map((request) => buildEntry(request, nowText));
  const counts = countRequests(entries);
  const sortedEntries = sortEntries(entries);

  return formatReport(counts, sortedEntries);
}
