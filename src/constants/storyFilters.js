export const STORY_FILTERS = [
  { id: "all", label: "Tất cả truyện" },
  { id: "key", label: "✦ Key Story" },
  { id: "main", label: "Main Story" },
  { id: "event", label: "Event Story" },
  { id: "mixed", label: "Mixed Event" },
  { id: "unread", label: "Chưa đọc xong" },
];

export function getStoryBadge(ev, unitColor) {
  const type = (ev?.type || "").toLowerCase();
  if (type === "main") {
    return { text: "Main Story", bg: unitColor || "#00ccbb", icon: "★" };
  }
  if (ev?.keyStory || type === "key") {
    return { text: "Key Story", bg: unitColor || "#884499", icon: "✦" };
  }
  if (ev?.unit === "mixed" || type === "mixed") {
    return { text: "Mixed Event", bg: "#f59e0b", icon: "❖" };
  }
  if (type === "compilation") {
    return { text: "Tổng hợp", bg: "#ec4899", icon: "◈" };
  }
  return { text: "Event Story", bg: "#475569", icon: "♪" };
}