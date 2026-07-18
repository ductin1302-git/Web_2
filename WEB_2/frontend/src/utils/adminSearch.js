export const normalizeText = (value) =>
  String(value ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();

export const includesText = (value, query) => {
  const normalizedQuery = normalizeText(query);
  if (!normalizedQuery) return true;
  return normalizeText(value).includes(normalizedQuery);
};

export const matchesAnyField = (item, query, selectors) => {
  const normalizedQuery = normalizeText(query);
  if (!normalizedQuery) return true;
  return selectors.some((selector) => includesText(selector(item), normalizedQuery));
};

export const toNumber = (value, fallback = 0) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
};

export const compareText = (left, right) => normalizeText(left).localeCompare(normalizeText(right));

