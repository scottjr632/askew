type NonEmptyArray<T> = [T, ...T[]];
type NonEmptyReadonlyArray<T> = readonly [T, ...T[]];

export function isNonEmptyArray<T>(value: T[]): value is NonEmptyArray<T>;
export function isNonEmptyArray<T>(
  value: readonly T[],
): value is NonEmptyReadonlyArray<T>;
export function isNonEmptyArray<T>(
  value: Array<T> | ReadonlyArray<T> | Iterable<T> | unknown,
): value is NonEmptyArray<T> | NonEmptyReadonlyArray<T> {
  return Array.isArray(value) && value.length > 0;
}
