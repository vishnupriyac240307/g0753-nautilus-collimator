/**
 * Four distinct playable levels for G0753 - Nautilus Collimator.
 * Each level returns a fresh runtime state object with geometry, physics zones,
 * emitters, collimators, target apertures, doors, power nodes, and flora.
 */

export const LEVEL_METADATA = [
  {
    id: 1,
    code: 'SECTOR 01',
    name: 'The Abyssal Entry',
    difficulty: 'Medium',
    theme: 'entry',
    summary: 'Calm introductory trench with research machinery, interactive flight training, and a two-node collimator.',
    objectives: [
      'Master forward, reverse, and vertical submersible propulsion',
      'Use Q / E to balance hull ballast and fire your particle beam [Space]',
      'Energize the offline Relay Node to power the primary emitter',
      'Narrow & steer beams through the two-node collimator into Target Apertures',
      'Dock at the Eastern Research Station airlock'
    ]
  },
  {
    id: 2,
    code: 'SECTOR 02',
    name: 'The Pressure Corridor',
    difficulty: 'Hard',
    theme: 'corridor',
    summary: 'Narrow industrial passage featuring strong currents, moving crushing gradients, and thermal chamber expansion.',
    objectives: [
      'Counter strong underwater currents using thrusters and ballast trim',
      'Survive sweeping crushing depth gradients using Safe Zone alcoves',
      'Compensate for thermal vent expansion when calibrating collimators',
      'Align both corridor apertures to stabilize the exit chamber'
    ]
  },
  {
    id: 3,
    code: 'SECTOR 03',
    name: 'The Fractured Trench',
    difficulty: 'Very Hard',
    theme: 'trench',
    summary: 'Dark volcanic trench with branching passages, damaged power nodes, and a multi-stage collimator network.',
    objectives: [
      'Restore damaged underwater Power Nodes with your particle beam',
      'Navigate branching passages and strong directional currents',
      'Shelter in Safe Zones from rapid crushing pressure waves',
      'Synchronize all three Target Apertures in proper sequence'
    ]
  },
  {
    id: 4,
    code: 'SECTOR 04',
    name: 'The Nautilus Core',
    difficulty: 'Expert / Final',
    theme: 'core',
    summary: 'The deepest abyssal facility. Survive extreme temperature cycles and restore the central Nautilus Energy Core.',
    objectives: [
      'Restore the West and East Core Conduit Power Nodes & Collimators',
      'Survive extreme thermal expansion cycles and rapid pressure sweepers',
      'Unlock the Zenith Containment Gate and align the Crown Collimator',
      'Reignite the central Nautilus Network'
    ]
  }
];

function makeFlora(width, height, seed, palette) {
  const flora = [];
  let s = seed;
  const rand = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
  for (let i = 0; i < 28; i++) {
    flora.push({
      x: 80 + rand() * (width - 160),
      y: height - 65 - rand() * 30,
      h: 35 + rand() * 75,
      swayOffset: rand() * Math.PI * 2,
      color: palette[Math.floor(rand() * palette.length)],
      type: rand() > 0.45 ? 'anemone' : 'kelp'
    });
  }
  return flora;
}

