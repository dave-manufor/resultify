import { deepEqual, formatError, toError } from "./helpers";

// --- 1. The Abstract Class ---

/**
 * Base abstract class for Result types.
 * Represents a value that can be either a success (Ok) or a failure (Err).
 */
abstract class BaseResult<T, E> {
  protected constructor(protected readonly _isOk: boolean) {}

  /**
   * Checks if the result is an Ok value.
   *
   * @returns True if the result is Ok, false otherwise.
   *
   * @example
   * ```ts
   * Result.ok(1).isOk(); // true
   * Result.err("e").isOk(); // false
   * ```
   */
  isOk(): this is Ok<T, E> {
    return this._isOk;
  }

  /**
   * Checks if the result is an Err value.
   *
   * @returns True if the result is Err, false otherwise.
   *
   * @example
   * ```ts
   * Result.err("e").isError(); // true
   * Result.ok(1).isError(); // false
   * ```
   */
  isErr(): this is Err<T, E> {
    return !this._isOk;
  }

  /**
   * Alias for {@link isErr}.
   *
   * @returns True if the result is Err, false otherwise.
   *
   * @example
   * ```ts
   * Result.err("e").isError(); // true
   * Result.ok(1).isError(); // false
   * ```
   */
  isError(): this is Err<T, E> {
    return this.isErr();
  }

  /**
   * Unwraps the value, throwing an error if the result is an Err.
   *
   * @returns The wrapped value.
   * @throws An `Error` with the original error as `cause` when the result is an Err.
   *
   * @example
   * ```ts
   * Result.ok(42).unwrap(); // 42
   * Result.err("fail").unwrap(); // throws Error("Called unwrap on an Err value: fail", { cause: "fail" })
   * ```
   */
  abstract unwrap(): T;

  /**
   * Unwraps the error, throwing an error if the result is an Ok.
   *
   * @returns The wrapped error.
   * @throws An `Error` when called on an Ok value.
   *
   * @example
   * ```ts
   * Result.err("fail").unwrapError(); // "fail"
   * Result.ok(42).unwrapError(); // throws Error("Called unwrapError on an Ok value")
   * ```
   */
  abstract unwrapError(): E;

  /**
   * Throws the error if the result is an Err, otherwise does nothing.
   *
   * @throws The wrapped error when the result is an Err.
   *
   * @example
   * ```ts
   * Result.ok(42).throwError(); // no-op
   * Result.err("fail").throwError(); // throws "fail"
   * ```
   */
  abstract throwError(): void;

  /**
   * Returns the value on Ok, or `undefined` on Err without throwing.
   *
   * @returns The wrapped value, or `undefined` when the result is an Err.
   *
   * @example
   * ```ts
   * Result.ok(42).safeUnwrap(); // 42
   * Result.err("e").safeUnwrap(); // undefined
   * ```
   */
  abstract safeUnwrap(): T | undefined;

  /**
   * Maps a Result&lt;T, E&gt; to Result&lt;U, E&gt; by applying a function to a contained Ok value.
   *
   * @param fn The function to apply to the value.
   * @returns The mapped result, or the original Err unchanged.
   *
   * @example
   * ```ts
   * Result.ok(2).map((x) => x * 2); // Ok(4)
   * Result.err("e").map((x) => x * 2); // Err("e")
   * ```
   */
  abstract map<U>(fn: (value: T) => U): Result<U, E>;

  /**
   * Chains a function that returns a Result, flattening nested Results.
   *
   * @param fn The function to apply to the value.
   * @returns The flattened result, or the original Err unchanged.
   *
   * @example
   * ```ts
   * Result.ok("42")
   *   .flatMap((s) => Result.try(() => parseInt(s, 10))); // Ok(42)
   * ```
   */
  abstract flatMap<U>(fn: (value: T) => Result<U, E>): Result<U, E>;

