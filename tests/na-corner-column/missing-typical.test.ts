import { expect, test } from "bun:test"
import { convertIbisBuffer, parseIbis } from "../../lib"

test("a value without a typical column fails at the maximum corner", () => {
  const document = parseIbis(
    "[IBIS Ver] 4.2\n[Model] IN\nModel_type Input\nC_comp NA 1p 1p\n[Voltage Range] 1.5 1.4 1.6\n[End]\n",
  )
  expect(() =>
    convertIbisBuffer(document, "IN", { mode: "input", corner: "maximum" }),
  ).toThrow("C_comp has no typical value")
})
