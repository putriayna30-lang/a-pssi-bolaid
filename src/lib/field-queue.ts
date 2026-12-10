export type FieldAction = {
  id: string;
  sessionId: string;
  personId: string;
  kind: "checkin" | "leave";
  label: string;
  createdAt: string;
  status: "pending" | "synced";
};
export const FIELD_QUEUE_KEY = "boladid-field-queue-v1";
export function readFieldQueue(raw: string | null): FieldAction[] {
  try {
    const parsed: unknown = JSON.parse(raw ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is FieldAction => item !== null && typeof item === "object"
      && typeof item.id === "string" && typeof item.sessionId === "string" && typeof item.personId === "string"
      && typeof item.label === "string" && typeof item.createdAt === "string"
      && (item.kind === "checkin" || item.kind === "leave") && (item.status === "pending" || item.status === "synced"));
  } catch { return []; }
}
export function addFieldAction(queue: FieldAction[], action: FieldAction): FieldAction[] {
  return [...queue.filter((item) => !(item.personId === action.personId && item.sessionId === action.sessionId && item.kind === action.kind)), action];
}
export function acknowledgeFieldActions(queue: FieldAction[], ids: string[], online: boolean): FieldAction[] {
  if (!online) return queue;
  return queue.map((item) => ids.includes(item.id) ? { ...item, status: "synced" } : item);
}
