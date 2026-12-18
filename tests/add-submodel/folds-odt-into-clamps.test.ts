import { expect, test } from "bun:test"
import { parseIbis } from "../../lib"
import { inputModelSource } from "../fixtures/input-model"
import { ODT_SUBMODEL } from "../fixtures/odt-submodel"

test("a Non-Driving ODT submodel adds its current to an Input model's power clamp", () => {
  const buffer = parseIbis(
    inputModelSource({
      keywords: "[Add Submodel]\nODT60 Non-Driving",
      trailer: ODT_SUBMODEL,
    }),
  ).getBuffer("RX")
  expect(buffer.submodels).toEqual([{ name: "ODT60", mode: "non-driving" }])
  // Model clamp: -1.2 V -> 10 mA, 0 -> 0, 1.2 -> 0 (held beyond 1.2 V).
  // ODT: -1.2 -> 40 mA, 0 -> 20 mA, 0.6 -> 10 mA, 1.2 -> 0, 2.4 -> -20 mA.
  const typical = buffer.powerClamp!.map(([volts, amps]) => [volts, amps])
  const expected = [
    [-1.2, 50e-3],
    [0, 20e-3],
    [0.6, 10e-3],
    [1.2, 0],
    [2.4, -20e-3],
  ]
  expect(typical.length).toBe(expected.length)
  typical.forEach(([volts, amps], i) => {
    expect(volts).toBeCloseTo(expected[i][0], 12)
    expect(amps!).toBeCloseTo(expected[i][1], 12)
  })
  expect(buffer.powerClamp![0][2]).toBeCloseTo(46e-3, 12)
  expect(buffer.powerClamp![0][3]).toBeCloseTo(54e-3, 12)
  expect(buffer.groundClamp).toEqual(
    parseIbis(inputModelSource({})).getBuffer("RX").groundClamp,
  )
})
