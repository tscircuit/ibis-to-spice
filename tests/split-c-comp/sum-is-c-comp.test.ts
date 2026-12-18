import { expect, test } from "bun:test"
import { parseIbis } from "../../lib"
import { inputModelSource } from "../fixtures/input-model"

test("the split C_comp parts sum to the model's C_comp at each corner", () => {
  const buffer = parseIbis(
    inputModelSource({
      parameters:
        "C_comp_power_clamp 0.385p 0.357p 0.419p\nC_comp_gnd_clamp 0.385p 0.357p 0.419p",
    }),
  ).getBuffer("RX")
  expect(buffer.capacitance.map((value) => value! * 1e15)).toEqual([
    expect.closeTo(770, 9),
    expect.closeTo(714, 9),
    expect.closeTo(838, 9),
  ])
  expect(buffer.capacitanceByRail?.powerClamp?.[0]).toBeCloseTo(0.385e-12, 24)
  expect(buffer.capacitanceByRail?.pullup).toBeUndefined()
})
