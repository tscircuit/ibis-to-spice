import { expect, test } from "bun:test"
import { ibisNumber } from "../../lib"

test("a time written with an uppercase S reads as seconds", () => {
  expect(ibisNumber("0.906nS")).toBeCloseTo(0.906e-9, 21)
  expect(ibisNumber("0.0S")).toBe(0)
  expect(ibisNumber("2S")).toBe(2)
  expect(ibisNumber("1.5pS")).toBeCloseTo(1.5e-12, 24)
})
