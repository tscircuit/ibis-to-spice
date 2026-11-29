import { expect, test } from "bun:test"
import { parseIbis, resolveIbisReferences } from "../lib"

test("supply bus labels across Pin Mapping columns and NC input drive rails resolve per IBIS 7.2", () => {
  const doc = parseIbis(`[IBIS Ver] 7.2
[Component] DualRailDevice
[Pin] signal_name model_name
1 CLK_IN InputBuffer
2 VDD_CORE POWER
3 VSS_CORE GND
4 VDD_IO POWER
5 VSS_IO GND
6 VREF_GND GND
[Pin Mapping] pulldown_ref pullup_ref gnd_clamp_ref power_clamp_ref ext_ref
1 NC NC CG CP ER_GND
2 NC DP NC NC NC
3 DG NC NC NC NC
4 NC CP NC NC NC
5 CG NC NC NC NC
6 ER_GND NC NC NC NC
[Model] InputBuffer
Model_type Input
C_comp 1p 1p 1p
[Voltage Range] 1.8 1.7 1.9
[External Reference] 0 0 0
[End]`)
  expect(
    resolveIbisReferences({
      component: doc.components.DualRailDevice,
      pin: "1",
      pinToSourcePort: {
        1: "clk",
        2: "vdd_core",
        3: "vss_core",
        4: "vdd_io",
        5: "vss_io",
        6: "vref_gnd",
      },
      voltageCheck: { buffer: doc.getBuffer("InputBuffer"), corner: "typical" },
    }),
  ).toStrictEqual({
    pullup: "vdd_io",
    pulldown: "vss_io",
    powerClamp: "vdd_io",
    groundClamp: "vss_io",
    external: "vref_gnd",
  })
})