export function createLevel(levelId) {
  switch (levelId) {
    case 1:
      return {
        ...LEVEL_METADATA[0],
        width: 1800,
        height: 860,
        baseDepth: 950,
        depthScale: 0.45,
        baseTempC: 4.5,
        tempCycle: { amplitude: 0, speed: 0, celsiusAmp: 0 },
        spawn: { x: 150, y: 450 },
        exitZone: { x: 1680, y: 610, radius: 64, label: 'RESEARCH STATION AIRLOCK' },
        walls: [
          { x: 0, y: 0, w: 1800, h: 58 },
          { x: 0, y: 802, w: 1800, h: 58 },
          { x: 0, y: 58, w: 42, h: 744 },
          { x: 1758, y: 58, w: 42, h: 744 },
          // Mid bulkhead with center airlock gap (310..560)
          { x: 920, y: 58, w: 36, h: 252 },
          { x: 920, y: 560, w: 36, h: 242 }
        ],
        doors: [
          { id: 'd1', x: 920, y: 310, w: 36, h: 250, requiredTargets: ['t1'], openProgress: 0, unlocked: false }
        ],
        powerNodes: [
          { id: 'p1', x: 390, y: 325, radius: 26, charge: 0, activated: false, activatesEmitters: ['em1'], label: 'RELAY A' }
        ],
        emitters: [
          { id: 'em1', x: 390, y: 450, angle: 0, rawWidth: 26, powered: false, color: 'cyan' },
          { id: 'em2', x: 1060, y: 240, angle: 0, rawWidth: 26, powered: true, color: 'amber' }
        ],
        collimators: [
          { id: 'c1', x: 640, y: 450, radius: 30, coupleRadius: 112, baseAngle: 0, leftChamber: 0, rightChamber: 0, label: 'NODE A1' },
          { id: 'c2', x: 1260, y: 240, radius: 30, coupleRadius: 112, baseAngle: 0, leftChamber: 1, rightChamber: 1, label: 'NODE B1' },
          { id: 'c3', x: 1460, y: 290, radius: 30, coupleRadius: 112, baseAngle: Math.PI / 2, leftChamber: 0, rightChamber: 0, label: 'NODE B2' }
        ],
        targets: [
          { id: 't1', x: 865, y: 450, radius: 28, expectedDir: 0, angleTol: 0.18, maxWidth: 14.5, lockProgress: 0, locked: false, label: 'GATE APERTURE' },
          { id: 't2', x: 1460, y: 560, radius: 28, expectedDir: Math.PI / 2, angleTol: 0.18, maxWidth: 14.5, lockProgress: 0, locked: false, label: 'STATION CORE' }
        ],
        currents: [],
        vents: [
          // Decorative mild warm vent far from nodes in Level 1
          { x: 250, y: 740, w: 70, h: 62, updraft: 45, celsiusBoost: 12, reach: 70, heatPower: 0, chamberBias: 0 }
        ],
        gradients: [],
        safeZones: [
          { x: 100, y: 360, w: 130, h: 170, label: 'LAUNCH BAY' }
        ],
        splitters: [],
        repairCells: [],
        checkpoints: [],
        flora: makeFlora(1800, 860, 101, ['#00e5ff', '#18ffd6', '#56cfe1'])
      };

    case 2:
      return {
        ...LEVEL_METADATA[1],
        width: 2200,
        height: 920,
        baseDepth: 2400,
        depthScale: 0.65,
        baseTempC: 11.0,
        tempCycle: { amplitude: 0.7, speed: 0.38, celsiusAmp: 14 },
        spawn: { x: 130, y: 245 },
        exitZone: { x: 2050, y: 635, radius: 64, label: 'CORRIDOR AIRLOCK' },
        walls: [
          { x: 0, y: 0, w: 2200, h: 56 },
          { x: 0, y: 864, w: 2200, h: 56 },
          { x: 0, y: 56, w: 42, h: 808 },
          { x: 2158, y: 56, w: 42, h: 808 },
          // Horizontal corridor divider (gap 980..1160 for hatch d1)
          { x: 42, y: 385, w: 938, h: 42 },
          { x: 1160, y: 385, w: 998, h: 42 },
          // Upper-right bulkhead protecting exit route
          { x: 1260, y: 56, w: 38, h: 329 }
        ],
        doors: [
          { id: 'd1', x: 980, y: 385, w: 180, h: 42, requiredTargets: ['t1'], openProgress: 0, unlocked: false, horizontal: true }
        ],
        powerNodes: [],
        emitters: [
          { id: 'em1', x: 740, y: 175, angle: 0, rawWidth: 26, powered: true, color: 'cyan' },
          { id: 'em2', x: 1450, y: 555, angle: 0, rawWidth: 26, powered: true, color: 'amber' }
        ],
        collimators: [
          // Near thermal vent v1 which heats R slightly; baseAngle +10 deg so L=2,R=3 hits straight right cleanly
          { id: 'c1', x: 920, y: 175, radius: 30, coupleRadius: 112, baseAngle: (10 * Math.PI) / 180, leftChamber: 1, rightChamber: 1, label: 'UPPER NODE' },
          { id: 'c2', x: 1650, y: 555, radius: 30, coupleRadius: 112, baseAngle: 0, leftChamber: 0, rightChamber: 0, label: 'RELAY C2' },
          { id: 'c3', x: 1840, y: 602, radius: 30, coupleRadius: 112, baseAngle: Math.PI / 2, leftChamber: 1, rightChamber: 1, label: 'RELAY C3' }
        ],
        targets: [
          { id: 't1', x: 1185, y: 175, radius: 28, expectedDir: 0, angleTol: 0.19, maxWidth: 14.5, lockProgress: 0, locked: false, label: 'HATCH LOCK' },
          { id: 't2', x: 1840, y: 800, radius: 28, expectedDir: Math.PI / 2, angleTol: 0.19, maxWidth: 14.5, lockProgress: 0, locked: false, label: 'EXIT STABILIZER' }
        ],
        currents: [
          { x: 260, y: 130, w: 320, h: 190, fx: -145, fy: 0, label: 'HEAD CURRENT' },
          { x: 1320, y: 500, w: 280, h: 250, fx: 95, fy: 110, label: 'CROSS CURRENT' }
        ],
        vents: [
          { x: 890, y: 270, w: 68, h: 115, updraft: 80, celsiusBoost: 36, reach: 170, heatPower: 0.65, chamberBias: 0.55 }
        ],
        gradients: [
          { x: 580, y: 76, w: 120, h: 295, speed: 0, cyclePeriod: 5.8, phase: 0, damageRate: 24, label: 'PRESSURE PULSE' },
          { x: 1200, y: 445, w: 92, h: 395, axis: 'x', min: 1180, max: 1550, speed: 1.25, phase: 0.6, damageRate: 26, label: 'MOVING GRADIENT' }
        ],
        safeZones: [
          { x: 430, y: 100, w: 130, h: 130, label: 'SAFE ALCOVE' },
          { x: 1060, y: 695, w: 130, h: 140, label: 'PRESSURE SHELTER' }
        ],
        splitters: [],
        repairCells: [
          { id: 'r1', x: 1125, y: 540, radius: 16, collected: false, heal: 28, energy: 35 }
        ],
        checkpoints: [
          { id: 'cp1', x: 1085, y: 540, radius: 34, activated: false, label: 'LOWER CORRIDOR BAY' }
        ],
        flora: makeFlora(2200, 920, 202, ['#00e5ff', '#ff5722', '#18ffd6'])
      };

    case 3:
      return {
        ...LEVEL_METADATA[2],
        width: 2400,
        height: 1160,
        baseDepth: 4800,
        depthScale: 0.75,
        baseTempC: 18.0,
        tempCycle: { amplitude: 0.85, speed: 0.46, celsiusAmp: 22 },
        spawn: { x: 140, y: 220 },
        exitZone: { x: 240, y: 920, radius: 66, label: 'TRENCH RELAY STATION' },
        walls: [
          { x: 0, y: 0, w: 2400, h: 56 },
          { x: 0, y: 1104, w: 2400, h: 56 },
          { x: 0, y: 56, w: 42, h: 1048 },
          { x: 2358, y: 56, w: 42, h: 1048 },
          // Upper deck floor separating upper trench from lower East/West branches (gap 1320..1580)
          { x: 42, y: 455, w: 1278, h: 42 },
          { x: 1580, y: 455, w: 778, h: 42 },
          // Upper gate wall at x=1220 (door d1 spans y:150..370)
          { x: 1220, y: 56, w: 36, h: 94 },
          { x: 1220, y: 370, w: 36, h: 85 },
          // Lower West barrier at x=920 (door d2 spans y:710..950)
          { x: 920, y: 497, w: 36, h: 213 },
          { x: 920, y: 950, w: 36, h: 154 }
        ],
        doors: [
          { id: 'd1', x: 1220, y: 150, w: 36, h: 220, requiredTargets: ['t1'], openProgress: 0, unlocked: false },
          { id: 'd2', x: 920, y: 710, w: 36, h: 240, requiredTargets: ['t2'], openProgress: 0, unlocked: false }
        ],
        powerNodes: [
          { id: 'p1', x: 550, y: 175, radius: 26, charge: 0, activated: false, activatesEmitters: ['em1'], label: 'POWER NODE 1' },
          { id: 'p2', x: 2120, y: 630, radius: 26, charge: 0, activated: false, activatesEmitters: ['em2'], label: 'POWER NODE 2' }
        ],
        emitters: [
          { id: 'em1', x: 550, y: 360, angle: 0, rawWidth: 26, powered: false, color: 'cyan' },
          { id: 'em2', x: 1820, y: 890, angle: Math.PI, rawWidth: 26, powered: false, color: 'amber' },
          { id: 'em3', x: 820, y: 930, angle: Math.PI, rawWidth: 26, powered: true, color: 'cyan' }
        ],
        collimators: [
          { id: 'c1', x: 760, y: 360, radius: 30, coupleRadius: 112, baseAngle: 0, leftChamber: 1, rightChamber: 1, label: 'TRENCH C1' },
          { id: 'c2', x: 960, y: 310, radius: 30, coupleRadius: 112, baseAngle: 0, leftChamber: 0, rightChamber: 0, label: 'TRENCH C2' },
          { id: 'c3', x: 1560, y: 890, radius: 30, coupleRadius: 112, baseAngle: Math.PI + (10 * Math.PI) / 180, leftChamber: 1, rightChamber: 1, label: 'TRENCH C3' },
          { id: 'c4', x: 1300, y: 890, radius: 30, coupleRadius: 112, baseAngle: Math.PI, leftChamber: 1, rightChamber: 1, label: 'TRENCH C4' },
          { id: 'c5', x: 600, y: 930, radius: 30, coupleRadius: 112, baseAngle: -Math.PI / 2, leftChamber: 0, rightChamber: 0, label: 'TRENCH C5' }
        ],
        targets: [
          { id: 't1', x: 1150, y: 310, radius: 28, expectedDir: 0, angleTol: 0.19, maxWidth: 14.5, lockProgress: 0, locked: false, label: 'TRENCH GATE' },
          { id: 't2', x: 1020, y: 890, radius: 28, expectedDir: Math.PI, angleTol: 0.19, maxWidth: 14.5, lockProgress: 0, locked: false, label: 'WEST LOCK' },
          { id: 't3', x: 600, y: 630, radius: 28, expectedDir: -Math.PI / 2, angleTol: 0.19, maxWidth: 14.5, lockProgress: 0, locked: false, label: 'RELAY CROWN' },
          { id: 't4', x: 380, y: 780, radius: 28, expectedDir: Math.PI, angleTol: 0.19, maxWidth: 14.5, lockProgress: 0, locked: false, label: 'AUX CONDUIT' }
        ],
        splitters: [
          { id: 'sp1', x: 600, y: 780, radius: 25, angles: [-Math.PI / 2, Math.PI], label: 'PRISM SPLITTER' }
        ],
        currents: [
          { x: 260, y: 120, w: 220, h: 280, fx: 0, fy: 135, label: 'DOWNDRAFT' },
          { x: 1740, y: 540, w: 320, h: 250, fx: -155, fy: -50, label: 'SHEAR CURRENT' },
          { x: 350, y: 600, w: 200, h: 300, fx: 130, fy: 0, label: 'CROSS FLOW' }
        ],
        vents: [
          { x: 1390, y: 540, w: 80, h: 170, updraft: 105, celsiusBoost: 42, reach: 140, heatPower: 0.4, chamberBias: 0 },
          { x: 1525, y: 970, w: 72, h: 134, updraft: 90, celsiusBoost: 44, reach: 195, heatPower: 0.95, chamberBias: 0.6 }
        ],
        gradients: [
          { x: 380, y: 90, w: 96, h: 340, speed: 0, cyclePeriod: 5.0, phase: 0.4, damageRate: 26, label: 'PRESSURE RIFT' },
          { x: 1220, y: 680, w: 96, h: 380, axis: 'x', min: 1180, max: 1740, speed: 1.55, phase: 0, damageRate: 28, label: 'ABYSSAL WAVE' },
          { x: 460, y: 540, w: 94, h: 360, axis: 'x', min: 440, max: 830, speed: 1.45, phase: 1.8, damageRate: 28, label: 'CORE SHEAR' }
        ],
        safeZones: [
          { x: 230, y: 120, w: 120, h: 120, label: 'SAFE ALCOVE 1' },
          { x: 1580, y: 520, w: 130, h: 125, label: 'SAFE ALCOVE 2' },
          { x: 740, y: 690, w: 130, h: 125, label: 'SAFE ALCOVE 3' }
        ],
        repairCells: [
          { id: 'r1', x: 1645, y: 580, radius: 16, collected: false, heal: 30, energy: 40 },
          { id: 'r2', x: 805, y: 752, radius: 16, collected: false, heal: 30, energy: 40 }
        ],
        checkpoints: [
          { id: 'cp1', x: 1450, y: 260, radius: 34, activated: false, label: 'EAST DESCENT SHAFT' },
          { id: 'cp2', x: 805, y: 830, radius: 34, activated: false, label: 'WEST CORE APPROACH' }
        ],
        flora: makeFlora(2400, 1160, 303, ['#ff5722', '#9d4edd', '#ffb300'])
      };

    case 4:
    default:
      return {
        ...LEVEL_METADATA[3],
        width: 2600,
        height: 1280,
        baseDepth: 8400,
        depthScale: 0.85,
        baseTempC: 24.0,
        tempCycle: { amplitude: 0.72, speed: 0.55, celsiusAmp: 28 },
        spawn: { x: 1300, y: 1090 },
        exitZone: null, // Level 4 completes immediately upon locking all 3 core apertures -> cinematic!
        coreCenter: { x: 1300, y: 640, radius: 92 },
        walls: [
          { x: 0, y: 0, w: 2600, h: 56 },
          { x: 0, y: 1224, w: 2600, h: 56 },
          { x: 0, y: 56, w: 42, h: 1168 },
          { x: 2558, y: 56, w: 42, h: 1168 },
          // Zenith chamber floor separating top crown from main core (door d_zenith in center)
          { x: 42, y: 330, w: 1118, h: 38 },
          { x: 1440, y: 330, w: 1118, h: 38 },
          // Central Nautilus Core physical reactor housing
          { x: 1235, y: 575, w: 130, h: 130 }
        ],
        doors: [
          { id: 'd_zenith', x: 1160, y: 330, w: 280, h: 38, requiredTargets: ['t1', 't2'], openProgress: 0, unlocked: false, horizontal: true }
        ],
        powerNodes: [
          { id: 'p1', x: 260, y: 960, radius: 26, charge: 0, activated: false, activatesEmitters: ['em1'], label: 'WEST CONDUIT' },
          { id: 'p2', x: 2340, y: 960, radius: 26, charge: 0, activated: false, activatesEmitters: ['em2'], label: 'EAST CONDUIT' }
        ],
        emitters: [
          { id: 'em1', x: 260, y: 640, angle: 0, rawWidth: 26, powered: false, color: 'cyan' },
          { id: 'em2', x: 2340, y: 640, angle: Math.PI, rawWidth: 26, powered: false, color: 'amber' },
          { id: 'em3', x: 900, y: 180, angle: 0, rawWidth: 26, powered: true, color: 'cyan' }
        ],
        collimators: [
          // West chain
          { id: 'c1', x: 540, y: 640, radius: 30, coupleRadius: 112, baseAngle: (8 * Math.PI) / 180, leftChamber: 1, rightChamber: 1, label: 'WEST C1' },
          { id: 'c2', x: 840, y: 640, radius: 30, coupleRadius: 112, baseAngle: 0, leftChamber: 1, rightChamber: 1, label: 'WEST C2' },
          // East chain
          { id: 'c3', x: 2040, y: 640, radius: 30, coupleRadius: 112, baseAngle: Math.PI, leftChamber: 1, rightChamber: 1, label: 'EAST C1' },
          { id: 'c4', x: 1740, y: 715, radius: 30, coupleRadius: 112, baseAngle: Math.PI, leftChamber: 1, rightChamber: 1, label: 'EAST C2' },
          // Zenith crown collimator
          { id: 'c5', x: 1300, y: 180, radius: 30, coupleRadius: 115, baseAngle: Math.PI / 2, leftChamber: 0, rightChamber: 0, label: 'CORE CROWN' }
        ],
        targets: [
          { id: 't1', x: 1140, y: 640, radius: 28, expectedDir: 0, angleTol: 0.2, maxWidth: 14.5, lockProgress: 0, locked: false, label: 'WEST CORE RING' },
          { id: 't2', x: 1460, y: 640, radius: 28, expectedDir: Math.PI + (14 * Math.PI) / 180, angleTol: 0.2, maxWidth: 14.5, lockProgress: 0, locked: false, label: 'EAST CORE RING' },
          { id: 't3', x: 1300, y: 485, radius: 28, expectedDir: Math.PI / 2, angleTol: 0.2, maxWidth: 14.5, lockProgress: 0, locked: false, label: 'ZENITH APERTURE' }
        ],
        currents: [
          { x: 350, y: 500, w: 280, h: 360, fx: -155, fy: 110, label: 'WEST VORTEX' },
          { x: 1960, y: 500, w: 280, h: 360, fx: 155, fy: -110, label: 'EAST VORTEX' },
          { x: 1080, y: 800, w: 440, h: 200, fx: 0, fy: 130, label: 'CORE DOWNWELL' }
        ],
        vents: [
          { x: 505, y: 705, w: 72, h: 165, updraft: 105, celsiusBoost: 45, reach: 215, heatPower: 0.7, chamberBias: 0.55 },
          { x: 1265, y: 235, w: 70, h: 95, updraft: 75, celsiusBoost: 42, reach: 155, heatPower: 0.5, chamberBias: 0 }
        ],
        gradients: [
          { x: 640, y: 780, w: 98, h: 380, axis: 'x', min: 520, max: 1040, speed: 1.75, phase: 0, damageRate: 30, label: 'WEST CRUSH WAVE' },
          { x: 1640, y: 780, w: 98, h: 380, axis: 'x', min: 1540, max: 2060, speed: 1.75, phase: 2.1, damageRate: 30, label: 'EAST CRUSH WAVE' },
          { x: 690, y: 460, w: 115, h: 300, speed: 0, cyclePeriod: 4.8, phase: 0.5, damageRate: 28, label: 'WEST PULSE' },
          { x: 1060, y: 85, w: 96, h: 225, axis: 'x', min: 980, max: 1560, speed: 1.85, phase: 1.1, damageRate: 30, label: 'ZENITH SHEAR' }
        ],
        safeZones: [
          { x: 890, y: 1010, w: 140, h: 125, label: 'WEST SHELTER' },
          { x: 1570, y: 1010, w: 140, h: 125, label: 'EAST SHELTER' },
          { x: 1005, y: 185, w: 125, h: 115, label: 'ZENITH ALCOVE' }
        ],
        splitters: [],
        repairCells: [
          { id: 'r1', x: 960, y: 1072, radius: 16, collected: false, heal: 32, energy: 40 },
          { id: 'r2', x: 1640, y: 1072, radius: 16, collected: false, heal: 32, energy: 40 },
          { id: 'r3', x: 1068, y: 242, radius: 16, collected: false, heal: 35, energy: 45 }
        ],
        checkpoints: [
          { id: 'cp1', x: 1300, y: 425, radius: 34, activated: false, label: 'ZENITH GATE STAGING' }
        ],
        flora: makeFlora(2600, 1280, 404, ['#00e5ff', '#18ffd6', '#9d4edd', '#ffb300'])
      };
  }
}

