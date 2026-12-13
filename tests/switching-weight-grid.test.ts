import { expect, test } from "bun:test"
import { type IbisBuffer, type IbisWaveform, switchingWeights } from "../lib"

// Unit conductances on the pulls and the load give Vpad = (Vfixture + Ku) / 2.
function risingFixture(voltage: number, times: number[]): IbisWaveform {
  return {
    kind: "rising",
    resistance: 1,
    fixtureVoltage: [voltage, voltage, voltage],
    data: times.map((t) => [t, voltage / 2, (voltage + t / 4) / 2, null]),
  }
}

test("read each voltage once when interpolating distinct time grids", () => {
  const buffer: IbisBuffer = {
    name: "Driver",
    type: "output",
    voltage: [1, 1, 1],
    capacitance: [0, 0, 0],
    pullup: [
      [0, 0, 0, 0],
      [1, -1, -1, -1],
    ],
    pulldown: [
      [0, 0, 0, 0],
      [1, 1, 1, 1],
    ],
    waveforms: [risingFixture(0, [0, 2, 4]), risingFixture(1, [0, 1, 3, 4])],
  }

  // Count reads of the minimum column instead of relying on wall-clock time.
  const rows = buffer.waveforms.flatMap((wave) => wave.data)
  let reads = 0
  for (const row of rows) {
    const minimum = row[2]
    Object.defineProperty(row, 2, {
      get() {
        reads++
        return minimum
      },
    })
  }

  const weights = switchingWeights(buffer, "minimum", "rising")
  expect(weights.map(([t]) => t)).toEqual([0, 1, 2, 3, 4])
  for (const [t, ku, kd] of weights) {
    expect(ku).toBeCloseTo(t / 4, 12)
    expect(kd).toBeCloseTo(1 - t / 4, 12)
  }
  expect(reads).toBe(rows.length)
})
