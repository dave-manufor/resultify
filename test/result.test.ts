import { Result, Ok, Err, isOk, isErr } from "../src/Result";

describe("Result Factory", () => {
  it("should create Ok and Err results", () => {
    const ok = Result.ok(123);
    const err = Result.err(new Error("fail"));
    expect(ok).toBeInstanceOf(Ok);
    expect(err).toBeInstanceOf(Err);
    expect(ok.isOk()).toBe(true);
    expect(err.isError()).toBe(true);
  });
});

describe("Ok class", () => {
  it("unwrap returns value", () => {
    const ok = new Ok("success");
    expect(ok.unwrap()).toBe("success");
  });
  it("unwrapError throws", () => {
    const ok = new Ok(42);
    expect(() => ok.unwrapError()).toThrow("Called unwrapError on an Ok value");
  });
  it("throwError does nothing", () => {
    const ok = new Ok(42);
    expect(() => ok.throwError()).not.toThrow();
  });
  it("map transforms value", () => {
    const ok = new Ok(2);
    const mapped = ok.map((x) => x * 5);
    expect(mapped).toBeInstanceOf(Ok);
    expect(mapped.unwrap()).toBe(10);
  });
  it("map catches throws", () => {
    const ok = new Ok(2);
    const mapped = ok.map(() => {
      throw "e";
    });
    expect(mapped.isError()).toBe(true);
    expect(mapped.unwrapError()).toBe("e");
  });
  it("safeUnwrap returns value", () => {
    expect(new Ok(42).safeUnwrap()).toBe(42);
  });
  it("flatMap / andThen", () => {
    const ok = new Ok(2);
    expect(ok.flatMap(x => new Ok(x * 2)).unwrap()).toBe(4);
    expect(ok.andThen(x => new Ok(x * 2)).unwrap()).toBe(4);
  });
  it("flatMap catches throws", () => {
    const ok = new Ok(2);
    const mapped = ok.flatMap(() => {
      throw "e";
    });
    expect(mapped.isError()).toBe(true);
    expect(mapped.unwrapError()).toBe("e");
  });
  it("and", () => {
    const ok = new Ok(2);
    const other = new Ok(3);
    expect(ok.and(other)).toBe(other);
  });
  it("flatten", () => {
    const ok = new Ok(new Ok(2));
    expect(ok.flatten().unwrap()).toBe(2);
  });
  it("mapErr", () => {
    const ok = new Ok<number, string>(2);
    expect(ok.mapErr(e => e + "!")).toBe(ok);
  });
  it("orElse", () => {
    const ok = new Ok<number, string>(2);
    expect(ok.orElse(e => new Ok(3))).toBe(ok);
  });
  it("unwrapOr / unwrapOrElse", () => {
    const ok = new Ok(2);
    expect(ok.unwrapOr(3)).toBe(2);
    expect(ok.unwrapOrElse(() => 3)).toBe(2);
  });
  it("match", () => {
    const ok = new Ok(2);
    expect(ok.match({ ok: (result) => result.value * 2, err: () => 0 })).toBe(4);
  });
  it("mapAsync", async () => {
    const ok = new Ok(2);
    const mapped = await ok.mapAsync(async x => x * 2);
    expect(mapped.unwrap()).toBe(4);
    
    const errMapped = await ok.mapAsync(async x => { throw new Error("test"); });
    expect(errMapped.isError()).toBe(true);
    expect((errMapped as Err<any, Error>).unwrapError().message).toBe("test");

    const errMappedString = await ok.mapAsync(async x => { throw "test str"; });
    expect(errMappedString.unwrapError()).toBe("test str");
  });
  it("flatMapAsync", async () => {
    const ok = new Ok(2);
    const mapped = await ok.flatMapAsync(async x => new Ok(x * 2));
    expect(mapped.unwrap()).toBe(4);

    const errMapped = await ok.flatMapAsync(async x => { throw new Error("test"); });
    expect(errMapped.isError()).toBe(true);

    const errMappedString = await ok.flatMapAsync(async x => { throw "test str"; });
    expect(errMappedString.isError()).toBe(true);
  });
  it("toJSON", () => {
    expect(new Ok(2).toJSON()).toEqual({ ok: true, value: 2 });
  });
  it("toString", () => {
    expect(new Ok(2).toString()).toBe("Ok(2)");
  });
  it("toPromise", async () => {
    await expect(new Ok(2).toPromise()).resolves.toBe(2);
  });
  it("toNullable / toOption", () => {
    expect(new Ok(2).toNullable()).toBe(2);
    expect(new Ok(2).toOption()).toBe(2);
    expect(new Err("e").toNullable()).toBeNull();
    expect(new Err("e").toOption()).toBeNull();
  });
  it("or", () => {
    const ok = new Ok(2);
    const fallback = new Ok(3);
    expect(ok.or(fallback)).toBe(ok);
    expect(new Err("e").or(fallback).unwrap()).toBe(3);
  });
  it("tap / tapErr", () => {
    let count = 0;
    const ok = new Ok(2);
    expect(ok.tap(x => { count += x; })).toBe(ok);
    expect(count).toBe(2);
    expect(ok.tapErr(() => { count += 10; })).toBe(ok);
    expect(count).toBe(2);
  });
  it("contains / containsErr / equals / deepEquals", () => {
    const ok = new Ok(2);
    expect(ok.contains(2)).toBe(true);
    expect(ok.contains(3)).toBe(false);
    expect(ok.containsErr("e")).toBe(false);
    expect(ok.equals(new Ok(2))).toBe(true);
    expect(ok.equals(new Ok(3))).toBe(false);
    expect(ok.equals(new Err("e"))).toBe(false);
    expect(new Ok({ id: 1 }).deepEquals(new Ok({ id: 2 }))).toBe(false);
    expect(new Ok({ id: 1 }).deepEquals(new Ok({ id: 1 }))).toBe(true);
    expect(new Ok({ id: 1 }).equals(new Ok({ id: 1 }))).toBe(false);
  });
  it("isErr mirrors isError", () => {
    const ok = new Ok(2);
    const err = new Err("e");
    expect(ok.isErr()).toBe(false);
    expect(err.isErr()).toBe(true);
    expect(err.isError()).toBe(true);
  });
  it("Symbol.iterator", () => {
    const ok = new Ok(2);
    const arr = [...ok];
    expect(arr).toEqual([2, undefined]);
  });
});

