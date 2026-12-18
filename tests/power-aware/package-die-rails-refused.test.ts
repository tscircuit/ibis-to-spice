import { expect, test } from "bun:test"
import { convertIbisModelToSpice } from "../../lib"
import { dieRailInput, dieRailSource } from "../fixtures/die-rails"
import {
  POWER_AWARE_REFUSAL,
  withPowerAwareKeywords,
} from "../fixtures/power-aware"

test("power-aware drivers are refused when the package feeds their die rails", () => {
  const { definition, run } = dieRailInput()
  const text = withPowerAwareKeywords({ source: dieRailSource })
  expect(() =>
    convertIbisModelToSpice(
      text,
      { ...definition, source: { content: text }, packageDieRails: "package" },
      run,
    ),
  ).toThrow(
    expect.objectContaining({
      code: "unsupported_power_aware",
      message: expect.stringContaining(POWER_AWARE_REFUSAL),
    }),
  )
  // Without the keywords the same definition converts.
  expect(() =>
    convertIbisModelToSpice(
      dieRailSource,
      { ...definition, packageDieRails: "package" },
      run,
    ),
  ).not.toThrow()
})
