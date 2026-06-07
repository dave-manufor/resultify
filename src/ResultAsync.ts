import { Result, type Ok, type Err, type Result as ResultType } from "./Result";

/**
 * A chainable wrapper around `Promise<Result<T, E>>` for async Result pipelines.
 *
 * @example
 * ```ts
 * import { ResultAsync } from "@davemanufor/resultify/async";
 *
 * const html = await ResultAsync.fromPromise(fetch("/api/user"))
 *   .flatMap((res) => ResultAsync.fromPromise(res.json()))
 *   .match({
 *     ok: (r) => render(r.value),
 *     err: (r) => showError(r.error),
 *   });
 * ```
 */
export class ResultAsync<T, E> {
  private constructor(private readonly inner: Promise<ResultType<T, E>>) {}

  /**
   * Wraps a Promise in a ResultAsync.
   *
   * @param promise The Promise to await.
   * @param mapError Optional function to map caught values to the error type.
   * @returns A ResultAsync that resolves when the promise settles.
   *
   * @example
   * ```ts
   * await ResultAsync.fromPromise(fetch("/api/user")).toResult();
   * ```
   */
  static fromPromise<T, E = unknown>(
    promise: Promise<T>,
    mapError?: (e: unknown) => E,
  ): ResultAsync<T, E> {
    return new ResultAsync(Result.fromPromise(promise, mapError));
  }

  /**
   * Wraps an async function in a ResultAsync.
   *
   * @param asyncFn The async function to execute.
   * @param mapError Optional function to map caught values to the error type.
   * @returns A ResultAsync that resolves when the function completes.
   *
   * @example
   * ```ts
   * await ResultAsync.fromAsync(async () => loadUser("42")).toResult();
   * ```
   */
  static fromAsync<T, E = unknown>(
    asyncFn: () => Promise<T>,
    mapError?: (e: unknown) => E,
  ): ResultAsync<T, E> {
    return new ResultAsync(Result.fromAsync(asyncFn, mapError));
  }

  /**
   * Lifts a synchronous Result into a ResultAsync.
   *
   * @param result The Result to wrap.
   * @returns A ResultAsync that immediately resolves to the given Result.
   *
   * @example
   * ```ts
   * ResultAsync.fromResult(Result.ok(42)).toResult(); // Promise<Ok(42)>
   * ```
   */
  static fromResult<T, E>(result: ResultType<T, E>): ResultAsync<T, E> {
    return new ResultAsync(Promise.resolve(result));
  }

  /**
   * Creates an Ok ResultAsync.
   *
   * @param value The success value.
   * @returns A ResultAsync resolving to Ok.
   *
   * @example
   * ```ts
   * await ResultAsync.ok(42).unwrapOr(0); // 42
   * ```
   */
  static ok<T, E = never>(value: T): ResultAsync<T, E> {
    return ResultAsync.fromResult(Result.ok(value));
  }

  /**
   * Creates an Err ResultAsync.
   *
   * @param error The error value.
   * @returns A ResultAsync resolving to Err.
   *
   * @example
   * ```ts
   * await ResultAsync.err("e").unwrapOr(0); // 0
   * ```
   */
  static err<T = never, E = unknown>(error: E): ResultAsync<T, E> {
    return ResultAsync.fromResult(Result.err(error));
  }

  /**
   * Combines multiple ResultAsync values, short-circuiting on the first Err.
   *
   * @param results The ResultAsync values to combine.
   * @returns A ResultAsync with all values, or the first Err encountered.
   *
   * @example
   * ```ts
   * await ResultAsync.all([
   *   ResultAsync.ok(1),
   *   ResultAsync.ok(2),
   * ]).toResult(); // Ok([1, 2])
   * ```
   */
  static all<T extends readonly ResultAsync<unknown, unknown>[]>(
    results: T,
  ): ResultAsync<
    { -readonly [P in keyof T]: T[P] extends ResultAsync<infer V, unknown> ? V : never },
    T[number] extends ResultAsync<unknown, infer E> ? E : never
  > {
    return new ResultAsync(
      Promise.all(results.map((result) => result.toResult())).then((resolved) => Result.all(resolved)),
    ) as ResultAsync<
      { -readonly [P in keyof T]: T[P] extends ResultAsync<infer V, unknown> ? V : never },
      T[number] extends ResultAsync<unknown, infer E> ? E : never
    >;
  }

