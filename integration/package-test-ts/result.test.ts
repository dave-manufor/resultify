import { Result, Ok, Err } from "@davemanufor/resultify";
import { ResultAsync } from "@davemanufor/resultify/async";
import "@davemanufor/resultify/jest";

describe("core entrypoint", () => {
  it("creates Ok and Err results", () => {
    const ok = Result.ok(123);
    const err = Result.err(new Error("fail"));
    expect(ok).toBeInstanceOf(Ok);
    expect(err).toBeInstanceOf(Err);
    expect(ok.isOk()).toBe(true);
    expect(err.isErr()).toBe(true);
  });

  it("preserves structured errors from promises", async () => {
    const result = await Result.fromPromise(
      Promise.reject({ type: "NOT_FOUND", id: "42" }),
    );
    expect(result.unwrapError()).toEqual({ type: "NOT_FOUND", id: "42" });
  });

  it("round-trips JSON", () => {
    const restored = Result.fromJSON(Result.ok({ id: 1 }).toJSON());
    expect(restored.deepEquals(Result.ok({ id: 1 }))).toBe(true);
  });

  it("settles all results", () => {
    expect(Result.allSettled([Result.ok(1), Result.err("e")])).toEqual([
      { status: "fulfilled", value: 1 },
      { status: "rejected", reason: "e" },
    ]);
  });
});

describe("async entrypoint", () => {
  it("combines ResultAsync values", async () => {
    const combined = await ResultAsync.all([
      ResultAsync.ok(1),
      ResultAsync.ok(2),
    ]).toResult();
    expect(combined.unwrap()).toEqual([1, 2]);
  });
});

describe("jest entrypoint", () => {
  it("registers matchers", () => {
    expect(Result.ok(42)).toBeOkWith(42);
    expect(Result.err("e")).toBeErrWith("e");
  });
});
