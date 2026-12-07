import { basketPlacement, playingArea, type Court } from "./arena-materials";

type Spot = readonly [number, number];
type Lineup = readonly [Spot, Spot, Spot, Spot, Spot];
interface Formation {
  time: number;
  attack: Lineup;
  defend: Lineup;
}

const opening: Formation = {
  time: 0,
  attack: [
    [0, -0.96],
    [-0.66, -0.62],
    [0.58, -0.46],
    [-0.76, -0.13],
    [0.68, -0.06],
  ],
  defend: [
    [0.06, -0.66],
    [-0.45, -0.34],
    [0.43, -0.2],
    [-0.56, 0.08],
    [0.49, 0.21],
  ],
};
const reverseEnds = (lineup: Lineup): Lineup => {
  const reverse = ([x, z]: Spot): Spot => [x, -z];
  const [a, b, c, d, e] = lineup;
  return [reverse(a), reverse(b), reverse(c), reverse(d), reverse(e)];
};

// One possession covers the outlet, two passes, a cut to the basket and the
// retrieval. The next possession starts from these same ten spots with roles reversed.
const possession = 14;
const formations: Formation[] = [
  opening,
  {
    time: 2.6,
    attack: [
      [-0.12, -0.42],
      [-0.68, -0.1],
      [0.7, 0.02],
      [-0.79, 0.34],
      [0.51, 0.37],
    ],
    defend: [
      [0.02, -0.18],
      [-0.51, 0.1],
      [0.48, 0.22],
      [-0.55, 0.52],
      [0.33, 0.57],
    ],
  },
  {
    time: 4.8,
    attack: [
      [0.03, 0.1],
      [-0.64, 0.27],
      [0.74, 0.4],
      [-0.77, 0.76],
      [0.38, 0.69],
    ],
    defend: [
      [0.14, 0.32],
      [-0.45, 0.46],
      [0.53, 0.55],
      [-0.53, 0.83],
      [0.2, 0.83],
    ],
  },
  {
    time: 7.6,
    attack: [
      [0.18, 0.25],
      [-0.58, 0.53],
      [0.56, 0.48],
      [-0.78, 0.81],
      [0.192, 0.867],
    ],
    defend: [
      [0.188, 0.648],
      [-0.42, 0.68],
      [0.42, 0.65],
      [-0.58, 0.88],
      [0.069, 0.965],
    ],
  },
  {
    time: 10.2,
    attack: [
      [0.115, 0.218],
      [-0.815, 0.735],
      [0.36, 0.76],
      [-0.768, 0.872],
      [-0.26, 0.794],
    ],
    defend: [
      [0.084, 0.922],
      [-0.357, 0.652],
      [0.242, 0.866],
      [-0.53, 0.692],
      [-0.171, 0.95],
    ],
  },
  {
    time: 12.2,
    attack: [
      [-0.046, 0.503],
      [-0.434, 0.548],
      [0.5, 0.54],
      [-0.626, 0.634],
      [0.146, 0.527],
    ],
    defend: [
      [0.011, 0.99],
      [-0.522, 0.8],
      [0.57, 0.78],
      [-0.768, 0.309],
      [0.419, 0.42],
    ],
  },
  {
    time: possession,
    attack: reverseEnds(opening.defend),
    defend: reverseEnds(opening.attack),
  },
];

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const unit = (n: number) => Math.max(0, Math.min(1, n));
function ease(n: number) {
  const t = unit(n);
  return t * t * (3 - 2 * t);
}
function gesture(
  t: number,
  start: number,
  peak: number,
  release: number,
  end: number,
) {
  return (
    ease((t - start) / (peak - start)) *
    (1 - ease((t - release) / (end - release)))
  );
}

export interface PlayerPose {
  x: number;
  z: number;
  floor: number;
  scale: number;
  yaw: number;
  stride: number;
  speed: number;
  defense: number;
  reach: number;
  shoot: number;
  jump: number;
  dribble: number;
  bounce: number;
}
export interface BallPosition {
  x: number;
  y: number;
  z: number;
}
const phases = {
  firstPass: 4.8,
  firstCatch: 5.53,
  secondPass: 7.6,
  secondCatch: 8.35,
  shot: 10.2,
  rim: 11.32,
  net: 11.53,
  rebound: 12.08,
};