  /**
   * Alias for {@link flatMap}.
   *
   * @param fn The function to apply to the value.
   * @returns The flattened result.
   *
   * @example
   * ```ts
   * Result.ok(1).andThen((n) => Result.ok(n + 1)); // Ok(2)
   * ```
   */
  abstract andThen<U>(fn: (value: T) => Result<U, E>): Result<U, E>;

  /**
   * Maps the error type without affecting an Ok value.
   *
   * @param fn The function to apply to the error.
   * @returns The result with the transformed error type.
   *
   * @example
   * ```ts
   * Result.err("not-found").mapErr((e) => ({ code: e })); // Err({ code: "not-found" })
   * Result.ok(42).mapErr((e) => e); // Ok(42)
   * ```
   */
  abstract mapErr<F>(fn: (error: E) => F): Result<T, F>;

  /**
   * Provides a fallback Result when the current result is an Err.
   *
   * @param fn The function that produces a fallback Result from the error.
   * @returns The original Ok or the fallback Result.
   *
   * @example
   * ```ts
   * Result.err("e").orElse(() => Result.ok(0)); // Ok(0)
   * Result.ok(42).orElse(() => Result.ok(0)); // Ok(42)
   * ```
   */
  abstract orElse<F>(fn: (error: E) => Result<T, F>): Result<T, F>;

  /**
   * Provides a fallback Result when the current result is an Err.
   *
   * @param other The fallback Result to use on error.
   * @returns The original Ok or the fallback Result.
   *
   * @example
   * ```ts
   * Result.err("e").or(Result.ok(0)); // Ok(0)
   * ```
   */
  abstract or<F>(other: Result<T, F>): Result<T, F>;

  /**
   * Returns the contained Ok value, or a default when the result is an Err.
   *
   * @param defaultValue The value to return on error.
   * @returns The wrapped value or the default.
   *
   * @example
   * ```ts
   * Result.ok(42).unwrapOr(0); // 42
   * Result.err("e").unwrapOr(0); // 0
   * ```
   */
  abstract unwrapOr(defaultValue: T): T;

  /**
   * Returns the contained Ok value, or computes a default from the error.
   *
   * @param fn The function that produces a default from the error.
   * @returns The wrapped value or the computed default.
   *
   * @example
   * ```ts
   * Result.err("e").unwrapOrElse((e) => e.length); // 1
   * ```
   */
  abstract unwrapOrElse(fn: (error: E) => T): T;

  /**
   * Pattern-matches on the Result, handling both Ok and Err cases exhaustively.
   *
   * @param pattern Object with `ok` and `err` handlers receiving the full variant.
   * @returns The value produced by the matching handler.
   *
   * @example
   * ```ts
   * Result.ok({ name: "Ada" }).match({
   *   ok: (r) => `Hello ${r.value.name}`,
   *   err: (r) => `Failed: ${r.error}`,
   * }); // "Hello Ada"
   * ```
   */
  abstract match<U>(pattern: { ok: (result: Ok<T, E>) => U; err: (result: Err<T, E>) => U }): U;

  /**
   * Returns `other` when this result is Ok; otherwise returns this Err unchanged.
   *
   * @param other The Result to return when this result is Ok.
   * @returns `other` on Ok, or this Err on error.
   *
   * @example
   * ```ts
   * Result.ok(1).and(Result.ok(2)); // Ok(2)
   * Result.err("e").and(Result.ok(2)); // Err("e")
   * ```
   */
  abstract and<U, F>(other: Result<U, F>): Result<U, F> | Result<T, E>;

  /**
   * Flattens a nested Result.
   *
   * @returns The inner Result when Ok, or this Err unchanged.
   *
   * @example
   * ```ts
   * Result.ok(Result.ok(42)).flatten(); // Ok(42)
   * ```
   */
  abstract flatten<U>(): Result<U, E>;

