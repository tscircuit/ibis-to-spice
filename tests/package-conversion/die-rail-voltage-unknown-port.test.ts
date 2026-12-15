import { test } from "bun:test"
import assert from "node:assert/strict"
import { convert, run, source, switchingInput } from "../fixtures/switching"

test("a die rail voltage must name a reference rail port", () => {
  const input = switchingInput()
  const next = run({ input, bits: "0", interval: "5ns" })
  assert.throws(
    () =>
      convert({
        next: {
          ...next,
          definition: { ...next.definition, dieRailVoltages: { NOPE: 1.2 } },
        },
        text: source.replace("R_pkg 0 0 0", "R_pkg 1 2 3"),
      }),
    {
      code: "invalid_die_rail_voltage",
      message: "NOPE: die rail voltages apply to reference rail ports",
    },
  )
})
