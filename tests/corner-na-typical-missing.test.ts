import { expect, test } from "bun:test"
import { ibisCornerValue } from "../lib"

test("a missing typical column has no corner value", () => {
  expect(ibisCornerValue([null, 2, 3], "typical")).toBe(null)
  expect(ibisCornerValue(undefined, "maximum")).toBe(null)
})
