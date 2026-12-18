import { expect, test } from "bun:test"
import { convertIbisModelToSpice } from "../../lib"
import {
  POWER_AWARE_WARNING,
  withPowerAwareKeywords,
} from "../fixtures/power-aware"
import { source, switchingInput } from "../fixtures/switching"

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
    expect(converted.warnings).toEqual([...plain.warnings, POWER_AWARE_WARNING])
  }
})
