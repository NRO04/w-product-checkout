class Ok<T> {
  readonly ok = true;

  constructor(readonly value: T) {}

  /** Runs the next step with the value. For steps that can fail. */
  andThen<U, F>(next: (value: T) => Result<U, F>): Result<U, F> {
    return next(this.value);
  }

  /** Transforms the value. For steps that can't fail. */
  map<U>(transform: (value: T) => U): Ok<U> {
    return new Ok(transform(this.value));
  }
}

class Err<E> {
  readonly ok = false;

  constructor(readonly error: E) {}

  /** Skips the next step and keeps the error. */
  andThen(_next: unknown): Err<E> {
    return this;
  }

  /** Skips the transformation and keeps the error. */
  map(_transform: unknown): Err<E> {
    return this;
  }
}

/** The outcome of an operation that can fail in a way the caller is expected to handle. */
export type Result<T, E> = Ok<T> | Err<E>;

export const ok = <T>(value: T): Ok<T> => new Ok(value);

export const err = <E>(error: E): Err<E> => new Err(error);
