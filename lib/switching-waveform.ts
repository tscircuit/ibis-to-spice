import type { IbisBuffer } from "./types"

/** Time in seconds and measured pullup and pulldown coefficients. */
export type SwitchingCoefficientSamples = Array<
  [seconds: number, pullup: number, pulldown: number]
>

/** Samples from a fixture at one selected IBIS corner. */
export type FixtureVoltageTable = Array<[seconds: number, voltage: number]>

/** Measured transition direction in an IBIS waveform. */
export type WaveformEdge = IbisBuffer["waveforms"][number]["kind"]

/** Use the same two fixtures as the switching coefficient solver. */
export const WAVEFORM_FIXTURE_COUNT = 2
/** A tail is settled within 1% of the fixture swing and within 0.01 in switching coefficient. */
export const STEADY_STATE_TOLERANCE = 0.01
