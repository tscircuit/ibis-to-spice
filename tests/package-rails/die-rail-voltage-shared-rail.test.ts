import { test } from "bun:test"
import assert from "node:assert/strict"
import { convertIbisModelToSpice } from "../../lib"
import { dieRailInput, dieRailSource } from "../fixtures/die-rails"

test("a die rail voltage sets a rail whose models disagree at a corner", () => {
  const fivePercent = dieRailSource.replace(
    "[Voltage Range] 1.5 1.5 1.5",
    "[Voltage Range] 1.5 1.425 1.575",
  )
  const start = fivePercent.indexOf("[Model] driver")
  const end = fivePercent.indexOf("[End]")
  const tenPercent = fivePercent
    .slice(start, end)
    .replace("[Model] driver", "[Model] driver_10")
    .replace("[Voltage Range] 1.5 1.425 1.575", "[Voltage Range] 1.5 1.35 1.65")
  const text = `${fivePercent.slice(0, end)}${tenPercent}[End]`
    .replace("3 DQ2 driver", "3 DQ2 driver_10")
    .replace("4 DQ3 driver", "4 DQ3 driver_10")
  const { definition, run: fast } = dieRailInput()
  const stimuli = Object.fromEntries(
    Object.entries(fast.stimuli).map(([port, stimulus]) => [
      port,
      { ...stimulus, unitInterval: "20ns" },
    ]),
  )
  const run = { ...fast, duration: "80ns", stimuli }
  const maximum = {
    ...definition,
    source: { content: text },
    corner: "maximum" as const,
  }
  assert.throws(() => convertIbisModelToSpice(text, maximum, run), {
    code: "invalid_package",
    message:
      "VDD: incompatible IBIS die voltages 1.575 V and 1.65 V at the maximum corner; set dieRailVoltages to choose one",
  })
  const set = convertIbisModelToSpice(
    text,
    { ...maximum, dieRailVoltages: { VDD: 1.575 } },
    run,
  )
  const supply = set.metadata.packageRails!.railPins.find(
    (rail) => rail.port === "VDD",
  )!
  assert.match(
    set.source,
    new RegExp(`^${supply.dieBiasSource} \\S+ 0 1\\.575$`, "m"),
  )
})
