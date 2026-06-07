import { ResultAsync } from "../async";
import { Ok, Err, type Result } from "../src/Result";

describe("ResultAsync", () => {
  it("fromPromise resolves Ok", async () => {
    const result = await ResultAsync.fromPromise(Promise.resolve(2)).toResult();
    expect(result.unwrap()).toBe(2);
  });

  it("fromPromise resolves Err", async () => {
    const result = await ResultAsync.fromPromise(Promise.reject("e")).toResult();
    expect(result.unwrapError()).toBe("e");
  });

  it("fromAsync resolves Ok and Err", async () => {
    const ok = await ResultAsync.fromAsync(async () => 2).toResult();
    const err = await ResultAsync.fromAsync(async () => {
      throw "e";
    }).toResult();

    expect(ok.unwrap()).toBe(2);
    expect(err.unwrapError()).toBe("e");
  });

  it("fromResult, ok, and err", async () => {
    expect(await ResultAsync.fromResult(new Ok(2)).unwrapOr(0)).toBe(2);
    expect(await ResultAsync.ok(2).unwrapOr(0)).toBe(2);
    expect(await ResultAsync.err<number, string>("e").unwrapOr(0)).toBe(0);
  });

  it("chains with flatMap and match", async () => {
    const message = await ResultAsync.fromPromise(Promise.resolve(2))
      .flatMap((value) => ResultAsync.fromPromise(Promise.resolve(value * 2)))
      .match({
        ok: (result) => `value:${result.value}`,
        err: (result) => `error:${result.error}`,
      });

    expect(message).toBe("value:4");
  });

  it("short-circuits on Err", async () => {
    let called = false;
    const result = await ResultAsync.err("e")
      .flatMap(() => {
        called = true;
        return ResultAsync.ok(2);
      })
      .toResult();

    expect(called).toBe(false);
    expect(result.unwrapError()).toBe("e");
  });

  it("supports map, mapErr, orElse, tap, and flatten", async () => {
    const mapped = await ResultAsync.ok(2).map((value) => value + 1).toResult();
    expect(mapped.unwrap()).toBe(3);

    const mappedErr = await ResultAsync.err("e").mapErr((error) => `${error}!`).toResult();
    expect(mappedErr.unwrapError()).toBe("e!");

    const recovered = await ResultAsync.err<number, string>("e")
      .orElse(() => new Ok(3))
      .toResult();
    expect(recovered.unwrap()).toBe(3);

    let tapped = 0;
    await ResultAsync.ok(2)
      .tap((value) => {
        tapped = value;
      })
      .toResult();
    expect(tapped).toBe(2);

    const flattened = await ResultAsync.ok<Result<number, string>, string>(new Ok(2))
      .flatten()
      .toResult();
    expect(flattened.unwrap()).toBe(2);
  });

  it("supports async combinators", async () => {
    const mapped = await ResultAsync.ok(2).mapAsync(async (value) => value * 2).toResult();
    expect(mapped.unwrap()).toBe(4);

    const flatMapped = await ResultAsync.ok(2)
      .flatMapAsync(async (value) => new Ok(value + 1))
      .toResult();
    expect(flatMapped.unwrap()).toBe(3);

    const errMapped = await ResultAsync.ok(2)
      .mapAsync(async () => {
        throw "e";
      })
      .toResult();
    expect(errMapped.isError()).toBe(true);
    expect(errMapped.unwrapError()).toBe("e");
  });

  it("preserves structured errors from rejected promises", async () => {
    const result = await ResultAsync.fromPromise(
      Promise.reject({ type: "NOT_FOUND", id: "42" }),
    ).toResult();
    expect(result.unwrapError()).toEqual({ type: "NOT_FOUND", id: "42" });
  });

  it("combines with all and combine", async () => {
    const combined = await ResultAsync.all([
      ResultAsync.ok(1),
      ResultAsync.ok(2),
    ]).toResult();
    expect(combined.unwrap()).toEqual([1, 2]);

    const shortCircuited = await ResultAsync.combine([
      ResultAsync.ok(1),
      ResultAsync.err("e"),
      ResultAsync.ok(3),
    ]).toResult();
    expect(shortCircuited.unwrapError()).toBe("e");
  });

  it("or returns a fallback ResultAsync on error", async () => {
    const recovered = await ResultAsync.err<number, string>("e")
      .or(ResultAsync.ok(3))
      .toResult();
    expect(recovered.unwrap()).toBe(3);
  });

  it("toPromise resolves and rejects", async () => {
    await expect(ResultAsync.ok(2).toPromise()).resolves.toBe(2);
    await expect(ResultAsync.err("e").toPromise()).rejects.toBe("e");
  });
});
