export * from "./compare";

/** Build a solid-color RGBA frame (deterministic helper for tests and fixtures). */
export function solidFrame(
  width: number,
  height: number,
  rgba: [number, number, number, number],
): import("./compare").FrameBuffer {
  const data = Buffer.alloc(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const o = i * 4;
    data[o] = rgba[0];
    data[o + 1] = rgba[1];
    data[o + 2] = rgba[2];
    data[o + 3] = rgba[3];
  }
  return { width, height, data };
}
