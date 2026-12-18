import { expect, test } from "bun:test"
import { parseIbis } from "../../lib"
import { withPowerAwareKeywords } from "../fixtures/power-aware"
import { source } from "../fixtures/switching"

test("a driver model with [ISSO PD], [ISSO PU] or [Composite Current] is refused", () => {
  const isso = parseIbis(
    withPowerAwareKeywords({ source, compositeCurrent: false }),
  )
  expect(() => isso.getBuffer("driver")).toThrow(
    "driver: [isso pd] is not supported",
  )
  const underscore = parseIbis(
    withPowerAwareKeywords({ source, compositeCurrent: false, spelling: "_" }),
  )
  expect(() => underscore.getBuffer("driver")).toThrow(
    "driver: [isso pd] is not supported",
  )
  const composite = parseIbis(withPowerAwareKeywords({ source, isso: false }))
  expect(() => composite.getBuffer("driver")).toThrow(
    "driver: [composite current] is not supported",
  )
})
