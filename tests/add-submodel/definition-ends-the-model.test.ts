import { expect, test } from "bun:test"
import { parseIbis } from "../../lib"
import { inputModelSource } from "../fixtures/input-model"
import { ODT_SUBMODEL } from "../fixtures/odt-submodel"

test("a [Submodel] definition after a [Model] is not read as part of it", () => {
  const document = parseIbis(inputModelSource({ trailer: ODT_SUBMODEL }))
  expect(document.getBuffer("RX")).toEqual(
    parseIbis(inputModelSource({})).getBuffer("RX"),
  )
})
