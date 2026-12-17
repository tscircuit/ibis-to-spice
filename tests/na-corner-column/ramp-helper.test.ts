import { expect, test } from "bun:test"
import { ibisCornerValue, parseIbis } from "../../lib"
import { naCornerModel } from "../fixtures/na-corner-model"

test("ibisCornerValue reads an NA maximum ramp as its typical ramp", () => {
  const { ramp } = parseIbis(naCornerModel({ otherCorners: "NA" })).getBuffer(
    "driver",
  )
  expect(ibisCornerValue({ values: ramp?.rising, corner: "maximum" })).toEqual({
    voltage: 0.45,
    timeSeconds: 0.24e-9,
  })
})
