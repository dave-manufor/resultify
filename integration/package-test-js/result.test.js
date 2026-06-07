const { Result, Ok, Err } = require("@davemanufor/resultify");
const { ResultAsync } = require("@davemanufor/resultify/async");
require("@davemanufor/resultify/jest");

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
});

describe("async entrypoint", () => {
  it("chains ResultAsync pipelines", async () => {
    const value = await ResultAsync.ok(2)
      .map((n) => n + 1)
      .toResult();
    expect(value.unwrap()).toBe(3);
  });
});

describe("jest entrypoint", () => {
  it("registers matchers", () => {
    expect(Result.ok(42)).toBeOkWith(42);
    expect(Result.err("e")).toBeErrWith("e");
  });
});
