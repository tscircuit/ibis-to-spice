import { expect, test } from "bun:test"
import { convertIbisBuffer, parseIbis } from "../../lib"
import { inputModelSource } from "../fixtures/input-model"

test("[C Comp Corner] can give split C_comp parts per corner", () => {
  const document = parseIbis(
    inputModelSource({
      parameters: "C_comp 1p 1p 1p",
      keywords:
        "[C Comp Corner]\nC_comp_power_clamp 1p 2p 3p\nC_comp_gnd_clamp 4p 5p 6p",
    }),
  )
  const capacitors = convertIbisBuffer(document, "RX", {
    corner: "maximum",
    mode: "input",
  })
    .source.split("\n")
    .filter((line) => line.startsWith("Ccomp"))
  expect(capacitors).toEqual([
    "Ccomp_pc PAD VDD 3e-12",
    "Ccomp_gc PAD VSS 6e-12",
  ])
})
