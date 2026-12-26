class Ok<T> {
  readonly ok = true;

  constructor(readonly value: T) {}

  /**
   * Runs the next step with the value. For steps that can fail.
   *
   * @param next - Receives the value and returns its own result.
   * @returns The result of `next`.
   * @author Nicolas Rengifo
   */
  andThen<U, F>(next: (value: T) => Result<U, F>): Result<U, F> {
    return next(this.value);
  }

  /**
   * Transforms the value. For steps that can't fail.
   *
   * @param transform - Receives the value and returns the new one.
   * @returns A successful result with the new value.
   * @author Nicolas Rengifo
   */
  map<U>(transform: (value: T) => U): Ok<U> {
    return new Ok(transform(this.value));
  }
}

class Err<E> {
  readonly ok = false;

  constructor(readonly error: E) {}

  /**
   * Skips the next step.
   *
   * @returns The same error.
   * @author Nicolas Rengifo
   */
  andThen(_next: unknown): Err<E> {
    return this;
  }

  /**
   * Skips the transformation.
   *
   * @returns The same error.
   * @author Nicolas Rengifo
   */
  map(_transform: unknown): Err<E> {
    return this;
  }
}

/** The outcome of an operation that can fail in a way the caller is expected to handle. */
export type Result<T, E> = Ok<T> | Err<E>;

/**
 * Creates a successful result.
 *
 * @param value - What the operation got.
 * @author Nicolas Rengifo
 */
export const ok = <T>(value: T): Ok<T> => new Ok(value);

/**
 * Creates a failed result, for errors that the caller is expected to handle.
 *
 * @param error - Why it failed.
 * @author Nicolas Rengifo
 */
export const err = <E>(error: E): Err<E> => new Err(error);
