import { expect, test } from "bun:test"
import { ibisNumber } from "../../lib"

test("a time written with an uppercase S is refused", () => {
  expect(ibisNumber("0.906ns")).toBeCloseTo(0.906e-9, 21)
  expect(() => ibisNumber("0.906nS")).toThrow(
    "Unsupported IBIS numeric suffix: 0.906nS",
  )
  expect(() => ibisNumber("0.0S")).toThrow(
    "Unsupported IBIS numeric suffix: 0.0S",
  )
})
