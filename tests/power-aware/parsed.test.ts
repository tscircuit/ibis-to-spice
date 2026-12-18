import { expect, test } from "bun:test"
import { ibisNumber, parseIbis } from "../../lib"
import { withPowerAwareKeywords } from "../fixtures/power-aware"
import { source } from "../fixtures/switching"

test("[ISSO PD], [ISSO PU] and [Composite Current] are read in either spelling", () => {
  for (const spelling of [" ", "_"] as const) {
    const buffer = parseIbis(
      withPowerAwareKeywords({ source, spelling }),
    ).getBuffer("driver")
    expect(buffer.powerAware).toEqual({
      issoPulldown: [
        [-1.5, 0.09, 0.085, 0.095],
        [0, 0.06, 0.057, 0.063],
        [1.5, 0, 0, 0],
      ],
      issoPullup: [
        [-1.5, -0.09, -0.085, -0.095],
        [0, -0.06, -0.057, -0.063],
        [1.5, 0, 0, 0],
      ],
    })
    expect(buffer.waveforms.map((wave) => wave.kind)).toEqual([
      "rising",
      "rising",
      "falling",
      "falling",
    ])
    for (const wave of buffer.waveforms) {
      expect(wave.data).toHaveLength(8)
      const peak = wave.kind === "rising" ? 0.02 : 0.005
      expect(wave.compositeCurrent).toEqual([
        [0, 0.001, 0.001, 0.001],
        [ibisNumber("0.4n")!, peak, 0.019, 0.021],
        [4e-9, 0.001, 0.001, 0.001],
      ])
    }
  }
})