/**
 * Returns the primary next navigation objective for directional pings and radar.
 */
export function getActiveObjective(level) {
  const findPower = (id) => level.powerNodes.find((p) => p.id === id);
  const findTarget = (id) => level.targets.find((t) => t.id === id);

  if (level.id === 1) {
    if (!findPower('p1')?.activated) return { ...findPower('p1'), kind: 'power' };
    if (!findTarget('t1')?.locked) return { ...findTarget('t1'), kind: 'target' };
    if (!findTarget('t2')?.locked) return { ...findTarget('t2'), kind: 'target' };
    return level.exitZone ? { ...level.exitZone, kind: 'exit' } : null;
  }

  if (level.id === 2) {
    if (!findTarget('t1')?.locked) return { ...findTarget('t1'), kind: 'target' };
    if (!findTarget('t2')?.locked) return { ...findTarget('t2'), kind: 'target' };
    return level.exitZone ? { ...level.exitZone, kind: 'exit' } : null;
  }

  if (level.id === 3) {
    if (!findPower('p1')?.activated) return { ...findPower('p1'), kind: 'power' };
    if (!findTarget('t1')?.locked) return { ...findTarget('t1'), kind: 'target' };
    if (!findPower('p2')?.activated) return { ...findPower('p2'), kind: 'power' };
    if (!findTarget('t2')?.locked) return { ...findTarget('t2'), kind: 'target' };
    if (!findTarget('t3')?.locked || !findTarget('t4')?.locked) return { ...findTarget('t3'), kind: 'target' };
    return level.exitZone ? { ...level.exitZone, kind: 'exit' } : null;
  }

  if (!findPower('p1')?.activated) return { ...findPower('p1'), kind: 'power' };
  if (!findTarget('t1')?.locked) return { ...findTarget('t1'), kind: 'target' };
  if (!findPower('p2')?.activated) return { ...findPower('p2'), kind: 'power' };
  if (!findTarget('t2')?.locked) return { ...findTarget('t2'), kind: 'target' };
  if (!findTarget('t3')?.locked) return { ...findTarget('t3'), kind: 'target' };
  return level.coreCenter ? { ...level.coreCenter, label: 'NAUTILUS CORE', kind: 'exit' } : null;
}

