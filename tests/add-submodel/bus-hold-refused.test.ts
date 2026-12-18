import { expect, test } from "bun:test"
import { parseIbis } from "../../lib"
import { inputModelSource } from "../fixtures/input-model"
import { ODT_SUBMODEL } from "../fixtures/odt-submodel"

test("a submodel that is not a Dynamic_clamp is refused", () => {
  const document = parseIbis(
    inputModelSource({
      keywords: "[Add Submodel]\nODT60 Non-Driving",
      trailer: ODT_SUBMODEL.replace("Dynamic_clamp", "Bus_hold"),
    }),
  )
  expect(() => document.getBuffer("RX")).toThrow(
    expect.objectContaining({
      code: "unsupported_submodel",
      message:
        "ODT60: Submodel_type bus_hold is not supported; only Dynamic_clamp",
    }),
  )
})