describe("Err class", () => {
  it("unwrap throws error", () => {
    const err = new Err<number, Error>(new Error("fail"));
    expect(() => err.unwrap()).toThrow("Called unwrap on an Err value: fail");
  });
  it("unwrap throws error with cause", () => {
    const errObj = new Error("fail");
    const err = new Err(errObj);
    try {
      err.unwrap();
    } catch (e: any) {
      expect(e.message).toBe("Called unwrap on an Err value: fail");
      expect(e.cause).toBe(errObj);
    }

    const strErr = new Err("string fail");
    try {
      strErr.unwrap();
    } catch (e: any) {
      expect(e.message).toBe("Called unwrap on an Err value: string fail");
      expect(e.cause).toBe("string fail");
    }
  });
  it("unwrap stringification failure", () => {
    const badObj = {
      toString: () => { throw new Error("bad string"); }
    };
    const err = new Err(badObj);
    try {
      err.unwrap();
    } catch (e: any) {
      expect(e.message).toBe("Called unwrap on an Err value: Stringification failed for error object");
    }
  });
  it("unwrapError returns error", () => {
    const error = new Error("fail");
    const err = new Err<number, Error>(error);
    expect(err.unwrapError()).toBe(error);
  });
  it("throwError throws error", () => {
    const error = new Error("fail");
    const err = new Err<number, Error>(error);
    expect(() => err.throwError()).toThrow(error);
  });
  it("map passes error through", () => {
    const error = new Error("fail");
    const err = new Err<number, Error>(error);
    const mapped = err.map((x) => x * 2);
    expect(mapped).toBeInstanceOf(Err);
    expect(mapped.unwrapError()).toBe(error);
  });
  it("safeUnwrap returns undefined", () => {
    expect(new Err("e").safeUnwrap()).toBeUndefined();
  });
  it("flatMap / andThen / and / flatten", () => {
    const err = new Err<Result<number, string>, string>("e");
    expect(err.flatMap(x => new Ok(2))).toBe(err);
    expect(err.andThen(x => new Ok(2))).toBe(err);
    expect(err.and(new Ok(2))).toBe(err);
    expect(err.flatten()).toBe(err);
  });
  it("mapErr", () => {
    const err = new Err("e");
    expect(err.mapErr(e => e + "!").unwrapError()).toBe("e!");
  });
  it("orElse", () => {
    const err = new Err("e");
    expect(err.orElse(e => new Ok(3)).unwrap()).toBe(3);
  });
  it("unwrapOr / unwrapOrElse", () => {
    const err = new Err("e");
    expect(err.unwrapOr(3)).toBe(3);
    expect(err.unwrapOrElse(e => e + "!")).toBe("e!");
  });
  it("match", () => {
    const err = new Err("e");
    expect(err.match({ ok: () => "ok", err: (result) => result.error + "!" })).toBe("e!");
  });
  it("mapAsync / flatMapAsync", async () => {
    const err = new Err("e");
    expect(await err.mapAsync(async () => 2)).toBe(err);
    expect(await err.flatMapAsync(async () => new Ok(2))).toBe(err);
  });
  it("toJSON", () => {
    expect(new Err("e").toJSON()).toEqual({ ok: false, error: "e" });
  });
  it("toString", () => {
    expect(new Err("e").toString()).toBe("Err(e)");
    expect(new Err(new Error("fail")).toString()).toBe("Err(fail)");
  });
  it("toPromise", async () => {
    await expect(new Err("e").toPromise()).rejects.toBe("e");
  });
  it("tap / tapErr", () => {
    let count = "";
    const err = new Err("e");
    expect(err.tap(() => { count += "ok"; })).toBe(err);
    expect(count).toBe("");
    expect(err.tapErr(e => { count += e; })).toBe(err);
    expect(count).toBe("e");
  });
  it("contains / containsErr / equals / deepEquals", () => {
    const err = new Err("e");
    expect(err.contains("e" as any)).toBe(false);
    expect(err.containsErr("e")).toBe(true);
    expect(err.containsErr("f")).toBe(false);
    expect(err.equals(new Err("e"))).toBe(true);
    expect(err.equals(new Err("f"))).toBe(false);
    expect(err.equals(new Ok("e" as any))).toBe(false);
    expect(new Err({ code: "NOT_FOUND" }).deepEquals(new Err({ code: "NOT_FOUND" }))).toBe(true);
    expect(new Err({ code: "NOT_FOUND" }).equals(new Err({ code: "NOT_FOUND" }))).toBe(false);
  });
  it("Symbol.iterator", () => {
    const err = new Err("e");
    const arr = [...err];
    expect(arr).toEqual([undefined, "e"]);
  });
});

