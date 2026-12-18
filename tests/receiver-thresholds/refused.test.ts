import { expect, test } from "bun:test"
import { parseIbis } from "../../lib"
import { inputModelSource } from "../fixtures/input-model"

test("a model with [Receiver Thresholds] is refused", () => {
  const document = parseIbis(
    inputModelSource({
      keywords:
        "[Receiver Thresholds]\nVth = 0.6V\nVinh_ac = 0.09V\nVinl_ac = -0.09V\nReference_supply Power_clamp_ref",
    }),
  )
  expect(() => document.getBuffer("RX")).toThrow(
    "RX: [receiver thresholds] is not supported",
  )
})
