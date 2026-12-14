import { interpolate } from "./convert"
import type { FixtureVoltageTable } from "./switching-waveform"

/** Measure a fixture's largest remaining deviation from its final voltage. */
export function fixtureDeviation({
  table,
  timeSeconds,
}: {
  table: FixtureVoltageTable
  timeSeconds: number
}): number {
  const final = table[table.length - 1][1]
  const remaining = table
    .filter(([sampleTime]) => sampleTime >= timeSeconds)
    .map(([, voltage]) => voltage)
  const voltages = [interpolate(table, timeSeconds), ...remaining]
  return Math.max(...voltages.map((voltage) => Math.abs(voltage - final)))
}
