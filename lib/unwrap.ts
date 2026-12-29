/**
 * Settings and profile endpoints wrap their payload as `{ status, message, data }`,
 * while others return it bare. Accepts both.
 */
export const unwrap = <T>(body: T | { status: boolean; data: T } | undefined): T | undefined => {
  if (body && typeof body === "object" && "status" in body && "data" in body) {
    const envelope = body as { status: unknown; data: T };
    if (typeof envelope.status === "boolean") return envelope.data;
  }
  return body as T | undefined;
};
