const WIDTH = 740;
const HEIGHT = 445;
const CENTER_X = WIDTH / 2;
const CENTER_Y = HEIGHT / 2;
const FULL_TURN = Math.PI * 2;

const levels = [
  { name: '初級', hint: '長さをそろえる', items: [
    { name: '木材', kind: 'wood', color: '#b36b36', thickness: 75 },
    { name: '糸', kind: 'thread', color: '#aa355d', thickness: 9, bend: [0, 41] },
    { name: '鉄の棒', kind: 'steel', color: '#596b83', thickness: 31 },
    { name: '竹', kind: 'bamboo', color: '#679145', thickness: 62, bend: [-37, 0] },
    { name: 'リボン', kind: 'ribbon', color: '#6058b1', thickness: 58, bend: [0, 34] },
    { name: '銅線', kind: 'copper', color: '#b66737', thickness: 15, bend: [28, 25] },
    { name: '角材チョーク', kind: 'chalk', color: '#47879a', thickness: 47 },
    { name: 'プラスチックの棒', kind: 'plastic', color: '#d38e2f', thickness: 42 },
    { name: '消しゴムの棒', kind: 'eraser', color: '#a55586', thickness: 48 },
    { name: 'ようかん', kind: 'jelly', color: '#704140', thickness: 76 },
  ] },
  { name: '中級', hint: '面積をそろえる', items: [
    { name: 'ピザ', kind: 'pizza', color: '#d1472c', shape: 'circle' },
    { name: 'お好み焼き', kind: 'okonomi', color: '#835129', shape: 'circle' },
    { name: 'ケーキ', kind: 'cake', color: '#cd5770', shape: 'circle' },
    { name: '丸いチーズ', kind: 'cheese', color: '#d4942d', shape: 'circle' },
    { name: 'カステラ', kind: 'castella', color: '#c47c36', shape: 'square' },
    { name: '板チョコ', kind: 'chocolate', color: '#754535', shape: 'square' },
    { name: 'どら焼き', kind: 'dorayaki', color: '#ae682f', shape: 'circle' },
    { name: 'バウムクーヘン', kind: 'baum', color: '#b2723c', shape: 'ring' },
    { name: 'ホットケーキ', kind: 'pancake', color: '#dc9c46', shape: 'circle' },
    { name: 'ドーナツ', kind: 'donut', color: '#cf6881', shape: 'ring' },
  ] },
  { name: '上級', hint: 'でこぼこの面積をそろえる', items: [
    { name: 'きゅうり', kind: 'cucumber', color: '#4a803c', shape: 'cucumber' },
    { name: 'にんじん', kind: 'carrot', color: '#e67d28', shape: 'carrot' },
    { name: '西瓜', kind: 'melon', color: '#bb454e', shape: 'wedge' },
    { name: 'キャベツ', kind: 'cabbage', color: '#74984a', shape: 'leaf' },
    { name: 'ステーキ', kind: 'steak', color: '#ae4e56', shape: 'steak' },
    { name: '鶏むね肉', kind: 'chicken', color: '#c67977', shape: 'chicken' },
    { name: '豚ロース', kind: 'pork', color: '#a75d67', shape: 'pork' },
    { name: 'ベーコン', kind: 'bacon', color: '#c47b66', shape: 'bacon' },
    { name: 'ソーセージ', kind: 'sausage', color: '#a4583b', shape: 'sausage' },
    { name: 'サーモン', kind: 'salmon', color: '#d66e53', shape: 'salmon' },
  ] },
];

