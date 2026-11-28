// The three stages of the escape: Farmyard, Barn, Kitchen.
// Each stage is data: walls, hay bales, ovens, knife traps, corn spots,
// the chasers' patrol routes and the exit gate. buildStage turns the data
// into a live stage (mutable corn, moving knives, gate state) for a seed.

import { PALETTE } from './art.js';

// Border walls frame the playfield under the HUD bar.
function borderWalls() {
  return [
    { x: 0, y: 64, w: 1280, h: 16 },
    { x: 0, y: 784, w: 1280, h: 16 },
    { x: 0, y: 64, w: 16, h: 736 },
    { x: 1264, y: 64, w: 16, h: 736 },
  ];
}

const STAGE_DEFS = [
  {
    name: 'STAGE 1 — THE FARMYARD',
    sub: 'Slip past the farmer. Grab all 5 corn, then reach the gate.',
    floor: '#e8a94f', floorAlt: '#dd9c44',
    playerSpawn: { x: 90, y: 700 },
    gate: { x: 1120, y: 80, w: 96, h: 44 },
    walls: [
      // The barn block, bottom-left.
      { x: 60, y: 120, w: 220, h: 130 },
      // Fence segments mid-yard.
      { x: 420, y: 300, w: 200, h: 18 },
      { x: 760, y: 520, w: 18, h: 160 },
    ],
    bales: [
      { x: 480, y: 140, w: 90, h: 60 },
      { x: 820, y: 180, w: 90, h: 60 },
      { x: 220, y: 420, w: 90, h: 60 },
      { x: 980, y: 420, w: 90, h: 60 },
      { x: 560, y: 600, w: 90, h: 60 },
    ],
    ovens: [
      // The brick oven by the barn: glowing, and it burns.
      { x: 300, y: 130, w: 90, h: 70 },
    ],
    knives: [],
    cornSpots: [
      { x: 380, y: 200 }, { x: 700, y: 130 }, { x: 1080, y: 260 },
      { x: 420, y: 640 }, { x: 1000, y: 680 },
    ],
    farmer: {
      spawn: { x: 640, y: 400 },
      waypoints: [
        { x: 640, y: 400 }, { x: 1080, y: 200 }, { x: 1080, y: 640 },
        { x: 320, y: 640 }, { x: 320, y: 240 },
      ],
      patrolSpeed: 110, chaseSpeed: 208, vision: 280, visionAngle: 0.7,
    },
    cook: null,
  },
  {
    name: 'STAGE 2 — THE BARN',
    sub: 'Hay-bale maze, a hot stove and a sliding carving knife. The farmer is faster now.',
    floor: '#a4713b', floorAlt: '#96652f',
    playerSpawn: { x: 90, y: 700 },
    gate: { x: 1120, y: 80, w: 96, h: 44 },
    walls: [
      { x: 340, y: 120, w: 18, h: 220 },
      { x: 620, y: 420, w: 18, h: 220 },
      { x: 900, y: 120, w: 18, h: 220 },
    ],
    bales: [
      { x: 140, y: 180, w: 90, h: 60 },
      { x: 420, y: 180, w: 90, h: 60 },
      { x: 700, y: 300, w: 90, h: 60 },
      { x: 980, y: 300, w: 90, h: 60 },
      { x: 180, y: 480, w: 90, h: 60 },
      { x: 460, y: 560, w: 90, h: 60 },
      { x: 1000, y: 560, w: 90, h: 60 },
    ],
    ovens: [
      // The wood stove in the middle of the barn.
      { x: 590, y: 180, w: 90, h: 70 },
    ],
    knives: [
      // A carving knife slides along the butcher's counter.
      { ax: 380, ay: 480, bx: 880, by: 480, speed: 150 },
    ],
    cornSpots: [
      { x: 240, y: 320 }, { x: 760, y: 160 }, { x: 1100, y: 300 },
      { x: 300, y: 680 }, { x: 1080, y: 680 },
    ],
    farmer: {
      spawn: { x: 640, y: 380 },
      waypoints: [
        { x: 640, y: 380 }, { x: 1100, y: 200 }, { x: 1100, y: 660 },
        { x: 200, y: 660 }, { x: 200, y: 200 },
      ],
      patrolSpeed: 125, chaseSpeed: 222, vision: 300, visionAngle: 0.75,
    },
    cook: null,
  },
  {
    name: 'STAGE 3 — THE KITCHEN',
    sub: 'The oven roars, knives sweep the counters, and the cook is on the hunt.',
    floor: '#c98f5f', floorAlt: '#b57a4e',
    playerSpawn: { x: 90, y: 700 },
    gate: { x: 1120, y: 80, w: 96, h: 44 },
    walls: [
      // Counters.
      { x: 300, y: 140, w: 260, h: 40 },
      { x: 720, y: 140, w: 260, h: 40 },
      { x: 300, y: 600, w: 260, h: 40 },
      { x: 720, y: 600, w: 260, h: 40 },
    ],
    bales: [
      // Crates stand in for bales in the kitchen: same job, block sight.
      { x: 140, y: 300, w: 80, h: 60 },
      { x: 1060, y: 300, w: 80, h: 60 },
    ],
    ovens: [
      // The big roasting oven, dead centre of the far wall.
      { x: 560, y: 84, w: 160, h: 90 },
    ],
    knives: [
      { ax: 320, ay: 420, bx: 960, by: 420, speed: 170 },
      { ax: 960, ay: 300, bx: 960, by: 560, speed: 150 },
    ],
    cornSpots: [
      { x: 200, y: 180 }, { x: 640, y: 320 }, { x: 1100, y: 180 },
      { x: 200, y: 680 }, { x: 1100, y: 680 },
    ],
    farmer: {
      spawn: { x: 640, y: 480 },
      waypoints: [
        { x: 640, y: 480 }, { x: 1080, y: 240 }, { x: 1080, y: 680 },
        { x: 200, y: 680 }, { x: 200, y: 240 },
      ],
      patrolSpeed: 135, chaseSpeed: 230, vision: 310, visionAngle: 0.8,
    },
    cook: {
      spawn: { x: 640, y: 260 },
      waypoints: [
        { x: 640, y: 260 }, { x: 300, y: 480 }, { x: 980, y: 480 },
      ],
      patrolSpeed: 120, chaseSpeed: 240, vision: 250, visionAngle: 0.9,
    },
  },
];

