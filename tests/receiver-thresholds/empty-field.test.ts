import { expect, test } from "bun:test"
import { parseIbis } from "../../lib"
import { inputModelSource } from "../fixtures/input-model"

test("a [Receiver Thresholds] field with no value is refused", () => {
  const document = parseIbis(
    inputModelSource({ keywords: "[Receiver Thresholds]\nVth =" }),
  )
  expect(() => document.getBuffer("RX")).toThrow(
    expect.objectContaining({
      code: "invalid_receiver_thresholds",
      message: "RX: [Receiver Thresholds] vth has no value",
    }),
  )
})
