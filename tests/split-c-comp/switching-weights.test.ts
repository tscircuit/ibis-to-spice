import { expect, test } from "bun:test"
import { parseIbis, switchingWeights } from "../../lib"
import { source } from "../fixtures/switching"

test("split C_comp gives the same switching weights as its sum in one C_comp", () => {
  const split = source.replace(
    "C_comp 1p 1p 1p",
    "C_comp_pullup 0.25p 0.25p 0.25p\nC_comp_pulldown 0.75p 0.75p 0.75p",
  )
  const whole = parseIbis(source).getBuffer("driver")
  const parts = parseIbis(split).getBuffer("driver")
  for (const edge of ["rising", "falling"] as const) {
    const expected = switchingWeights(whole, "typical", edge)
    const actual = switchingWeights(parts, "typical", edge)
    expect(actual.length).toBe(expected.length)
    actual.forEach((row, i) =>
      row.forEach((value, j) => expect(value).toBeCloseTo(expected[i][j], 9)),
    )
  }
})
