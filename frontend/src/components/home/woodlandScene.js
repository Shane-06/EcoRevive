const clamp = (value) => Math.max(0, Math.min(1, value));
const ease = (value) => {
  const time = clamp(value);
  return time * time * (3 - 2 * time);
};

const branchProfiles = [
  { height: 0.28, reach: 0.77, rise: 0.16, start: 0.13 },
  { height: 0.49, reach: 1.09, rise: 0.19, start: 0.25 },
  { height: 0.67, reach: 0.90, rise: 0.18, start: 0.02 },
  { height: 0.81, reach: 0.74, rise: 0.15, start: -0.29 },
  { height: 0.94, reach: 0.54, rise: 0.09, start: -0.23 },
];

const silhouettes = [
  { side: 1, offset: 0.18, scale: 0.57, lift: 0.02, lean: -0.71, far: true },
  { side: -1, offset: 0.48, scale: 0.64, lift: 0.03, lean: -0.63, far: true },
  { side: 1, offset: 0.29, scale: 0.84, lift: 0.01, lean: -0.37, far: true },
  { side: -1, offset: -0.04, scale: 0.97, lift: 0.06, lean: 0.45, far: false },
  { side: 1, offset: -0.06, scale: 1.07, lift: 0, lean: 0.46, far: false },
];

const leafColors = ['#3e6744', '#5b8246', '#7d914c', '#a48b45'];

function curvePoint([start, bend, end], time) {
  const rest = 1 - time;
  const first = rest * rest;
  const middle = 2 * time * rest;
  const last = time * time;
  return {
    x: first * start.x + middle * bend.x + last * end.x,
    y: first * start.y + middle * bend.y + last * end.y,
  };
}

function drawLimb(context, curve, thickness, growth) {
  if (growth <= 0) return;

  const steps = Math.ceil(growth * 20);
  const left = [];
  const right = [];
  for (let step = 0; step <= steps; step += 1) {
    const time = (step / steps) * growth;
    const point = curvePoint(curve, time);
    const ahead = curvePoint(curve, time + 0.002);
    const angle = Math.atan2(ahead.y - point.y, ahead.x - point.x) + Math.PI / 2;
    const radius = thickness * (1 - time) * 0.5 * Math.sqrt(1 - step / steps);
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    left.push([point.x + x, point.y + y]);
    right.push([point.x - x, point.y - y]);
  }

  context.beginPath();
  context.moveTo(...left[0]);
  for (const point of left.slice(1)) context.lineTo(...point);
  for (const point of right.reverse()) context.lineTo(...point);
  context.closePath();
  context.fill();
}

function drawLeaf(context, x, y, size, angle, color, opacity) {
  context.save();
  context.translate(x, y);
  context.rotate(angle);
  context.globalAlpha = opacity;
  context.fillStyle = color;
  context.beginPath();
  context.moveTo(0, 0);
  context.quadraticCurveTo(size * 0.39, -size * 0.46, size, 0);
  context.quadraticCurveTo(size * 0.39, size * 0.56, 0, 0);
  context.fill();
  context.strokeStyle = '#f8f4e0';
  context.lineWidth = 0.55;
  context.beginPath();
  context.moveTo(size * 0.1, 0);
  context.lineTo(size * 0.76, 0);
  context.stroke();
  context.restore();
}

function drawTree(context, tree, width, height, edge, progress) {
  const { side, offset, scale, lift, lean, far } = tree;
  const x = (side === 1 ? 0 : width) + side * edge * offset;
  const base = height * (1.07 - lift);
  const treeHeight = height * scale;
  const trunk = [
    { x, y: base },
    { x: x - side * edge * 0.12, y: base - treeHeight * 0.59 },
    { x: x + side * edge * lean, y: base - treeHeight },
  ];
  const bark = far ? '#4a6848' : '#294b35';
  const barkOpacity = far ? 0.24 : 0.58;

  context.fillStyle = bark;
  context.globalAlpha = barkOpacity;
  drawLimb(context, trunk, Math.max(9, edge * (far ? 0.12 : 0.15) * scale), 1);

  for (const [index, profile] of branchProfiles.entries()) {
    const growth = ease((progress - profile.start - (side === 1 ? 0 : 0.04)) / 0.24);
    if (growth === 0) continue;

    const start = curvePoint(trunk, profile.height);
    const reach = edge * profile.reach * side * scale * (far ? 0.66 : 1);
    const rise = profile.rise * treeHeight;
    const branch = [
      start,
      { x: start.x + reach * 0.73, y: start.y - rise * 0.19 },
      { x: start.x + reach, y: start.y - rise },
    ];
    drawLimb(context, branch, Math.max(3, edge * 0.064 * (1.21 - profile.height)), growth);

    for (const [twigIndex, position] of [0.49, 0.71, 0.93].entries()) {
      const twigGrowth = ease((growth - position) / (1 - position));
      if (twigGrowth === 0) continue;

      const fork = curvePoint(branch, position);
      const liftDirection = twigIndex === 1 ? -0.45 : 1;
      const twig = [
        fork,
        { x: fork.x + reach * 0.21, y: fork.y - liftDirection * rise * 0.16 },
        { x: fork.x + reach * 0.27, y: fork.y - liftDirection * rise * 0.42 },
      ];
      drawLimb(context, twig, Math.max(1.6, edge * 0.014), twigGrowth);

      const foliage = ease((twigGrowth - 0.22) / 0.78);
      if (foliage === 0) continue;

      for (let leaf = 0; leaf < 5; leaf += 1) {
        const anchor = curvePoint(twig, (0.45 + leaf * 0.13) * twigGrowth);
        const angle = side === 1 ? -1.65 + leaf * 0.62 : Math.PI + 1.65 - leaf * 0.62;
        const size = Math.min(18, edge * (0.044 + (leaf % 3) * 0.014)) * scale;
        drawLeaf(context, anchor.x, anchor.y, size, angle, leafColors[(index + leaf) % 4], foliage * (far ? 0.29 : 0.66));
      }
    }
  }
  context.globalAlpha = 1;
}

function drawFallingLeaves(context, width, height, edge, progress) {
  const gutter = width < 640 ? edge * 0.38 : edge;

  for (let index = 0; index < 46; index += 1) {
    const age = (progress - 0.006 - index * 0.021) / 0.35;
    if (age <= 0 || age >= 1) continue;

    const side = index % 2 === 0 ? 1 : -1;
    const edgePosition = side === 1 ? 0 : width;
    const drift = Math.sin(age * 6 + index) * 0.15;
    const x = edgePosition + side * gutter * (0.14 + (index % 7) * 0.085 + age * 0.35 + drift);
    const y = height * (0.07 + (index % 5) * 0.055 + age * (0.62 + (index % 3) * 0.085));
    const size = 8 + (index % 5) * 2;
    const opacity = 0.82 * ease(age * 8) * ease((1 - age) * 5);
    drawLeaf(context, x, y, size, index + side * age * 7, leafColors[index % 4], opacity);
  }
}

export function paintWoodland(context, width, height, progress, reduceMotion) {
  const edge = Math.min(250, width * 0.22);
  for (const tree of silhouettes) {
    drawTree(context, tree, width, height, edge, reduceMotion ? 1 : progress);
  }
  if (!reduceMotion) drawFallingLeaves(context, width, height, edge, progress);
}
