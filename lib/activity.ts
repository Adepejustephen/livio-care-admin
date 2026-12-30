const PAST: Record<string, string> = {
  accept: "accepted",
  activate: "activated",
  add: "added",
  archive: "archived",
  assign: "assigned",
  cancel: "cancelled",
  change: "changed",
  create: "created",
  deactivate: "deactivated",
  delete: "deleted",
  edit: "updated",
  export: "exported",
  extend: "extended",
  finalize: "finalized",
  invite: "invited",
  publish: "published",
  refund: "refunded",
  register: "registered",
  remove: "removed",
  reply: "replied to",
  resend: "resent",
  reset: "reset",
  resolve: "resolved",
  resume: "resumed",
  send: "sent",
  suspend: "suspended",
  update: "updated",
  verify: "verified",
  void: "voided",
};
const METHODS: Record<string, string> = {
  post: "created",
  put: "updated",
  patch: "updated",
  delete: "deleted",
};
const NAMES: Record<string, string> = {
  agency: "organization",
  agencies: "organizations",
  priviledge: "privilege",
  priviledges: "privileges",
};
// Parts of a view's name that say nothing about what happened
const NOISE = ["api", "view", "viewset", "detail", "details", "list", "platform"];

/** Turns codes such as "SuspendAgencyAPIView.patch" or "agency_created" into words. */
export const formatAction = (action: string): string => {
  const text = action.trim();
  if (!text) return "";
  // Already a sentence
  if (/\s/.test(text)) return text.charAt(0).toUpperCase() + text.slice(1);

  const [, code, method = ""] = text.match(/^(.*?)(?:\.(get|post|put|patch|delete))?$/i) ?? [];
  const words = (code ?? text)
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .replace(/([a-z\d])([A-Z])/g, "$1 $2")
    .split(/[\s_.\-:/]+/)
    .map((word) => word.toLowerCase())
    .filter((word) => word && !NOISE.includes(word))
    .map((word) => NAMES[word] ?? word);

  // The verb comes first ("suspend agency") or last ("agency create")
  let verb = "";
  if (PAST[words[0]]) verb = PAST[words.shift()!];
  else if (words.length > 1 && PAST[words[words.length - 1]]) verb = PAST[words.pop()!];
  else if (METHODS[method.toLowerCase()]) verb = METHODS[method.toLowerCase()];

  // "Replied to support ticket" is the one that reads the other way round
  const parts = verb === "replied to" ? [verb, ...words] : [...words, verb];
  const result = parts.filter(Boolean).join(" ");
  return result.charAt(0).toUpperCase() + result.slice(1);
};