function randomSource(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function surface() {
  return Object.assign(document.createElement('canvas'), { width: WIDTH, height: HEIGHT });
}

function barY(x, bend) {
  if (!bend) return 0;
  const t = x / 230;
  return bend[0] * (1 - t * t) + bend[1] * Math.sin(Math.PI * t);
}

function barCurve(bend) {
  const segments = bend ? 128 : 1;
  return Array.from({ length: segments + 1 }, (_, index) => {
    const x = -230 + 460 * index / segments;
    return { x, y: barY(x, bend) };
  });
}

function transformedCenterline(curve, angle, scale, stretchX, stretchY) {
  const points = [];
  let length = 0;
  for (const point of curve) {
    const x = point.x * stretchX * scale;
    const y = point.y * stretchY * scale;
    const worldX = CENTER_X + x * Math.cos(angle) - y * Math.sin(angle);
    const worldY = CENTER_Y + x * Math.sin(angle) + y * Math.cos(angle);
    const previous = points.at(-1);
    if (previous) length += Math.hypot(worldX - previous.x, worldY - previous.y);
    points.push({ x: worldX, y: worldY, length });
  }
  return points;
}


function outline(item, fillHole = false, curve = null) {
  const path = new Path2D();
  if (item.shape === 'coil') {
    const steps = 400;
    for (const side of [1, -1]) {
      for (let step = 0; step <= steps; step++) {
        const fraction = (side === 1 ? step : steps - step) / steps;
        const angle = fraction * item.coilTurns * FULL_TURN;
        const radius = 25 + 148 * fraction + item.coilWidth / 2 * side;
        const x = radius * Math.cos(angle);
        const y = radius * Math.sin(angle);
        if (step === 0 && side === 1) path.moveTo(x, y);
        else path.lineTo(x, y);
      }
    }
    path.closePath();
    return path;
  }
  if (item.shape === 'monstera') {
    path.moveTo(8, -153);
    path.bezierCurveTo(-38, -170, -65, -125, -103, -109);
    path.lineTo(-65, -78);
    path.lineTo(-123, -91);
    path.bezierCurveTo(-146, -76, -159, -51, -161, -30);
    path.lineTo(-78, -20);
    path.lineTo(-158, -13);
    path.bezierCurveTo(-160, 12, -151, 42, -138, 59);
    path.lineTo(-70, 40);
    path.lineTo(-124, 79);
    path.bezierCurveTo(-87, 127, -49, 134, 5, 91);
    path.bezierCurveTo(40, 145, 110, 127, 132, 95);
    path.lineTo(77, 61);
    path.lineTo(145, 76);
    path.bezierCurveTo(163, 53, 166, 24, 163, 3);
    path.lineTo(77, 3);
    path.lineTo(157, -17);
    path.bezierCurveTo(147, -50, 129, -69, 111, -80);
    path.lineTo(59, -54);
    path.lineTo(94, -101);
    path.quadraticCurveTo(43, -145, 8, -153);
    path.closePath();
    for (const [x, y, rx, ry, turn] of [
      [-36, -91, 11, 18, -.56], [35, -65, 9, 16, .28],
      [-41, -39, 14, 21, -.85], [46, -15, 12, 23, .62],
      [-35, 17, 11, 21, -.95], [42, 32, 12, 18, .82],
      [-25, 61, 10, 14, -.95], [34, 76, 10, 16, .73],
    ]) {
      const hole = new Path2D();
      hole.ellipse(x, y, rx, ry, turn, 0, FULL_TURN);
      path.addPath(hole);
    }
    return path;
  }
  if (item.shape === 'bitten') {
    for (let step = 0; step < 220; step++) {
      const angle = step / 220 * FULL_TURN;
      let radius = 145;
      for (const [bite, width, depth] of [[4.48, .17, 16], [4.70, .16, 29], [4.94, .16, 34], [5.17, .16, 26], [5.39, .15, 12]]) {
        const offset = Math.abs(angle - bite) / width;
        if (offset < 1) radius = Math.min(radius, 145 - depth * Math.sqrt(1 - offset * offset));
      }
      const x = radius * Math.cos(angle);
      const y = radius * Math.sin(angle);
      if (step === 0) path.moveTo(x, y);
      else path.lineTo(x, y);
    }
    path.closePath();
    return path;
  }
  const circle = item.shape === 'circle' || item.shape === 'ring';
  if (circle) {
    path.arc(0, 0, 147, 0, FULL_TURN);
    if (item.shape === 'ring' && !fillHole) {
      path.moveTo(52, 0);
      path.arc(0, 0, 52, 0, FULL_TURN);
    }
    return path;
  }
  if (curve) {
    const half = item.thickness / 2;
    path.moveTo(curve[0].x, curve[0].y - half);
    for (const point of curve.slice(1)) path.lineTo(point.x, point.y - half);
    for (let index = curve.length - 1; index >= 0; index--) {
      path.lineTo(curve[index].x, curve[index].y + half);
    }
    path.closePath();
    return path;
  }
  if (item.shape === 'ellipse') {
    path.ellipse(0, 0, 155, 102, 0, 0, FULL_TURN);
    return path;
  }
  if (item.shape === 'triangle' || item.shape === 'polygon') {
    const count = item.shape === 'triangle' ? 3 : item.sides;
    for (let index = 0; index < count; index++) {
      const angle = -Math.PI / 2 + index * FULL_TURN / count;
      const x = Math.cos(angle) * 164;
      const y = Math.sin(angle) * 145;
      if (index === 0) path.moveTo(x, y);
      else path.lineTo(x, y);
    }
    path.closePath();
    return path;
  }
  if (item.shape === 'square') {
    path.roundRect(-185, -101, 370, 202, 12);
    return path;
  }
  switch (item.shape) {
    case 'cucumber':
      path.moveTo(-242, 22);
      path.bezierCurveTo(-260, -20, -216, -43, -162, -47);
      path.bezierCurveTo(-68, -62, 41, -22, 130, -34);
      path.bezierCurveTo(182, -51, 223, -76, 240, -48);
      path.bezierCurveTo(278, 2, 199, 28, 147, 39);
      path.bezierCurveTo(68, 65, -26, 22, -115, 48);
      path.bezierCurveTo(-166, 62, -229, 52, -242, 22);
      break;
    case 'carrot':
      path.moveTo(-210, -82);
      path.bezierCurveTo(-116, -104, 75, -16, 224, 41);
      path.quadraticCurveTo(263, 56, 232, 64);
      path.bezierCurveTo(103, 62, -109, 67, -204, 46);
      path.bezierCurveTo(-248, 38, -244, -78, -210, -82);
      break;
    case 'wedge':
      path.moveTo(-18, -123);
      path.quadraticCurveTo(32, -81, 199, 38);
      path.bezierCurveTo(104, 174, -85, 181, -199, 58);
      path.quadraticCurveTo(-29, -114, -18, -123);
      break;
    case 'leaf': {
      for (let index = 0; index < 140; index++) {
        const angle = index / 140 * FULL_TURN;
        const radius = 1 + .08 * Math.sin(angle * 5 + .5) + .034 * Math.cos(angle * 11) + .029 * Math.sin(angle * 19);
        const x = Math.cos(angle) * radius * 165;
        const y = Math.sin(angle) * radius * 127;
        if (index === 0) path.moveTo(x, y);
        else path.lineTo(x, y);
      }
      break;
    }
    case 'steak':
      path.moveTo(-195, -56);
      path.bezierCurveTo(-157, -128, -41, -129, 14, -96);
      path.bezierCurveTo(63, -60, 121, -129, 175, -76);
      path.bezierCurveTo(261, 12, 172, 90, 85, 110);
      path.bezierCurveTo(33, 139, -20, 84, -76, 102);
      path.bezierCurveTo(-131, 127, -238, 26, -195, -56);
      break;
    case 'chicken':
      path.moveTo(-185, -75);
      path.bezierCurveTo(-156, -141, -51, -140, 21, -88);
      path.bezierCurveTo(91, -37, 102, -2, 194, 75);
      path.bezierCurveTo(240, 140, 87, 118, 3, 89);
      path.bezierCurveTo(-81, 82, -233, 35, -185, -75);
      break;
    case 'pork':
      path.moveTo(-153, -102);
      path.bezierCurveTo(-11, -137, 76, -75, 142, -72);
      path.bezierCurveTo(198, -71, 223, 25, 141, 83);
      path.bezierCurveTo(89, 133, -19, 121, -49, 72);
      path.bezierCurveTo(-89, 19, -151, 67, -193, 15);
      path.bezierCurveTo(-221, -20, -198, -83, -153, -102);
      break;
    case 'bacon':
      path.moveTo(-236, -68);
      path.bezierCurveTo(-150, -118, -103, -26, -37, -61);
      path.bezierCurveTo(60, -107, 101, 8, 228, -36);
      path.quadraticCurveTo(246, -10, 230, 71);
      path.bezierCurveTo(111, 127, 77, 0, -21, 45);
      path.bezierCurveTo(-133, 102, -137, 5, -222, 46);
      path.quadraticCurveTo(-248, 27, -236, -68);
      break;
    case 'sausage':
      path.moveTo(-231, 16);
      path.bezierCurveTo(-188, -79, -81, -107, 28, -81);
      path.bezierCurveTo(94, -64, 167, -37, 229, 40);
      path.bezierCurveTo(256, 80, 189, 111, 160, 70);
      path.bezierCurveTo(91, -8, -15, -45, -101, 1);
      path.bezierCurveTo(-155, 24, -156, 67, -189, 71);
      path.bezierCurveTo(-221, 76, -246, 50, -231, 16);
      break;
    case 'salmon':
      path.moveTo(-190, -63);
      path.bezierCurveTo(-94, -93, 68, -106, 188, -63);
      path.quadraticCurveTo(212, -38, 186, 84);
      path.bezierCurveTo(71, 112, -41, 77, -127, 52);
      path.quadraticCurveTo(-224, 27, -190, -63);
      break;
  }
  path.closePath();
  return path;
}

function ellipse(ctx, x, y, rx, ry, fill, turn = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, turn, 0, FULL_TURN);
  ctx.fillStyle = fill;
  ctx.fill();
}

