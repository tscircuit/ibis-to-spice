import { expect, test } from "bun:test"
import { naCornerNetlist } from "../fixtures/na-corner-netlist"

test("a packaged model with NA maximum columns converts like its typical values", () => {
  expect(naCornerNetlist({ otherCorners: "NA", corner: "maximum" })).toBe(
    naCornerNetlist({ otherCorners: "typical", corner: "maximum" }),
  )
})
