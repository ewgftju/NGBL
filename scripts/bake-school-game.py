"""Bake the two NGBL possessions from CMU BVH into the web player's small joint track.

Run with Python 3, numpy and scipy: python scripts/bake-school-game.py /path/to/bvh-cache
The first run downloads only the trials listed below. The website ships the baked match.
"""

import gzip
import io
import json
import struct
import sys
import urllib.request
from pathlib import Path

import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter1d
from scipy.spatial.transform import Rotation

ROOT = Path(__file__).resolve().parents[1]
SOURCE = "https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/09a07f54f3bbb58797325f009282d0b2048a2871/data"
JOINTS = "lh lk la lt rh rk ra rt ls le lw lp rs re rw rp head nose".split()
LH, LK, LA, LT, RH, RK, RA, RT, LS, LE, LW, LP, RS, RE, RW, RP, HEAD, NOSE = range(
    len(JOINTS)
)
FPS, DURATION = 40, 28
STEPS = FPS * DURATION
CLOCK = np.arange(STEPS) / FPS
VUP = np.array([0.0, 1.0, 0.0])


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-8)


def smooth(v):
    v = np.clip(v, 0, 1)
    return v * v * (3 - 2 * v)


def blend(a, b, amount):
    weight = np.asarray(amount).reshape((-1,) + (1,) * (a.ndim - 1))
    return a + (b - a) * weight


def sample(frames, index, repeat=False):
    index = np.mod(index, len(frames)) if repeat else np.clip(index, 0, len(frames) - 1)
    lo = index.astype(int)
    hi = (lo + 1) % len(frames) if repeat else np.minimum(lo + 1, len(frames) - 1)
    return blend(frames[lo], frames[hi], index - lo)


def load_bvh(key, directory):
    path = directory / (key + ".bvh")
    if not path.exists():
        group = int(key.split("_")[0])
        path.write_bytes(
            urllib.request.urlopen(f"{SOURCE}/{group:03}/{key}.bvh", timeout=45).read()
        )
    header, motion = path.read_text().split("MOTION")
    stack, joints, pending, n = [], [], None, 0
    for raw in header.splitlines():
        line = raw.strip().split()
        if not line:
            continue
        if line[0] in ("ROOT", "JOINT", "End"):
            name = line[1] if line[0] != "End" else joints[stack[-1]]["name"] + "_end"
            pending = len(joints)
            joints.append(
                dict(name=name, parent=stack[-1] if stack else None, axes="", column=n)
            )
        elif line[0] == "{":
            stack.append(pending)
        elif line[0] == "}":
            stack.pop()
        elif line[0] == "OFFSET":
            joints[stack[-1]]["offset"] = np.array(line[1:], dtype=float)
        elif line[0] == "CHANNELS":
            axes = "".join(col[0] for col in line[2:] if col.endswith("rotation"))
            joints[stack[-1]].update(axes=axes, column=n + len(line[2:]) - len(axes))
            n += int(line[1])
    lines = motion.strip().splitlines()
    hz = round(1 / float(lines[1].split(":")[1]))
    values = np.loadtxt(io.StringIO("\n".join(lines[2:])))
    # The BVH conversion includes one calibration T-pose before the recording.
    values = values[1:]
    positions, rotations = {}, []
    for j in joints:
        a = j["column"]
        rot = (
            Rotation.from_euler(
                j["axes"], values[:, a : a + 3], degrees=True
            ).as_matrix()
            if j["axes"]
            else np.eye(3)
        )
        if j["parent"] is None:
            pos = values[:, :3].copy()
        else:
            parent = j["parent"]
            pos = positions[joints[parent]["name"]] + rotations[parent] @ j["offset"]
            rot = rotations[parent] @ rot
        positions[j["name"]] = pos
        rotations.append(rot)
    return (
        positions,
        rotations[next(i for i, j in enumerate(joints) if j["name"] == "Head")],
        hz,
    )


