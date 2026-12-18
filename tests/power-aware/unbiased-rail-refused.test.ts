import { expect, test } from "bun:test"
import { convertIbisModelToSpice } from "../../lib"
import { dieRailInput, dieRailSource } from "../fixtures/die-rails"
import {
  POWER_AWARE_REFUSAL,
  withPowerAwareKeywords,
} from "../fixtures/power-aware"

test("power-aware drivers are refused when an ideal-bias rail has no resistance to bias", () => {
  const { definition, run } = dieRailInput()
  // R_pkg 0 leaves a DC path through the package, so no VDIE pins the die rail.
  const text = withPowerAwareKeywords({
    source: dieRailSource.replace("R_pkg 0.2 0.2 0.2", "R_pkg 0 0 0"),
  })
  expect(() =>
    convertIbisModelToSpice(
      text,
      { ...definition, source: { content: text } },
      run,
    ),
  ).toThrow(
    expect.objectContaining({
      code: "unsupported_power_aware",
      message: expect.stringContaining(POWER_AWARE_REFUSAL),
    }),
  )
})
