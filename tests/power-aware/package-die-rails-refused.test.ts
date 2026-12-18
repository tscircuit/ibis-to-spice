import { expect, test } from "bun:test"
import { convertIbisModelToSpice } from "../../lib"
import { dieRailInput, dieRailSource } from "../fixtures/die-rails"
import { withPowerAwareKeywords } from "../fixtures/power-aware"

const refused = expect.objectContaining({
  code: "unsupported_power_aware",
  message: expect.stringContaining(
    "driver: [ISSO PU], [ISSO PD], [Composite Current] cannot be applied, and the pullup die rail of DQ0 (VDD) moves behind its package with no ideal die bias",
  ),
})

test("power-aware drivers are refused when the package feeds their die rails", () => {
  const { definition, run } = dieRailInput()
  const text = withPowerAwareKeywords({ source: dieRailSource })
  expect(() =>
    convertIbisModelToSpice(
      text,
      { ...definition, source: { content: text }, packageDieRails: "package" },
      run,
    ),
  ).toThrow(refused)
  // Without the keywords the same definition converts.
  expect(() =>
    convertIbisModelToSpice(
      dieRailSource,
      { ...definition, packageDieRails: "package" },
      run,
    ),
  ).not.toThrow()
})

test("power-aware drivers are refused when an ideal-bias rail has no resistance to bias", () => {
  const { definition, run } = dieRailInput()
  // R_pkg 0 leaves a DC path through the package, so no VDIE pins the die rail.
  const text = withPowerAwareKeywords({
    source: dieRailSource.replace("R_pkg 0.2 0.2 0.2", "R_pkg 0 0 0"),
  })
  expect(() =>
    convertIbisModelToSpice(text, { ...definition, source: { content: text } }, run),
  ).toThrow(refused)
})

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