def capture(key, directory):
    p, head_rot, hz = load_bvh(key, directory)
    hips = (p["LeftUpLeg"] + p["RightUpLeg"]) / 2
    shoulders = (p["LeftArm"] + p["RightArm"]) / 2
    # Flatten the heading only. Pitch, shoulder/hip counterrotation and head
    # movement survive the retarget. BVH character-left is positive local X.
    side = unit(
        0.75 * unit(p["LeftUpLeg"] - p["RightUpLeg"])
        + 0.25 * unit(p["LeftArm"] - p["RightArm"])
    )
    heading = gaussian_filter1d(
        np.unwrap(np.arctan2(-side[:, 2], side[:, 0])), max(1, hz * 0.13)
    )
    co, si = np.cos(heading), np.sin(heading)

    def local(vec):
        v = unit(vec)
        return np.stack(
            (co * v[:, 0] - si * v[:, 2], v[:, 1], si * v[:, 0] + co * v[:, 2]), axis=-1
        )

    pose = np.zeros((len(hips), len(JOINTS), 3))
    shoulder_c = 0.415 * local(shoulders - hips)
    for name, sgn, h, k, a, t, s, e, w, hand in [
        ("Left", 1, LH, LK, LA, LT, LS, LE, LW, LP),
        ("Right", -1, RH, RK, RA, RT, RS, RE, RW, RP),
    ]:
        pose[:, h] = sgn * 0.105 * local(p["LeftUpLeg"] - p["RightUpLeg"])
        pose[:, k] = pose[:, h] + 0.356 * local(p[name + "Leg"] - p[name + "UpLeg"])
        pose[:, a] = pose[:, k] + 0.355 * local(p[name + "Foot"] - p[name + "Leg"])
        pose[:, t] = pose[:, a] + 0.164 * local(
            p[name + "ToeBase_end"] - p[name + "Foot"]
        )
        pose[:, s] = shoulder_c + sgn * 0.171 * local(p["LeftArm"] - p["RightArm"])
        pose[:, e] = pose[:, s] + 0.254 * local(p[name + "ForeArm"] - p[name + "Arm"])
        pose[:, w] = pose[:, e] + 0.211 * local(p[name + "Hand"] - p[name + "ForeArm"])
        pose[:, hand] = pose[:, w] + 0.075 * local(
            p[name + "HandIndex1_end"] - p[name + "Hand"]
        )
    pose[:, HEAD] = shoulder_c + 0.195 * local(p["Head_end"] - shoulders)
    pose[:, NOSE] = pose[:, HEAD] + 0.097 * local(
        head_rot @ np.array([0.0, 0.015, 1.0])
    )
    ankle = np.minimum(p["LeftFoot"][:, 1], p["RightFoot"][:, 1])
    toe = np.minimum(p["LeftToeBase_end"][:, 1], p["RightToeBase_end"][:, 1])
    ratio = 0.356 / np.median(np.linalg.norm(p["RightLeg"] - p["RightUpLeg"], axis=1))
    flight = np.maximum(
        0,
        np.minimum(ankle - np.percentile(ankle, 7), toe - np.percentile(toe, 7))
        * ratio,
    )
    floor = np.minimum(
        pose[:, [LA, RA], 1].min(axis=1) - 0.066,
        pose[:, [LT, RT], 1].min(axis=1) - 0.033,
    )
    pose[:, :, 1] += (flight - floor)[:, None]
    return gaussian_filter1d(pose, max(0.5, hz * 0.01), axis=0), hz


