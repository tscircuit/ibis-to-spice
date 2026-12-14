import { cornerValue } from "./parse-ibis"
import {
  type FixtureVoltageTable,
  STEADY_STATE_TOLERANCE,
  type SwitchingCoefficientSamples,
  WAVEFORM_FIXTURE_COUNT,
  type WaveformEdge,
} from "./switching-waveform"
import type { IbisBuffer, IbisCorner } from "./types"

/** Require both incoming fixture voltages and weights to stay idle through the join. */
export function hasIdlePrefix({
  buffer,
  corner,
  edge,
  coefficients,
  previous,
  overlap,
}: {
  buffer: IbisBuffer
  corner: IbisCorner
  edge: WaveformEdge
  coefficients: SwitchingCoefficientSamples
  previous: SwitchingCoefficientSamples[number]
  overlap: number
}): boolean {
  const joinIndex = coefficients.findIndex(([time]) => time >= overlap)
  if (joinIndex < 0) return false
  const initial = Number(edge === "falling")
  for (const [, up, down] of coefficients.slice(0, joinIndex + 1)) {
    if (
      !(
        Math.max(
          Math.abs(up - initial),
          Math.abs(down - (1 - initial)),
          Math.abs(up - previous[1]),
          Math.abs(down - previous[2]),
        ) <= STEADY_STATE_TOLERANCE
      )
    )
      return false
  }
  const fixtures = buffer.waveforms
    .filter((w) => w.kind === edge)
    .slice(0, WAVEFORM_FIXTURE_COUNT)
  if (fixtures.length !== WAVEFORM_FIXTURE_COUNT) return false
  return fixtures.every((w) => {
    const table = w.data.map(
      ([time, ...values]): FixtureVoltageTable[number] => [
        time,
        cornerValue(values, corner, edge),
      ],
    )
    const start = table[0][1]
    const swing = Math.abs(table[table.length - 1][1] - start)
    const stop = table.findIndex(([time]) => time >= overlap)
    return (
      swing > 0 &&
      stop >= 0 &&
      table
        .slice(0, stop + 1)
        .every(([, v]) => Math.abs(v - start) <= STEADY_STATE_TOLERANCE * swing)
    )
  })
}
