import { expect, test } from "bun:test"
import { parseIbis } from "../../lib"
import { inputModelSource } from "../fixtures/input-model"

test("a model with split C_comp_* parameters is refused", () => {
  const document = parseIbis(
    inputModelSource({
      parameters:
        "C_comp_power_clamp 0.4p 0.3p 0.5p\nC_comp_gnd_clamp 0.4p 0.3p 0.5p",
    }),
  )
  expect(() => document.getBuffer("RX")).toThrow(
    "RX: split C_comp parameters are not supported",
  )
})
