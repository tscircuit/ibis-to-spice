import { findHoldIndex } from "./find-hold-index"
import { fixtureDeviation } from "./fixture-deviation"
import { getHoldError } from "./get-hold-error"
import { cornerValue } from "./parse-ibis"
import { settledIndex } from "./settled-index"
import {
  type FixtureVoltageTable,
  STEADY_STATE_TOLERANCE,
  type SwitchingCoefficientSamples,
  WAVEFORM_FIXTURE_COUNT,
  type WaveformEdge,
} from "./switching-waveform"
import type { IbisBuffer, IbisCorner } from "./types"

export { hasIdlePrefix } from "./has-idle-prefix"
export {
  STEADY_STATE_TOLERANCE,
  type SwitchingCoefficientSamples,
  type WaveformEdge,
} from "./switching-waveform"

/** Evidence for fixture voltage settlement over the discarded portion of an edge. */
interface SwitchingFixture {
  resistanceOhms: number
  fixtureVoltageVolts: number
  toleranceVolts: number
  maxDeviationVolts: number
}

/** Evidence for truncating a settled waveform tail. */
export interface WaveformTailTruncation {
  /** Longest overlap with a verified idle prefix of the following waveform. */
  maxLeadingOverlapSeconds?: number
  physicalPin: string
  model: string
  edge: WaveformEdge
  originalDurationSeconds: number
  cutoffTimeSeconds: number
  coefficientTolerance: number
  maxCoefficientDeviation: number
  maxCoefficientHoldError: number
  fixtures: SwitchingFixture[]
}

/** Check measured fixture voltages and derived switching coefficients over the full waveform tail. */
export function findWaveformTailTruncation({
  buffer,
  corner,
  edge,
  coefficientSamples,
  physicalPin,
}: {
  buffer: IbisBuffer
  corner: IbisCorner
  edge: WaveformEdge
  coefficientSamples: SwitchingCoefficientSamples
  physicalPin: string
}): WaveformTailTruncation | undefined {
  const pullup = Number(edge === "rising")
  const pulldown = 1 - pullup
  const deviations = coefficientSamples.map((row) =>
    Math.max(Math.abs(row[1] - pullup), Math.abs(row[2] - pulldown)),
  )
  const index = settledIndex({ deviations, limit: STEADY_STATE_TOLERANCE })
  if (index === coefficientSamples.length) return undefined
  let timeSeconds = coefficientSamples[index][0]
  const waveforms = buffer.waveforms
    .filter((waveform) => waveform.kind === edge)
    .slice(0, WAVEFORM_FIXTURE_COUNT)
  const tables = waveforms.map((waveform) =>
    waveform.data.map(([seconds, ...voltages]): FixtureVoltageTable[number] => [
      seconds,
      cornerValue(voltages, corner, edge),
    ]),
  )
  for (const table of tables) {
    const final = table[table.length - 1][1]
    const limit = STEADY_STATE_TOLERANCE * Math.abs(final - table[0][1])
    const start = settledIndex({
      deviations: table.map((row) => Math.abs(row[1] - final)),
      limit,
    })
    timeSeconds = Math.max(timeSeconds, table[start][0])
  }
  const cut = findHoldIndex({ coefficientSamples, timeSeconds })
  if (cut < 0) return undefined
  const [cutoffTimeSeconds] = coefficientSamples[cut]
  const maxCoefficientHoldError = getHoldError({
    coefficientSamples,
    index: cut,
  })
  return {
    physicalPin,
    model: buffer.name,
    edge,
    originalDurationSeconds:
      coefficientSamples[coefficientSamples.length - 1][0],
    cutoffTimeSeconds,
    coefficientTolerance: STEADY_STATE_TOLERANCE,
    maxCoefficientDeviation: Math.max(...deviations.slice(cut)),
    maxCoefficientHoldError,
    fixtures: tables.map((table, i) => ({
      resistanceOhms: waveforms[i].resistance,
      fixtureVoltageVolts: cornerValue(
        waveforms[i].fixtureVoltage,
        corner,
        "V_fixture",
      ),
      toleranceVolts:
        STEADY_STATE_TOLERANCE *
        Math.abs(table[table.length - 1][1] - table[0][1]),
      maxDeviationVolts: fixtureDeviation({
        table,
        timeSeconds: cutoffTimeSeconds,
      }),
    })),
  }
}
