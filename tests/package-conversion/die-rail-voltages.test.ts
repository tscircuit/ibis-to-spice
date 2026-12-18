import { test } from "bun:test"
import assert from "node:assert/strict"
import { convert, run, source, switchingInput } from "../fixtures/switching"

test("a die rail voltage replaces the model's own ideal die bias", () => {
  const input = switchingInput()
  const packaged = source
    .replace("R_pkg 0 0 0", "R_pkg 1 2 3")
    .replace("L_pkg 0 0 0", "L_pkg 1n 2n 3n")
    .replace("[Voltage Range] 1.5 1.5 1.5", "[Voltage Range] 1.5 1.4 1.6")
  const next = run({ input, bits: "0", interval: "5ns" })
  const maximum = { ...next.definition, corner: "maximum" as const }
  const own = convert({ next: { ...next, definition: maximum }, text: packaged })
  assert.match(own.source, /VDIE1 DIE1 0 1\.6\n/)
  const set = convert({
    next: {
      ...next,
      definition: { ...maximum, dieRailVoltages: { VDD: 1.575 } },
    },
    text: packaged,
  })
  assert.match(set.source, /VDIE1 DIE1 0 1\.575\n/)
  assert.doesNotMatch(set.source, /VDIE1 DIE1 0 1\.6\n/)
})
