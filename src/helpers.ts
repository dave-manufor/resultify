export function formatError(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  try {
    return String(error);
  } catch {
    return "Stringification failed for error object";
  }
}

export function toError<E>(thrown: unknown, mapError?: (e: unknown) => E): E {
  if (mapError) {
    try {
      return mapError(thrown);
    } catch (e) {
      return e as E;
    }
  }
  return thrown as E;
}

export function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) {
    return true;
  }
  if (typeof a !== typeof b || a === null || b === null) {
    return false;
  }
  if (typeof a !== "object") {
    return false;
  }
  if (Array.isArray(a) !== Array.isArray(b)) {
    return false;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) {
      return false;
    }
    return a.every((value, index) => deepEqual(value, b[index]));
  }
  const aRecord = a as Record<string, unknown>;
  const bRecord = b as Record<string, unknown>;
  const keys = Object.keys(aRecord);
  if (keys.length !== Object.keys(bRecord).length) {
    return false;
  }
  return keys.every((key) => deepEqual(aRecord[key], bRecord[key]));
}
