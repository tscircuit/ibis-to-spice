import { test } from "bun:test"
import assert from "node:assert/strict"
import { convert, run, source, switchingInput } from "../fixtures/switching"

test("a die rail voltage on a power pin no buffer uses fails with ball counts", () => {
  const input = switchingInput()
  const next = run({ input, bits: "0", interval: "5ns" })
  assert.throws(
    () =>
      convert({
        next: {
          ...next,
          definition: {
            ...next.definition,
            pinMap: { ...next.definition.pinMap, "4": "VDDQ" },
            references: { "1": { pullup: "VDD", powerClamp: "VDD" } },
            packageBallCounts: { "2": 1 },
            dieRailVoltages: { VDDQ: 1.5 },
          },
        },
        text: source
          .replace("R_pkg 0 0 0", "R_pkg 1 2 3")
          .replace("3 VSS GND", "3 VSS GND\n4 VDDQ POWER"),
      }),
    {
      code: "invalid_die_rail_voltage",
      message:
        "VDDQ: die rail voltages apply to ports a buffer uses as a reference",
    },
  )
})
