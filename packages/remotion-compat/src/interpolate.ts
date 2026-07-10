/**
 * Frame-to-time conversion and frame-domain helpers.
 *
 * These mirror Remotion's `useCurrentFrame` / `useVideoConfig` contract:
 * `frame` is an integer-or-fractional frame index and `fps` defines the
 * number of frames per second. Animation functions in this package always
 * take a `frame` number (not wall-clock time) so renders are deterministic.
 */

export type ExtrapolateType = "extend" | "clamp" | "identity";

export interface InterpolateOptions {
  extrapolateLeft?: ExtrapolateType;
  extrapolateRight?: ExtrapolateType;
  easing?: (input: number) => number;
}

/**
 * Find the two bracketing indices of `inputRange` that contain `input`.
 * Supports monotonic *and* non-monotonic (zig-zag) ranges, matching Remotion.
 */
export function findRange(
  input: number,
  inputRange: readonly number[],
): [number, number] | null {
  for (let i = 0; i < inputRange.length - 1; i++) {
    const left = inputRange[i];
    const right = inputRange[i + 1];
    if (left <= right) {
      if (input >= left && input <= right) return [i, i + 1];
    } else {
      if (input <= left && input >= right) return [i, i + 1];
    }
  }
  return null;
}

function interpolation(
  input: number,
  inputMin: number,
  inputMax: number,
  outputMin: number,
  outputMax: number,
  easing: (t: number) => number,
): number {
  const progress = easing((input - inputMin) / (inputMax - inputMin));
  return outputMin + progress * (outputMax - outputMin);
}

/**
 * Faithful port of Remotion's `interpolate`.
 *
 * @see https://www.remotion.dev/docs/interpolate
 */
export function interpolate(
  input: number,
  inputRange: readonly number[],
  outputRange: readonly number[],
  options?: InterpolateOptions,
): number {
  const { extrapolateLeft = "clamp", extrapolateRight = "clamp", easing = (t: number) => t } =
    options || {};

  if (typeof input !== "number") {
    throw new TypeError(`interpolate: input is not a number (got ${typeof input})`);
  }
  if (inputRange.length !== outputRange.length) {
    throw new Error(
      `interpolate: inputRange (${inputRange}) and outputRange (${outputRange}) must have the same length`,
    );
  }
  if (inputRange.length < 2) {
    throw new Error("interpolate: inputRange must contain at least 2 elements");
  }
  if (!inputRange.every((n) => typeof n === "number") || !outputRange.every((n) => typeof n === "number")) {
    throw new Error("interpolate: inputRange and outputRange must contain only numbers");
  }

  const range = findRange(input, inputRange);
  if (range) {
    const [i0, i1] = range;
    return interpolation(
      input,
      inputRange[i0],
      inputRange[i1],
      outputRange[i0],
      outputRange[i1],
      easing,
    );
  }

  if (input < inputRange[0]) {
    if (extrapolateLeft === "clamp") return outputRange[0];
    if (extrapolateLeft === "identity") return input;
    return interpolation(
      input,
      inputRange[0],
      inputRange[1],
      outputRange[0],
      outputRange[1],
      easing,
    );
  }

  // input > last
  const last = inputRange.length - 2;
  if (extrapolateRight === "clamp") return outputRange[outputRange.length - 1];
  if (extrapolateRight === "identity") return input;
  return interpolation(
    input,
    inputRange[last],
    inputRange[last + 1],
    outputRange[last],
    outputRange[last + 1],
    easing,
  );
}
