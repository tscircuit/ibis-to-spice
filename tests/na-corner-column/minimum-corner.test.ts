import { expect, test } from "bun:test"
import { naCornerNetlist } from "../fixtures/na-corner-netlist"

test("a packaged model with NA minimum columns converts like its typical values", () => {
  expect(naCornerNetlist({ otherCorners: "NA", corner: "minimum" })).toBe(
    naCornerNetlist({ otherCorners: "typical", corner: "minimum" }),
  )
})
