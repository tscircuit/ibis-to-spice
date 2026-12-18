import { expect, test } from "bun:test"
import { convertIbisBuffer, parseIbis } from "../../lib"
import { inputModelSource } from "../fixtures/input-model"

test("differential [Receiver Thresholds] are read and leave the netlist unchanged", () => {
  const withThresholds = parseIbis(
    inputModelSource({
      keywords:
        "[Receiver Thresholds]\nVcross_low = 0.460V\nVcross_high = 0.740V\nVdiff_ac = 180mV\nTdiffslew_ac = 10.000ns",
    }),
  )
  const without = parseIbis(inputModelSource({}))
  expect(
    withThresholds.getBuffer("RX").receiverThresholds?.subparameters,
  ).toEqual({
    vcross_low: 0.46,
    vcross_high: 0.74,
    vdiff_ac: 0.18,
    tdiffslew_ac: 1e-8,
  })
  expect(
    convertIbisBuffer(withThresholds, "RX", { mode: "input" }).source,
  ).toBe(convertIbisBuffer(without, "RX", { mode: "input" }).source)
})
