import { expect, test } from "bun:test"
import { parseIbis } from "../../lib"
import { inputModelSource } from "../fixtures/input-model"
import { ODT_SUBMODEL } from "../fixtures/odt-submodel"

test("a submodel with a pulse table is refused", () => {
  const document = parseIbis(
    inputModelSource({
      keywords: "[Add Submodel]\nODT60 Non-Driving",
      trailer: `${ODT_SUBMODEL}\n[GND Pulse Table]\n0 0 0 0\n1n 0.6 0.6 0.6`,
    }),
  )
  expect(() => document.getBuffer("RX")).toThrow(
    expect.objectContaining({
      code: "unsupported_submodel",
      message:
        "ODT60: [gnd pulse table] in a submodel is not supported; only static clamp tables",
    }),
  )
})
