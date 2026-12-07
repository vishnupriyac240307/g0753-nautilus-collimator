/**
 * Physics, hydrodynamics, thermal/pressure simulation, and particle-beam
 * ray-optics solver for G0753 - Nautilus Collimator.
 */

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function normalizeAngle(rad) {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function rayIntersectAABB(ox, oy, dx, dy, rect) {
  let tmin = -Infinity;
  let tmax = Infinity;

  if (Math.abs(dx) > 1e-8) {
    const tx1 = (rect.x - ox) / dx;
    const tx2 = (rect.x + rect.w - ox) / dx;
    tmin = Math.max(tmin, Math.min(tx1, tx2));
    tmax = Math.min(tmax, Math.max(tx1, tx2));
  } else if (ox < rect.x || ox > rect.x + rect.w) {
    return Infinity;
  }

  if (Math.abs(dy) > 1e-8) {
    const ty1 = (rect.y - oy) / dy;
    const ty2 = (rect.y + rect.h - oy) / dy;
    tmin = Math.max(tmin, Math.min(ty1, ty2));
    tmax = Math.min(tmax, Math.max(ty1, ty2));
  } else if (oy < rect.y || oy > rect.y + rect.h) {
    return Infinity;
  }

  if (tmax >= Math.max(0, tmin)) {
    return tmin >= 0 ? tmin : tmax;
  }
  return Infinity;
}

function rayIntersectCircle(ox, oy, dx, dy, cx, cy, r) {
  const fx = ox - cx;
  const fy = oy - cy;
  const b = 2 * (fx * dx + fy * dy);
  const c = fx * fx + fy * fy - r * r;
  const disc = b * b - 4 * c;
  if (disc < 0) return Infinity;
  const sqrtD = Math.sqrt(disc);
  const t1 = (-b - sqrtD) / 2;
  const t2 = (-b + sqrtD) / 2;
  if (t1 >= 4) return t1;
  if (t2 >= 4) return t2;
  return Infinity;
}

function pointInRect(px, py, r, pad = 0) {
  return (
    px >= r.x - pad &&
    px <= r.x + r.w + pad &&
    py >= r.y - pad &&
    py <= r.y + r.h + pad
  );
}

export function resolveCircleRect(circle, rect) {
  const closestX = clamp(circle.x, rect.x, rect.x + rect.w);
  const closestY = clamp(circle.y, rect.y, rect.y + rect.h);
  const dx = circle.x - closestX;
  const dy = circle.y - closestY;
  const distSq = dx * dx + dy * dy;

  if (distSq >= circle.radius * circle.radius) return null;

  const dist = Math.sqrt(distSq);
  let nx = 0;
  let ny = 0;
  let overlap = 0;

  if (dist > 1e-5) {
    nx = dx / dist;
    ny = dy / dist;
    overlap = circle.radius - dist;
  } else {
    // Center inside rect: push out along shallowest axis
    const leftPen = circle.x - rect.x;
    const rightPen = rect.x + rect.w - circle.x;
    const topPen = circle.y - rect.y;
    const botPen = rect.y + rect.h - circle.y;
    const minPen = Math.min(leftPen, rightPen, topPen, botPen);
    if (minPen === leftPen) { nx = -1; overlap = leftPen + circle.radius; }
    else if (minPen === rightPen) { nx = 1; overlap = rightPen + circle.radius; }
    else if (minPen === topPen) { ny = -1; overlap = topPen + circle.radius; }
    else { ny = 1; overlap = botPen + circle.radius; }
  }

  circle.x += nx * overlap;
  circle.y += ny * overlap;

  const vn = circle.vx * nx + circle.vy * ny;
  let impact = 0;
  if (vn < 0) {
    impact = -vn;
    circle.vx -= (1.32) * vn * nx;
    circle.vy -= (1.32) * vn * ny;
  }
  return impact;
}

export function computeAmbientTemp(level, time) {
  if (!level.tempCycle || level.tempCycle.amplitude === 0) {
    return { tempC: level.baseTempC, shift: 0, phase: 'NOMINAL' };
  }
  const wave = Math.sin(time * level.tempCycle.speed + (level.tempCycle.offset || 0));
  const tempC = level.baseTempC + wave * level.tempCycle.celsiusAmp;
  const shift = wave * level.tempCycle.amplitude; // positive = hot expansion
  let phase = 'NOMINAL';
  if (shift > 0.25) phase = 'HOT EXPANSION';
  else if (shift < -0.25) phase = 'COLD CONTRACTION';
  return { tempC, shift, phase };
}

export function computeNodeOptics(node, ambientTemp, vents) {
  let thermalL = Math.max(0, ambientTemp.shift * 0.55);
  let thermalR = Math.max(0, ambientTemp.shift * 0.55);
  const coldFactor = Math.min(0, ambientTemp.shift * 0.35);
  thermalL += coldFactor;
  thermalR += coldFactor;

  for (const vent of vents) {
    // Check distance to vent plume center
    const vx = vent.x + vent.w * 0.5;
    const vy = vent.y + vent.h * 0.5;
    const dx = node.x - vx;
    const dy = node.y - vy;
    const dist = Math.hypot(dx, dy);
    const reach = vent.reach || 170;
    if (dist < reach) {
      const falloff = 1 - dist / reach;
      const heat = falloff * (vent.heatPower || 0.9);
      // Vent bias allows heating bottom (R) or top (L) chamber unevenly
      const bias = vent.chamberBias || 0; // +1 heats R more, -1 heats L more
      thermalL += heat * clamp(1 - bias * 0.65, 0.2, 1.5);
      thermalR += heat * clamp(1 + bias * 0.65, 0.2, 1.5);
    }
  }

  // Apply active cryo-coolant suppression if chilled by submarine
  if (node.coolantTimer && node.coolantTimer > 0) {
    const chill = node.coolantStrength || 0.85;
    thermalL = Math.max(-0.2, thermalL - chill);
    thermalR = Math.max(-0.2, thermalR - chill);
  }

  const effL = clamp(node.leftChamber - thermalL, 0, 3.2);
  const effR = clamp(node.rightChamber - thermalR, 0, 3.2);
  const comp = (effL + effR) / 2;
  const outWidth = clamp(28 - comp * 7.2, 6, 28);
  const steerAngle = (effL - effR) * (14 * Math.PI / 180);
  const outAngle = node.baseAngle + steerAngle;
  const parallelism = clamp(comp / 2.2, 0, 1);

  return { effL, effR, thermalL, thermalR, comp, outWidth, outAngle, parallelism };
}

export function stepVehiclePhysics(state, input, dt) {
  const { sub, level, time, events } = state;
  const ambient = computeAmbientTemp(level, time);
  state.ambientTemp = ambient;

  // Determine coupled collimator node (if sub is inside couple halo)
  let coupled = null;
  let bestDist = Infinity;
  for (const node of level.collimators) {
    const d = Math.hypot(sub.x - node.x, sub.y - node.y);
    if (d <= (node.coupleRadius || 108) && d < bestDist) {
      bestDist = d;
      coupled = node;
    }
  }
  state.coupledNode = coupled;

  // Thruster forces
  const thrustX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const thrustY = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const accel = 430;

  sub.vx += thrustX * accel * dt;
  sub.vy += thrustY * accel * dt;

  if (thrustX !== 0) {
    sub.facing = thrustX > 0 ? 1 : -1;
  }

  // Ballast buoyancy & tilt
  const effSubL = clamp(sub.leftBallast - ambient.shift * 0.3, 0, 3);
  const effSubR = clamp(sub.rightBallast - ambient.shift * 0.3, 0, 3);
  // Neutral at (1 + 1) = 2 total ballast
  const netBuoyancy = (2.0 - (effSubL + effSubR)) * 28;
  sub.vy -= netBuoyancy * dt;

  // Current forces
  let inCurrent = false;
  for (const cur of level.currents) {
    if (pointInRect(sub.x, sub.y, cur, sub.radius * 0.5)) {
      inCurrent = true;
      sub.vx += cur.fx * dt;
      sub.vy += cur.fy * dt;
    }
  }
  sub.inCurrent = inCurrent;

  // Thermal vents near sub
  let localHeat = 0;
  let nearVent = false;
  for (const vent of level.vents) {
    if (pointInRect(sub.x, sub.y, vent, 28)) {
      nearVent = true;
      localHeat += vent.celsiusBoost || 38;
      // Upward thermal convection plume
      sub.vy -= (vent.updraft || 85) * dt;
    }
  }
  sub.localTempC = ambient.tempC + localHeat;
  sub.nearVent = nearVent;

  // Hydrodynamic quadratic + linear drag
  sub.vx *= Math.exp(-2.65 * dt);
  sub.vy *= Math.exp(-2.75 * dt);

  // Clamp max speed
  const maxSpd = 340;
  const spd = Math.hypot(sub.vx, sub.vy);
  if (spd > maxSpd) {
    sub.vx = (sub.vx / spd) * maxSpd;
    sub.vy = (sub.vy / spd) * maxSpd;
  }

  // Move
  sub.x += sub.vx * dt;
  sub.y += sub.vy * dt;

  // World bounds
  sub.x = clamp(sub.x, sub.radius + 8, level.width - sub.radius - 8);
  sub.y = clamp(sub.y, sub.radius + 8, level.height - sub.radius - 8);

  // Collisions with walls & closed doors
  let maxImpact = 0;
  for (const wall of level.walls) {
    const imp = resolveCircleRect(sub, wall);
    if (imp && imp > maxImpact) maxImpact = imp;
  }
  for (const door of level.doors) {
    if (door.openProgress < 0.82) {
      const activeH = door.h * (1 - door.openProgress);
      const activeRect = { x: door.x, y: door.y, w: door.w, h: activeH };
      const imp = resolveCircleRect(sub, activeRect);
      if (imp && imp > maxImpact) maxImpact = imp;
    }
  }

  if (maxImpact > 175) {
    const dmg = clamp((maxImpact - 170) * 0.09, 3, 18);
    sub.health = Math.max(0, sub.health - dmg);
    sub.damageFlash = 0.35;
    state.shake = Math.max(state.shake, 9);
    events.collision(clamp(maxImpact / 300, 0.3, 1));
  }

  // Tilt angle response (differential ballast + pitch from vertical motion)
  const ballastTilt = (effSubR - effSubL) * 0.14;
  const motionTilt = clamp(sub.vy * 0.00075, -0.22, 0.22) * sub.facing;
  const targetAngle = clamp(ballastTilt + motionTilt, -0.45, 0.45);
  sub.angle += (targetAngle - sub.angle) * Math.min(1, 7 * dt);

  // Aim turret toward mouse (in world coordinates) or along sub facing
  if (input.hasMouseMoved) {
    sub.aimAngle = Math.atan2(input.mouseWorldY - sub.y, input.mouseWorldX - sub.x);
    if (Math.cos(sub.aimAngle) > 0.25) sub.facing = 1;
    else if (Math.cos(sub.aimAngle) < -0.25) sub.facing = -1;
  } else {
    sub.aimAngle = sub.facing > 0 ? sub.angle : Math.PI + sub.angle;
  }

  // Beam energy & activation
  const wantBeam = input.beam && !sub.overheated;
  if (wantBeam && sub.energy > 0) {
    if (!sub.beamActive) events.beamToggle(true);
    sub.beamActive = true;
    sub.energy = Math.max(0, sub.energy - 14 * dt);
    if (sub.energy <= 0) {
      sub.beamActive = false;
      sub.overheated = true;
      events.beamToggle(false);
    }
  } else {
    if (sub.beamActive) events.beamToggle(false);
    sub.beamActive = false;
    sub.energy = Math.min(100, sub.energy + 22 * dt);
    if (sub.overheated && sub.energy >= 28) {
      sub.overheated = false;
    }
  }

  // Safe zones check
  let inSafeZone = false;
  for (const zone of level.safeZones) {
    if (pointInRect(sub.x, sub.y, zone, 0)) {
      inSafeZone = true;
      // Safe zones recharge beam energy & stabilize hull integrity
      sub.energy = Math.min(100, sub.energy + 16 * dt);
      if (sub.health > 0 && sub.health < 100) {
        sub.health = Math.min(100, sub.health + 6 * dt);
      }
      break;
    }
  }
  sub.inSafeZone = inSafeZone;

  // Repair cells pickup
  for (const cell of level.repairCells || []) {
    if (!cell.collected) {
      const d = Math.hypot(sub.x - cell.x, sub.y - cell.y);
      if (d <= sub.radius + (cell.radius || 16)) {
        cell.collected = true;
        sub.health = Math.min(100, sub.health + (cell.heal || 28));
        sub.energy = Math.min(100, sub.energy + (cell.energy || 35));
        if (events.repairPicked) events.repairPicked(cell);
      }
    }
  }

  // Checkpoint beacons
  for (const cp of level.checkpoints || []) {
    if (!cp.activated) {
      const d = Math.hypot(sub.x - cp.x, sub.y - cp.y);
      if (d <= sub.radius + (cp.radius || 34)) {
        cp.activated = true;
        state.activeCheckpoint = { x: cp.x, y: cp.y, label: cp.label };
        if (events.checkpointActivated) events.checkpointActivated(cp);
      }
    }
  }

  // Decay cryo-coolant timers on collimator nodes
  for (const node of level.collimators) {
    if (node.coolantTimer && node.coolantTimer > 0) {
      node.coolantTimer = Math.max(0, node.coolantTimer - dt);
    }
  }

  // Depth & Crushing Depth Gradients
  sub.depthMeters = Math.round(level.baseDepth + sub.y * (level.depthScale || 0.8));
  sub.pressureMPa = +(sub.depthMeters * 0.0101).toFixed(2);

  let pressureDanger = false;
  for (const grad of level.gradients) {
    // Update oscillating gradient position
    const spdG = grad.speed || 0;
    if (spdG > 0) {
      const t = time * spdG + (grad.phase || 0);
      if (grad.axis === 'x') {
        const span = grad.max - grad.min;
        grad.x = grad.min + ((Math.sin(t) + 1) * 0.5) * span;
      } else if (grad.axis === 'y') {
        const span = grad.max - grad.min;
        grad.y = grad.min + ((Math.sin(t) + 1) * 0.5) * span;
      }
    }

    // Pulsing active cycle (some gradients pulse on/off with warning)
    let activeNow = true;
    let telegraphNow = false;
    if (grad.cyclePeriod) {
      const m = (time + (grad.phase || 0)) % grad.cyclePeriod;
      const ratio = m / grad.cyclePeriod;
      activeNow = ratio >= 0.45 && ratio <= 0.92;
      telegraphNow = ratio >= 0.25 && ratio < 0.45;
    }
    grad._activeNow = activeNow;
    grad._telegraphNow = telegraphNow;

    if (activeNow && !inSafeZone && pointInRect(sub.x, sub.y, grad, sub.radius * 0.45)) {
      pressureDanger = true;
      const crushDmg = (grad.damageRate || 22) * dt;
      sub.health = Math.max(0, sub.health - crushDmg);
      sub.damageFlash = Math.max(sub.damageFlash, 0.16);
      state.shake = Math.max(state.shake, 4.5);
    }
  }

  // Depth threshold hazard (if level sets criticalDepthY and sub goes deeper without safe zone)
  if (level.criticalDepthY && sub.y > level.criticalDepthY && !inSafeZone) {
    pressureDanger = true;
    sub.health = Math.max(0, sub.health - 12 * dt);
  }
  sub.pressureDanger = pressureDanger;

  // Thermal damage only on extreme core heat
  if (sub.localTempC > 75) {
    sub.health = Math.max(0, sub.health - 8 * dt);
  }

  // Update doors smooth animation
  for (const door of level.doors) {
    const unlocked = door.requiredTargets.every((tid) => {
      const t = level.targets.find((item) => item.id === tid);
      return t && t.locked;
    });
    door.unlocked = unlocked;
    const targetOpen = unlocked ? 1 : 0;
    door.openProgress += (targetOpen - door.openProgress) * Math.min(1, 3.5 * dt);
  }

  if (sub.damageFlash > 0) sub.damageFlash = Math.max(0, sub.damageFlash - dt);
}

export function solveParticleBeams(state, dt) {
  const { sub, level, ambientTemp, events } = state;
  const segments = [];

  // Build blocking rectangles (walls + closed doors)
  const blockers = [...level.walls];
  for (const door of level.doors) {
    if (door.openProgress < 0.85) {
      blockers.push({
        x: door.x,
        y: door.y,
        w: door.w,
        h: door.h * (1 - door.openProgress),
      });
    }
  }

  // Reset per-frame diagnostics
  for (const node of level.collimators) {
    node.receiving = false;
    node.optics = computeNodeOptics(node, ambientTemp, level.vents);
  }
  for (const target of level.targets) {
    target._hitThisFrame = false;
    target._bestAlignScore = 0;
    target._feedback = '';
  }
  for (const pnode of level.powerNodes) {
    pnode._charging = false;
  }
  for (const sp of level.splitters || []) {
    sp.receiving = false;
  }

  const queue = [];

  // 1. Submarine beam
  if (sub.beamActive && sub.energy > 0) {
    const subComp = (sub.leftBallast + sub.rightBallast) / 2;
    const subWidth = clamp(24 - subComp * 5.2, 8, 24);
    const noseX = sub.x + Math.cos(sub.aimAngle) * 28;
    const noseY = sub.y + Math.sin(sub.aimAngle) * 28;
    queue.push({
      ox: noseX,
      oy: noseY,
      angle: sub.aimAngle,
      width: subWidth,
      parallelism: clamp(subComp / 2.5, 0.25, 1),
      color: 'cyan',
      depth: 0,
      visitedNodes: new Set(),
    });
    state.subBeamWidth = subWidth;
  } else {
    state.subBeamWidth = clamp(24 - ((sub.leftBallast + sub.rightBallast) / 2) * 5.2, 8, 24);
  }

  // 2. Fixed Emitter Pylons
  for (const em of level.emitters) {
    if (!em.powered) continue;
    queue.push({
      ox: em.x + Math.cos(em.angle) * 24,
      oy: em.y + Math.sin(em.angle) * 24,
      angle: em.angle,
      width: em.rawWidth || 26,
      parallelism: 0.15,
      color: em.color || 'amber',
      depth: 0,
      visitedNodes: new Set(),
    });
  }

  let bestObservedAlign = 0;
  let activeBeamWidth = state.subBeamWidth;

  while (queue.length > 0) {
    const ray = queue.shift();
    if (ray.depth > 8) continue;

    const dx = Math.cos(ray.angle);
    const dy = Math.sin(ray.angle);

    let closestT = 2200;
    let hitType = 'none';
    let hitObj = null;

    // Walls & doors
    for (const rect of blockers) {
      const t = rayIntersectAABB(ray.ox, ray.oy, dx, dy, rect);
      if (t < closestT) {
        closestT = t;
        hitType = 'wall';
        hitObj = rect;
      }
    }

    // Collimators
    for (const node of level.collimators) {
      if (ray.visitedNodes.has(node.id)) continue;
      const t = rayIntersectCircle(ray.ox, ray.oy, dx, dy, node.x, node.y, node.radius || 30);
      if (t < closestT) {
        closestT = t;
        hitType = 'collimator';
        hitObj = node;
      }
    }

    // Splitter Prisms
    for (const sp of level.splitters || []) {
      if (ray.visitedNodes.has(sp.id)) continue;
      const t = rayIntersectCircle(ray.ox, ray.oy, dx, dy, sp.x, sp.y, sp.radius || 25);
      if (t < closestT) {
        closestT = t;
        hitType = 'splitter';
        hitObj = sp;
      }
    }

    // Power Nodes
    for (const pnode of level.powerNodes) {
      const t = rayIntersectCircle(ray.ox, ray.oy, dx, dy, pnode.x, pnode.y, pnode.radius || 24);
      if (t < closestT) {
        closestT = t;
        hitType = 'power';
        hitObj = pnode;
      }
    }

    // Target Apertures
    for (const target of level.targets) {
      const t = rayIntersectCircle(ray.ox, ray.oy, dx, dy, target.x, target.y, target.radius || 28);
      if (t < closestT) {
        closestT = t;
        hitType = 'target';
        hitObj = target;
      }
    }

    const ex = ray.ox + dx * closestT;
    const ey = ray.oy + dy * closestT;

    segments.push({
      x1: ray.ox,
      y1: ray.oy,
      x2: ex,
      y2: ey,
      width: ray.width,
      parallelism: ray.parallelism,
      color: ray.color,
      hitType,
    });
    activeBeamWidth = ray.width;

    if (hitType === 'collimator' && hitObj) {
      hitObj.receiving = true;
      const opt = hitObj.optics;
      const nextVisited = new Set(ray.visitedNodes);
      nextVisited.add(hitObj.id);
      queue.push({
        ox: hitObj.x + Math.cos(opt.outAngle) * ((hitObj.radius || 30) + 2),
        oy: hitObj.y + Math.sin(opt.outAngle) * ((hitObj.radius || 30) + 2),
        angle: opt.outAngle,
        width: opt.outWidth,
        parallelism: opt.parallelism,
        color: opt.outWidth <= 14.5 ? 'turquoise' : 'cyan',
        depth: ray.depth + 1,
        visitedNodes: nextVisited,
      });
    } else if (hitType === 'splitter' && hitObj) {
      hitObj.receiving = true;
      const nextVisited = new Set(ray.visitedNodes);
      nextVisited.add(hitObj.id);
      for (const outAng of hitObj.angles || []) {
        queue.push({
          ox: hitObj.x + Math.cos(outAng) * ((hitObj.radius || 25) + 2),
          oy: hitObj.y + Math.sin(outAng) * ((hitObj.radius || 25) + 2),
          angle: outAng,
          width: ray.width,
          parallelism: ray.parallelism,
          color: ray.width <= 14.5 ? 'turquoise' : 'cyan',
          depth: ray.depth + 1,
          visitedNodes: nextVisited,
        });
      }
    } else if (hitType === 'power' && hitObj) {
      hitObj._charging = true;
      if (!hitObj.activated) {
        hitObj.charge = Math.min(1, hitObj.charge + 1.15 * dt);
        if (hitObj.charge >= 1) {
          hitObj.activated = true;
          events.powerNodeRestored(hitObj);
          // Power linked emitters
          for (const eid of hitObj.activatesEmitters || []) {
            const em = level.emitters.find((e) => e.id === eid);
            if (em) em.powered = true;
          }
        }
      }
    } else if (hitType === 'target' && hitObj) {
      hitObj._hitThisFrame = true;
      const angDiff = Math.abs(normalizeAngle(ray.angle - hitObj.expectedDir));
      const angTol = hitObj.angleTol || (10 * Math.PI / 180);
      const maxW = hitObj.maxWidth || 14.5;

      const angScore = clamp(1 - angDiff / (angTol * 2.2), 0, 1);
      const widthScore = clamp(1 - Math.max(0, ray.width - maxW) / 14, 0, 1);
      const score = angScore * 0.5 + widthScore * 0.5;
      hitObj._bestAlignScore = Math.max(hitObj._bestAlignScore, score);
      bestObservedAlign = Math.max(bestObservedAlign, score);

      const widthOk = ray.width <= maxW;
      const angleOk = angDiff <= angTol;

      if (widthOk && angleOk) {
        hitObj._feedback = 'ALIGNED - LOCKING';
        if (!hitObj.locked) {
          hitObj.lockProgress = Math.min(1, hitObj.lockProgress + 1.3 * dt);
          if (hitObj.lockProgress >= 1) {
            hitObj.locked = true;
            events.targetLocked(hitObj);
          }
        }
      } else if (!widthOk) {
        hitObj._feedback = `NARROW BEAM (${ray.width.toFixed(0)}>${maxW.toFixed(0)}px)`;
      } else {
        const deg = Math.round((normalizeAngle(hitObj.expectedDir - ray.angle) * 180) / Math.PI);
        hitObj._feedback = `STEER ${deg > 0 ? '+' : ''}${deg}°`;
      }
    }
  }

  // Decay unlocked target lock progress gently if beam leaves
  for (const target of level.targets) {
    if (!target.locked && !target._hitThisFrame) {
      target.lockProgress = Math.max(0, target.lockProgress - 0.5 * dt);
    }
    if (target.locked) {
      bestObservedAlign = Math.max(bestObservedAlign, 1);
    }
  }

  state.beamSegments = segments;
  state.hudBeamWidth = activeBeamWidth;
  state.hudAlignProgress = bestObservedAlign;
}
