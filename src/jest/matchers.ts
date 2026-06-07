import type { Result } from "../Result";

function isResult(value: unknown): value is Result<unknown, unknown> {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as Result<unknown, unknown>;
  return typeof candidate.isOk === "function" && typeof candidate.isError === "function";
}

function formatResult(value: Result<unknown, unknown>): string {
  if (value.isOk()) {
    return `Ok(${String(value.value)})`;
  }
  return `Err(${String(value.error)})`;
}

/**
 * Jest custom matchers for Result values.
 *
 * @example
 * ```ts
 * import "@davemanufor/resultify/jest";
 *
 * expect(Result.ok(42)).toBeOk();
 * expect(Result.ok(42)).toBeOkWith(42);
 * expect(Result.err("e")).toBeErrWith("e");
 * ```
 */
export const resultifyMatchers = {
  /**
   * Asserts that the received value is an Ok Result.
   *
   * @example
   * ```ts
   * expect(Result.ok(1)).toBeOk();
   * ```
   */
  toBeOk(received: unknown) {
    if (!isResult(received)) {
      return {
        pass: false,
        message: () => `expected a Result, received ${typeof received}`,
      };
    }

    const pass = received.isOk();
    return {
      pass,
      message: () =>
        pass
          ? `expected Result not to be Ok, but received ${formatResult(received)}`
          : `expected Result to be Ok, but received ${formatResult(received)}`,
    };
  },

  /**
   * Asserts that the received value is an Err Result.
   *
   * @example
   * ```ts
   * expect(Result.err("e")).toBeErr();
   * ```
   */
  toBeErr(received: unknown) {
    if (!isResult(received)) {
      return {
        pass: false,
        message: () => `expected a Result, received ${typeof received}`,
      };
    }

    const pass = received.isError();
    return {
      pass,
      message: () =>
        pass
          ? `expected Result not to be Err, but received ${formatResult(received)}`
          : `expected Result to be Err, but received ${formatResult(received)}`,
    };
  },

  /**
   * Asserts that the received value is an Ok Result with a specific value.
   *
   * @example
   * ```ts
   * expect(Result.ok(42)).toBeOkWith(42);
   * ```
   */
  toBeOkWith(received: unknown, expected: unknown) {
    if (!isResult(received)) {
      return {
        pass: false,
        message: () => `expected a Result, received ${typeof received}`,
      };
    }

    const pass = received.isOk() && received.value === expected;
    return {
      pass,
      message: () =>
        pass
          ? `expected Result not to be Ok(${String(expected)})`
          : received.isOk()
            ? `expected Ok(${String(expected)}), received Ok(${String(received.value)})`
            : `expected Ok(${String(expected)}), received ${formatResult(received)}`,
    };
  },

  /**
   * Asserts that the received value is an Err Result with a specific error.
   *
   * @example
   * ```ts
   * expect(Result.err("not-found")).toBeErrWith("not-found");
   * ```
   */
  toBeErrWith(received: unknown, expected: unknown) {
    if (!isResult(received)) {
      return {
        pass: false,
        message: () => `expected a Result, received ${typeof received}`,
      };
    }

    const pass = received.isError() && received.error === expected;
    return {
      pass,
      message: () =>
        pass
          ? `expected Result not to be Err(${String(expected)})`
          : received.isError()
            ? `expected Err(${String(expected)}), received Err(${String(received.error)})`
            : `expected Err(${String(expected)}), received ${formatResult(received)}`,
    };
  },
};
