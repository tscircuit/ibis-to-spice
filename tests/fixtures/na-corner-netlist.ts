import { convertIbisModelToSpice, type IbisCorner } from "../../lib"
import { naCornerModel } from "./na-corner-model"

/**
 * The buffer's netlist at `corner`, driving a 1010 pattern, without the header
 * comment and with the content-hashed subcircuit name replaced, so models that
 * differ only in their text compare equal.
 */
export function naCornerNetlist({
  otherCorners,
  corner,
}: {
  otherCorners: "typical" | "NA"
  corner: IbisCorner
}): string {
  const content = naCornerModel({ otherCorners })
  const { source } = convertIbisModelToSpice(
    content,
    {
      source: { content },
      component: "buffer",
      pinMap: { "1": "DQ", "2": "VDD", "3": "VSS" },
      corner,
      packagePolicy: "vendor",
    },
    {
      duration: "10ns",
      pinStates: { DQ: { mode: "output", enabled: true } },
      stimuli: {
        DQ: {
          unitInterval: "2.5ns",
          startTime: "0ns",
          initialState: 0,
          pattern: { type: "bits", bits: "10", repeat: true },
        },
      },
    },
  )
  const [, subcircuit, ...body] = source.split("\n")
  const [, name] = subcircuit.split(" ")
  return [subcircuit, ...body].join("\n").replaceAll(name, "BUFFER")
}