/**
 * Returns a progressive, state-aware hint for the player's current bottleneck.
 */
export function getLevelHint(level) {
  const isActivated = (id) => level.powerNodes.find((p) => p.id === id)?.activated;
  const isLocked = (id) => level.targets.find((t) => t.id === id)?.locked;

  switch (level.id) {
    case 1:
      if (!isActivated('p1')) {
        return {
          title: 'Step 1: Power Up the Primary Emitter',
          clue: 'Aim your Mouse cursor upward at RELAY A above the Launch Bay and hold Space until its ring charges to 100%.',
          mechanicsTip: 'Your vehicle turret tracks your mouse cursor. Holding Space fires a particle beam that energizes offline relays.',
          exactSolution: 'Exact Action: Aim at RELAY A and hold Space (~1s) to turn Emitter 1 online.',
          targetNodeIds: ['p1']
        };
      }
      if (!isLocked('t1')) {
        return {
          title: 'Step 2: Narrow the Beam at NODE A1',
          clue: 'Hover inside NODE A1’s dashed ring and press Q and E equally to compress both chambers until Ray Width drops to 14 px or less.',
          mechanicsTip: 'Equal Q & E compression narrows beam width without tilting the beam angle.',
          exactSolution: 'Exact Chambers: NODE A1 → Q:3, E:3 (or Q:2, E:2) to lock GATE APERTURE.',
          targetNodeIds: ['c1', 't1']
        };
      }
      if (!isLocked('t2')) {
        return {
          title: 'Step 3: Two-Node Deflection Chain',
          clue: 'Pass through the opened bulkhead, dock at NODE B1 to angle the beam slightly downward (+14°) into NODE B2, then compress NODE B2 straight down into STATION CORE.',
          mechanicsTip: 'Setting Q one step higher than E steers the outgoing ray +14° downward.',
          exactSolution: 'Exact Chambers: NODE B1 → Q:3, E:2  |  NODE B2 → Q:3, E:3.',
          targetNodeIds: ['c2', 'c3', 't2']
        };
      }
      return {
        title: 'Final Step: Dock at Research Station',
        clue: 'All apertures are synchronized! Pilot your submersible to the glowing RESEARCH STATION AIRLOCK at the bottom-right.',
        mechanicsTip: 'Use S and D thrusters to descend smoothly into the glowing airlock ring.',
        exactSolution: 'Destination: Bottom-right Airlock (x:1680, y:610).',
        targetNodeIds: []
      };

    case 2:
      if (!isLocked('t1')) {
        return {
          title: 'Upper Corridor: Counter Vent Heat & Pulse',
          clue: 'Shelter in SAFE ALCOVE until the pulsing Crush Zone goes dormant, push past the headwind current to UPPER NODE, and increase E compression to counter the hot vent below.',
          mechanicsTip: 'Thermal vents expand nearby chambers. Press C (Cryo-Coolant) or over-compress E to compensate.',
          exactSolution: 'Exact Chambers: UPPER NODE → Q:2, E:3 to lock HATCH LOCK.',
          targetNodeIds: ['c1', 't1']
        };
      }
      if (!isLocked('t2')) {
        return {
          title: 'Lower Corridor: Chain Through Sweeper',
          clue: 'Drop through the opened hatch and wait in PRESSURE SHELTER while the sweeping Crush Zone passes. Link RELAY C2 (+14° down-right) into RELAY C3, then compress RELAY C3 down.',
          mechanicsTip: 'Watch the Tactical Sonar minimap to time the moving gradient sweep between chambers.',
          exactSolution: 'Exact Chambers: RELAY C2 → Q:3, E:2  |  RELAY C3 → Q:3, E:3.',
          targetNodeIds: ['c2', 'c3', 't2']
        };
      }
      return {
        title: 'Exit Unlocked: Reach Corridor Airlock',
        clue: 'Both corridor apertures are locked! Navigate past RELAY C3 to the CORRIDOR AIRLOCK on the far right.',
        mechanicsTip: 'Ride the lower cross-current smoothly toward the eastern exit.',
        exactSolution: 'Destination: Far-right lower Airlock (x:2050, y:635).',
        targetNodeIds: []
      };

    case 3:
      if (!isActivated('p1')) {
        return {
          title: 'Upper West: Restore Power Node 1',
          clue: 'Use SAFE ALCOVE 1 to avoid the pulsing Pressure Rift while resisting the downdraft, then aim at POWER NODE 1 and hold Space.',
          mechanicsTip: 'Stay inside SAFE ALCOVE 1 to regenerate hull & energy until the Pressure Rift shifts dormant.',
          exactSolution: 'Exact Action: Fire particle beam [Space] at POWER NODE 1 (upper-west).',
          targetNodeIds: ['p1']
        };
      }
      if (!isLocked('t1')) {
        return {
          title: 'Upper Trench: Redirect Beam Upward',
          clue: 'Dock at TRENCH C1 and tilt the beam upward (-14°) into TRENCH C2, then compress TRENCH C2 horizontally into TRENCH GATE.',
          mechanicsTip: 'Setting E one step higher than Q deflects the beam -14° upward.',
          exactSolution: 'Exact Chambers: TRENCH C1 → Q:2, E:3  |  TRENCH C2 → Q:3, E:3.',
          targetNodeIds: ['c1', 'c2', 't1']
        };
      }
      if (!isActivated('p2')) {
        return {
          title: 'East Branch: Restore Power Node 2',
          clue: 'Descend through the opened TRENCH GATE using SAFE ALCOVE 2, push through the shear current to the east wall, and charge POWER NODE 2 with Space.',
          mechanicsTip: 'Grab the Repair Cell inside SAFE ALCOVE 2 and activate the East Descent Checkpoint.',
          exactSolution: 'Exact Action: Fire particle beam [Space] at POWER NODE 2 (far east).',
          targetNodeIds: ['p2']
        };
      }
      if (!isLocked('t2')) {
        return {
          title: 'Lower Trench: Volcanic Thermal Compensation',
          clue: 'Time the Abyssal Wave and link to TRENCH C3 (the vent below heats chamber E). Over-compress E to steer straight into TRENCH C4, then compress TRENCH C4 into WEST LOCK.',
          mechanicsTip: 'Use Cryo-Coolant [C] near TRENCH C3 or set E higher than Q to stabilize the hot vent bias.',
          exactSolution: 'Exact Chambers: TRENCH C3 → Q:2, E:3  |  TRENCH C4 → Q:3, E:3.',
          targetNodeIds: ['c3', 'c4', 't2']
        };
      }
      if (!isLocked('t3') || !isLocked('t4')) {
        return {
          title: 'West Core: Dual-Output Prism Split',
          clue: 'Fly through WEST LOCK into SAFE ALCOVE 3 to dodge the Core Shear wave, then fully compress TRENCH C5 to shoot upward through PRISM SPLITTER into both RELAY CROWN and AUX CONDUIT.',
          mechanicsTip: 'PRISM SPLITTER duplicates one narrow vertical beam into two perpendicular rays automatically.',
          exactSolution: 'Exact Chambers: TRENCH C5 → Q:3, E:3 (or vent Cryo-Coolant [C] if overheated).',
          targetNodeIds: ['c5', 'sp1', 't3', 't4']
        };
      }
      return {
        title: 'Final Step: Reach Trench Relay Station',
        clue: 'All four trench apertures are synchronized! Pilot west to the TRENCH RELAY STATION.',
        mechanicsTip: 'Watch the Core Shear sweeper on Tactical Sonar as you cross to the bottom-left exit.',
        exactSolution: 'Destination: Bottom-left Relay Station (x:240, y:920).',
        targetNodeIds: []
      };

    case 4:
    default:
      if (!isActivated('p1') || !isLocked('t1')) {
        return {
          title: 'Stage 1A: Restore West Core Conduit',
          clue: 'From WEST SHELTER, cross between sweeps of the West Crush Wave, charge WEST CONDUIT (bottom-left) with Space, then calibrate WEST C1 (heated from below) into WEST C2 and WEST CORE RING.',
          mechanicsTip: 'Vent Cryo-Coolant [C] near WEST C1 or set Q:2, E:3 to counter the volcanic vent bias.',
          exactSolution: 'Exact Chambers: Charge p1 → WEST C1: Q:2, E:3  |  WEST C2: Q:3, E:3.',
          targetNodeIds: ['p1', 'c1', 'c2', 't1']
        };
      }
      if (!isActivated('p2') || !isLocked('t2')) {
        return {
          title: 'Stage 1B: Restore East Core Conduit',
          clue: 'From EAST SHELTER, cross the East Crush Wave, charge EAST CONDUIT (bottom-right) with Space, deflect EAST C1 down-left (-14°) into EAST C2, then angle EAST C2 up-left (+14°) into EAST CORE RING.',
          mechanicsTip: 'EAST C1 steers down-left (Q < E) while EAST C2 steers up-left (Q > E) into the Core Ring.',
          exactSolution: 'Exact Chambers: Charge p2 → EAST C1: Q:2, E:3  |  EAST C2: Q:3, E:2.',
          targetNodeIds: ['p2', 'c3', 'c4', 't2']
        };
      }
      if (!isLocked('t3')) {
        return {
          title: 'Stage 2: Align Zenith Crown Aperture',
          clue: 'Ascend through the opened center Zenith Gate into ZENITH ALCOVE. Wait for the Zenith Shear wave to pass, then fully compress CORE CROWN to withstand extreme thermal cycles and lock ZENITH APERTURE.',
          mechanicsTip: 'Use Cryo-Coolant [C] at CORE CROWN to keep Ray Width locked <= 14.5 px even during peak Hot Expansion.',
          exactSolution: 'Exact Chambers: CORE CROWN → Q:3, E:3.',
          targetNodeIds: ['c5', 't3']
        };
      }
      return {
        title: 'Nautilus Core Synchronized',
        clue: 'All three Core Apertures are locked! Witness the awakening of the Nautilus network.',
        mechanicsTip: 'Enjoy the restoration of the Nautilus Research Network!',
        exactSolution: 'Core Restoration Sequence Active.',
        targetNodeIds: []
      };
  }
}

