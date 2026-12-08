/**
 * Special column types that are UI-only or non-comparable by default.
 * Only plain field columns (text / numeric `row[key]` values) sort by default.
 * Opt in with `sortable: true` (+ `sortValue` when needed).
 * Sorting never uses `render`, `action`, or `html` cell output — only raw values.
 */
const NON_SORTABLE_TYPES = new Set(["action", "html", "row_status"]);

/**
 * Resolve whether a column is sortable.
 * Default: plain `key` columns only (no special type, no `render`).
 * Column overrides win over the table-level `disableSort` / `enabled` flag.
 */
export function isColumnSortable(col, sorting = {}) {
  if (!col || !col.key) return false;

  const tableDisabled =
    sorting.disableSort === true || sorting.enabled === false;

  // Explicit column override always wins (even for html / render / etc.)
  if (col.sortable === true || col.disableSort === false) return true;
  if (col.sortable === false || col.disableSort === true) return false;

  if (NON_SORTABLE_TYPES.has(col.type)) return false;

  // Custom cell renderers are not sortable by default (display ≠ sort key).
  if (typeof col.render === "function") return false;

  return !tableDisabled;
}

/** Whether sort arrow icons should render for a column. */
export function shouldShowSortIcon(col, sorting = {}, sortable) {
  if (!sortable) return false;
  if (col.hideSorting === true) return false;
  if (col.hideSorting === false) return true;
  return sorting.hideSorting !== true;
}

export function getFirstSortableColumn(columns, sorting = {}) {
  return columns.find((col) => isColumnSortable(col, sorting)) || null;
}

/**
 * Value used for sorting a cell.
 * Prefer `col.sortValue(row)` when provided; otherwise `row[col.key]`.
 * Never reads `render` / action / html display output.
 */
export function getCellSortValue(row, col, fallbackKey) {
  if (col && typeof col.sortValue === "function") {
    return col.sortValue(row);
  }
  const key = col?.key ?? fallbackKey;
  if (!key) return undefined;
  return row?.[key];
}

function parseDurationToSeconds(str) {
  // "10h 49m", "10h 49min", "5h 4m", "45m", "45min", "30s", "15min 11s"
  const s = str.toLowerCase().replace(/,/g, " ").replace(/\s+/g, " ").trim();
  if (!s) return null;

  let total = 0;
  let matched = false;
  const hour = s.match(/(\d+(?:\.\d+)?)\s*h(?:ours?)?/);
  const min = s.match(/(\d+(?:\.\d+)?)\s*m(?:in(?:ute)?s?)?/);
  const sec = s.match(/(\d+(?:\.\d+)?)\s*s(?:ec(?:ond)?s?)?/);

  if (hour) {
    total += Number(hour[1]) * 3600;
    matched = true;
  }
  if (min) {
    total += Number(min[1]) * 60;
    matched = true;
  }
  if (sec) {
    total += Number(sec[1]);
    matched = true;
  }

  return matched ? total : null;
}

function toComparable(value) {
  if (value == null) return "";
  if (typeof value === "number" && !Number.isNaN(value)) return value;
  if (typeof value === "boolean") return value ? 1 : 0;
  if (value instanceof Date) return value.getTime();

  const str = String(value).trim();
  const asNum = Number(str);
  if (str !== "" && !Number.isNaN(asNum) && /^-?\d+(\.\d+)?$/.test(str)) {
    return asNum;
  }

  const asDate = Date.parse(str);
  if (!Number.isNaN(asDate) && /^\d{4}-\d{2}-\d{2}/.test(str)) {
    return asDate;
  }

  const asDuration = parseDurationToSeconds(str);
  if (asDuration != null) return asDuration;

  return str.toLowerCase();
}

export function compareValues(a, b) {
  const av = toComparable(a);
  const bv = toComparable(b);

  if (av === "" && bv !== "") return 1;
  if (bv === "" && av !== "") return -1;
  if (av < bv) return -1;
  if (av > bv) return 1;
  return 0;
}

/**
 * @param {Array} rows
 * @param {string} sortBy column key
 * @param {"asc"|"desc"} sortDirection
 * @param {object} [column] active column config (for `sortValue`)
 */
export function sortRows(rows, sortBy, sortDirection = "asc", column) {
  if (!sortBy || !Array.isArray(rows)) return rows;

  const dir = sortDirection === "desc" ? -1 : 1;
  const col = column && column.key === sortBy ? column : { key: sortBy };
  return [...rows].sort((rowA, rowB) => {
    const result = compareValues(
      getCellSortValue(rowA, col, sortBy),
      getCellSortValue(rowB, col, sortBy),
    );
    return result * dir;
  });
}