  /**
   * Asynchronously maps the Ok value.
   *
   * @param fn The async function to apply to the value.
   * @returns A Promise resolving to the mapped result.
   *
   * @example
   * ```ts
   * await Result.ok(2).mapAsync(async (x) => x * 2); // Ok(4)
   * ```
   */
  abstract mapAsync<U>(fn: (value: T) => Promise<U>): Promise<Result<U, E>>;

  /**
   * Asynchronously flat-maps the Ok value.
   *
   * @param fn The async function that returns a Result.
   * @returns A Promise resolving to the flattened result.
   *
   * @example
   * ```ts
   * await Result.ok(2).flatMapAsync(async (x) => Result.ok(x + 1)); // Ok(3)
   * ```
   */
  abstract flatMapAsync<U>(fn: (value: T) => Promise<Result<U, E>>): Promise<Result<U, E>>;

  /**
   * Returns a JSON-serializable representation of the Result.
   *
   * @returns `{ ok: true, value }` or `{ ok: false, error }`.
   *
   * @example
   * ```ts
   * Result.ok(42).toJSON(); // { ok: true, value: 42 }
   * Result.err("e").toJSON(); // { ok: false, error: "e" }
   * ```
   */
  abstract toJSON(): { ok: true; value: T } | { ok: false; error: E };

  /**
   * Returns a human-readable string representation.
   *
   * @returns A string such as `Ok(42)` or `Err(message)`.
   *
   * @example
   * ```ts
   * Result.ok(42).toString(); // "Ok(42)"
   * Result.err("fail").toString(); // "Err(fail)"
   * ```
   */
  abstract toString(): string;

  /**
   * Converts the Result into a Promise that resolves on Ok or rejects on Err.
   *
   * @returns A Promise representing the result.
   *
   * @example
   * ```ts
   * await Result.ok(42).toPromise(); // 42
   * await Result.err("e").toPromise(); // rejects with "e"
   * ```
   */
  abstract toPromise(): Promise<T>;

  /**
   * Converts the Result to `T | null`, discarding error information.
   *
   * @returns The Ok value, or `null` on error.
   *
   * @example
   * ```ts
   * Result.ok(42).toNullable(); // 42
   * Result.err("e").toNullable(); // null
   * ```
   */
  abstract toNullable(): T | null;

  /**
   * Alias for {@link toNullable}.
   *
   * @returns The Ok value, or `null` on error.
   *
   * @example
   * ```ts
   * Result.ok(42).toOption(); // 42
   * ```
   */
  abstract toOption(): T | null;

  /**
   * Executes a side effect when the result is Ok, returning the original result.
   *
   * @param fn The side-effect function to execute.
   * @returns The original result unchanged.
   *
   * @example
   * ```ts
   * Result.ok(42).tap((n) => console.log(n)); // logs 42, returns Ok(42)
   * ```
   */
  abstract tap(fn: (value: T) => void): Result<T, E>;

  /**
   * Executes a side effect when the result is Err, returning the original result.
   *
   * @param fn The side-effect function to execute.
   * @returns The original result unchanged.
   *
   * @example
   * ```ts
   * Result.err("e").tapErr((e) => console.error(e)); // logs "e", returns Err("e")
   * ```
   */
  abstract tapErr(fn: (error: E) => void): Result<T, E>;

  /**
   * Checks whether this Ok result contains the given value using strict equality.
   *
   * @param value The value to check for.
   * @returns True when Ok and the value matches.
   *
   * @example
   * ```ts
   * Result.ok(42).contains(42); // true
   * Result.err("e").contains(42); // false
   * ```
   */
  abstract contains(value: T): boolean;

  /**
   * Checks whether this Err result contains the given error using strict equality.
   *
   * @param error The error to check for.
   * @returns True when Err and the error matches.
   *
   * @example
   * ```ts
   * Result.err("e").containsErr("e"); // true
   * Result.ok(42).containsErr("e"); // false
   * ```
   */
  abstract containsErr(error: E): boolean;