# Five offensive lanes, each paired with its defender. Positions are fractions of
# the playable half-width and the hoop distance, independent of the school gym.
TIMES = [0, 2.6, 4.8, 7.6, 10.2, 12.2]
OFFENSE = np.array(
    [
        [[0, -0.96], [-0.66, -0.62], [0.62, -0.48], [-0.78, -0.15], [0.69, -0.04]],
        [[-0.18, -0.41], [-0.75, -0.09], [0.74, 0.02], [-0.83, 0.34], [0.5, 0.38]],
        [[0.05, 0.07], [-0.71, 0.28], [0.79, 0.41], [-0.83, 0.77], [0.38, 0.69]],
        [[0.18, 0.22], [-0.61, 0.51], [0.64, 0.41], [-0.83, 0.81], [0.19, 0.86]],
        [[0.03, 0.15], [-0.81, 0.54], [0.42, 0.67], [-0.77, 0.87], [-0.26, 0.79]],
        [[-0.05, 0.43], [-0.46, 0.46], [0.52, 0.53], [-0.63, 0.39], [0.11, 0.35]],
    ]
)
DEFENSE = np.array(
    [
        [[0.04, -0.67], [-0.44, -0.34], [0.47, -0.22], [-0.55, 0.08], [0.48, 0.20]],
        [[0.05, -0.19], [-0.52, 0.10], [0.49, 0.22], [-0.54, 0.52], [0.29, 0.56]],
        [[0.16, 0.30], [-0.45, 0.44], [0.55, 0.55], [-0.57, 0.84], [0.17, 0.86]],
        [[0.17, 0.59], [-0.44, 0.69], [0.45, 0.60], [-0.58, 0.91], [0.05, 0.98]],
        [[0.07, 0.97], [-0.39, 0.64], [0.27, 0.80], [-0.53, 0.72], [-0.19, 0.97]],
        [[0.01, 0.99], [-0.49, 0.79], [0.57, 0.78], [-0.69, 0.39], [0.19, 0.55]],
    ]
)
# A gather ends a dribble. The touches include the rebound from the preceding
# possession so the same player and ball travel continuously across the loop.
TOUCHES = [
    (
        [-1.7, -1.10, -0.53, 0.03, 0.59, 1.18, 1.72, 2.24, 2.78, 3.30, 3.85, 4.32],
        "RRR RRLLLRRRR".replace(" ", ""),
    ),
    ([5.55, 6.13, 6.71, 7.15], "RLLR"),
    ([8.35, 8.88, 9.43], "RRR"),
]
SHOT, RIM, NET, GROUND, REBOUND = 10.2, 11.325, 11.50, 12.025, 12.30
PASS1, CATCH1, PASS2, CATCH2 = 4.8, 5.55, 7.6, 8.35
BALL = 0.125
SWAP = [RH, RK, RA, RT, LH, LK, LA, LT, RS, RE, RW, RP, LS, LE, LW, LP, HEAD, NOSE]


def window(t, start, full, tail, end):
    return smooth((t - start) / (full - start)) * (
        1 - smooth((t - tail) / (end - tail))
    )


def periodic_path(times, values):
    times = np.asarray(times)
    return PchipInterpolator(
        np.concatenate([times - DURATION, times, times + DURATION]),
        np.tile(values, (3, 1)),
        axis=0,
    )(CLOCK)


def route(i, court, junior):
    role, team = i % 5, i // 5
    xs, spots = [], []
    for half in range(2):
        atk = half == team
        layout = (OFFENSE if atk else DEFENSE)[:, role].copy()
        layup = (half + int(junior)) % 2 == 1
        if role == 2 and layup:
            layout[4] = [0.23, 0.89] if atk else [0.37, 0.78]
            layout[3] += [0.045, 0.04] if atk else [0.095, 0.02]
        for j, (at, spot) in enumerate(zip(TIMES, layout)):
            shift = (
                0.29 * np.sin(i * 1.53 + j * 1.88 + half * 1.24 + junior) if j else 0
            )
            if role < 3 and j in (2, 3, 4):
                shift *= 0.35
            xs.append(14 * half + at + shift)
            spots.append([spot[0] * (-1 if junior else 1), spot[1] * (1 - 2 * half)])
    return periodic_path(xs, spots) * [
        court["width"] / 2 - court["side"],
        court["length"] / 2 - court["end"] - court["rimInset"],
    ]


def give_cutters_room(routes, clearance):
    # At a crossing take an arc around the opponent, beginning before contact.
    for _ in range(72):
        closest = clearance
        pair = None
        for a in range(10):
            for b in range(a):
                separation = routes[a] - routes[b]
                distance = np.linalg.norm(separation, axis=1)
                k = distance.argmin()
                if distance[k] < closest - 0.001:
                    closest, pair = distance[k], (a, b, k, separation[k])
        if pair is None:
            return
        a, b, k, delta = pair
        time = (CLOCK - CLOCK[k] + DURATION / 2) % DURATION - DURATION / 2
        move = (
            unit(delta)
            * (0.055 + clearance - closest)
            * np.exp(-0.5 * (time[:, None] / 0.68) ** 2)
        )
        routes[a] += move * 0.50
        routes[b] -= move * 0.50


def cycle(clip, start, end, phase):
    v, hz = clip
    t = phase % 1
    dur = end - start
    a = sample(v, (start + dur * t) * hz)
    # Match both pose and velocity across the short capture's seam.
    b = sample(v, (start - (1 - t) * dur) * hz)
    return blend(a, b, smooth((t - 0.78) / 0.22))


