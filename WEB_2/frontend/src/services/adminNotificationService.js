const PREFIX = "sportzone_admin_seen";

const keyFor = (section) => `${PREFIX}_${section}`;

export const getLastSeenId = (section) => Number(localStorage.getItem(keyFor(section)) || 0);

export const markSectionSeen = (section, items = [], notify = true) => {
  const maxId = Math.max(0, ...items.map((item) => Number(item.id || 0)));
  localStorage.setItem(keyFor(section), String(maxId));
  if (notify) window.dispatchEvent(new Event("admin-notifications-updated"));
  return maxId;
};

export const countNewItems = (section, items = []) => {
  const lastSeenId = getLastSeenId(section);
  return items.filter((item) => Number(item.id || 0) > lastSeenId).length;
};

export const badgeText = (count) => {
  if (!count) return "";
  if (count === 1) return "NEW";
  return count > 99 ? "99+" : String(count);
};