  /**
   * Checks structural equality with another Result.
   *
   * @param other The Result to compare with.
   * @returns True when both Results are the same variant with equal payloads.
   *
   * @example
   * ```ts
   * Result.ok(42).equals(Result.ok(42)); // true
   * Result.ok(42).equals(Result.err("e")); // false
   * ```
   */
  abstract equals(other: Result<T, E>): boolean;

  /**
   * Checks deep structural equality with another Result.
   *
   * @param other The Result to compare with.
   * @returns True when both Results are the same variant with deeply equal payloads.
   *
   * @example
   * ```ts
   * Result.ok({ id: 1 }).deepEquals(Result.ok({ id: 1 })); // true
   * Result.ok({ id: 1 }).equals(Result.ok({ id: 1 })); // false
   * ```
   */
  abstract deepEquals(other: Result<T, E>): boolean;

  /**
   * Implements the iterable protocol for destructuring as `[value, error]`.
   *
   * @example
   * ```ts
   * const [value, error] = Result.ok(42); // [42, undefined]
   * const [v2, e2] = Result.err("e"); // [undefined, "e"]
   * ```
   */
  abstract [Symbol.iterator](): Generator<T | E | undefined, void, unknown>;
}

// --- 2. The Concrete Classes ---

/**
 * Represents a successful operation, containing a value.
 *
 * @typeParam T The success value type.
 * @typeParam E The error type carried when this Ok is later transformed.
 *
 * @example
 * ```ts
 * const ok = Result.ok(42);
 * ok.value; // 42
 * ```
 */
export class Ok<T, E> extends BaseResult<T, E> {
  /** The wrapped success value. */
  public readonly value: T;

  /**
   * Creates a new Ok result.
   *
   * @param value The value to wrap.
   *
   * @example
   * ```ts
   * const ok = new Ok(42);
   * ok.value; // 42
   * ```
   */
  constructor(value: T) {
    super(true);
    this.value = value;
  }

  /** @inheritdoc */
  unwrap(): T {
    return this.value;
  }

  /** @inheritdoc */
  unwrapError(): E {
    throw new Error("Called unwrapError on an Ok value");
  }

  /** @inheritdoc */
  throwError(): void {
    // Do nothing
  }

  /** @inheritdoc */
  safeUnwrap(): T {
    return this.value;
  }

  /** @inheritdoc */
  map<U>(fn: (value: T) => U): Result<U, E> {
    try {
      return new Ok(fn(this.value));
    } catch (thrown) {
      return new Err(thrown as E);
    }
  }

  /** @inheritdoc */
  flatMap<U>(fn: (value: T) => Result<U, E>): Result<U, E> {
    try {
      return fn(this.value);
    } catch (thrown) {
      return new Err(thrown as E);
    }
  }

  /** @inheritdoc */
  andThen<U>(fn: (value: T) => Result<U, E>): Result<U, E> {
    return this.flatMap(fn);
  }

  /** @inheritdoc */
  mapErr<F>(_fn: (error: E) => F): Result<T, F> {
    return this as unknown as Ok<T, F>;
  }

  /** @inheritdoc */
  orElse<F>(_fn: (error: E) => Result<T, F>): Result<T, F> {
    return this as unknown as Ok<T, F>;
  }

  /** @inheritdoc */
  or<F>(_other: Result<T, F>): Result<T, F> {
    return this as unknown as Ok<T, F>;
  }

  /** @inheritdoc */
  unwrapOr(_defaultValue: T): T {
    return this.value;
  }

  /** @inheritdoc */
  unwrapOrElse(_fn: (error: E) => T): T {
    return this.value;
  }

  /** @inheritdoc */
  match<U>(pattern: { ok: (result: Ok<T, E>) => U; err: (result: Err<T, E>) => U }): U {
    return pattern.ok(this);
  }

  /** @inheritdoc */
  and<U, F>(other: Result<U, F>): Result<U, F> {
    return other;
  }

  /** @inheritdoc */
  flatten<U>(): Result<U, E> {
    return (this as Ok<Result<U, E>, E>).value;
  }

