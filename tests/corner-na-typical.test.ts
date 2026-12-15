import { expect, test } from "bun:test"
import { ibisCornerValue } from "../lib"

test("an NA corner column reads the typical column", () => {
  expect(ibisCornerValue([1, null, 3], "minimum")).toBe(1)
  expect(ibisCornerValue([1, 2, null], "maximum")).toBe(1)
  expect(ibisCornerValue([1, 2, 3], "minimum")).toBe(2)
})
