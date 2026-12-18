import { expect, test } from "bun:test"
import { convertIbisBuffer, parseIbis } from "../../lib"
import { inputModelSource } from "../fixtures/input-model"
import { ODT_SUBMODEL } from "../fixtures/odt-submodel"

test("an Input model with an ODT submodel converts like one with the summed clamp table", () => {
  const folded = parseIbis(
    inputModelSource({
      keywords: "[Add Submodel]\nODT60 All",
      trailer: ODT_SUBMODEL,
    }),
  )
  const written = parseIbis(
    inputModelSource({}).replace(
      "[POWER Clamp]\n-1.2 10m 8m 12m\n0 0 0 0\n1.2 0 0 0",
      "[POWER Clamp]\n-1.2 50m 46m 54m\n0 20m 19m 21m\n0.6 10m 9.5m 10.5m\n1.2 0 0 0\n2.4 -20m -19m -21m",
    ),
  )
  for (const corner of ["typical", "minimum", "maximum"] as const)
    expect(
      convertIbisBuffer(folded, "RX", { corner, mode: "input" }).source,
    ).toBe(convertIbisBuffer(written, "RX", { corner, mode: "input" }).source)
})