  /**
   * Alias for {@link ResultAsync.all}.
   *
   * @param results The ResultAsync values to combine.
   * @returns A ResultAsync with all values, or the first Err encountered.
   *
   * @example
   * ```ts
   * await ResultAsync.combine([ResultAsync.ok("a"), ResultAsync.ok("b")]).toResult();
   * ```
   */
  static combine<T extends readonly ResultAsync<unknown, unknown>[]>(
    results: T,
  ): ResultAsync<
    { -readonly [P in keyof T]: T[P] extends ResultAsync<infer V, unknown> ? V : never },
    T[number] extends ResultAsync<unknown, infer E> ? E : never
  > {
    return ResultAsync.all(results);
  }

  /**
   * Maps the Ok value synchronously.
   *
   * @param fn The function to apply to the value.
   * @returns A ResultAsync with the mapped value.
   *
   * @example
   * ```ts
   * await ResultAsync.ok(2).map((x) => x * 2).toResult(); // Ok(4)
   * ```
   */
  map<U>(fn: (value: T) => U): ResultAsync<U, E> {
    return new ResultAsync(this.inner.then((result) => result.map(fn)));
  }

  /**
   * Maps the Ok value asynchronously.
   *
   * @param fn The async function to apply to the value.
   * @returns A ResultAsync with the mapped value.
   *
   * @example
   * ```ts
   * await ResultAsync.ok(2).mapAsync(async (x) => x * 2).toResult(); // Ok(4)
   * ```
   */
  mapAsync<U>(fn: (value: T) => Promise<U>): ResultAsync<U, E> {
    return new ResultAsync(this.inner.then((result) => result.mapAsync(fn)));
  }

  /**
   * Chains a function that returns a Result or ResultAsync.
   *
   * @param fn The function to apply to the Ok value.
   * @returns A flattened ResultAsync.
   *
   * @example
   * ```ts
   * await ResultAsync.ok(2)
   *   .flatMap((n) => ResultAsync.ok(n + 1))
   *   .toResult(); // Ok(3)
   * ```
   */
  flatMap<U>(fn: (value: T) => ResultType<U, E> | ResultAsync<U, E>): ResultAsync<U, E> {
    return new ResultAsync(
      this.inner.then(async (result) => {
        if (result.isError()) {
          return result as unknown as ResultType<U, E>;
        }
        const next = fn(result.value);
        if (next instanceof ResultAsync) {
          return next.inner;
        }
        return next;
      }),
    );
  }

  /**
   * Chains an async function that returns a Result.
   *
   * @param fn The async function that returns a Result.
   * @returns A flattened ResultAsync.
   *
   * @example
   * ```ts
   * await ResultAsync.ok(2)
   *   .flatMapAsync(async (n) => Result.ok(n + 1))
   *   .toResult(); // Ok(3)
   * ```
   */
  flatMapAsync<U>(fn: (value: T) => Promise<ResultType<U, E>>): ResultAsync<U, E> {
    return new ResultAsync(this.inner.then((result) => result.flatMapAsync(fn)));
  }

  /**
   * Alias for {@link flatMap}.
   *
   * @param fn The function to apply to the Ok value.
   * @returns A flattened ResultAsync.
   *
   * @example
   * ```ts
   * await ResultAsync.ok(1).andThen((n) => Result.ok(n + 1)).toResult(); // Ok(2)
   * ```
   */
  andThen<U>(fn: (value: T) => ResultType<U, E> | ResultAsync<U, E>): ResultAsync<U, E> {
    return this.flatMap(fn);
  }

  /**
   * Maps the error type without affecting an Ok value.
   *
   * @param fn The function to apply to the error.
   * @returns A ResultAsync with the transformed error type.
   *
   * @example
   * ```ts
   * await ResultAsync.err("e").mapErr((e) => `err:${e}`).toResult(); // Err("err:e")
   * ```
   */
  mapErr<F>(fn: (error: E) => F): ResultAsync<T, F> {
    return new ResultAsync(this.inner.then((result) => result.mapErr(fn)));
  }

  /**
   * Provides a fallback Result when the current result is an Err.
   *
   * @param other The fallback Result or ResultAsync.
   * @returns The original Ok or the fallback.
   *
   * @example
   * ```ts
   * await ResultAsync.err("e").or(ResultAsync.ok(0)).toResult(); // Ok(0)
   * ```
   */
  or<F>(other: ResultType<T, F> | ResultAsync<T, F>): ResultAsync<T, F> {
    return this.orElse(() => other);
  }