def angles(vec):
    return np.arctan2(vec[:, 0], vec[:, 1])


def rotate(v, yaw):
    c, s = np.cos(yaw), np.sin(yaw)
    if v.ndim == 3:
        c, s = c[:, None], s[:, None]
    out = v.copy()
    out[..., 0] = c * v[..., 0] + s * v[..., 2]
    out[..., 2] = -s * v[..., 0] + c * v[..., 2]
    return out


def ik(a, b, hint, length1, length2):
    delta = b - a
    axis = unit(delta)
    d = np.clip(
        np.linalg.norm(delta, axis=1),
        abs(length1 - length2) + 0.001,
        length1 + length2 - 0.0001,
    )
    along = (length1**2 - length2**2 + d**2) / (2 * d)
    pole = hint - a
    bend = unit(pole - axis * np.sum(pole * axis, axis=1)[:, None])
    return (
        a
        + axis * along[:, None]
        + bend * np.sqrt(np.maximum(0, length1**2 - along**2))[:, None]
    )


def contact_arm(pose, left, target, amount):
    s, e, w, h = (LS, LE, LW, LP) if left else (RS, RE, RW, RP)
    a = pose[:, s]
    # Keep the hands behind the ball on a chest pass, then extend the wrists.
    palm = blend(pose[:, h], target, amount)
    axis = unit(palm - a)
    palm = a + axis * np.minimum(0.525, np.linalg.norm(palm - a, axis=1))[:, None]
    wrist = palm - axis * 0.069
    hint = pose[:, e].copy()
    hint[:, 0] += (0.105 if left else -0.105) * amount
    hint[:, 1] -= 0.1 * amount
    elbow = ik(a, wrist, hint, 0.254, 0.211)
    for j, v in ((e, elbow), (w, wrist), (h, palm)):
        pose[:, j] = blend(pose[:, j], v, np.minimum(1, amount * 2.2))


def floor_feet(body, root, heading, phase, speed, guard, scale, take):
    """Plan each support in world space and solve the knee back to that planted foot."""
    total = round(phase[-1] - phase[0])
    time_lookup = np.arange(-STEPS, 2 * STEPS)
    phase_lookup = np.concatenate([phase - total, phase, phase + total])
    width = (0.107 + 0.11 * guard + 0.019 * (1 - np.clip(speed, 0, 1))) * scale
    target_legs = []
    for side, h, k, a, t, offset in [(1, LH, LK, LA, LT, 0), (-1, RH, RK, RA, RT, 0.5)]:
        q = phase + offset
        base = np.floor(q)
        f = q - base
        stance = 0.51

        def anchor(contact):
            index = np.interp(contact + stance / 2 - offset, phase_lookup, time_lookup)
            r = sample(root, index, True)
            angle_vec = sample(
                np.stack([np.sin(heading), np.cos(heading)], axis=1), index, True
            )
            w = sample(width[:, None], index, True)[:, 0]
            return r + side * w[:, None] * np.stack(
                [angle_vec[:, 1], -angle_vec[:, 0]], axis=1
            )

        u = np.clip((f - stance) / (1 - stance), 0, 1)
        xz = blend(anchor(base), anchor(base + 1), smooth(u))
        ankle = body[:, a].copy()
        step_height = (
            np.sin(np.pi * u) * (0.025 + 0.145 * np.clip(speed / 2.7, 0, 1)) * scale
        )
        ankle[:, [0, 2]] = xz
        support = np.minimum(1, f / stance)
        heel_roll = (
            0.055
            * scale
            * np.clip(speed / 2.6, 0, 1)
            * smooth((support - 0.65) / 0.35)
            * (1 - smooth(u / 0.25))
        )
        toe_roll = (
            0.038 * scale * np.clip(speed / 2.6, 0, 1) * (1 - smooth(support / 0.27))
        )
        ankle[:, 1] = 0.073 * scale + step_height + heel_roll
        ankle = blend(ankle, body[:, a], take)
        target_legs.append((h, k, a, t, ankle, u, toe_roll - heel_roll))
    # Preserve designed leg lengths at fast cuts without sliding a planted shoe.
    correction = np.zeros(STEPS)
    for h, k, a, t, ankle, u, roll in target_legs:
        delta = body[:, h] - ankle
        dy = np.sqrt(
            np.maximum(
                0.005, (0.708 * scale) ** 2 - delta[:, 0] ** 2 - delta[:, 2] ** 2
            )
        )
        correction = np.maximum(correction, delta[:, 1] - dy)
    correction = np.maximum(
        correction, gaussian_filter1d(correction, 1.3, mode="wrap")
    ) * (1 - take)
    body[:, :, 1] -= correction[:, None]
    for h, k, a, t, ankle, u, roll in target_legs:
        knee = ik(body[:, h], ankle, body[:, k], 0.356 * scale, 0.355 * scale)
        old_toe = body[:, t] - body[:, a]
        forward = np.stack([np.sin(heading), np.zeros(STEPS), np.cos(heading)], axis=1)
        toe_dir = unit(blend(forward, unit(old_toe), 0.42 + 0.56 * take))
        toe = ankle + 0.164 * scale * toe_dir
        toe[:, 1] = np.maximum(
            0.032 * scale,
            ankle[:, 1] - 0.039 * scale + roll + 0.035 * scale * np.sin(2 * np.pi * u),
        )
        toe = blend(toe, body[:, t], take)
        body[:, a], body[:, k], body[:, t] = ankle, knee, toe
    return body


