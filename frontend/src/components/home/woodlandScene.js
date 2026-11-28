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

const leafColors = ['#a9451b', '#c65e20', '#dc7b25', '#ed9c32', '#bc501e'];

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

function drawLeaf(context, x, y, size, angle, color, opacity, widthScale = 1) {
  context.save();
  context.translate(x, y);
  context.rotate(angle);
  context.scale(1, widthScale);
  context.globalAlpha = opacity;
  context.fillStyle = color;
  context.beginPath();
  context.moveTo(0, 0);
  context.bezierCurveTo(size * 0.21, -size * 0.29, size * 0.64, -size * 0.41, size, 0);
  context.bezierCurveTo(size * 0.64, size * 0.34, size * 0.24, size * 0.42, 0, 0);
  context.fill();
  context.strokeStyle = '#ffe4ad';
  context.lineWidth = size * 0.042;
  context.beginPath();
  context.moveTo(0, 0);
  context.quadraticCurveTo(size * 0.46, size * 0.11, size * 0.88, size * 0.02);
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
  const bark = far ? '#ab6b36' : '#8a421f';
  const barkOpacity = far ? 0.25 : 0.54;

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
        const size = Math.min(22, edge * (0.051 + (leaf % 3) * 0.016)) * scale;
        const color = leafColors[(index + leaf) % leafColors.length];
        drawLeaf(context, anchor.x, anchor.y, size, angle, color, foliage * (far ? 0.31 : 0.74));
      }
    }
  }
  context.globalAlpha = 1;
}

function drawFallingLeaves(context, width, height, edge, progress) {
  const compact = width < 640;
  const gutter = compact ? edge * 0.33 : edge * 0.86;

  for (let index = 0; index < 46; index += 1) {
    const release = 0.006 + index * 0.021;
    const duration = 0.29 + (index % 5) * 0.021;
    const age = (progress - release) / duration;
    if (age <= 0 || age >= 1) continue;

    const side = index % 2 === 0 ? 1 : -1;
    const edgePosition = side === 1 ? 0 : width;
    const phase = index * 2.4 + age * (9 + (index % 4) * 2);
    const sway = Math.sin(phase) * (0.08 + age * 0.12);
    const x = edgePosition + side * gutter * (0.19 + (index % 7) * 0.087 + age * 0.28 + sway);
    const descent = age * (0.55 + age * 0.45);
    const y = height * (0.07 + (index % 5) * 0.055 + descent * (0.68 + (index % 3) * 0.065));
    const size = (17 + (index % 5) * 3) * (compact ? 0.74 : 1);
    const angle = side * (index * 2.4 + age * (2.8 + (index % 4) * 0.75) + Math.sin(phase) * 0.46);
    const widthScale = 0.3 + 0.7 * Math.abs(Math.cos(phase * 0.67));
    const opacity = 0.87 * ease(age * 8) * ease((1 - age) * 5);
    drawLeaf(context, x, y, size, angle, leafColors[index % leafColors.length], opacity, widthScale);
  }
}

export function paintWoodland(context, width, height, progress, reduceMotion) {
  const edge = Math.min(250, width * 0.22);
  for (const tree of silhouettes) {
    drawTree(context, tree, width, height, edge, reduceMotion ? 1 : progress);
  }
  if (!reduceMotion) drawFallingLeaves(context, width, height, edge, progress);
}