// These points are shared by the articulated hands and the ball trajectory.
export function rightHand(p: PlayerPose): BallPosition {
  const s = Math.sin(p.stride) * p.speed;
  let x = 0.26 + 0.23 * p.defense,
    y = 0.76 + 0.17 * p.defense,
    z = 0.12 - 0.14 * s;
  x = mix(x, 0.325, p.dribble);
  y = mix(y, 0.78 + 0.17 * p.bounce, p.dribble);
  z = mix(z, 0.23, p.dribble);
  x = mix(x, 0.19, p.reach);
  y = mix(y, 1.08, p.reach);
  z = mix(z, 0.46, p.reach);
  return {
    x: mix(x, 0.14, p.shoot),
    y: mix(y, 1.62, p.shoot),
    z: mix(z, 0.27, p.shoot),
  };
}
export function bodyLift(p: PlayerPose) {
  return (
    p.jump +
    (0.016 * p.speed * Math.cos(2 * p.stride) - 0.042 * p.defense) * p.scale
  );
}
function handOnCourt(p: PlayerPose): BallPosition {
  const hand = rightHand(p),
    c = Math.cos(p.yaw),
    s = Math.sin(p.yaw);
  return {
    x: p.x + (c * hand.x + s * hand.z) * p.scale,
    y: p.floor + bodyLift(p) + (hand.y - 0.045) * p.scale,
    z: p.z + (-s * hand.x + c * hand.z) * p.scale,
  };
}
function flight(
  a: BallPosition,
  b: BallPosition,
  k: number,
  arc: number,
): BallPosition {
  return {
    x: mix(a.x, b.x, k),
    y: mix(a.y, b.y, k) + 4 * arc * k * (1 - k),
    z: mix(a.z, b.z, k),
  };
}
function bounce(t: number, start: number, end: number, count: number) {
  const phase = (((((t - start) / (end - start)) * count + 0.5) % 1) + 1) % 1;
  return 1 - (2 * phase - 1) ** 2;
}
export const ballRadius = 0.137;
export const gameLoopSeconds = 2 * possession;

