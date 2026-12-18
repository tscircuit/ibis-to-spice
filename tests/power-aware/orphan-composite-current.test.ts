import { expect, test } from "bun:test"
import { parseIbis } from "../../lib"
import { source } from "../fixtures/switching"

const COMPOSITE = "[Composite Current]\n0n 1m 1m 1m\n1n 2m 2m 2m\n"

test("a [Composite Current] that does not follow a waveform is refused", () => {
  for (const text of [
    source.replace("[Ramp]", `${COMPOSITE}[Ramp]`),
    source.replace("[End]", `${COMPOSITE}${COMPOSITE}[End]`),
  ])
    expect(() => parseIbis(text).getBuffer("driver")).toThrow(
      expect.objectContaining({
        code: "invalid_composite_current",
        message:
          "driver: [Composite Current] must follow a [Rising Waveform] or [Falling Waveform]",
      }),
    )
})
