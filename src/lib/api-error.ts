export interface ApiErrorPayload {
  message?: string;
  errors?: {
    formErrors?: string[];
    fieldErrors?: Record<string, string[] | undefined>;
  };
}

export function formatApiErrorMessage(
  payload: ApiErrorPayload | null | undefined,
  fallback: string
): string {
  const baseMessage = payload?.message?.trim() || fallback;
  const fieldErrors = payload?.errors?.fieldErrors;
  const formErrors = payload?.errors?.formErrors ?? [];

  const details: string[] = [];
  for (const msg of formErrors) {
    if (msg) details.push(msg);
  }
  if (fieldErrors) {
    for (const [field, messages] of Object.entries(fieldErrors)) {
      if (Array.isArray(messages) && messages.length > 0) {
        details.push(`${field}: ${messages[0]}`);
      }
    }
  }

  if (details.length === 0) return baseMessage;
  return `${baseMessage} (${details.join("; ")})`;
}
