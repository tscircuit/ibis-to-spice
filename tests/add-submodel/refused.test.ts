import { expect, test } from "bun:test"
import { parseIbis } from "../../lib"
import { inputModelSource } from "../fixtures/input-model"
import { ODT_SUBMODEL } from "../fixtures/odt-submodel"

test("an Input model with a Non-Driving ODT submodel is refused", () => {
  const document = parseIbis(
    inputModelSource({
      keywords: "[Add Submodel]\nODT60 Non-Driving",
      trailer: ODT_SUBMODEL,
    }),
  )
  // The [Submodel] definition is read as part of the [Model] before it.
  expect(() => document.getBuffer("RX")).toThrow(
    "RX: [add submodel] is not supported",
  )
  const withoutReference = parseIbis(
    inputModelSource({ trailer: ODT_SUBMODEL }),
  )
  expect(() => withoutReference.getBuffer("RX")).toThrow(
    "RX: [submodel] is not supported",
  )
})
