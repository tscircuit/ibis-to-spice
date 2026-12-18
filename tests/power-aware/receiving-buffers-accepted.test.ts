import { expect, test } from "bun:test"
import { convertIbisModelToSpice } from "../../lib"
import { dieRailInput, dieRailSource } from "../fixtures/die-rails"
import { withPowerAwareKeywords } from "../fixtures/power-aware"

test("receiving and disabled buffers of a power-aware model are not refused", () => {
  const { definition, run } = dieRailInput()
  const text = withPowerAwareKeywords({ source: dieRailSource })
  const pinStates = Object.fromEntries(
    Object.keys(run.pinStates).map((port, index) => [
      port,
      index % 2 === 0
        ? { mode: "input" as const }
        : { mode: "output" as const, enabled: false },
    ]),
  )
  const converted = convertIbisModelToSpice(
    text,
    { ...definition, source: { content: text }, packageDieRails: "package" },
    { ...run, pinStates, stimuli: {} },
  )
  expect(converted.warnings.some((w) => w.includes("[ISSO PU]"))).toBe(false)
})
