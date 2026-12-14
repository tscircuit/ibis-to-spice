import { expect, test } from "bun:test"
import { ibisNumber, parseIbis } from "../lib"

test("waveform fixture reactive fields set to NA are treated as absent while nonzero values still fail", () => {
  const document = parseIbis(`[IBIS Ver] 7.2
[Model] Driver
Model_type Output
C_comp 1p 1p 1p
[Voltage Range] 1.2 1.1 1.3
[Rising Waveform]
R_fixture = 50OHM
V_fixture = 0
C_fixture = NA
L_fixture = NA
R_dut = NA
L_dut = NA
C_dut = NA
0 0 0 0
1n 1.2 1.1 1.3
[Falling Waveform]
R_fixture = 1K
V_fixture = 1.2v
C_fixture = 0pF
L_fixture = 0nH
0 1.2 1.1 1.3
1nS 0 0 0
[End]`)
  const buffer = document.getBuffer("Driver")
  expect(buffer.waveforms).toHaveLength(2)
  expect(buffer.waveforms[0].resistance).toBe(50)
  expect(buffer.waveforms[1].resistance).toBe(1000)
  expect(buffer.waveforms[1].data[1][0]).toBeCloseTo(1e-9, 18)

  const nonzero = parseIbis(`[IBIS Ver] 7.2
[Model] Driver
Model_type Output
C_comp 1p 1p 1p
[Voltage Range] 1.2 1.1 1.3
[Rising Waveform]
R_fixture = 50
V_fixture = 0
C_fixture = 5pF
0 0 0 0
1n 1.2 1.1 1.3
[End]`)
  expect(() => nonzero.getBuffer("Driver")).toThrow(
    expect.objectContaining({
      code: "unsupported_fixture",
      message: "Driver: nonzero c_fixture is not supported",
    }),
  )

  const emptyFixture = parseIbis(`[IBIS Ver] 7.2
[Model] Driver
Model_type Output
C_comp 1p 1p 1p
[Voltage Range] 1.2 1.1 1.3
[Rising Waveform]
R_fixture = 50
V_fixture = 0
C_fixture =
0 0 0 0
1n 1.2 1.1 1.3
[End]`)
  expect(() => emptyFixture.getBuffer("Driver")).toThrow(
    expect.objectContaining({
      code: "invalid_fixture",
      message: "Driver: missing c_fixture value",
    }),
  )
})

test("ibisNumber supports uppercase K kilo prefix and case-insensitive units while preserving M/m and f/F", () => {
  expect(ibisNumber("1K")).toBe(1e3)
  expect(ibisNumber("10Kohm")).toBe(1e4)
  expect(ibisNumber("50OHMS")).toBe(50)
  expect(ibisNumber("50ohm")).toBe(50)
  expect(ibisNumber("2.5mV")).toBeCloseTo(2.5e-3, 15)
  expect(ibisNumber("2.5M")).toBe(2.5e6)
  expect(ibisNumber("10nS")).toBeCloseTo(10e-9, 18)
  expect(ibisNumber("10f")).toBeCloseTo(10e-15, 24)
  expect(ibisNumber("10F")).toBe(10)
  expect(ibisNumber("10fF")).toBeCloseTo(10e-15, 24)
  expect(() => ibisNumber("10bad")).toThrow(
    expect.objectContaining({ code: "invalid_number" }),
  )
})
