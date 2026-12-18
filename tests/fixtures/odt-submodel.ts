/**
 * A Dynamic_clamp submodel with only a static POWER clamp table: on-die
 * termination (ODT) of 60 ohms to the power rail, as DDR4 memories give it.
 */
export const ODT_SUBMODEL = `[Submodel] ODT60
Submodel_type Dynamic_clamp
[POWER Clamp]
-1.2 40m 38m 42m
0 20m 19m 21m
0.6 10m 9.5m 10.5m
1.2 0 0 0
2.4 -20m -19m -21m`
