/**
 * A clamp-only receiver model in a minimal IBIS file. `parameters` go under
 * [Model] before the first keyword, and `keywords` follow the clamp tables, so
 * each test adds only the vendor syntax it is about.
 */
export function inputModelSource({
  parameters = "C_comp 1p 1p 1p",
  keywords = "",
  modelType = "Input",
  trailer = "",
}: {
  parameters?: string
  keywords?: string
  modelType?: string
  trailer?: string
}): string {
  return `[IBIS Ver] 7.0
[Model] RX
Model_type ${modelType}
${parameters}
[Voltage Range] 1.2 1.14 1.26
[GND Clamp]
-1.2 -10m -8m -12m
0 0 0 0
1.2 0 0 0
[POWER Clamp]
-1.2 10m 8m 12m
0 0 0 0
1.2 0 0 0
${keywords}
${trailer}
[End]
`
}
