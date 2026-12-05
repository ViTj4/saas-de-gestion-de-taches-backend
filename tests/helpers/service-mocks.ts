/** Partial dependency doubles are confined to the test boundary. */
export const createTestService = <Dependencies, Service>(
  factory: (dependencies: Dependencies) => Service,
  dependencies: unknown
): Service => factory(dependencies as Dependencies)
