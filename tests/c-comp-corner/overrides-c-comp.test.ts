import { expect, test } from "bun:test"
import { convertIbisBuffer, parseIbis } from "../../lib"
import { inputModelSource } from "../fixtures/input-model"

test("[C Comp Corner] gives C_comp at the slow and fast corners", () => {
  const document = parseIbis(
    inputModelSource({
      parameters: "C_comp 1p 1p 1p",
      keywords: "[C Comp Corner]\nC_comp 2p 3p 4p",
    }),
  )
  const ccomp = (corner: "typical" | "minimum" | "maximum") =>
    convertIbisBuffer(document, "RX", { corner, mode: "input" })
      .source.split("\n")
      .find((line) => line.startsWith("Ccomp "))
  expect(ccomp("typical")).toBe("Ccomp PAD VSS 2e-12")
  expect(ccomp("minimum")).toBe("Ccomp PAD VSS 3e-12")
  expect(ccomp("maximum")).toBe("Ccomp PAD VSS 4e-12")
})