  /**
   * Provides a fallback Result when the current result is an Err.
   *
   * @param fn The function that produces a fallback from the error.
   * @returns The original Ok or the fallback.
   *
   * @example
   * ```ts
   * await ResultAsync.err("e").orElse(() => Result.ok(0)).toResult(); // Ok(0)
   * ```
   */
  orElse<F>(fn: (error: E) => ResultType<T, F> | ResultAsync<T, F>): ResultAsync<T, F> {
    return new ResultAsync(
      this.inner.then(async (result) => {
        if (result.isOk()) {
          return result as unknown as ResultType<T, F>;
        }
        const next = fn(result.error);
        if (next instanceof ResultAsync) {
          return next.inner;
        }
        return next;
      }),
    );
  }

  /**
   * Pattern-matches on the Result after it resolves.
   *
   * @param pattern Object with `ok` and `err` handlers receiving the full variant.
   * @returns A Promise of the value produced by the matching handler.
   *
   * @example
   * ```ts
   * await ResultAsync.ok({ name: "Ada" }).match({
   *   ok: (r) => r.value.name,
   *   err: () => "unknown",
   * }); // "Ada"
   * ```
   */
  match<U>(pattern: { ok: (result: Ok<T, E>) => U; err: (result: Err<T, E>) => U }): Promise<U> {
    return this.inner.then((result) => result.match(pattern));
  }

  /**
   * Executes a side effect when the result is Ok.
   *
   * @param fn The side-effect function to execute.
   * @returns The original ResultAsync unchanged.
   *
   * @example
   * ```ts
   * await ResultAsync.ok(42).tap((n) => console.log(n)).toResult(); // Ok(42)
   * ```
   */
  tap(fn: (value: T) => void): ResultAsync<T, E> {
    return new ResultAsync(this.inner.then((result) => result.tap(fn)));
  }

  /**
   * Executes a side effect when the result is Err.
   *
   * @param fn The side-effect function to execute.
   * @returns The original ResultAsync unchanged.
   *
   * @example
   * ```ts
   * await ResultAsync.err("e").tapErr(console.error).toResult(); // Err("e")
   * ```
   */
  tapErr(fn: (error: E) => void): ResultAsync<T, E> {
    return new ResultAsync(this.inner.then((result) => result.tapErr(fn)));
  }

  /**
   * Returns the contained Ok value, or a default when the result is an Err.
   *
   * @param defaultValue The value to return on error.
   * @returns A Promise resolving to the value or default.
   *
   * @example
   * ```ts
   * await ResultAsync.err("e").unwrapOr(0); // 0
   * ```
   */
  unwrapOr(defaultValue: T): Promise<T> {
    return this.inner.then((result) => result.unwrapOr(defaultValue));
  }

  /**
   * Returns the contained Ok value, or computes a default from the error.
   *
   * @param fn The function that produces a default from the error.
   * @returns A Promise resolving to the value or computed default.
   *
   * @example
   * ```ts
   * await ResultAsync.err("ab").unwrapOrElse((e) => e.length); // 2
   * ```
   */
  unwrapOrElse(fn: (error: E) => T): Promise<T> {
    return this.inner.then((result) => result.unwrapOrElse(fn));
  }

  /**
   * Flattens a nested ResultAsync.
   *
   * @returns A ResultAsync with the inner value type.
   *
   * @example
   * ```ts
   * await ResultAsync.ok(Result.ok(42)).flatten().toResult(); // Ok(42)
   * ```
   */
  flatten<U>(this: ResultAsync<ResultType<U, E>, E>): ResultAsync<U, E> {
    return this.flatMap((value) => ResultAsync.fromResult(value));
  }

  /**
   * Resolves to the underlying Result.
   *
   * @returns A Promise resolving to the Result.
   *
   * @example
   * ```ts
   * const result = await ResultAsync.ok(42).toResult(); // Ok(42)
   * ```
   */
  toResult(): Promise<ResultType<T, E>> {
    return this.inner;
  }

  /**
   * Resolves on Ok or rejects on Err.
   *
   * @returns A Promise resolving to the Ok value.
   * @throws The wrapped error when the result is an Err.
   *
   * @example
   * ```ts
   * await ResultAsync.ok(42).toPromise(); // 42
   * await ResultAsync.err("e").toPromise(); // rejects with "e"
   * ```
   */
  toPromise(): Promise<T> {
    return this.inner.then((result) => result.toPromise());
  }
}