function stroke(ctx, shade, width, draw) {
  ctx.beginPath();
  draw(ctx);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = shade;
  ctx.lineWidth = width;
  ctx.stroke();
}

function gradient(ctx, top, middle, bottom) {
  const shade = ctx.createLinearGradient(-60, -150, 48, 150);
  shade.addColorStop(0, top);
  shade.addColorStop(.42, middle);
  shade.addColorStop(1, bottom);
  return shade;
}

function scatter(ctx, random, count, shades, size) {
  for (let i = 0; i < count; i++) {
    const radius = .35 + random() * size;
    ellipse(ctx, random() * 500 - 250, random() * 326 - 163,
      radius, radius * (.3 + random() * .7), shades[i % shades.length], random() * Math.PI);
  }
}

function drawBar(ctx, item, random) {
  const half = item.thickness / 2;
  const shade = ctx.createLinearGradient(0, -half, 0, half);
  const palettes = {
    wood: ['#edb279', '#be7640', '#8a4c25'],
    thread: ['#ffd4e4', '#b83e67', '#6c213f'],
    steel: ['#48596c', '#cbd8dd', '#465264'],
    bamboo: ['#a7c77b', '#85a759', '#426b36'],
    ribbon: ['#b9a5f1', '#7969bd', '#473b8e'],
    copper: ['#95502d', '#fabe87', '#7a3720'],
    chalk: ['#b4dce2', '#83bcc7', '#6aa4ac'],
    plastic: ['#9d611b', '#ffd076', '#bb6f17'],
    eraser: ['#e6a3c0', '#d087a8', '#a95779'],
    jelly: ['#ac6660', '#854f4b', '#502a30'],
  };
  palettes[item.kind].forEach((color, index) => shade.addColorStop(index * .5, color));
  ctx.fillStyle = shade;
  ctx.fillRect(-240, -half, 480, item.thickness);
  stroke(ctx, '#ffffff65', item.thickness < 10 ? 1 : 2, p => {
    p.moveTo(-229, -half + 2);
    p.lineTo(229, -half + 2);
  });
  if (item.kind === 'wood') {
    for (let i = 0; i < 25; i++) {
      const y = (random() * 2 - 1) * half;
      stroke(ctx, i % 2 ? '#5a2d232e' : '#ffddaf4e', 1 + random() * 2, p => {
        p.moveTo(-240, y);
        p.bezierCurveTo(-110, y + 12 * random(), 63, y - 18 * random(), 240, y + 4);
      });
    }
  }
  if (item.kind === 'bamboo' || item.kind === 'thread' || item.kind === 'ribbon') {
    const step = item.kind === 'bamboo' ? 105 : item.kind === 'thread' ? 8 : 5;
    for (let x = -220; x < 230; x += step) {
      stroke(ctx, '#1d312136', item.kind === 'bamboo' ? 5 : 1, p => {
        p.moveTo(x - 3, -half);
        p.quadraticCurveTo(x + 5, 0, x, half);
      });
    }
  }
  if (item.kind === 'chalk' || item.kind === 'eraser' || item.kind === 'jelly') {
    scatter(ctx, random, 1100, ['#ffffff32', '#3f233225'], 1.8);
  }
}

