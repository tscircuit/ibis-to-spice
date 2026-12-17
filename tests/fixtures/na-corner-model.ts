/** Which values the fixture writes in the minimum and maximum columns. */
type OtherCorners = "typical" | "NA"

/** One IBIS row's three corner columns. */
function columns({
  typical,
  otherCorners,
}: {
  typical: string
  otherCorners: OtherCorners
}): string {
  if (otherCorners === "NA") return `${typical} NA NA`
  return `${typical} ${typical} ${typical}`
}

/** One table's rows, each an x value followed by its corner columns. */
function rows({
  table,
  otherCorners,
}: {
  table: Array<[x: string, typical: string]>
  otherCorners: OtherCorners
}): string {
  return table
    .map(([x, typical]) => `${x} ${columns({ typical, otherCorners })}`)
    .join("\n")
}

/** One V-t table into a 50 ohm fixture at `fixtureVolts`. */
function waveform({
  edge,
  fixtureVolts,
  table,
  otherCorners,
}: {
  edge: "Rising" | "Falling"
  fixtureVolts: string
  table: Array<[x: string, typical: string]>
  otherCorners: OtherCorners
}): string {
  return [
    `[${edge} Waveform]`,
    "R_fixture = 50",
    `V_fixture = ${fixtureVolts}`,
    rows({ table, otherCorners }),
  ].join("\n")
}

/**
 * A packaged 1.5 V I/O buffer. Every corner value is written once as its
 * typical value; `otherCorners` copies it into the minimum and maximum columns
 * or leaves them `NA`.
 */
export function naCornerModel({
  otherCorners,
}: {
  otherCorners: OtherCorners
}): string {
  return [
    "[IBIS Ver] 4.2",
    "[Component] buffer",
    "[Manufacturer] Test",
    "[Package]",
    `R_pkg ${columns({ typical: "0.2", otherCorners })}`,
    `L_pkg ${columns({ typical: "1n", otherCorners })}`,
    `C_pkg ${columns({ typical: "0.3p", otherCorners })}`,
    "[Pin] signal_name model_name",
    "1 DQ driver",
    "2 VDD POWER",
    "3 VSS GND",
    "[Model] driver",
    "Model_type I/O",
    "Polarity Non-Inverting",
    `C_comp ${columns({ typical: "1.2p", otherCorners })}`,
    `[Voltage Range] ${columns({ typical: "1.5", otherCorners })}`,
    "[Pullup]",
    rows({
      table: [
        ["-1.5", ".03"],
        ["0", "0"],
        ["3", "-.06"],
      ],
      otherCorners,
    }),
    "[Pulldown]",
    rows({
      table: [
        ["-1.5", "-.03"],
        ["0", "0"],
        ["3", ".06"],
      ],
      otherCorners,
    }),
    "[GND Clamp]",
    rows({
      table: [
        ["-1.5", "-.2"],
        ["-0.6", "0"],
        ["1.5", "0"],
      ],
      otherCorners,
    }),
    "[POWER Clamp]",
    rows({
      table: [
        ["-1.5", ".2"],
        ["-0.6", "0"],
        ["1.5", "0"],
      ],
      otherCorners,
    }),
    "[Ramp]",
    `dV/dt_r ${columns({ typical: ".45/.24n", otherCorners })}`,
    `dV/dt_f ${columns({ typical: ".45/.24n", otherCorners })}`,
    waveform({
      edge: "Rising",
      fixtureVolts: "0",
      table: [
        ["0", "0"],
        ["0.2n", "0"],
        ["0.4n", "0.375"],
        ["0.6n", "0.75"],
        ["2n", "0.75"],
      ],
      otherCorners,
    }),
    waveform({
      edge: "Rising",
      fixtureVolts: "1.5",
      table: [
        ["0", "0.75"],
        ["0.2n", "0.75"],
        ["0.4n", "1.125"],
        ["0.6n", "1.5"],
        ["2n", "1.5"],
      ],
      otherCorners,
    }),
    waveform({
      edge: "Falling",
      fixtureVolts: "0",
      table: [
        ["0", "0.75"],
        ["0.2n", "0.75"],
        ["0.4n", "0.375"],
        ["0.6n", "0"],
        ["2n", "0"],
      ],
      otherCorners,
    }),
    waveform({
      edge: "Falling",
      fixtureVolts: "1.5",
      table: [
        ["0", "1.5"],
        ["0.2n", "1.5"],
        ["0.4n", "1.125"],
        ["0.6n", "0.75"],
        ["2n", "0.75"],
      ],
      otherCorners,
    }),
    "[End]",
  ].join("\n")
}