  /** @inheritdoc */
  async mapAsync<U>(fn: (value: T) => Promise<U>): Promise<Result<U, E>> {
    try {
      return new Ok(await fn(this.value));
    } catch (thrown) {
      return new Err(thrown as E);
    }
  }

  /** @inheritdoc */
  async flatMapAsync<U>(fn: (value: T) => Promise<Result<U, E>>): Promise<Result<U, E>> {
    try {
      return await fn(this.value);
    } catch (thrown) {
      return new Err(thrown as E);
    }
  }

  /** @inheritdoc */
  toJSON(): { ok: true; value: T } {
    return { ok: true, value: this.value };
  }

  /** @inheritdoc */
  toString(): string {
    return `Ok(${String(this.value)})`;
  }

  /** @inheritdoc */
  toPromise(): Promise<T> {
    return Promise.resolve(this.value);
  }

  /** @inheritdoc */
  toNullable(): T {
    return this.value;
  }

  /** @inheritdoc */
  toOption(): T {
    return this.value;
  }

  /** @inheritdoc */
  tap(fn: (value: T) => void): Result<T, E> {
    fn(this.value);
    return this;
  }

  /** @inheritdoc */
  tapErr(_fn: (error: E) => void): Result<T, E> {
    return this;
  }

  /** @inheritdoc */
  contains(value: T): boolean {
    return this.value === value;
  }

  /** @inheritdoc */
  containsErr(_error: E): boolean {
    return false;
  }

  /** @inheritdoc */
  equals(other: Result<T, E>): boolean {
    return other.isOk() && this.value === other.value;
  }

  /** @inheritdoc */
  deepEquals(other: Result<T, E>): boolean {
    return other.isOk() && deepEqual(this.value, other.value);
  }

  /** @inheritdoc */
  *[Symbol.iterator](): Generator<T | undefined, void, unknown> {
    yield this.value;
    yield undefined;
  }
}

/**
 * Represents a failed operation, containing an error.
 *
 * @typeParam T The value type that would have been present on success.
 * @typeParam E The wrapped error type.
 *
 * @example
 * ```ts
 * const err = Result.err({ code: "NOT_FOUND" });
 * err.error; // { code: "NOT_FOUND" }
 * ```
 */
export class Err<T, E> extends BaseResult<T, E> {
  /** The wrapped error value. */
  public readonly error: E;

  /**
   * Creates a new Err result.
   *
   * @param error The error to wrap.
   *
   * @example
   * ```ts
   * const err = new Err("not-found");
   * err.error; // "not-found"
   * ```
   */
  constructor(error: E) {
    super(false);
    this.error = error;
  }

  /** @inheritdoc */
  unwrap(): T {
    throw new Error(`Called unwrap on an Err value: ${formatError(this.error)}`, {
      cause: this.error,
    });
  }

  /** @inheritdoc */
  unwrapError(): E {
    return this.error;
  }

  /** @inheritdoc */
  throwError(): void {
    throw this.error;
  }

  /** @inheritdoc */
  safeUnwrap(): undefined {
    return undefined;
  }

  /** @inheritdoc */
  map<U>(_fn: (value: T) => U): Result<U, E> {
    return this as unknown as Err<U, E>;
  }

  /** @inheritdoc */
  flatMap<U>(_fn: (value: T) => Result<U, E>): Result<U, E> {
    return this as unknown as Err<U, E>;
  }

  /** @inheritdoc */
  andThen<U>(_fn: (value: T) => Result<U, E>): Result<U, E> {
    return this as unknown as Err<U, E>;
  }

  /** @inheritdoc */
  mapErr<F>(fn: (error: E) => F): Result<T, F> {
    return new Err(fn(this.error));
  }

  /** @inheritdoc */
  orElse<F>(fn: (error: E) => Result<T, F>): Result<T, F> {
    return fn(this.error);
  }

