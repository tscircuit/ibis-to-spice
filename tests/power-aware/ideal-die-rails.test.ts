import { expect, test } from "bun:test"
import { convertIbisModelToSpice } from "../../lib"
import { dieRailInput, dieRailSource } from "../fixtures/die-rails"
import { withPowerAwareKeywords } from "../fixtures/power-aware"

/** The netlist without the source hash comment, with the subcircuit name replaced. */
function netlistBody(source: string): string {
  const [, header, ...rest] = source.split("\n")
  const name = header.split(" ")[1]
  return [header, ...rest].join("\n").replaceAll(name, "NAME")
}

test("with ideal-bias die rails, power-aware drivers convert as without the keywords", () => {
  const { definition, run } = dieRailInput()
  const text = withPowerAwareKeywords({ source: dieRailSource })
  const converted = convertIbisModelToSpice(
    text,
    { ...definition, source: { content: text } },
    run,
  )
  const plain = convertIbisModelToSpice(dieRailSource, definition, run)
  // Every rail is pinned by VDIE, so the rails hold their nominal voltages.
  for (const rail of converted.metadata.packageRails!.railPins)
    expect(rail.dieBiasSource).toBeDefined()
  expect(netlistBody(converted.source)).toBe(netlistBody(plain.source))
  expect(converted.warnings).toEqual(plain.warnings)
})