describe("Result type safety and generics", () => {
  class CustomError extends Error {}
  it("should work with custom error types at instantiation", () => {
    const err = Result.err<string, CustomError>(new CustomError("custom"));
    expect(err.unwrapError()).toBeInstanceOf(CustomError);
  });
  it("should work with custom error types at function return", () => {
    const func = () => {
      return Result.err<number, CustomError>(new CustomError("custom"));
    };
    const result: Result<number, Error> = func();
    expect(result.unwrapError()).toBeInstanceOf(CustomError);
  });
  it("should work with different value types", () => {
    const okStr = Result.ok<string, Error>("hello");
    const okNum = Result.ok<number, Error>(42);
    expect(okStr.unwrap()).toBe("hello");
    expect(okNum.unwrap()).toBe(42);
  });
});

describe("Result Static Methods", () => {
  it("Result.fromThrowable", () => {
    const ok = Result.fromThrowable(() => 2);
    expect(ok.unwrap()).toBe(2);

    const err = Result.fromThrowable(() => {
      throw "e";
    });
    expect(err.unwrapError()).toBe("e");
  });
  it("Result.combine", () => {
    const ok1 = new Ok(1);
    const ok2 = new Ok(2);
    expect(Result.combine([ok1, ok2]).unwrap()).toEqual([1, 2]);
  });
  it("Result.try", () => {
    const ok = Result.try(() => 2);
    expect(ok.unwrap()).toBe(2);
    
    const err = Result.try(() => { throw "e"; });
    expect(err.unwrapError()).toBe("e");

    const err2 = Result.try(() => Promise.resolve(2));
    expect(err2.isError()).toBe(true);
    expect((err2 as Err<any, any>).unwrapError().message).toContain("Result.fromAsync");
  });
  it("Result.fromNullable", () => {
    expect(Result.fromNullable(2, "e").unwrap()).toBe(2);
    expect(Result.fromNullable(null, "e").unwrapError()).toBe("e");
    expect(Result.fromNullable(undefined, "e").unwrapError()).toBe("e");
  });
  it("Result.all", () => {
    const ok1 = new Ok(1);
    const ok2 = new Ok(2);
    const err1 = new Err("e");
    
    expect(Result.all([ok1, ok2]).unwrap()).toEqual([1, 2]);
    expect(Result.all([ok1, err1]).unwrapError()).toBe("e");
  });
  it("Result.allSettled", () => {
    const ok = new Ok(1);
    const err = new Err("e");
    expect(Result.allSettled([ok, err])).toEqual([
      { status: "fulfilled", value: 1 },
      { status: "rejected", reason: "e" },
    ]);
  });
  it("Result.fromJSON round-trips toJSON", () => {
    const ok = Result.ok(42);
    const err = Result.err("e");
    expect(Result.fromJSON(ok.toJSON()).equals(ok)).toBe(true);
    expect(Result.fromJSON(err.toJSON()).equals(err)).toBe(true);
    expect(Result.fromJSON({ ok: true, value: { id: 1 } }).deepEquals(Result.ok({ id: 1 }))).toBe(true);
  });
  it("Result.partition", () => {
    const ok1 = new Ok(1);
    const ok2 = new Ok(2);
    const err1 = new Err("e1");
    const err2 = new Err("e2");
    
    const [oks, errs] = Result.partition([ok1, err1, ok2, err2]);
    expect(oks).toEqual([1, 2]);
    expect(errs).toEqual(["e1", "e2"]);
  });
  it("Result.any", () => {
    const ok = new Ok(1);
    const err1 = new Err("e1");
    const err2 = new Err("e2");
    
    expect(Result.any([err1, ok, err2]).unwrap()).toBe(1);
    expect(Result.any([err1, err2]).unwrapError()).toEqual(["e1", "e2"]);
  });
  it("Result.fromPromise", async () => {
    const ok = await Result.fromPromise(Promise.resolve(2));
    expect(ok.unwrap()).toBe(2);

    const err = await Result.fromPromise(Promise.reject("e"));
    expect(err.unwrapError()).toBe("e");

    const errObj = await Result.fromPromise(Promise.reject(new Error("eObj")));
    expect((errObj.unwrapError() as Error).message).toBe("eObj");

    const structured = await Result.fromPromise(
      Promise.reject({ type: "NOT_FOUND", id: "42" }),
    );
    expect(structured.unwrapError()).toEqual({ type: "NOT_FOUND", id: "42" });

    const errMapped = await Result.fromPromise(Promise.reject("e"), e => e + "!");
    expect(errMapped.unwrapError()).toBe("e!");

    const errMappedThrow = await Result.fromPromise(Promise.reject("e"), e => { throw "f"; });
    expect(errMappedThrow.unwrapError()).toBe("f");

    const errMappedThrowObj = await Result.fromPromise(Promise.reject("e"), e => { throw new Error("fObj"); });
    expect((errMappedThrowObj.unwrapError() as Error).message).toBe("fObj");
  });
  it("Result.fromAsync", async () => {
    const ok = await Result.fromAsync(async () => 2);
    expect(ok.unwrap()).toBe(2);

    const err = await Result.fromAsync(async () => { throw "e"; });
    expect(err.unwrapError()).toBe("e");

    const errObj = await Result.fromAsync(async () => { throw new Error("eObj"); });
    expect((errObj.unwrapError() as Error).message).toBe("eObj");

    const structured = await Result.fromAsync(async () => {
      throw { type: "VALIDATION", fields: ["email"] };
    });
    expect(structured.unwrapError()).toEqual({ type: "VALIDATION", fields: ["email"] });

    const errMapped = await Result.fromAsync(async () => { throw "e"; }, e => e + "!");
    expect(errMapped.unwrapError()).toBe("e!");

    const errMappedThrow = await Result.fromAsync(async () => { throw "e"; }, e => { throw "f"; });
    expect(errMappedThrow.unwrapError()).toBe("f");

    const errMappedThrowObj = await Result.fromAsync(async () => { throw "e"; }, e => { throw new Error("fObj"); });
    expect((errMappedThrowObj.unwrapError() as Error).message).toBe("fObj");
  });
});

describe("Test Utilities", () => {
  it("isOk", () => {
    expect(isOk(new Ok(2))).toBe(true);
    expect(isOk(new Err("e"))).toBe(false);
  });
  it("isErr", () => {
    expect(isErr(new Ok(2))).toBe(false);
    expect(isErr(new Err("e"))).toBe(true);
  });
});