export const STAGE_COUNT = STAGE_DEFS.length;

// Build a live stage: corn jittered by the seed, knives at their start,
// gate locked until every cob is grabbed.
export function buildStage(index, rng) {
  const def = STAGE_DEFS[index];
  const jitter = (v) => v + (rng() - 0.5) * 24;
  return {
    index,
    name: def.name,
    sub: def.sub,
    floor: def.floor,
    floorAlt: def.floorAlt,
    playerSpawn: { ...def.playerSpawn },
    gate: { ...def.gate, open: false },
    walls: [...borderWalls(), ...def.walls.map((w) => ({ ...w }))],
    bales: def.bales.map((b) => ({ ...b })),
    ovens: def.ovens.map((o) => ({ ...o })),
    knives: def.knives.map((k) => ({
      ax: k.ax, ay: k.ay, bx: k.bx, by: k.by, speed: k.speed,
      x: k.ax, y: k.ay, t: rng(), dir: 1, angle: Math.atan2(k.by - k.ay, k.bx - k.ax),
    })),
    corn: def.cornSpots.map((c) => ({ x: jitter(c.x), y: jitter(c.y), taken: false })),
    farmerDef: def.farmer,
    cookDef: def.cook,
  };
}

// Everything that blocks movement: walls, bales, the locked gate, ovens.
export function stageBlockers(stage) {
  const list = [...stage.walls, ...stage.bales, ...stage.ovens];
  if (!stage.gate.open) list.push(stage.gate);
  return list;
}

// Everything that blocks the chasers' sight: walls, bales and ovens.
export function stageSightBlockers(stage) {
  return [...stage.walls, ...stage.bales, ...stage.ovens];
}

export { PALETTE };
