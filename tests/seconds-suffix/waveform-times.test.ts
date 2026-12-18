import { expect, test } from "bun:test"
import { parseIbis } from "../../lib"

/** An output model whose rising waveform times end in `unit`. */
function waveformSource({ unit }: { unit: string }) {
  return `[IBIS Ver] 7.0
[Model] OUT
Model_type Output
C_comp 1p 1p 1p
[Voltage Range] 1.2 1.14 1.26
[Rising Waveform]
R_fixture = 50
V_fixture = 0
0.0${unit} 0 0 0
0.5n${unit} 0.6 0.6 0.6
1n${unit} 1.2 1.2 1.2
[End]
`
}

test("a V-t table with uppercase S times parses like one with lowercase s", () => {
  const upper = parseIbis(waveformSource({ unit: "S" })).getBuffer(
    "OUT",
  ).waveforms
  const lower = parseIbis(waveformSource({ unit: "s" })).getBuffer(
    "OUT",
  ).waveforms
  expect(upper).toEqual(lower)
  expect(upper[0].data.map((row) => row[0])).toEqual([0, 0.5e-9, 1e-9])
})