function drawCurvedBar(ctx, item, random, bend) {
  const flat = document.createElement('canvas');
  flat.width = 460;
  flat.height = Math.ceil(item.thickness) + 4;
  const source = flat.getContext('2d');
  source.translate(230, flat.height / 2);
  drawBar(source, item, random);

  const curved = document.createElement('canvas');
  curved.width = flat.width;
  curved.height = flat.height + 2 * Math.ceil(Math.abs(bend[0]) + Math.abs(bend[1]));
  const texture = curved.getContext('2d');
  for (let column = 0; column < flat.width; column++) {
    const y = (curved.height - flat.height) / 2 + barY(column + .5 - 230, bend);
    texture.drawImage(flat, column, 0, 1, flat.height, column, y, 1, flat.height);
  }
  ctx.fillStyle = item.color;
  ctx.fillRect(-230, -curved.height / 2, 460, curved.height);
  ctx.drawImage(curved, -230, -curved.height / 2);
}


function drawFood(ctx, item, random) {
  const palettes = {
    pizza: ['#f9bb60', '#ed9740', '#a45224'],
    okonomi: ['#bb7539', '#944f27', '#572c1b'],
    cake: ['#fff6e7', '#f6d3c7', '#e1a1a0'],
    cheese: ['#fff299', '#f7d263', '#df8e2c'],
    castella: ['#f7c873', '#dc942d', '#9a531c'],
    chocolate: ['#915d44', '#704132', '#44231e'],
    dorayaki: ['#e9a862', '#b87136', '#834720'],
    baum: ['#f1cc8e', '#e4ac62', '#ad6a2d'],
    pancake: ['#f8ce81', '#df9c4a', '#a9612e'],
    donut: ['#f6a9bf', '#e885a0', '#cc5777'],
    cucumber: ['#81a34d', '#4e7938', '#224d34'],
    carrot: ['#ffa854', '#e77428', '#c4461a'],
    melon: ['#ee8b91', '#df5060', '#b72b45'],
    cabbage: ['#d8e4a5', '#a7c573', '#648948'],
    steak: ['#c97675', '#a8434d', '#6f2937'],
    chicken: ['#ffd5ba', '#e69785', '#bf6869'],
    pork: ['#eab0a4', '#ca7c75', '#a2535b'],
    bacon: ['#f8b19c', '#d77e71', '#b04d44'],
    sausage: ['#c78558', '#a65b38', '#753623'],
    salmon: ['#ffc096', '#f58a6e', '#d95747'],
    coil: ['#a5ac77', '#777e56', '#4e573d'],
  };
  ctx.fillStyle = gradient(ctx, ...palettes[item.kind]);
  ctx.fillRect(-255, -170, 510, 340);
  switch (item.kind) {
    case 'pizza':
      ellipse(ctx, 0, 0, 139, 139, '#bf5124');
      ellipse(ctx, -3, -3, 130, 129, gradient(ctx, '#ffe395', '#f6b44d', '#d17c24'));
      scatter(ctx, random, 650, ['#ad45223d', '#ffea9d8a', '#fff5b7a0'], 3.8);
      for (let i = 0; i < 31; i++) {
        const angle = i * 2.39996;
        const radius = 21 * Math.sqrt(i);
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;
        if (i % 3 !== 0) {
          ellipse(ctx, x, y, 12 + random() * 5, 11 + random() * 4, '#a53424', angle);
          ellipse(ctx, x - 1, y - 1, 10, 9, '#c64d35', angle);
          ellipse(ctx, x + 3, y + 3, 2.3, 1.6, '#f2a380', angle);
        } else {
          ellipse(ctx, x, y, 11, 4, '#537338', angle);
          ellipse(ctx, x + 4, y - 1, 8, 2.8, '#85a24a', angle + .4);
        }
      }
      break;
    case 'okonomi':
      scatter(ctx, random, 620, ['#edc08c88', '#4e24187f', '#88a6479c'], 3.5);
      for (let i = -6; i <= 6; i++) {
        stroke(ctx, '#fbe0a6', 3.6, p => {
          p.moveTo(-160, i * 21);
          for (let x = -160; x < 160; x += 6) p.lineTo(x, i * 21 + 9 * Math.sin(x / 24));
        });
      }
      scatter(ctx, random, 500, ['#4c7423b8', '#749937ba', '#e8997aa8'], 2.5);
      break;
    case 'cake':
      for (let i = 0; i < 8; i++) {
        const angle = i / 8 * FULL_TURN + .2;
        const x = 105 * Math.cos(angle);
        const y = 105 * Math.sin(angle);
        ellipse(ctx, x, y, 19, 19, '#fff8ee');
        ellipse(ctx, x - 1, y - 2, 13, 17, '#c43e57', angle);
        ellipse(ctx, x - 3, y - 5, 5, 8, '#e7757c', angle);
      }
      ellipse(ctx, 0, 0, 36, 36, '#fff3e7');
      ellipse(ctx, -3, -3, 17, 22, '#ce4f60', -.35);
      scatter(ctx, random, 250, ['#fff6efaa', '#d8587438'], 1.8);
      break;
    case 'cheese':
      scatter(ctx, random, 140, ['#b77f2f77', '#ffeca079', '#d69445a3'], 7);
      break;
    case 'castella':
      ctx.fillStyle = '#8d441c';
      ctx.fillRect(-190, -103, 380, 24);
      ctx.fillRect(-190, 79, 380, 24);
      scatter(ctx, random, 880, ['#fff0af86', '#a55c3a58'], 2.5);
      break;
    case 'chocolate':
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 7; col++) {
          const tile = new Path2D();
          tile.roundRect(-174 + 50 * col, -91 + 46 * row, 46, 40, 6);
          ctx.fillStyle = row % 2 ? '#804d39' : '#8b5741';
          ctx.fill(tile);
          ctx.strokeStyle = '#b2775759';
          ctx.lineWidth = 1.5;
          ctx.stroke(tile);
        }
      }
      break;
    case 'dorayaki':
    case 'pancake':
      ellipse(ctx, 0, 0, 135, 134, '#f6c27b');
      ellipse(ctx, 0, -1, 125, 124, gradient(ctx, '#eda955', '#c4813a', '#ac6427'));
      scatter(ctx, random, 1200, ['#64301822', '#ffe0a445', '#893d2432'], 2);
      if (item.kind === 'pancake') {
        ctx.fillStyle = '#ffe496';
        ctx.fillRect(-20, -22, 40, 40);
      }
      break;
    case 'baum':
      for (let radius = 58; radius < 150; radius += 9) {
        stroke(ctx, '#8f552a8c', 2.5, p => p.arc(0, 0, radius, 0, FULL_TURN));
      }
      scatter(ctx, random, 950, ['#8b502224', '#fff3c351'], 1.5);
      break;
    case 'donut':
      stroke(ctx, '#d69b54', 18, p => p.arc(0, 0, 145, 0, FULL_TURN));
      stroke(ctx, '#b67a3c', 13, p => p.arc(0, 0, 52, 0, FULL_TURN));
      for (let i = 0; i < 106; i++) {
        const angle = random() * FULL_TURN;
        const r = 67 + random() * 66;
        const colors = ['#fff0b6', '#c94e72', '#fffae0', '#6cad9e', '#6e464b'];
        ellipse(ctx, Math.cos(angle) * r, Math.sin(angle) * r, 4 + random() * 2,
          1.5, colors[i % colors.length], random() * Math.PI);
      }
      break;
    case 'cucumber':
      for (let i = -45; i < 45; i += 11) {
        stroke(ctx, i % 2 ? '#aec47554' : '#25452559', 7, p => {
          p.moveTo(-245, i - 5);
          p.bezierCurveTo(-95, i - 42, 53, i + 33, 246, i - 41);
        });
      }
      scatter(ctx, random, 2000, ['#fbffc64c', '#25432170'], 2.2);
      break;
    case 'carrot':
      for (let i = 0; i < 22; i++) {
        const x = -220 + random() * 430;
        const y = -69 + random() * 137;
        stroke(ctx, '#8d371b59', 1.8, p => {
          p.moveTo(x, y);
          p.quadraticCurveTo(x + 8, y + 6, x + 4, y + 15);
        });
      }
      scatter(ctx, random, 1000, ['#ffd29550', '#a94c2230'], 1.5);
      break;
    case 'melon':
      stroke(ctx, '#eccea1', 32, p => {
        p.moveTo(-203, 56); p.bezierCurveTo(-85, 181, 104, 174, 203, 37);
      });
      stroke(ctx, '#427449', 17, p => {
        p.moveTo(-203, 56); p.bezierCurveTo(-85, 181, 104, 174, 203, 37);
      });
      for (let i = 0; i < 45; i++) {
        const x = (random() - .5) * 306;
        const y = random() * 145 - 39;
        ellipse(ctx, x, y, 2.7, 6, '#512b2a', -x / 155);
      }
      break;
    case 'coil':
      scatter(ctx, random, 4200, ['#f5e5b663', '#2d281a45'], 2);
      break;
    case 'cabbage':
      for (let i = 0; i < 13; i++) {
        const angle = i / 13 * FULL_TURN + .12;
        const x = Math.cos(angle) * 143;
        const y = Math.sin(angle) * 117;
        ellipse(ctx, x * .48, y * .48, 96, 57, i % 2 ? '#e8ebb956' : '#557c3956', angle);
        stroke(ctx, '#edf4bb9e', 2.5, p => {
          p.moveTo(-6, 10);
          p.quadraticCurveTo(x * .67 - y * .18, y * .67 + x * .3, x, y);
        });
      }
      scatter(ctx, random, 1500, ['#eff7ba37', '#48692930'], 1.7);
      break;
    default:
      drawMeat(ctx, item.kind, random);
  }
}

