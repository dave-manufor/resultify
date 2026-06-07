import { Ok, Err } from "../src/Result";
import { resultifyMatchers } from "../src/jest/matchers";

describe("jest matchers", () => {
  it("toBeOk", () => {
    expect(new Ok(2)).toBeOk();
    expect(new Err("e")).not.toBeOk();
  });

  it("toBeErr", () => {
    expect(new Err("e")).toBeErr();
    expect(new Ok(2)).not.toBeErr();
  });

  it("toBeOkWith", () => {
    expect(new Ok(2)).toBeOkWith(2);
    expect(new Ok(3)).not.toBeOkWith(2);
    expect(new Err("e")).not.toBeOkWith(2);
  });

  it("toBeErrWith", () => {
    expect(new Err("e")).toBeErrWith("e");
    expect(new Err("f")).not.toBeErrWith("e");
    expect(new Ok(2)).not.toBeErrWith("e");
  });

  it("rejects non-Result values", () => {
    expect(resultifyMatchers.toBeOk(42).pass).toBe(false);
    expect(resultifyMatchers.toBeOk(42).message()).toContain("expected a Result");

    expect(resultifyMatchers.toBeErr("e").pass).toBe(false);
    expect(resultifyMatchers.toBeErr("e").message()).toContain("expected a Result");

    expect(resultifyMatchers.toBeOkWith(null, 1).pass).toBe(false);
    expect(resultifyMatchers.toBeOkWith(null, 1).message()).toContain("expected a Result");

    expect(resultifyMatchers.toBeErrWith(undefined, "e").pass).toBe(false);
    expect(resultifyMatchers.toBeErrWith(undefined, "e").message()).toContain("expected a Result");
  });

  it("formats failure messages for toBeOk", () => {
    const failure = resultifyMatchers.toBeOk(new Err("e"));
    expect(failure.pass).toBe(false);
    expect(failure.message()).toContain("expected Result to be Ok");
    expect(failure.message()).toContain("Err(e)");

    const unexpectedPass = resultifyMatchers.toBeOk(new Ok(2));
    expect(unexpectedPass.pass).toBe(true);
    expect(unexpectedPass.message()).toContain("expected Result not to be Ok");
  });

  it("formats failure messages for toBeErr", () => {
    const failure = resultifyMatchers.toBeErr(new Ok(2));
    expect(failure.pass).toBe(false);
    expect(failure.message()).toContain("expected Result to be Err");

    const unexpectedPass = resultifyMatchers.toBeErr(new Err("e"));
    expect(unexpectedPass.pass).toBe(true);
    expect(unexpectedPass.message()).toContain("expected Result not to be Err");
  });

  it("formats failure messages for toBeOkWith", () => {
    const wrongValue = resultifyMatchers.toBeOkWith(new Ok(3), 2);
    expect(wrongValue.pass).toBe(false);
    expect(wrongValue.message()).toContain("expected Ok(2)");
    expect(wrongValue.message()).toContain("received Ok(3)");

    const wrongVariant = resultifyMatchers.toBeOkWith(new Err("e"), 2);
    expect(wrongVariant.pass).toBe(false);
    expect(wrongVariant.message()).toContain("received Err(e)");

    const unexpectedPass = resultifyMatchers.toBeOkWith(new Ok(2), 2);
    expect(unexpectedPass.pass).toBe(true);
    expect(unexpectedPass.message()).toContain("expected Result not to be Ok(2)");
  });

  it("formats failure messages for toBeErrWith", () => {
    const wrongValue = resultifyMatchers.toBeErrWith(new Err("f"), "e");
    expect(wrongValue.pass).toBe(false);
    expect(wrongValue.message()).toContain("expected Err(e)");
    expect(wrongValue.message()).toContain("received Err(f)");

    const wrongVariant = resultifyMatchers.toBeErrWith(new Ok(2), "e");
    expect(wrongVariant.pass).toBe(false);
    expect(wrongVariant.message()).toContain("received Ok(2)");

    const unexpectedPass = resultifyMatchers.toBeErrWith(new Err("e"), "e");
    expect(unexpectedPass.pass).toBe(true);
    expect(unexpectedPass.message()).toContain("expected Result not to be Err(e)");
  });

  it("setupResultifyMatchers registers matchers", async () => {
    const { setupResultifyMatchers } = await import("../jest");
    setupResultifyMatchers();
    expect(new Ok(1)).toBeOk();
  });
});
