import { test } from "bun:test"
import assert from "node:assert/strict"
import { convert, run, source, switchingInput } from "../fixtures/switching"

test("a die rail voltage needs ideal die biases", () => {
  const input = switchingInput()
  const next = run({ input, bits: "0", interval: "5ns" })
  assert.throws(
    () =>
      convert({
        next: {
          ...next,
          definition: {
            ...next.definition,
            packageDieRails: "package",
            dieRailVoltages: { VDD: 1.2 },
          },
        },
        text: source.replace("R_pkg 0 0 0", "R_pkg 1 2 3"),
      }),
    {
      code: "invalid_die_rail_voltage",
      message: 'VDD: die rail voltages need packageDieRails "ideal-bias"',
    },
  )
})