function drawMeat(ctx, kind, random) {
  if (kind === 'salmon' || kind === 'bacon') {
    for (let i = -4; i <= 8; i++) {
      const n = i * 27;
      stroke(ctx, kind === 'bacon' ? '#f7c4ae' : '#ffd4b4', kind === 'bacon' ? 10 : 4, p => {
        if (kind === 'bacon') {
          p.moveTo(-260, n + 14);
          p.bezierCurveTo(-160, n - 60, -109, n + 44, -32, n + 1);
          p.bezierCurveTo(64, n - 53, 126, n + 82, 260, n + 21);
        } else {
          p.moveTo(5 + n, -127);
          p.quadraticCurveTo(n + 125, -32, n + 11, 123);
        }
      });
    }
  } else if (kind === 'steak' || kind === 'pork') {
    for (let i = 0; i < 34; i++) {
      const x = random() * 440 - 220;
      const y = random() * 230 - 115;
      stroke(ctx, '#f8bea696', .6 + random() * 2.4, p => {
        p.moveTo(x, y);
        p.bezierCurveTo(x + 20, y + 17, x + 15, y - 8, x + 46, y + 9);
      });
    }
    stroke(ctx, '#f0b69e94', 7, p => {
      p.moveTo(-203, -37); p.bezierCurveTo(-128, -101, -51, -81, -8, -58);
      p.bezierCurveTo(53, -41, 118, -93, 205, -48);
    });
  } else {
    for (let i = 0; i < 19; i++) {
      const offset = i * 10;
      stroke(ctx, '#ffc49545', 1.4, p => {
        p.moveTo(-239, -35 + offset);
        p.bezierCurveTo(-122, -143 + offset, 42, -107 + offset, 231, 31 + offset);
      });
    }
  }
  scatter(ctx, random, 1850, ['#ffe2b450', '#57202433'], 1.8);
}

