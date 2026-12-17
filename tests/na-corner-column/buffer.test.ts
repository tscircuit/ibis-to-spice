import { expect, test } from "bun:test"
import { convertIbisBuffer, parseIbis } from "../../lib"

/** A one-model input file whose C_comp columns are `comp`. */
function withComp(comp: string): string {
  return `[IBIS Ver] 4.2\n[Model] IN\nModel_type Input\nC_comp ${comp}\n[Voltage Range] 1.5 1.4 1.6\n[End]\n`
}

test("an NA minimum or maximum C_comp converts like its typical value", () => {
  const na = parseIbis(withComp("1p NA NA"))
  const typical = parseIbis(withComp("1p 1p 1p"))
  expect(
    convertIbisBuffer(na, "IN", { mode: "input", corner: "minimum" }).source,
  ).toBe(
    convertIbisBuffer(typical, "IN", { mode: "input", corner: "minimum" })
      .source,
  )
  expect(
    convertIbisBuffer(na, "IN", { mode: "input", corner: "maximum" }).source,
  ).toBe(
    convertIbisBuffer(typical, "IN", { mode: "input", corner: "maximum" })
      .source,
  )
})
