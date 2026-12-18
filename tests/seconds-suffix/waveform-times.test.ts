import { expect, test } from "bun:test"
import { parseIbis } from "../../lib"

test("a V-t table with uppercase S times parses like one with lowercase s", () => {
  const source = (unit: string) => `[IBIS Ver] 7.0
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
  const upper = parseIbis(source("S")).getBuffer("OUT").waveforms
  const lower = parseIbis(source("s")).getBuffer("OUT").waveforms
  expect(upper).toEqual(lower)
  expect(upper[0].data.map((row) => row[0])).toEqual([0, 0.5e-9, 1e-9])
})