function fitRotatedOutline(path, angle, stretchX, stretchY, skew) {
  const size = 608;
  const center = size / 2;
  const preview = Object.assign(document.createElement('canvas'), { width: size, height: size });
  const ctx = preview.getContext('2d', { willReadFrequently: true });
  ctx.translate(center, center);
  ctx.rotate(angle);
  ctx.transform(stretchX, 0, skew, stretchY, 0, 0);
  ctx.fill(path, 'evenodd');
  const { data } = ctx.getImageData(0, 0, size, size);
  const available = CENTER_Y - 28;
  for (let row = 0; row < center - available; row++) {
    const upper = row * size;
    const lower = (size - 1 - row) * size;
    for (let x = 0; x < size; x++) {
      if (data[(upper + x) * 4 + 3] || data[(lower + x) * 4 + 3]) {
        return available / (center - row);
      }
    }
  }
  return 1;
}


function makeMaterial(item, angle, fit = false, bend = item.bend ?? null) {
  const art = surface();
  const ctx = art.getContext('2d', { willReadFrequently: true });
  const curve = item.thickness ? barCurve(bend) : null;
  const path = outline(item, false, curve);
  const { stretchX = 1, stretchY = 1, skew = 0 } = item;
  const scale = fit ? fitRotatedOutline(path, angle, stretchX, stretchY, skew) : 1;
  const random = randomSource([...(item.id || item.kind)].reduce((seed, char) => Math.imul(seed, 31) + char.charCodeAt(0), 29));
  ctx.translate(CENTER_X, CENTER_Y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.transform(stretchX, 0, skew, stretchY, 0, 0);
  ctx.save();
  ctx.clip(path, 'evenodd');
  if (curve && bend) drawCurvedBar(ctx, item, random, bend);
  else if (curve) drawBar(ctx, item, random);
  else drawFood(ctx, item, random);
  if (item.id) {
    ctx.save();
    ctx.globalCompositeOperation = 'color';
    ctx.globalAlpha = .68;
    ctx.fillStyle = item.color;
    ctx.fillRect(-270, -180, 540, 360);
    ctx.restore();
  }
  ctx.strokeStyle = '#462e2365';
  ctx.lineWidth = item.thickness && item.thickness <= 15 ? 1.4 : 3;
  ctx.stroke(path);
  ctx.restore();
  const rgba = ctx.getImageData(0, 0, WIDTH, HEIGHT);
  const pixels = new Uint32Array(rgba.data.buffer);
  const mask = [];
  for (let index = 0; index < pixels.length; index++) {
    if (rgba.data[index * 4 + 3] >= 90) mask.push(index);
  }
  const centerline = curve ? transformedCenterline(curve, angle, scale, stretchX, stretchY) : null;
  return { art, pixels, mask, angle, scale, stretchX, stretchY, skew, centerline, outer: item.shape === 'ring' ? outline(item, true) : path };
}
