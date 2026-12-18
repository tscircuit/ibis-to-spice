import { expect, test } from "bun:test"
import { convertIbisBuffer, parseIbis, type IbisDocument } from "../../lib"
import { inputModelSource } from "../fixtures/input-model"

/** The C_comp cards of the RX model's input netlist. */
function cCompCards({
  document,
  separateReferences,
}: {
  document: IbisDocument
  separateReferences: boolean
}) {
  return convertIbisBuffer(document, "RX", {
    mode: "input",
    separateReferences,
  })
    .source.split("\n")
    .filter((line) => line.startsWith("Ccomp"))
}

test("each split C_comp part connects the pad to its own rail", () => {
  const document = parseIbis(
    inputModelSource({
      modelType: "I/O",
      parameters: [
        "C_comp_pullup 0.1p 0.1p 0.1p",
        "C_comp_pulldown 0.2p 0.2p 0.2p",
        "C_comp_power_clamp 0.3p 0.3p 0.3p",
        "C_comp_gnd_clamp 0.4p 0.4p 0.4p",
      ].join("\n"),
      keywords:
        "[Pullup]\n-1.2 1m 1m 1m\n1.2 -1m -1m -1m\n[Pulldown]\n-1.2 -1m -1m -1m\n1.2 1m 1m 1m",
    }),
  )
  expect(cCompCards({ document, separateReferences: true })).toEqual([
    "Ccomp_pu PAD PU_REF 1e-13",
    "Ccomp_pd PAD PD_REF 2e-13",
    "Ccomp_pc PAD PC_REF 3e-13",
    "Ccomp_gc PAD GC_REF 4e-13",
  ])
  expect(cCompCards({ document, separateReferences: false })).toEqual([
    "Ccomp_pu PAD VDD 1e-13",
    "Ccomp_pd PAD VSS 2e-13",
    "Ccomp_pc PAD VDD 3e-13",
    "Ccomp_gc PAD VSS 4e-13",
  ])
})
