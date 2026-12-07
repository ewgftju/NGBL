import * as T from "three";

export interface Court {
  x: number;
  z: number;
  floor: number;
  width: number;
  length: number;
  side: number;
  end: number;
  rimInset: number;
  rimHeight: number;
}

export function playingArea(court: Court) {
  const short = court.width < 13;
  return {
    side: court.side,
    end: court.end,
    rimInset: court.rimInset,
    laneWidth: short ? 3.12 : 3.65,
    laneLength: short ? 3.45 : 4.24,
  };
}

export function basketPlacement(court: Court) {
  const { end, rimInset } = playingArea(court);
  return {
    rimZ: court.length / 2 - end - rimInset,
    height: court.rimHeight,
  };
}

export function surfaceMap(image: HTMLImageElement, anisotropy: number) {
  const texture = new T.Texture(image);
  texture.colorSpace = T.SRGBColorSpace;
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.anisotropy = anisotropy;
  texture.needsUpdate = true;
  return texture;
}

// The markings are painted in court metres. The boards, paint and basket mounts
// therefore keep the same registration from either end of the hall.
export function courtMap(
  court: Court,
  wood: HTMLImageElement,
  ambient: HTMLImageElement,
  anisotropy: number,
) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1536;
  const ctx = canvas.getContext("2d")!;
  const { width: w, length: l } = court;
  const { side, end, rimInset, laneLength, laneWidth } = playingArea(court);
  ctx.scale(canvas.width / w, canvas.height / l);

  const boards = ctx.createPattern(wood, "repeat")!;
  const tile = 2.8;
  boards.setTransform(
    new DOMMatrix([0, tile / wood.width, -tile / wood.height, 0, tile, 0]),
  );
  ctx.fillStyle = boards;
  ctx.fillRect(0, 0, w, l);
  ctx.fillStyle = "rgba(239,177,90,.18)";
  ctx.fillRect(0, 0, w, l);
  ctx.fillStyle = "rgba(89,54,27,.16)";
  ctx.fillRect(0, 0, w, end);
  ctx.fillRect(0, l - end, w, end);
  ctx.fillRect(0, end, side, l - 2 * end);
  ctx.fillRect(w - side, end, side, l - 2 * end);

  // Floor-wall contact is an ambient term. Directional shadows are cast by
  // the actual window frames, benches and baskets in the scene.
  const shade = ctx.createLinearGradient(0, 0, 0, 0.7);
  shade.addColorStop(0, "rgba(46,35,24,.24)");
  shade.addColorStop(1, "rgba(46,35,24,0)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, w, 0.7);
  ctx.strokeStyle = "#fff1d8";
  ctx.lineWidth = 0.074;
  ctx.lineJoin = "round";
  ctx.strokeRect(side, end, w - 2 * side, l - 2 * end);
  const center = w / 2;
  const circle = (
    x: number,
    y: number,
    r: number,
    a: number,
    b: number,
    reverse = false,
  ) => {
    ctx.beginPath();
    ctx.arc(x, y, r, a, b, reverse);
    ctx.stroke();
  };
  ctx.beginPath();
  ctx.moveTo(side, l / 2);
  ctx.lineTo(w - side, l / 2);
  ctx.stroke();
  circle(center, l / 2, laneWidth * 0.39, 0, 2 * Math.PI);
  for (const far of [false, true]) {
    ctx.save();
    if (far) {
      ctx.translate(w, l);
      ctx.rotate(Math.PI);
    }
    ctx.translate(0, end);
    ctx.fillStyle = "rgba(190,113,44,.14)";
    ctx.fillRect(center - laneWidth / 2, 0, laneWidth, laneLength);
    ctx.strokeRect(center - laneWidth / 2, 0, laneWidth, laneLength);
    const r = (w - side * 2) * 0.444;
    ctx.beginPath();
    ctx.moveTo(center - r, 0);
    ctx.lineTo(center - r, rimInset);
    ctx.arc(center, rimInset, r, Math.PI, 0, true);
    ctx.lineTo(center + r, 0);
    ctx.stroke();
    circle(center, laneLength, laneWidth * 0.39, 0, Math.PI);
    ctx.setLineDash([0.22, 0.19]);
    circle(center, laneLength, laneWidth * 0.39, Math.PI, 2 * Math.PI);
    ctx.setLineDash([]);
    circle(center, rimInset, laneWidth * 0.27, 0, Math.PI);
    for (const sign of [-1, 1]) {
      const edge = center + (sign * laneWidth) / 2;
      for (const y of [0.37, 0.53, 0.69, 0.85]) {
        ctx.beginPath();
        ctx.moveTo(edge, laneLength * y);
        ctx.lineTo(edge + sign * 0.17, laneLength * y);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  // This baked visibility map is in the floor plan, independent of the camera.
  // It records soft contact under the actual baskets, benches and partition.
  const atlas = ambient.width / 31;
  ctx.globalCompositeOperation = "multiply";
  ctx.globalAlpha = 0.87;
  ctx.drawImage(
    ambient,
    (court.x - w / 2 + 15.5) * atlas,
    (court.z - l / 2 + 15.5) * atlas,
    w * atlas,
    l * atlas,
    0,
    0,
    w,
    l,
  );
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = anisotropy;
  return texture;
}
