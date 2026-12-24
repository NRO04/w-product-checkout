import { err, ok } from "../result";

describe("andThen", () => {
  it("passes the value to the next step", () => {
    expect(ok(2).andThen((value) => ok(value * 10))).toEqual(ok(20));
  });

  it("returns the error of the next step", () => {
    expect(ok(2).andThen(() => err("next failed"))).toEqual(err("next failed"));
  });

  it("skips the next step when there is already an error", () => {
    const next = jest.fn();

    expect(err("first failed").andThen(next)).toEqual(err("first failed"));
    expect(next).not.toHaveBeenCalled();
  });
});

describe("map", () => {
  it("transforms the value", () => {
    expect(ok(2).map((value) => value * 10)).toEqual(ok(20));
  });

  it("skips the transformation when there is an error", () => {
    const transform = jest.fn();

    expect(err("failed").map(transform)).toEqual(err("failed"));
    expect(transform).not.toHaveBeenCalled();
  });
});
