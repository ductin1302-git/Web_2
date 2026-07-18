export const parseComplaintPayload = (message = "") => {
  try {
    const parsed = JSON.parse(message);
    return {
      reason: parsed.reason || "Khieu nai don hang",
      description: parsed.description || "",
      order: parsed.order || null,
      items: Array.isArray(parsed.items) ? parsed.items : [],
      attachments: Array.isArray(parsed.attachments) ? parsed.attachments : [],
      raw: message,
    };
  } catch {
    const [reason, ...rest] = String(message || "").split(":");
    return {
      reason: reason?.trim() || "Khieu nai don hang",
      description: rest.join(":").trim(),
      order: null,
      items: [],
      attachments: [],
      raw: message,
    };
  }
};