/**
 * Returns structured Field Notes & puzzle milestones for the current sector.
 */
export function getLevelClueLog(level) {
  const isAct = (id) => Boolean(level.powerNodes.find((p) => p.id === id)?.activated);
  const isLock = (id) => Boolean(level.targets.find((t) => t.id === id)?.locked);

  const logs = {
    1: [
      { done: isAct('p1'), label: 'Energize RELAY A using particle beam [Space] + Mouse aim' },
      { done: isLock('t1'), label: 'Narrow NODE A1 chambers evenly (Q/E) to lock GATE APERTURE' },
      { done: isLock('t2'), label: 'Steer NODE B1 (+14°) → NODE B2 straight down into STATION CORE' },
      { done: false, label: 'Dock inside RESEARCH STATION AIRLOCK (bottom-right)' }
    ],
    2: [
      { done: isLock('t1'), label: 'Counter thermal vent on UPPER NODE (Q:2, E:3) to unlock floor hatch' },
      { done: isLock('t2'), label: 'Chain RELAY C2 (+14°) → RELAY C3 downward into EXIT STABILIZER' },
      { done: false, label: 'Navigate past moving gradient to CORRIDOR AIRLOCK' }
    ],
    3: [
      { done: isAct('p1'), label: 'Restore POWER NODE 1 in upper-west chamber' },
      { done: isLock('t1'), label: 'Deflect TRENCH C1 upward (-14°) → TRENCH C2 to open TRENCH GATE' },
      { done: isAct('p2'), label: 'Cross east branch and restore POWER NODE 2' },
      { done: isLock('t2'), label: 'Compensate volcanic vent at TRENCH C3 → TRENCH C4 → WEST LOCK' },
      { done: isLock('t3') && isLock('t4'), label: 'Compress TRENCH C5 through PRISM SPLITTER into dual apertures' },
      { done: false, label: 'Dock at TRENCH RELAY STATION (bottom-left)' }
    ],
    4: [
      { done: isAct('p1') && isLock('t1'), label: 'Restore WEST CONDUIT and lock WEST CORE RING' },
      { done: isAct('p2') && isLock('t2'), label: 'Restore EAST CONDUIT and angle EAST C1→C2 into EAST CORE RING' },
      { done: isLock('t3'), label: 'Ascend Zenith Gate and lock CORE CROWN into ZENITH APERTURE' }
    ]
  };
  return logs[level.id] || [];
}
