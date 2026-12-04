// Query-string values can be arrays or objects (?type[$ne]=x). Force plain strings so
// they can never become MongoDB operators (NoSQL injection).
export const str = (value) => (typeof value === "string" ? value.trim() : "");

export const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const toNumberOrNull = (value) => {
  if (value === "" || value == null) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};