  /** @inheritdoc */
  or<F>(other: Result<T, F>): Result<T, F> {
    return other;
  }

  /** @inheritdoc */
  unwrapOr(defaultValue: T): T {
    return defaultValue;
  }

  /** @inheritdoc */
  unwrapOrElse(fn: (error: E) => T): T {
    return fn(this.error);
  }

  /** @inheritdoc */
  match<U>(pattern: { ok: (result: Ok<T, E>) => U; err: (result: Err<T, E>) => U }): U {
    return pattern.err(this);
  }

  /** @inheritdoc */
  and<U, F>(_other: Result<U, F>): Result<T, E> {
    return this;
  }

  /** @inheritdoc */
  flatten<U>(): Result<U, E> {
    return this as unknown as Err<U, E>;
  }

  /** @inheritdoc */
  async mapAsync<U>(_fn: (value: T) => Promise<U>): Promise<Result<U, E>> {
    return this as unknown as Err<U, E>;
  }

  /** @inheritdoc */
  async flatMapAsync<U>(_fn: (value: T) => Promise<Result<U, E>>): Promise<Result<U, E>> {
    return this as unknown as Err<U, E>;
  }

  /** @inheritdoc */
  toJSON(): { ok: false; error: E } {
    return { ok: false, error: this.error };
  }

  /** @inheritdoc */
  toString(): string {
    return `Err(${formatError(this.error)})`;
  }

  /** @inheritdoc */
  toPromise(): Promise<T> {
    return Promise.reject(this.error);
  }

  /** @inheritdoc */
  toNullable(): null {
    return null;
  }

  /** @inheritdoc */
  toOption(): null {
    return null;
  }

  /** @inheritdoc */
  tap(_fn: (value: T) => void): Result<T, E> {
    return this;
  }

  /** @inheritdoc */
  tapErr(fn: (error: E) => void): Result<T, E> {
    fn(this.error);
    return this;
  }

  /** @inheritdoc */
  contains(_value: T): boolean {
    return false;
  }

  /** @inheritdoc */
  containsErr(error: E): boolean {
    return this.error === error;
  }

  /** @inheritdoc */
  equals(other: Result<T, E>): boolean {
    return other.isError() && this.error === other.error;
  }

  /** @inheritdoc */
  deepEquals(other: Result<T, E>): boolean {
    return other.isError() && deepEqual(this.error, other.error);
  }

  /** @inheritdoc */
  *[Symbol.iterator](): Generator<E | undefined, void, unknown> {
    yield undefined;
    yield this.error;
  }
}

// --- 3. The Public Type Alias ---

/**
 * Type alias for a Result that can be either Ok or Err.
 *
 * @typeParam T The success value type.
 * @typeParam E The error type — any type, not limited to `Error`.
 *
 * @example
 * ```ts
 * type AppError = { code: string };
 * const result: Result<User, AppError> = loadUser("42");
 * ```
 */
export type Result<T, E> = Ok<T, E> | Err<T, E>;

/**
 * Outcome of a settled Result, mirroring `Promise.allSettled`.
 */
export type SettledResult<T, E> =
  | { status: "fulfilled"; value: T }
  | { status: "rejected"; reason: E };

// --- 4. The Factory Object ---

/**
 * Factory object for creating and combining Result values.
 */
