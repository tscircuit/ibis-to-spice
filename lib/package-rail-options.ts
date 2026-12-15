import { IbisError } from "./parse-ibis"
import type {
  IbisConversionMetadata,
  IbisModelDefinition,
  IbisPackageDieRails,
} from "./types"

/** Validated die rail connection and ball counts, and whether they change the output. */
export interface PackageRailOptions {
  dieRails: IbisPackageDieRails
  ballCounts: Record<string, number>
  dieRailVoltages: Record<string, number>
  /** True when the options keep the default package network. */
  isDefault: boolean
  /** Present when the options change the output; part of the subcircuit name. */
  identity?: {
    dieRails: IbisPackageDieRails
    ballCounts: Array<[string, number]>
    dieRailVoltages: Array<[string, number]>
  }
}

/**
 * Check packageDieRails, packageBallCounts and dieRailVoltages. A ball count
 * must be a positive integer on a mapped rail pin. A die rail voltage must be
 * finite, on a reference rail port, and needs ideal die biases.
 */
export function resolvePackageRailOptions({
  definition,
  packageData,
  railPorts,
}: {
  definition: IbisModelDefinition
  packageData: IbisConversionMetadata["packageData"]
  railPorts: string[]
}): PackageRailOptions {
  const dieRails = definition.packageDieRails || "ideal-bias"
  if (dieRails !== "ideal-bias" && dieRails !== "package")
    throw new IbisError(
      "invalid_die_rails",
      `packageDieRails must be "ideal-bias" or "package", not ${String(dieRails)}`,
    )
  const ballCounts = definition.packageBallCounts || {}
  const entries = Object.entries(ballCounts).sort(([a], [b]) =>
    a.localeCompare(b),
  )
  for (const [physicalPin, count] of entries) {
    if (!Number.isSafeInteger(count) || count < 1)
      throw new IbisError(
        "invalid_ball_count",
        `${physicalPin}: ball count must be a positive integer, not ${count}`,
      )
    const mapped = packageData.mappedPins.find(
      (pin) => pin.physicalPin === physicalPin,
    )
    if (mapped?.role !== "reference")
      throw new IbisError(
        "invalid_ball_count",
        `${physicalPin}: ball counts apply to mapped power, ground or reference rail pins`,
      )
  }
  const dieRailVoltages = definition.dieRailVoltages || {}
  const voltageEntries = Object.entries(dieRailVoltages).sort(([a], [b]) =>
    a.localeCompare(b),
  )
  for (const [port, volts] of voltageEntries) {
    if (!Number.isFinite(volts))
      throw new IbisError(
        "invalid_die_rail_voltage",
        `${port}: die rail voltage must be a finite number, not ${volts}`,
      )
    if (!railPorts.includes(port))
      throw new IbisError(
        "invalid_die_rail_voltage",
        `${port}: die rail voltages apply to reference rail ports`,
      )
    if (dieRails === "package")
      throw new IbisError(
        "invalid_die_rail_voltage",
        `${port}: die rail voltages need packageDieRails "ideal-bias"`,
      )
  }
  const isDefault = dieRails === "ideal-bias" && entries.length === 0
  const result: PackageRailOptions = {
    dieRails,
    ballCounts,
    dieRailVoltages,
    isDefault,
  }
  if (isDefault && voltageEntries.length === 0) return result
  result.identity = {
    dieRails,
    ballCounts: entries,
    dieRailVoltages: voltageEntries,
  }
  return result
}
