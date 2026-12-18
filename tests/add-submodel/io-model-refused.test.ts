import { expect, test } from "bun:test"
import { parseIbis } from "../../lib"
import { inputModelSource } from "../fixtures/input-model"
import { ODT_SUBMODEL } from "../fixtures/odt-submodel"

test("an I/O model with a Non-Driving submodel is refused", () => {
  const document = parseIbis(
    inputModelSource({
      modelType: "I/O",
      keywords: "[Add Submodel]\nODT60 Non-Driving",
      trailer: ODT_SUBMODEL,
    }),
  )
  expect(() => document.getBuffer("RX")).toThrow(
    expect.objectContaining({
      code: "unsupported_submodel",
      message:
        "RX: [Add Submodel] is supported only for Input models, not Model_type i/o",
    }),
  )
})
