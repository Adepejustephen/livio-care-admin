type ErrorBody = Record<string, unknown>;

const firstMessage = (value: unknown): string | undefined => {
  if (typeof value === "string") return value || undefined;
  if (Array.isArray(value)) return firstMessage(value[0]);
  if (value && typeof value === "object") {
    return firstMessage(Object.values(value)[0]);
  }
  return undefined;
};

const getBody = (error: unknown): ErrorBody | undefined => {
  const body = (error as { response?: { data?: unknown } })?.response?.data;
  return body && typeof body === "object" && !Array.isArray(body)
    ? (body as ErrorBody)
    : undefined;
};

/**
 * Field-level errors. The API sends either `{ errors: { field: [..] } }` or
 * bare `{ field: [..] }`.
 */
export const getFieldErrors = (error: unknown): Record<string, string> => {
  const body = getBody(error);
  if (!body) return {};
  const source =
    body.errors && typeof body.errors === "object"
      ? (body.errors as ErrorBody)
      : body;

  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(source)) {
    if (["status", "message", "detail", "data", "errors"].includes(key)) continue;
    const message = firstMessage(value);
    if (message) result[key] = message;
  }
  return result;
};

/** The most specific human-readable message available in an API error. */
export const getApiErrorMessage = (error: unknown, fallback: string): string => {
  const fieldError = Object.values(getFieldErrors(error))[0];
  if (fieldError) return fieldError;

  const body = getBody(error);
  const message = firstMessage(body?.detail) ?? firstMessage(body?.message);
  if (!message) return fallback;

  // Some endpoints stringify the DRF error: "[ErrorDetail(string='…', code='…')]"
  return message.match(/ErrorDetail\(string=(['"])(.*?)\1, code=/)?.[2] ?? message;
};
