import { expect, test } from "bun:test"
import { parseIbis } from "../../lib"
import { inputModelSource } from "../fixtures/input-model"

test("a C_comp_ parameter that names no rail is refused", () => {
  const document = parseIbis(
    inputModelSource({ parameters: "C_comp_pad 1p 1p 1p" }),
  )
  expect(() => document.getBuffer("RX")).toThrow(
    expect.objectContaining({
      code: "unsupported_feature",
      message: "RX: c_comp_pad is not a split C_comp parameter",
    }),
  )
})
