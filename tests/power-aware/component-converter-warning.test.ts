import { expect, test } from "bun:test"
import { convertIbisComponentToSpice } from "../../lib"
import {
  POWER_AWARE_WARNING,
  withPowerAwareKeywords,
} from "../fixtures/power-aware"
import { source } from "../fixtures/switching"

test("the component converter warns for a power-aware output", () => {
  const text = withPowerAwareKeywords({ source })
  const config = {
    component: "fixture",
    power: { vdd: "VDD", vss: "VSS" },
    packageModel: "none" as const,
  }
  const output = convertIbisComponentToSpice(text, {
    ...config,
    pins: {
      DQ: {
        pin: "1",
        mode: "output" as const,
        stimulus: { type: "clock" as const, period: "10ns", duration: "20ns" },
      },
    },
  })
  expect(output.warnings).toContain(POWER_AWARE_WARNING)
  const input = convertIbisComponentToSpice(text, {
    ...config,
    pins: { DQ: { pin: "1", mode: "input" as const } },
  })
  expect(input.warnings).not.toContain(POWER_AWARE_WARNING)
})