def actor(i, routes, court, junior, clips):
    team, role = i // 5, i % 5
    root = routes[i]
    tau = (
        CLOCK - team * 14 + 2
    ) % 28 - 2  # signed time during this player's possession
    other = (CLOCK - (1 - team) * 14) % 28
    vel = (np.roll(root, -1, axis=0) - np.roll(root, 1, axis=0)) * FPS * 0.5
    speed = np.linalg.norm(vel, axis=1)
    phase_rate = 0.17 + speed / (1.49 if junior else 1.64)
    distance = np.r_[0, np.cumsum(phase_rate[:-1]) / FPS]
    period = phase_rate.sum() / FPS
    phase = distance * (round(period) / period) + i * 0.27 + 0.11 * junior
    defending = (CLOCK - (1 - team) * 14 + 2) % 28 - 2
    guard = window(defending, -1.3, 0.4, 11.85, 13.78)
    guard = gaussian_filter1d(guard, 3, mode="wrap")
    sign = 1 if team == 0 else -1
    target = np.stack(
        [
            -root[:, 0],
            sign * (court["length"] / 2 - court["end"] - court["rimInset"])
            - root[:, 1],
        ],
        axis=1,
    )
    opponent = routes[(1 - team) * 5 + role] - root
    # A player opens to the actual recipient, then turns through the catch.
    travel = unit(vel)
    attack = unit(blend(unit(target), travel, 0.72 * smooth((speed - 0.50) / 1.65)))
    facing = unit(blend(attack, unit(opponent), guard))
    for who, at, until, targetid in [
        (0, 3.57, 5.28, 1),
        (1, 4.92, 5.9, 0),
        (1, 6.68, 7.85, 2),
        (2, 7.6, 8.64, 1),
    ]:
        if role == who:
            face = unit(routes[team * 5 + targetid] - root)
            facing = unit(
                blend(facing, face, window(tau, at, at + 0.4, until - 0.14, until))
            )
    if role == 2:
        facing = unit(
            blend(facing, unit(target), window(tau, 8.45, 9.25, 10.89, 11.45))
        )
    direction = angles(gaussian_filter1d(facing, 3.9, axis=0, mode="wrap"))
    # A pivot takes several frames even when a cutter reverses through zero speed.
    heading = np.empty(STEPS)
    current = direction[0]
    for index in range(STEPS * 2):
        j = index % STEPS
        turn = (direction[j] - current + np.pi) % (2 * np.pi) - np.pi
        current += np.clip(0.33 * turn, -4.6 / FPS, 4.6 / FPS)
        heading[j] = current
    scale = (
        (0.93 if junior else 1.045)
        * [1, 0.966, 1.036, 0.983, 1.07][role]
        * (1 + 0.014 * team)
    )
    rest = cycle(clips["06_02"], 0.13, 0.63, phase * 0.0 + 0.28)
    run = cycle(clips["102_10"], 0.069, 0.712, phase)
    pose = blend(rest, run, smooth((speed - 0.13) / 1.65))
    slide = cycle(clips["102_27"], 0.179, 0.67, phase)
    back = cycle(clips["102_22"], 1.14, 1.72, phase)
    lateral = np.abs(vel[:, 0] * np.cos(heading) - vel[:, 1] * np.sin(heading))
    defense = blend(back, slide, 0.27 + 0.73 * smooth(lateral / 1.4))
    pose = blend(pose, defense, guard)
    quiet = (1 - smooth(speed / 1.65)) * (1 - guard) * 0.8
    chest = (pose[:, LS] + pose[:, RS]) * 0.5
    for side in (False, True):
        aim = chest + np.array([0.24 if side else -0.24, -0.18, 0.21])
        contact_arm(pose, side, aim, quiet)
    if role == 3:
        # The weak-side wing calls for the ball while remaining in the corner.
        call = window(tau, 4.85, 5.46, 6.18, 6.77)
        aim = chest + np.array([0.28, 0.36, 0.08])
        contact_arm(pose, True, aim, call)
    if role == 4:
        screen = window(tau, 4.9, 5.8, 6.72, 7.60)
        for side in (False, True):
            contact_arm(
                pose,
                side,
                chest + np.array([0.07 if side else -0.07, -0.17, 0.15]),
                screen,
            )
    # Head and shoulder tilt remain in these clips, even on stationary holds.
    if role < 3:
        beats, sides = TOUCHES[role]
        phase_ball = np.interp(tau, beats, np.arange(len(beats)))
        f = phase_ball % 1
        idx = np.clip(phase_ball.astype(int), 0, len(sides) - 1)
        next_idx = np.minimum(idx + 1, len(sides) - 1)
        handed = np.array([c == "L" for c in sides], dtype=float)
        left = handed[idx] + (handed[next_idx] - handed[idx]) * smooth(
            (f - 0.27) / 0.49
        )
        drib = cycle(clips["06_02"], 2.44, 3.28, phase_ball)
        low = cycle(clips["06_13"], 2.73, 3.30, phase_ball)
        cross = (handed[idx] != handed[next_idx]).astype(float)
        drib = blend(drib, low, 0.67 * cross * np.sin(np.pi * f) ** 2)
        mirrored = drib[:, SWAP].copy()
        mirrored[:, :, 0] *= -1
        drib = blend(drib, mirrored, left)
        effect = window(
            tau, beats[0] - 0.22, beats[0] + 0.16, beats[-1] - 0.05, beats[-1] + 0.36
        )
        pose = blend(pose, drib, 0.54 * effect)
        pose[:, LS:] = blend(pose[:, LS:], drib[:, LS:], effect)
        # Receiving arms open, cushion the pass, gather, and extend for release.
        actions = (
            [(4.34, 4.8, True)]
            if role == 0
            else (
                [(5.55, 5.83, False), (7.15, 7.6, True)]
                if role == 1
                else [(8.35, 8.66, False)]
            )
        )
        if role == 0:
            actions.append((-1.70, -1.38, False))
        for start, end, passing in actions:
            u = smooth((tau - start) / (end - start))
            amount = window(tau, start - 0.28, start + 0.015, end + 0.025, end + 0.28)
            if not passing:
                u = 1 - u
            chest = (pose[:, LS] + pose[:, RS]) * 0.5
            for left_hand in (False, True):
                target_p = chest.copy()
                target_p[:, 0] += (1 if left_hand else -1) * (0.115 + 0.035 * u)
                target_p[:, 1] += -0.17 + 0.175 * u
                target_p[:, 2] += 0.205 + 0.285 * u
                contact_arm(pose, left_hand, target_p, amount)
    take = np.zeros(STEPS)
    if role == 2:
        layup = (team + int(junior)) % 2 == 1
        shot_clip = clips["124_06" if layup else "124_05"]
        source = 3.34 + (tau - SHOT) * (1.12 if layup else 1.08)
        shot = sample(shot_clip[0], source * shot_clip[1])
        amount = window(tau, 9.06, 9.55, 10.8, 11.25)
        pose = blend(pose, shot, amount)
        take = window(tau, 9.40, 9.76, 10.65, 11.07)
        contest = window(other, 9.68, 10.09, 10.48, 10.87) * 0.87
        guard_clip = sample(
            clips["124_05"][0], (3.31 + (other - 10.32) * 1.32) * clips["124_05"][1]
        )
        guard_clip[:, :, 1] -= (
            0.38 * np.maximum(0, guard_clip[:, [LA, RA], 1].min(axis=1) - 0.08)[:, None]
        )
        off_arm = guard_clip[:, [LS, LE, LW, LP]].copy()
        guard_clip[:, [LS, LE, LW, LP]] = blend(
            off_arm, defense[:, [LS, LE, LW, LP]], 0.72 + contest * 0
        )
        pose = blend(pose, guard_clip, contest)
        take = np.maximum(take, contest)
    # Restore the arm lengths after blending gestures. This also fixes the hand
    # used for each ball contact, including when changing dribbling hands.
    for sh, el, wr, hand in [(LS, LE, LW, LP), (RS, RE, RW, RP)]:
        a = pose[:, sh]
        finger = unit(pose[:, hand] - pose[:, wr])
        arm = pose[:, wr] - a
        wrist = (
            a + unit(arm) * np.clip(np.linalg.norm(arm, axis=1), 0.062, 0.464)[:, None]
        )
        pose[:, el] = ik(a, wrist, pose[:, el], 0.254, 0.211)
        pose[:, wr] = wrist
        pose[:, hand] = wrist + 0.075 * finger
    if role in (1, 3, 4):
        see_ball = angles(routes[team * 5] - root) - heading
        glance = np.clip(
            (see_ball + np.pi) % (2 * np.pi) - np.pi, -0.52, 0.52
        ) * window(tau, 0.2, 0.9, 3.92, 4.65)
        pose[:, NOSE] = pose[:, HEAD] + rotate(
            pose[:, NOSE] - pose[:, HEAD], gaussian_filter1d(glance, 4, mode="wrap")
        )
    pose = rotate(pose * scale, heading)
    pose[:, :, 0] += root[:, None, 0]
    pose[:, :, 2] += root[:, None, 1]
    body = floor_feet(pose, root, heading, phase, speed, guard, scale, take)
    # The scale and the live joint centres also drive the child's actual mesh.
    return body, heading, scale