export function createCourtGame(court: Court, junior: boolean) {
  const { rimZ, height } = basketPlacement(court);
  const width = court.width / 2 - playingArea(court).side;
  const side = junior ? -1 : 1,
    p = phases;

  function lineupAt(half: number, t: number) {
    const direction = half === 0 ? 1 : -1;
    const k = formations.findIndex((f) => f.time > t);
    const a = formations[k - 1],
      b = formations[k];
    const u = (t - a.time) / (b.time - a.time);
    const smooth = mix(u, ease(u), 0.58);
    const velocity = (1 - 0.58 + 0.58 * 6 * u * (1 - u)) / (b.time - a.time);
    const players: PlayerPose[] = [];
    for (let id = 0; id < 10; id++) {
      const team = id < 5 ? 0 : 1,
        role = id % 5,
        attacking = team === half;
      const key = attacking ? "attack" : "defend";
      const from = a[key][role],
        to = b[key][role];
      const x = mix(from[0], to[0], smooth) * width * side;
      const z = mix(from[1], to[1], smooth) * rimZ;
      const vx = (to[0] - from[0]) * width * velocity * side,
        vz = (to[1] - from[1]) * rimZ * velocity;
      const speed = unit(Math.hypot(vx, vz) / 2.25);
      const receiver = attacking && role === 1;
      const shooter = attacking && role === 2;
      const outlet = attacking && role === 0;
      const rebounder = !attacking && role === 0;
      let reach = 0;
      if (outlet) reach = gesture(t, 4.33, 4.76, 4.98, 5.37);
      if (receiver)
        reach = Math.max(
          gesture(t, 5.03, 5.5, 5.64, 5.99),
          gesture(t, 7.11, 7.55, 7.85, 8.16),
        );
      if (shooter) reach = gesture(t, 7.88, 8.32, 8.43, 8.79);
      if (rebounder) reach = gesture(t, 11.61, 12.05, 12.18, 12.5);
      const shoot = shooter ? gesture(t, 9.56, 10.16, 10.41, 10.99) : 0;
      const contest =
        !attacking && role === 2 ? gesture(t, 9.82, 10.24, 10.39, 10.8) : 0;
      const jump = shooter
        ? 0.3 * gesture(t, 9.86, 10.22, 10.25, 10.61)
        : 0.12 * contest;
      let dribble = 0,
        ballBounce = 1;
      if (outlet && t <= p.firstPass) {
        dribble = 1;
        ballBounce = bounce(t, 0, p.firstPass, 8);
      }
      if (receiver && t >= p.firstCatch && t <= p.secondPass) {
        dribble = 1;
        ballBounce = bounce(t, p.firstCatch, p.secondPass, 3);
      }
      if (shooter && t >= p.secondCatch && t <= p.shot) {
        dribble = 1;
        ballBounce = bounce(t, p.secondCatch, p.shot, 2);
      }
      if (rebounder && t >= p.rebound) {
        dribble = 1;
        ballBounce = bounce(t, p.rebound, possession, 3);
      }
      // A wing turns towards the passer for the catch; defenders face the
      // ball while backpedalling. Both sides keep running through the turnover.
      const active = ease(t / 0.9) * ease((possession - t) / 1.1);
      let fx = attacking ? -0.6 * x : -0.33 * x,
        fz = attacking ? Math.max(1.25, rimZ - z) : -2.5;
      if (outlet && t > 3.65 && t < 5.85)
        fx -= 5 * side * gesture(t, 3.65, 4.55, 5.14, 5.85);
      if (receiver) fx += 5.2 * side * gesture(t, 4.84, 5.53, 7.7, 8.4);
      if (shooter) fx -= 6.5 * side * gesture(t, 7.46, 8.33, 8.58, 9.37);
      fx *= active;
      const yaw = Math.atan2(fx, direction * fz);
      const scale =
        (junior ? 0.93 : 1.035) *
        [1, 0.97, 1.025, 0.96, 1.065][role] *
        (team === 0 ? 1 : 1.018);
      const defense = attacking ? 0 : gesture(t, 0, 1, 12.0, possession);
      players.push({
        x: court.x + x,
        z: court.z + direction * z,
        floor: court.floor,
        scale,
        yaw,
        speed,
        stride:
          (t + half * possession) * (Math.PI * 2 * 1.5) +
          role * 1.8 +
          team * 0.8 +
          (junior ? 1.4 : 0),
        defense,
        reach,
        shoot: Math.max(shoot, contest * 0.83),
        jump,
        dribble,
        bounce: ballBounce,
      });
    }
    return players;
  }

  // Store the release and catch positions, including the actual hand height
  // at jump release. Once airborne the ball travels independently of the players.
  const ends = [0, 1].map((half) => {
    const attack = 5 * half,
      next = 5 * (1 - half);
    const at = (time: number, id: number) =>
      handOnCourt(lineupAt(half, time)[id]);
    const rim = {
      x: court.x,
      y: court.floor + height,
      z: court.z + (half === 0 ? 1 : -1) * rimZ,
    };
    return {
      pass1: at(p.firstPass, attack),
      catch1: at(p.firstCatch, attack + 1),
      pass2: at(p.secondPass, attack + 1),
      catch2: at(p.secondCatch, attack + 2),
      launch: at(p.shot, attack + 2),
      rim,
      net: { ...rim, y: rim.y - 0.53 },
      rebound: at(p.rebound, next),
    };
  });

  return (seconds: number) => {
    const period = 1000 * gameLoopSeconds;
    const ms = Math.round(1000 * seconds) + (junior ? 8150 : 3150);
    const clock = (((ms % period) + period) % period) / 1000;
    const half = clock >= possession ? 1 : 0,
      t = clock % possession;
    const players = lineupAt(half, t),
      attack = 5 * half,
      next = 5 * (1 - half),
      end = ends[half];
    const held = (id: number) => {
      const player = players[id],
        ball = handOnCourt(player);
      ball.y = mix(court.floor + ballRadius, ball.y, player.bounce);
      return ball;
    };
    let ball: BallPosition;
    if (t < p.firstPass) ball = held(attack);
    else if (t < p.firstCatch)
      ball = flight(
        end.pass1,
        end.catch1,
        (t - p.firstPass) / (p.firstCatch - p.firstPass),
        0.29,
      );
    else if (t < p.secondPass) ball = held(attack + 1);
    else if (t < p.secondCatch)
      ball = flight(
        end.pass2,
        end.catch2,
        (t - p.secondPass) / (p.secondCatch - p.secondPass),
        0.48,
      );
    else if (t < p.shot) ball = held(attack + 2);
    else if (t < p.rim)
      ball = flight(end.launch, end.rim, (t - p.shot) / (p.rim - p.shot), 1.52);
    else if (t < p.net)
      ball = flight(end.rim, end.net, (t - p.rim) / (p.net - p.rim), 0);
    else if (t < p.rebound)
      ball = flight(
        end.net,
        end.rebound,
        (t - p.net) / (p.rebound - p.net),
        0.025,
      );
    else ball = held(next);
    return { players, ball };
  };
}
