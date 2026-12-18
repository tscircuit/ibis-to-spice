import { expect, test } from "bun:test"
import { parseIbis } from "../../lib"
import { inputModelSource } from "../fixtures/input-model"

test("an [Add Submodel] row naming no [Submodel] is refused", () => {
  const document = parseIbis(
    inputModelSource({ keywords: "[Add Submodel]\nODT60 Non-Driving" }),
  )
  expect(() => document.getBuffer("RX")).toThrow(
    expect.objectContaining({
      code: "missing_submodel",
      message: "RX: [Submodel] ODT60 was not found",
    }),
  )
})
