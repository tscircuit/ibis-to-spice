import { expect, test } from "bun:test"
import {
  convertIbisComponentToSpice,
  convertIbisModelToSpice,
} from "../../lib"
import { withPowerAwareKeywords } from "../fixtures/power-aware"
import { source, switchingInput } from "../fixtures/switching"

const WARNING =
  "driver: [ISSO PU], [ISSO PD], [Composite Current] not applied; the driver is exact only while the supply on its pullup and pulldown rail terminals holds its nominal voltage"

test("a power-aware driver on the caller's rail terminals converts with a warning", () => {
  const text = withPowerAwareKeywords({ source })
  const { definition, run } = switchingInput()
  for (const packagePolicy of ["vendor", "omit"] as const) {
    const converted = convertIbisModelToSpice(
      text,
      { ...definition, source: { content: text }, packagePolicy },
      run,
    )
    const rails = converted.metadata.packageRails!
    expect(rails.buffers[0].nodes.pullup).toMatch(/^REF\d+$/)
    const plain = convertIbisModelToSpice(
      source,
      { ...definition, packagePolicy },
      run,
    )
    expect(converted.warnings).toEqual([...plain.warnings, WARNING])
  }
})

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
  expect(output.warnings).toContain(WARNING)
  const input = convertIbisComponentToSpice(text, {
    ...config,
    pins: { DQ: { pin: "1", mode: "input" as const } },
  })
  expect(input.warnings).not.toContain(WARNING)
})
