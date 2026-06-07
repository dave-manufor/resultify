/**
 * Registers Resultify Jest matchers on import.
 *
 * @example
 * ```ts
 * // jest.setup.ts
 * import "@davemanufor/resultify/jest";
 * ```
 */
/// <reference types="jest" />

import { resultifyMatchers } from "./src/jest/matchers";

/**
 * Registers Resultify custom matchers with Jest.
 *
 * @example
 * ```ts
 * import { setupResultifyMatchers } from "@davemanufor/resultify/jest";
 * setupResultifyMatchers();
 * ```
 */
export function setupResultifyMatchers(): void {
  expect.extend(resultifyMatchers);
}

setupResultifyMatchers();

export { resultifyMatchers };

declare global {
  namespace jest {
    interface Matchers<R> {
      toBeOk(): R;
      toBeErr(): R;
      toBeOkWith<T>(value: T): R;
      toBeErrWith<E>(error: E): R;
    }
  }
}
