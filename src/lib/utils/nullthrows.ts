class NullthrowsError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NullthrowsError';
  }
}

export function nullthrows<T>(
  value: T | null | undefined,
  message: string,
): NonNullable<T> {
  if (value == null) {
    throw new NullthrowsError(message);
  }
  return value;
}
