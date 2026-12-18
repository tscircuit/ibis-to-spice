import { expect, test } from "bun:test"
import { parseIbis } from "../../lib"
import { inputModelSource } from "../fixtures/input-model"

test("a [C Comp Corner] without a C_comp row is refused", () => {
  const document = parseIbis(
    inputModelSource({ keywords: "[C Comp Corner]\n| nothing here" }),
  )
  expect(() => document.getBuffer("RX")).toThrow(
    expect.objectContaining({
      code: "invalid_c_comp_corner",
      message: "RX: [C Comp Corner] has no C_comp row",
    }),
  )
})
