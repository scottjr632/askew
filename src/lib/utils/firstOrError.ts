export function firstOrThrow<T>(
  value: Array<T> | ReadonlyArray<T> | Iterable<T>,
  message: string = 'Array is empty',
): T {
  for (const item of value) {
    return item;
  }
  throw new Error(message);
}
