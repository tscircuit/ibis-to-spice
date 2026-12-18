import { expect, test } from "bun:test"
import { parseIbis } from "../../lib"
import { inputModelSource } from "../fixtures/input-model"

test("a model with [C Comp Corner] is refused", () => {
  const document = parseIbis(
    inputModelSource({
      parameters: "C_comp 1p 1p 1p",
      keywords: "[C Comp Corner]\nC_comp 1p 3p 2p",
    }),
  )
  expect(() => document.getBuffer("RX")).toThrow(
    "RX: [c comp corner] is not supported",
  )
})
