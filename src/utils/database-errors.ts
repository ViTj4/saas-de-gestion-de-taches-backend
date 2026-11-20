/** Prisma uses P2002 for unique-index conflicts, including MongoDB indexes. */
export const isUniqueConstraintError = (error: unknown): boolean => (
  typeof error === 'object' && error !== null &&
  'code' in error && (error as { code: unknown }).code === 'P2002'
)
