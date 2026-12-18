import { expect, test } from "bun:test"
import {
  convertIbisBuffer,
  parseIbis,
  type IbisCorner,
  type IbisDocument,
} from "../../lib"
import { inputModelSource } from "../fixtures/input-model"

/** The C_comp card of the RX model's input netlist at one corner. */
function cCompCard({
  document,
  corner,
}: {
  document: IbisDocument
  corner: IbisCorner
}) {
  return convertIbisBuffer(document, "RX", { corner, mode: "input" })
    .source.split("\n")
    .find((line) => line.startsWith("Ccomp "))
}

test("[C Comp Corner] gives C_comp at the slow and fast corners", () => {
  const document = parseIbis(
    inputModelSource({
      parameters: "C_comp 1p 1p 1p",
      keywords: "[C Comp Corner]\nC_comp 2p 3p 4p",
    }),
  )
  expect(cCompCard({ document, corner: "typical" })).toBe("Ccomp PAD VSS 2e-12")
  expect(cCompCard({ document, corner: "minimum" })).toBe("Ccomp PAD VSS 3e-12")
  expect(cCompCard({ document, corner: "maximum" })).toBe("Ccomp PAD VSS 4e-12")
})
