// Each frame contains the retargeted CMU joints of ten children and one basketball.
// Coordinates are in metres from the centre of the parquet, independent of the camera.
export const jointNames = [
  "leftHip",
  "leftKnee",
  "leftAnkle",
  "leftToe",
  "rightHip",
  "rightKnee",
  "rightAnkle",
  "rightToe",
  "leftShoulder",
  "leftElbow",
  "leftWrist",
  "leftPalm",
  "rightShoulder",
  "rightElbow",
  "rightWrist",
  "rightPalm",
  "head",
  "nose",
] as const;
export type Joint = (typeof jointNames)[number];
export const playerChannels = jointNames.length * 3;
export const courtChannels = 10 * playerChannels + 3;
export const ballRadius = 0.125;

export interface SchoolMotion {
  sample(
    court: number,
    seconds: number,
    out: Float32Array,
    target: { x: number; z: number },
  ): void;
}

export function readSchoolMotion(bytes: Uint8Array): SchoolMotion {
  const header = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const rate = header.getUint16(4, true),
    frames = header.getUint16(6, true);
  if (
    header.getUint32(0) !== 0x4e474232 ||
    !rate ||
    !frames ||
    header.getUint16(8, true) !== jointNames.length ||
    header.getUint16(10, true) !== 10 ||
    bytes.byteLength !== 12 + 2 * 2 * courtChannels * frames
  )
    throw new Error("Invalid school basketball motion");
  const data = new Int16Array(2 * frames * courtChannels);
  let at = 12;
  for (let court = 0; court < 2; court++) {
    for (let channel = 0; channel < courtChannels; channel++) {
      let position = 0;
      for (let tick = 0; tick < frames; tick++, at += 2) {
        position += header.getInt16(at, true);
        data[(court * frames + tick) * courtChannels + channel] = position;
      }
    }
  }
  return {
    sample(court, seconds, out, target) {
      const clock = (((seconds * rate) % frames) + frames) % frames;
      const tick = Math.floor(clock),
        fraction = clock - tick;
      const a = (court * frames + tick) * courtChannels;
      const b = (court * frames + ((tick + 1) % frames)) * courtChannels;
      for (let i = 0; i < courtChannels; i++)
        out[i] = (data[a + i] + (data[b + i] - data[a + i]) * fraction) * 0.001;
      // Frame the play through a pass instead of snapping the lens to each catch.
      target.x = target.z = 0;
      for (let tap = -2; tap <= 2; tap++) {
        const index = (tick + tap * Math.round(rate * 0.2) + frames) % frames;
        const next = (index + 1) % frames;
        const i =
          (court * frames + index) * courtChannels + 10 * playerChannels;
        const j = (court * frames + next) * courtChannels + 10 * playerChannels;
        const weight = (3 - Math.abs(tap)) / 9000;
        target.x += (data[i] + fraction * (data[j] - data[i])) * weight;
        target.z +=
          (data[i + 2] + fraction * (data[j + 2] - data[i + 2])) * weight;
      }
    },
  };
}

let pending: Promise<SchoolMotion> | undefined;
export function loadSchoolMotion() {
  return (pending ??= fetch("/scenes/school-basketball.motion.gz")
    .then(async (response) => {
      if (!response.ok)
        throw new Error("Could not load school basketball motion");
      const buffer = await response.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      // Some hosts decompress at the edge. Accept either representation.
      if (bytes[0] !== 0x1f || bytes[1] !== 0x8b)
        return readSchoolMotion(bytes);
      if (typeof DecompressionStream !== "undefined") {
        const stream = new Blob([buffer])
          .stream()
          .pipeThrough(new DecompressionStream("gzip"));
        return readSchoolMotion(
          new Uint8Array(await new Response(stream).arrayBuffer()),
        );
      }
      const { gunzipSync } =
        await import("three/examples/jsm/libs/fflate.module.js");
      return readSchoolMotion(gunzipSync(bytes));
    })
    .catch((error) => {
      pending = undefined;
      throw error;
    }));
}
