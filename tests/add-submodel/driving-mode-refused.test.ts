import { expect, test } from "bun:test"
import { parseIbis } from "../../lib"
import { inputModelSource } from "../fixtures/input-model"
import { ODT_SUBMODEL } from "../fixtures/odt-submodel"

test("a Driving submodel is refused", () => {
  const document = parseIbis(
    inputModelSource({
      keywords: "[Add Submodel]\nODT60 Driving",
      trailer: ODT_SUBMODEL,
    }),
  )
  expect(() => document.getBuffer("RX")).toThrow(
    expect.objectContaining({
      code: "unsupported_submodel",
      message:
        "RX: [Add Submodel] ODT60 mode Driving is not supported; only Non-Driving or All",
    }),
  )
})