export const Result = {
  /**
   * Creates an Ok result wrapping the given value.
   *
   * @param value The value to wrap.
   * @returns The Ok result.
   *
   * @example
   * ```ts
   * Result.ok(42); // Ok(42)
   * ```
   */
  ok: <T, E = never>(value: T): Ok<T, E> => {
    return new Ok(value);
  },

  /**
   * Creates an Err result wrapping the given error.
   *
   * @param error The error to wrap.
   * @returns The Err result.
   *
   * @example
   * ```ts
   * Result.err("not-found"); // Err("not-found")
   * ```
   */
  err: <T = never, E = unknown>(error: E): Err<T, E> => {
    return new Err(error);
  },

  /**
   * Executes a synchronous function and wraps the outcome in a Result.
   *
   * @param fn The function to execute.
   * @returns An Ok with the return value, or an Err with the thrown value.
   *
   * @example
   * ```ts
   * Result.try(() => JSON.parse('{"a":1}')); // Ok({ a: 1 })
   * Result.try(() => { throw "bad"; }); // Err("bad")
   * ```
   */
  try: <T, E = unknown>(fn: () => T): Result<T, E> => {
    try {
      const result = fn();
      if (result instanceof Promise) {
        return new Err(
          new Error("Use Result.fromAsync for async functions. Synchronous Result.try cannot handle Promises.") as E,
        );
      }
      return new Ok(result);
    } catch (thrown) {
      return new Err(thrown as E);
    }
  },

  /**
   * Alias for {@link Result.try}.
   *
   * @example
   * ```ts
   * Result.fromThrowable(() => 42); // Ok(42)
   * ```
   */
  fromThrowable: <T, E = unknown>(fn: () => T): Result<T, E> => {
    return Result.try(fn);
  },

  /**
   * Converts a nullable value into a Result.
   *
   * @param value The value to convert.
   * @param error The error to use when the value is `null` or `undefined`.
   * @returns An Ok with the value, or an Err with the provided error.
   *
   * @example
   * ```ts
   * Result.fromNullable(users.get("42"), "not-found"); // Ok(user) or Err("not-found")
   * ```
   */
  fromNullable: <T, E>(value: T | null | undefined, error: E): Result<T, E> => {
    if (value === null || value === undefined) {
      return new Err(error);
    }
    return new Ok(value);
  },

  /**
   * Combines multiple Results, short-circuiting on the first Err.
   *
   * @param results The Results to combine.
   * @returns An Ok with all values, or the first Err encountered.
   *
   * @example
   * ```ts
   * Result.all([Result.ok(1), Result.ok(2)]); // Ok([1, 2])
   * Result.all([Result.ok(1), Result.err("e")]); // Err("e")
   * ```
   */
  all: <T extends readonly Result<unknown, unknown>[]>(
    results: T,
  ): Result<
    { -readonly [P in keyof T]: T[P] extends Result<infer V, unknown> ? V : never },
    T[number] extends Result<unknown, infer E> ? E : never
  > => {
    const values: unknown[] = [];
    for (const result of results) {
      if (result.isError()) {
        return result as never;
      }
      values.push(result.unwrap());
    }
    return new Ok(values) as never;
  },

  /**
   * Alias for {@link Result.all}.
   *
   * @example
   * ```ts
   * Result.combine([Result.ok("a"), Result.ok("b")]); // Ok(["a", "b"])
   * ```
   */
  combine: <T extends readonly Result<unknown, unknown>[]>(
    results: T,
  ): Result<
    { -readonly [P in keyof T]: T[P] extends Result<infer V, unknown> ? V : never },
    T[number] extends Result<unknown, infer E> ? E : never
  > => {
    return Result.all(results);
  },

  /**
   * Collects all Results without short-circuiting, like `Promise.allSettled`.
   *
   * @param results The Results to collect.
   * @returns An array of fulfilled or rejected outcomes.
   *
   * @example
   * ```ts
   * Result.allSettled([Result.ok(1), Result.err("e")]);
   * // [{ status: "fulfilled", value: 1 }, { status: "rejected", reason: "e" }]
   * ```
   */
  allSettled: <T, E>(results: readonly Result<T, E>[]): SettledResult<T, E>[] => {
    return results.map((result) =>
      result.isOk()
        ? { status: "fulfilled", value: result.value }
        : { status: "rejected", reason: result.error },
    );
  },

  /**
   * Reconstructs a Result from a JSON representation produced by {@link Ok.toJSON} or {@link Err.toJSON}.
   *
   * @param json The serialized Result shape.
   * @returns The reconstructed Result.
   *
   * @example
   * ```ts
   * Result.fromJSON(Result.ok(42).toJSON()); // Ok(42)
   * Result.fromJSON(Result.err("e").toJSON()); // Err("e")
   * ```
   */
  fromJSON: <T, E>(json: { ok: true; value: T } | { ok: false; error: E }): Result<T, E> => {
    if (json.ok) {
      return new Ok(json.value);
    }
    return new Err(json.error);
  },

  /**
   * Splits Results into separate Ok values and Err values.
   *
   * @param results The Results to partition.
   * @returns A tuple of `[okValues, errors]`.
   *
   * @example
   * ```ts
   * Result.partition([Result.ok(1), Result.err("e"), Result.ok(2)]); // [[1, 2], ["e"]]
   * ```
   */
  partition: <T, E>(results: readonly Result<T, E>[]): [T[], E[]] => {
    const oks: T[] = [];
    const errs: E[] = [];
    for (const result of results) {
      if (result.isOk()) {
        oks.push(result.value);
      } else {
        errs.push(result.error);
      }
    }
    return [oks, errs];
  },

  /**
   * Returns the first Ok found, or an Err containing all errors.
   *
   * @param results The Results to search.
   * @returns The first Ok, or an Err with every collected error.
   *
   * @example
   * ```ts
   * Result.any([Result.err("a"), Result.ok(1)]); // Ok(1)
   * Result.any([Result.err("a"), Result.err("b")]); // Err(["a", "b"])
   * ```
   */
  any: <T, E>(results: readonly Result<T, E>[]): Result<T, E[]> => {
    const errors: E[] = [];
    for (const result of results) {
      if (result.isOk()) {
        return new Ok(result.value);
      }
      errors.push(result.error);
    }
    return new Err(errors);
  },

  /**
   * Wraps a Promise in a Result.
   *
   * @param promise The Promise to await.
   * @param mapError Optional function to map caught values to the error type.
   * @returns A Promise resolving to an Ok or Err.
   *
   * @example
   * ```ts
   * await Result.fromPromise(fetch("/api/user")); // Ok(Response) or Err(...)
   * ```
   */
  fromPromise: async <T, E = unknown>(
    promise: Promise<T>,
    mapError?: (e: unknown) => E,
  ): Promise<Result<T, E>> => {
    try {
      return new Ok(await promise);
    } catch (thrown) {
      return new Err(toError(thrown, mapError));
    }
  },

  /**
   * Wraps an async function in a Result.
   *
   * @param asyncFn The async function to execute.
   * @param mapError Optional function to map caught values to the error type.
   * @returns A Promise resolving to an Ok or Err.
   *
   * @example
   * ```ts
   * await Result.fromAsync(async () => fetchUser("42"));
   * ```
   */
  fromAsync: async <T, E = unknown>(
    asyncFn: () => Promise<T>,
    mapError?: (e: unknown) => E,
  ): Promise<Result<T, E>> => {
    try {
      return new Ok(await asyncFn());
    } catch (thrown) {
      return new Err(toError(thrown, mapError));
    }
  },
};

// --- 5. Test Utilities ---

/**
 * Type guard to check if a Result is Ok.
 *
 * @param result The Result to check.
 * @returns True if the Result is Ok.
 *
 * @example
 * ```ts
 * const results = [Result.ok(1), Result.err("e")];
 * results.filter(isOk); // [Ok(1)]
 * ```
 */
export function isOk<T, E>(result: Result<T, E>): result is Ok<T, E> {
  return result.isOk();
}

/**
 * Type guard to check if a Result is Err.
 *
 * @param result The Result to check.
 * @returns True if the Result is Err.
 *
 * @example
 * ```ts
 * const results = [Result.ok(1), Result.err("e")];
 * results.filter(isErr); // [Err("e")]
 * ```
 */
export function isErr<T, E>(result: Result<T, E>): result is Err<T, E> {
  return result.isError();
}