def basketball(bodies, headings, court):
    ball = np.zeros((STEPS, 3))
    radius = BALL

    def palm(id_, side, style):
        joints = bodies[id_]
        direction = np.stack(
            [np.sin(headings[id_]), np.zeros(STEPS), np.cos(headings[id_])], axis=1
        )
        if style == "chest":
            return (joints[:, LP] + joints[:, RP]) / 2 + 0.045 * direction
        loc = joints[:, RP if side == "R" else LP].copy()
        if style == "shot":
            return loc + 0.065 * VUP + 0.054 * direction
        return loc - 0.089 * VUP + 0.03 * direction

    def at(field, t):
        return sample(field, np.array([t * FPS]), True)[0]

    def interval(lo, hi):
        t = (CLOCK - lo) % DURATION
        mask = t < hi - lo - 1.0e-6
        return mask, t[mask] / (hi - lo)

    def fly(start, end, a, b, arc):
        mask, u = interval(start, end)
        ball[mask] = a + (b - a) * u[:, None]
        ball[mask, 1] += 4 * arc * u * (1 - u)

    def carry(lo, hi, a, b):
        mask, u = interval(lo, hi)
        ball[mask] = blend(a[mask], b[mask], smooth(u))

    for team in (0, 1):
        base = team * 14
        for role, (beats, sides) in enumerate(TOUCHES):
            id_ = team * 5 + role
            hands = {c: palm(id_, c, "dribble") for c in "LR"}
            chest = palm(id_, "R", "chest")
            for j, (a, b) in enumerate(zip(beats, beats[1:])):
                lo, hi = base + a, base + b
                mask, u = interval(lo, hi)
                start = at(chest if j == 0 else hands[sides[j]], lo)
                end = at(hands[sides[j + 1]], hi)
                floor_frac = 0.52
                ball[mask] = start + (end - start) * u[:, None]
                # A dribble gains speed on descent and reverses at the parquet.
                fall = np.minimum(1, u / floor_frac)
                rise = np.clip((u - floor_frac) / (1 - floor_frac), 0, 1)
                ball[mask, 1] = np.where(
                    u < floor_frac,
                    start[1] + (radius - start[1]) * fall**1.55,
                    radius + (end[1] - radius) * (1 - (1 - rise) ** 1.7),
                )
            until = [PASS1, PASS2, SHOT][role]
            release = palm(id_, "R", "shot") if role == 2 else chest
            carry(base + beats[-1], base + until, hands[sides[-1]], release)
        rim = np.array(
            [
                0.0,
                court["rimHeight"],
                (1 - 2 * team)
                * (court["length"] / 2 - court["end"] - court["rimInset"]),
            ]
        )
        for begin, end, sender, receiver, arc in [
            (PASS1, CATCH1, 0, 1, 0.20),
            (PASS2, CATCH2, 1, 2, 0.35),
        ]:
            fly(
                base + begin,
                base + end,
                at(palm(team * 5 + sender, "R", "chest"), base + begin),
                at(palm(team * 5 + receiver, "R", "chest"), base + end),
                arc,
            )
        launch = at(palm(team * 5 + 2, "R", "shot"), base + SHOT)
        net = rim.copy()
        net[1] -= 0.49
        ground = net.copy()
        ground[1] = radius
        ground[0] += 0.23 * (1 - 2 * team)
        receive = at(palm((1 - team) * 5, "R", "chest"), base + REBOUND)
        fly(base + SHOT, base + RIM, launch, rim, 1.19)
        fly(base + RIM, base + NET, rim, net, 0.014)
        fly(base + NET, base + GROUND, net, ground, 0.24)
        fly(base + GROUND, base + REBOUND, ground, receive, 0.16)
    return ball


