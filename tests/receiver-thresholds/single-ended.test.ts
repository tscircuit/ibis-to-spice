import { expect, test } from "bun:test"
import { parseIbis } from "../../lib"
import { inputModelSource } from "../fixtures/input-model"

test("single-ended [Receiver Thresholds] are read with units and comments", () => {
  const buffer = parseIbis(
    inputModelSource({
      keywords: [
        "[Receiver Thresholds]",
        "Vth      =  0.600V",
        "Vth_min  =  0.5880V",
        "Vth_max  =  NA",
        "Vinh_ac  =  0.090V",
        "Vinl_dc  = -0.065V",
        "Tslew_ac =  5.000ns |Not specified, so set to high value",
        "Threshold_sensitivity = 0.50",
        "Reference_supply Power_clamp_ref",
      ].join("\n"),
    }),
  ).getBuffer("RX")
  expect(buffer.receiverThresholds).toEqual({
    subparameters: {
      vth: 0.6,
      vth_min: 0.588,
      vinh_ac: 0.09,
      vinl_dc: -0.065,
      tslew_ac: 5e-9,
      threshold_sensitivity: 0.5,
    },
    referenceSupply: "power_clamp_ref",
  })
})
