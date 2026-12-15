import { test } from "bun:test"
import assert from "node:assert/strict"
import { convert, run, source, switchingInput } from "../fixtures/switching"

test("a die rail voltage changes the subcircuit name", () => {
  const input = switchingInput()
  const packaged = source.replace("R_pkg 0 0 0", "R_pkg 1 2 3")
  const next = run({ input, bits: "0", interval: "5ns" })
  const own = convert({ next, text: packaged })
  const set = convert({
    next: {
      ...next,
      definition: { ...next.definition, dieRailVoltages: { VDD: 1.2 } },
    },
    text: packaged,
  })
  const subcircuitName = /^\.subckt (\S+)/m
  assert.notEqual(
    set.source.match(subcircuitName)?.[1],
    own.source.match(subcircuitName)?.[1],
  )
})