def bake(directory, destination):
    clips = {
        k: capture(k, directory)
        for k in ["06_02", "06_13", "102_10", "102_22", "102_27", "124_05", "124_06"]
    }
    layout = json.loads((ROOT / "lib/arena-layout.json").read_text())
    # One shared metre space per court. Per-channel millimetre deltas compress
    # the moving joints well; no capture runtime or model service on the client.
    courts = []
    for junior, (name, court) in enumerate(layout.items()):
        routes = [route(i, court, junior) for i in range(10)]
        give_cutters_room(routes, 0.87 if junior else 0.98)
        actors = [actor(i, routes, court, junior, clips) for i in range(10)]
        bodies = [a[0] for a in actors]
        headings = [a[1] for a in actors]
        ball = basketball(bodies, headings, court)
        assert np.isfinite(bodies).all() and np.isfinite(ball).all()
        assert ball[:, 1].min() >= BALL - 1e-6
        # Sample both releases and landings even if an event falls between frames.
        for team in (0, 1):
            rim = ball[round((team * 14 + RIM) * FPS)]
            assert abs(rim[1] - court["rimHeight"]) < 0.001 and abs(rim[0]) < 0.001
        step = np.linalg.norm(ball - np.roll(ball, 1, axis=0), axis=1)
        assert step.max() * FPS < 23, (
            name,
            "discontinuous ball",
            step.argmax() / FPS,
            step.max() * FPS,
        )
        centres = np.stack(routes)
        nearest = min(
            np.linalg.norm(centres[i] - centres[j], axis=1).min()
            for i in range(10)
            for j in range(i)
        )
        assert nearest > 0.82, (name, "overlapping players", nearest)
        coords = np.concatenate([b.reshape(STEPS, -1) for b in bodies] + [ball], axis=1)
        coords = np.roll(coords, -round((8.15 if junior else 3.15) * FPS), axis=0)
        curves = np.rint(coords.T * 1000).astype("<i2")
        curves[:, 1:] = np.diff(curves, axis=1)
        courts.append(curves.tobytes())
        print(
            f"{name}: {nearest:.2f} m nearest centres, peak ball speed {step.max()*FPS:.2f} m/s"
        )
    header = struct.pack("<4s4H", b"NGB2", FPS, STEPS, len(JOINTS), 10)
    destination.write_bytes(
        gzip.compress(header + b"".join(courts), compresslevel=9, mtime=0)
    )
    print(f"{destination.name}: {destination.stat().st_size:,} bytes")


if __name__ == "__main__":
    cache = Path(sys.argv[1])
    cache.mkdir(parents=True, exist_ok=True)
    bake(cache, ROOT / "public/scenes/school-basketball.motion.gz")
