const board = document.querySelector('#board');
const context = board.getContext('2d');
board.width = WIDTH;
board.height = HEIGHT;

const ui = Object.fromEntries([
  'round', 'progress', 'material', 'prompt', 'feedback', 'undo', 'next', 'pieces',
  'levels', 'start-panel', 'start', 'timer', 'clock', 'total', 'correct', 'misses',
  'effects-toggle', 'music-toggle', 'history', 'history-empty', 'history-table', 'share', 'copy-share', 'share-status',
].map(id => [id, document.getElementById(id)]));

const SET_SIZE = 10;
const LEVEL_SIZE = 50;
const TOTAL = LEVEL_SIZE * levels.length;
const TIME_LIMIT = 20_000;
const MISS_THRESHOLD = 90;
const STORAGE_KEY = 'supatto-challenge-v1';
const state = { pointer: null, clock: null, restoring: false };

const HISTORY_KEY = 'supatto-history-v1';
const BEST_SCORE_KEY = 'supatto-best-score-v1';

function newRunId() {
  return globalThis.crypto?.randomUUID?.() ?? Date.now() + '-' + Math.random().toString(36).slice(2);
}

function readHistory() {
  try {
    const entries = JSON.parse(localStorage.getItem(HISTORY_KEY));
    return Array.isArray(entries) ? entries : [];
  } catch {
    return [];
  }
}

function scoreSum(scores) {
  return scores.reduce((sum, score) => sum + score.exactRate, 0);
}

function resultEntry(run) {
  const scores = run.scores;
  const elapsed = scores.filter(score => typeof score.elapsed === 'number');
  return {
    id: run.id,
    date: new Date().toISOString(),
    complete: run.phase === 'complete',
    accuracy: scoreSum(scores) / scores.length,
    points: Math.round(scoreSum(scores)),
    cleared: scores.filter(score => !isMiss(score)).length,
    attempted: scores.length,
    seconds: elapsed.length === scores.length
      ? elapsed.reduce((sum, score) => sum + score.elapsed, 0) / scores.length / 1000 : null,
  };
}

function saveHistory(run) {
  const entries = readHistory();
  if (entries.some(entry => entry.id === run.id)) return;
  const entry = resultEntry(run);
  const historicalBest = entries.reduce((best, item) => {
    const points = item.points ?? Math.round(item.accuracy * item.attempted);
    return Number.isFinite(points) ? Math.max(best, points) : best;
  }, 0);
  let previousBest = historicalBest;
  try {
    const stored = Number(localStorage.getItem(BEST_SCORE_KEY));
    if (Number.isFinite(stored)) previousBest = Math.max(previousBest, stored);
  } catch {
    // History is sufficient to detect a new record in this page.
  }
  run.highScore = entry.points > previousBest;
  entries.unshift(entry);
  const recent = entries.slice(0, 10);
  try {
    localStorage.setItem(BEST_SCORE_KEY, String(Math.max(previousBest, entry.points)));
    localStorage.setItem(HISTORY_KEY, JSON.stringify(recent));
  } catch {
    // Show this result for the remainder of the current page visit.
  }
  renderHistory(recent);
}

function renderHistory(entries = readHistory()) {
  ui.history.replaceChildren();
  ui['history-empty'].hidden = entries.length > 0;
  ui['history-table'].hidden = entries.length === 0;
  const dateFormat = new Intl.DateTimeFormat('ja-JP', {
    month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });
  for (const entry of entries) {
    const row = document.createElement('tr');
    const status = entry.complete ? '全150問クリア' : 'ゲームオーバー';
    const values = [dateFormat.format(new Date(entry.date)), entry.accuracy.toFixed(1) + '％',
      entry.cleared + ' / ' + entry.attempted, entry.seconds === null ? '—' : entry.seconds.toFixed(1) + '秒'];
    for (const [index, value] of values.entries()) {
      const cell = document.createElement(index === 0 ? 'th' : 'td');
      cell.textContent = value;
      if (index === 0) {
        cell.scope = 'row';
        cell.title = status;
      }
      row.append(cell);
    }
    ui.history.append(row);
  }
}


function updateAudioButtons() {
  for (const [id, setting] of [['effects-toggle', 'effects'], ['music-toggle', 'music']]) {
    ui[id].setAttribute('aria-pressed', gameAudio[setting]);
  }
}

function updateBgm() {
  const { phase } = state.run;
  const playing = phase === 'active' && state.run.deadline > Date.now();
  if (phase === 'over' || phase === 'complete' || phase === 'ready') stopBgm(false);
  gameAudio.track = playing ? (isMasterRound() ? state.count - 1 : state.level) : null;
  gameAudio.syncMusic();
}


function drawLevel(level) {
  const shuffled = level.items.map((_, index) => index);
  for (let index = shuffled.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[other]] = [shuffled[other], shuffled[index]];
  }
  const finalSet = shuffled.filter(index => level.items[index].master).slice(0, SET_SIZE);
  const regular = shuffled.filter(index => !finalSet.includes(index)).slice(0, LEVEL_SIZE - finalSet.length);
  return [...regular, ...finalSet];
}

function isMasterRound() {
  return state.run.rules === 2 && state.index >= TOTAL - SET_SIZE;
}

function pieceTarget() {
  const position = state.index % SET_SIZE;
  if (!isMasterRound()) return position < 4 ? 2 : 3;
  if (position < 3) return 4;
  return position < 6 ? 5 : 6;
}


function newRun() {
  const decks = levels.map(drawLevel);
  return { id: newRunId(), rules: 2, decks, scores: [], phase: 'ready', deadline: null, angle: null, seconds: 20, swipes: [], orientations: {} };
}

function loadRun() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (stored?.phase === 'ready' && !stored.rules) return newRun();
    if (stored && ['ready', 'active', 'graded', 'over', 'complete'].includes(stored.phase)
      && stored.scores.length <= TOTAL && Array.isArray(stored.swipes)
      && stored.decks.length === levels.length
      && stored.decks.every((deck, tier) => deck.length === LEVEL_SIZE && new Set(deck).size === LEVEL_SIZE
        && deck.every(index => Number.isInteger(index) && levels[tier].items[index]))) return stored;
  } catch {
    // The current game remains usable if browser storage is unavailable.
  }
  return newRun();
}

function saveRun() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.run));
  } catch {
    // The challenge can continue in memory.
  }
}

function renderProgress() {
  const { scores, phase } = state.run;
  const index = state.index;
  const tier = state.level;
  const graded = ['graded', 'over', 'complete'].includes(phase);
  const levelIndex = index % LEVEL_SIZE;
  const setNumber = Math.floor(levelIndex / SET_SIZE) + 1;
  const stageName = isMasterRound() ? '最上級' : levels[tier].name;
  ui.round.textContent = stageName + '　セット ' + setNumber + ' / 5　' + (levelIndex + 1) + ' / 50 問';
  ui.progress.replaceChildren();
  for (let step = 0; step < SET_SIZE; step++) {
    const mark = document.createElement('i');
    const markIndex = index - levelIndex % SET_SIZE + step;
    mark.classList.toggle('active', markIndex < scores.length);
    if (!graded && markIndex === index) mark.classList.add('current');
    ui.progress.append(mark);
  }
  ui.total.textContent = scores.length + ' / ' + TOTAL + ' 問';
  ui.levels.replaceChildren();
  for (const [levelIndex, level] of levels.entries()) {
    const row = document.createElement('div');
    row.className = 'level-row';
    if (levelIndex === tier) row.setAttribute('aria-current', 'step');
    const name = document.createElement('strong');
    name.textContent = level.name;
    const amount = document.createElement('span');
    const finished = Math.max(0, Math.min(LEVEL_SIZE, scores.length - levelIndex * LEVEL_SIZE));
    amount.textContent = finished + ' / ' + LEVEL_SIZE;
    row.append(name, amount);
    ui.levels.append(row);
  }
  ui.correct.textContent = scores.filter(score => score.correct).length + '問';
  ui.misses.textContent = missCount() + ' / 3';
}

function installQuestion() {
  state.lastCountdown = null;
  const { run } = state;
  const graded = ['graded', 'over', 'complete'].includes(run.phase);
  state.index = run.scores.length - (graded ? 1 : 0);
  state.level = Math.floor(state.index / LEVEL_SIZE);
  const itemIndex = run.decks[state.level][state.index % LEVEL_SIZE];
  state.item = levels[state.level].items[itemIndex];
  state.count = pieceTarget();
  ui.prompt.closest('.arena').dataset.split = run.phase === 'ready' ? '' : String(state.count);
  const irregular = state.level === 2;
  if (run.angle === null && run.phase !== 'ready') {
    const fixed = [-.12, .23, -.24, .12, -.27, .18, -.18, .25, -.08, .18];
    let angle = fixed[itemIndex % fixed.length];
    if (irregular) {
      const key = state.item.id || state.item.kind;
      const previous = run.orientations[key];
      angle = previous === undefined ? Math.random() * FULL_TURN
        : (previous + FULL_TURN * (1 + 10 * Math.random()) / 12) % FULL_TURN;
      run.orientations[key] = angle;
    }
    run.angle = angle;
    run.bend = state.item.bend ?? null;
    saveRun();
  }
  state.material = run.phase === 'ready' ? null : makeMaterial(state.item, run.angle, irregular, run.bend ?? null);
  resetCut();
  ui.material.textContent = run.phase === 'ready' ? '' : state.item.name;
  ui.prompt.textContent = run.phase === 'ready' ? '初級からスタート' : state.count + '等分にしよう';
  ui['start-panel'].hidden = run.phase !== 'ready';
  ui.timer.hidden = run.phase === 'ready';
  updateBgm();
  renderProgress();

  if (run.swipes.length) {
    state.restoring = true;
    try {
      for (const [start, end] of run.swipes) cut(start, end);
    } finally {
      state.restoring = false;
    }
  }
  if (graded) displayOutcome(run.scores.at(-1));
  else if (run.phase === 'active') {
    clock();
    if (run.phase === 'active') state.clock = setInterval(clock, 150);
  }
  paint();
}

function resetCut() {
  clearResultShare();
  ui.feedback.removeAttribute('aria-label');
  state.pointer = null;
  state.result = null;
  state.rays = [];
  state.junction = null;
  if (state.material) {
    const { mask, art, centerline } = state.material;
    const length = centerline ? [0, centerline.at(-1).length] : null;
    state.pieces = [{ mask, art, x: 0, y: 0, length }];
  } else {
    state.pieces = [];
  }
  ui.pieces.replaceChildren();
  ui.next.hidden = true;
  ui.undo.hidden = state.run.phase !== 'active';
  ui.undo.disabled = true;
  if (state.run.phase === 'ready') ui.feedback.textContent = '300種類以上から出題。10問ずつ、各級50問。';
  else updateCutHint();
  paint();
}

function beginQuestion() {
  clearInterval(state.clock);
  Object.assign(state.run, { phase: 'active', deadline: Date.now() + TIME_LIMIT, angle: null, seconds: 20, swipes: [] });
  installQuestion();
}

function isMiss(score) {
  return score.missed ?? (score.exactRate < 70 || score.timeout);
}

function missCount() {
  return state.run.scores.reduce((count, score) => {
    if (isMiss(score)) return count + 1;
    return score.recovered ? Math.max(0, count - 1) : count;
  }, 0);
}

function showTime(seconds) {
  ui.clock.textContent = seconds;
  ui.timer.classList.toggle('urgent', seconds <= 5);
}

function clock() {
  if (state.run.phase !== 'active') return false;
  const milliseconds = state.run.deadline - Date.now();
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  showTime(seconds);
  if (seconds >= 1 && seconds <= 5 && seconds !== state.lastCountdown) {
    state.lastCountdown = seconds;
    gameAudio.countdown(seconds);
  }
  if (milliseconds > 0) return true;
  state.pointer = null;
  paint();
  grade({ rate: 0, exactRate: 0, correct: false, timeout: true });
  return false;
}


function updateCutHint(message) {
  ui.feedback.removeAttribute('aria-label');
  const remaining = state.count - state.pieces.length;
  if (isMasterRound()) {
    ui.feedback.textContent = message || state.pieces.length + ' / ' + state.count + '片。１本の線で複数のピースを切れます。';
    return;
  }
  const hint = state.pieces.length > 1
    ? 'あと' + remaining + '回。ピースをひとつ切ろう。'
    : state.run.bend ? '曲がりに沿った長さをそろえよう。'
      : supportsRadialCut() ? '切れ目をつないで３本。または端から端へ２回。' : '指かマウスで、端から端までドラッグ。';
  ui.feedback.textContent = message || hint;
}

function paint() {
  context.clearRect(0, 0, WIDTH, HEIGHT);
  context.save();
  context.shadowColor = '#67492f57';
  context.shadowBlur = 14;
  context.shadowOffsetY = 10;
  for (const piece of state.pieces) context.drawImage(piece.art, piece.x, piece.y);
  context.restore();
  paintPartialCuts();
  const drag = state.pointer;
  if (!drag) return;
  context.setLineDash([9, 6]);
  context.lineCap = 'round';
  context.beginPath();
  context.moveTo(drag.start.x, drag.start.y);
  context.lineTo(drag.end.x, drag.end.y);
  context.strokeStyle = '#fff7df';
  context.lineWidth = 5;
  context.stroke();
  context.setLineDash([]);
  context.strokeStyle = '#284a3c';
  context.lineWidth = 2.5;
  context.stroke();
}

function point(event) {
  const rect = board.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * WIDTH / rect.width,
    y: (event.clientY - rect.top) * HEIGHT / rect.height,
  };
}

function lineBetween(start, end) {
  const run = end.x - start.x;
  const rise = end.y - start.y;
  const distance = Math.hypot(run, rise);
  return { start, dx: run / distance, dy: rise / distance, distance };
}

function partition(piece, line) {
  const negative = [];
  const positive = [];
  const { dx, dy, start, distance } = line;
  let near = Infinity;
  let far = -Infinity;
  for (const index of piece.mask) {
    const x = index % WIDTH + .5 + piece.x - start.x;
    const y = Math.floor(index / WIDTH) + .5 + piece.y - start.y;
    const side = dx * y - dy * x;
    if (side < 0) negative.push(index);
    else positive.push(index);
    if (Math.abs(side) <= .76) {
      const along = dx * x + dy * y;
      near = Math.min(near, along);
      far = Math.max(far, along);
    }
  }
  if (far < 0 || near > distance || far === -Infinity) return null;
  return { negative, positive, complete: near >= -.72 && far <= distance + .72 };
}

function connected(mask) {
  const membership = new Uint8Array(WIDTH * HEIGHT);
  for (const index of mask) membership[index] = 1;
  const queue = new Int32Array(mask.length);
  queue[0] = mask[0];
  membership[queue[0]] = 0;
  let tail = 1;
  for (let head = 0; head < tail; head++) {
    const current = queue[head];
    for (const offset of [-WIDTH, -1, 1, WIDTH]) {
      const index = current + offset;
      if (membership[index] === 1) {
        membership[index] = 0;
        queue[tail++] = index;
      }
    }
  }
  return tail === mask.length;
}

function measureLength(piece, line) {
  const { start, dx, dy, distance } = line;
  const [min, max] = piece.length;
  const points = state.material.centerline;
  let cutPoint = null;
  function offset(point) {
    return {
      x: point.x + piece.x - start.x,
      y: point.y + piece.y - start.y,
    };
  }
  for (let index = 1; index < points.length; index++) {
    const before = points[index - 1];
    const after = points[index];
    if (after.length <= min || before.length >= max) continue;
    const a = offset(before);
    const b = offset(after);
    const aSide = dx * a.y - dy * a.x;
    const bSide = dx * b.y - dy * b.x;
    if ((aSide < 0) === (bSide < 0)) continue;
    const fraction = -aSide / (bSide - aSide);
    const position = before.length + fraction * (after.length - before.length);
    if (position <= min + 1 || position >= max - 1) continue;
    const along = dx * (a.x + fraction * (b.x - a.x)) + dy * (a.y + fraction * (b.y - a.y));
    if (along < 0 || along > distance) continue;
    if (cutPoint) return null;
    cutPoint = { position, forward: aSide < 0 };
  }
  if (!cutPoint) return null;
  const first = [min, cutPoint.position];
  const last = [cutPoint.position, max];
  return cutPoint.forward ? [first, last] : [last, first];
}


function newPiece(source, mask, sign, line, length, gap = 5) {
  const art = surface();
  const ctx = art.getContext('2d');
  const buffer = ctx.createImageData(WIDTH, HEIGHT);
  const pixels = new Uint32Array(buffer.data.buffer);
  for (const index of mask) pixels[index] = state.material.pixels[index];
  ctx.putImageData(buffer, 0, 0);
  return {
    art, mask, length,
    x: source.x - sign * line.dy * gap,
    y: source.y + sign * line.dx * gap,
  };
}

function supportsRadialCut() {
  return state.level === 1 && state.count === 3 && state.pieces.length === 1;
}

function paintPartialCuts() {
  if (!state.junction || state.result !== null) return;
  for (const ray of state.rays) {
    const draw = p => {
      p.moveTo(state.junction.x, state.junction.y);
      p.lineTo(ray.end.x, ray.end.y);
    };
    stroke(context, '#fff6d9', 4, draw);
    stroke(context, '#284a3c', 2, draw);
  }
}

function insideOutline(point) {
  const { angle, outer, scale, stretchX, stretchY, skew } = state.material;
  const x = (point.x - CENTER_X) / scale;
  const y = (point.y - CENTER_Y) / scale;
  const localY = (y * Math.cos(angle) - x * Math.sin(angle)) / stretchY;
  const localX = (x * Math.cos(angle) + y * Math.sin(angle) - skew * localY) / stretchX;
  return context.isPointInPath(outer, localX, localY);
}

function finishRadialCut(source, rays, junction) {
  const sectors = [[], [], []];
  const sorted = rays.map(ray => ray.angle).sort((a, b) => a - b);
  for (const pixel of source.mask) {
    const angle = Math.atan2(Math.floor(pixel / WIDTH) + .5 - junction.y, pixel % WIDTH + .5 - junction.x);
    const boundary = sorted.findIndex(rayAngle => angle < rayAngle);
    sectors[boundary <= 0 ? 2 : boundary - 1].push(pixel);
  }
  if (sectors.some(mask => mask.length < 12 || !connected(mask))) return false;
  state.pieces = sectors.map((mask, index) => {
    const nextAngle = index === 2 ? sorted[0] + FULL_TURN : sorted[index + 1];
    const mid = (sorted[index] + nextAngle) / 2;
    return newPiece(source, mask, 1, { dx: Math.sin(mid), dy: -Math.cos(mid) }, null);
  });
  showScore();
  return true;
}

function tryRadialCut(start, end) {
  if (!supportsRadialCut()) return null;
  const startInside = insideOutline(start);
  const endInside = insideOutline(end);
  if (!state.junction && startInside === endInside) return null;

  const [inner, outer] = startInside ? [start, end] : [end, start];
  const junction = state.junction ?? inner;
  if ((!startInside && !endInside) || Math.hypot(inner.x - junction.x, inner.y - junction.y) > 18) {
    updateCutHint('最初の切れ目の端に線をつなごう。');
    return false;
  }
  if (startInside && endInside) {
    updateCutHint('線は素材の外側まで引こう。');
    return false;
  }

  const line = lineBetween(junction, outer);
  if (line.distance < 20) return false;
  const source = state.pieces[0];
  let far = -Infinity;
  for (const pixel of source.mask) {
    const x = pixel % WIDTH + .5 - junction.x;
    const y = Math.floor(pixel / WIDTH) + .5 - junction.y;
    const along = line.dx * x + line.dy * y;
    if (along >= 0 && Math.abs(line.dx * y - line.dy * x) <= .76) far = Math.max(far, along);
  }
  if (far === -Infinity || far > line.distance + .72) {
    updateCutHint('線は素材の外側まで引こう。');
    return false;
  }
  const angle = Math.atan2(line.dy, line.dx);
  if (state.rays.some(ray => {
    const difference = Math.abs(ray.angle - angle);
    return Math.min(difference, FULL_TURN - difference) < .12;
  })) {
    updateCutHint('前の線と重ならない方向に切ろう。');
    return false;
  }

  const rays = [...state.rays, {
    angle,
    end: { x: junction.x + line.dx * far, y: junction.y + line.dy * far },
  }];
  if (rays.length === 3 && !finishRadialCut(source, rays, junction)) {
    updateCutHint('３つのピースができるように、別の方向から切ろう。');
    return false;
  }
  state.junction = junction;
  state.rays = rays;
  ui.undo.disabled = false;
  if (rays.length < 3) updateCutHint('最初の切れ目につなげよう。あと' + (3 - rays.length) + '本。');
  return true;
}


function separateStroke(piece, line) {
  const labels = new Uint8Array(WIDTH * HEIGHT);
  const barrier = [];
  const { start, dx, dy, distance } = line;
  for (const pixel of piece.mask) {
    const x = pixel % WIDTH + .5 + piece.x - start.x;
    const y = Math.floor(pixel / WIDTH) + .5 + piece.y - start.y;
    const along = x * dx + y * dy;
    if (along >= -.5 && along <= distance + .5 && Math.abs(dx * y - dy * x) <= .85) {
      barrier.push(pixel);
    } else {
      labels[pixel] = 1;
    }
  }
  if (!barrier.length) return null;
  const offsets = [-WIDTH, -1, 1, WIDTH];
  const regions = [];
  for (const startPixel of piece.mask) {
    if (labels[startPixel] !== 1) continue;
    if (regions.length === 2) return { complete: false };
    const id = regions.length + 2;
    const region = [startPixel];
    labels[startPixel] = id;
    for (let index = 0; index < region.length; index++) {
      for (const offset of offsets) {
        const neighbor = region[index] + offset;
        if (labels[neighbor] === 1) {
          labels[neighbor] = id;
          region.push(neighbor);
        }
      }
    }
    regions.push(region);
  }
  if (regions.length !== 2 || regions.some(region => region.length < 12)) return { complete: false };
  // Assign pixels on the cut to an adjacent fragment so no area is lost.
  while (barrier.length) {
    const previousSize = barrier.length;
    for (let index = barrier.length - 1; index >= 0; index--) {
      const pixel = barrier[index];
      const neighbor = offsets.find(offset => labels[pixel + offset] >= 2);
      if (neighbor === undefined) continue;
      labels[pixel] = labels[pixel + neighbor];
      regions[labels[pixel] - 2].push(pixel);
      barrier[index] = barrier[barrier.length - 1];
      barrier.pop();
    }
    if (barrier.length === previousSize) return { complete: false };
  }
  return { complete: true, negative: regions[0], positive: regions[1] };
}

function cutCoil(line) {
  const touched = [];
  for (const [index, piece] of state.pieces.entries()) {
    const split = separateStroke(piece, line);
    if (split) touched.push({ index, piece, ...split });
  }
  if (touched.length !== 1 || !touched[0].complete) {
    updateCutHint('渦のすきまから隣のすきまへ、１周分だけ横切ろう。');
    return false;
  }
  const hit = touched[0];
  // Shift along the cut's normal, with the two fragments on opposite sides.
  const first = hit.negative.reduce((sum, pixel) => sum + (pixel % WIDTH) * -line.dy + Math.floor(pixel / WIDTH) * line.dx, 0) / hit.negative.length;
  const second = hit.positive.reduce((sum, pixel) => sum + (pixel % WIDTH) * -line.dy + Math.floor(pixel / WIDTH) * line.dx, 0) / hit.positive.length;
  const sign = first < second ? -1 : 1;
  state.pieces.splice(hit.index, 1,
    newPiece(hit.piece, hit.negative, sign, line, null, 2),
    newPiece(hit.piece, hit.positive, -sign, line, null, 2));
  ui.undo.disabled = false;
  if (state.pieces.length === state.count) showScore();
  else updateCutHint('あと１回。渦の１周分だけ横切ろう。');
  return true;
}


function cut(start, end) {
  const radialResult = tryRadialCut(start, end);
  if (radialResult !== null) return radialResult;
  const line = lineBetween(start, end);
  if (line.distance < 7) return false;
  if (state.item.shape === 'coil') return cutCoil(line);
  const master = isMasterRound();
  const hits = [];
  for (const [index, piece] of state.pieces.entries()) {
    const split = partition(piece, line);
    if (split && (!master || Math.min(split.negative.length, split.positive.length) >= 12)) {
      hits.push({ index, piece, ...split });
    }
  }
  if (!master && hits.length > 1) {
    updateCutHint('一度に切れるのは1ピース。間のすきまを使おう。');
    return false;
  }
  if (!hits.length || hits.some(hit => !hit.complete || Math.min(hit.negative.length, hit.positive.length) < 12)) {
    updateCutHint('対象の外側から、反対側の外まで線を引こう。');
    return false;
  }
  if (state.pieces.length + hits.length > state.count) {
    updateCutHint('ピースが多くなりすぎるので、少ない枚数を横切ろう。');
    return false;
  }
  const cuts = [];
  for (const hit of hits) {
    const lengths = state.item.thickness ? measureLength(hit.piece, line) : [null, null];
    if (!lengths) {
      updateCutHint('棒や糸は、長さが分かれる向きに切ろう。');
      return false;
    }
    if (!connected(hit.negative) || !connected(hit.positive)) {
      updateCutHint('一度のカットで各ピースが2つに分かれるように切ろう。');
      return false;
    }
    cuts.push({ ...hit, lengths });
  }
  for (const { index, piece, negative, positive, lengths } of cuts.reverse()) {
    const gap = master ? 2 : 5;
    state.pieces.splice(index, 1,
      newPiece(piece, negative, -1, line, lengths[0], gap),
      newPiece(piece, positive, 1, line, lengths[1], gap));
  }
  ui.undo.disabled = false;
  if (state.pieces.length === state.count) showScore();
  else updateCutHint();
  return true;
}


function percentages() {
  const values = state.pieces.map(piece => state.item.thickness
    ? piece.length[1] - piece.length[0] : piece.mask.length);
  const total = values.reduce((sum, size) => sum + size, 0);
  return values.map(value => value / total);
}

function showScore() {
  const fractions = percentages();
  const target = 1 / state.count;
  const deficit = fractions.reduce((sum, ratio) => sum + Math.max(0, target - ratio), 0);
  const exactRate = Math.max(0, Math.min(100, 100 * (1 - deficit / (1 - target))));
  const rate = Math.floor((exactRate + 1e-9) * 10) / 10;
  const values = fractions.map(ratio => (ratio * 100).toFixed(1) + '%');
  const biggestDifference = Math.max(...fractions.map(ratio => Math.abs(ratio - target)));
  const correct = biggestDifference < .03 - 1e-10;
  const nearPerfect = biggestDifference <= .005 + 1e-10;
  state.result = rate;
  ui.pieces.replaceChildren();
  for (const [index, piece] of state.pieces.entries()) {
    let x = 0;
    let y = 0;
    for (const pixel of piece.mask) {
      x += pixel % WIDTH;
      y += Math.floor(pixel / WIDTH);
    }
    const marker = document.createElement('span');
    marker.textContent = values[index];
    marker.style.left = ((x / piece.mask.length + piece.x) / WIDTH * 100) + '%';
    marker.style.top = ((y / piece.mask.length + piece.y) / HEIGHT * 100) + '%';
    ui.pieces.append(marker);
  }
  if (!state.restoring) grade({ rate, exactRate, correct, nearPerfect, timeout: false, values });
}

function grade(outcome) {
  const { run } = state;
  clearInterval(state.clock);
  run.seconds = outcome.timeout ? 0 : Math.max(0, Math.ceil((run.deadline - Date.now()) / 1000));
  outcome.elapsed = outcome.timeout ? TIME_LIMIT : Math.min(TIME_LIMIT, Math.max(0, TIME_LIMIT - (run.deadline - Date.now())));
  outcome.missed = outcome.timeout || outcome.exactRate < MISS_THRESHOLD;
  if (outcome.missed) outcome.correct = false;
  outcome.recovered = outcome.nearPerfect === true && missCount() > 0;
  run.scores.push(outcome);
  run.phase = missCount() >= 3 ? 'over' : run.scores.length === TOTAL ? 'complete' : 'graded';
  if (run.phase === 'over' || run.phase === 'complete') saveHistory(run);
  saveRun();
  displayOutcome(outcome);
  const delay = outcome.timeout ? .025 : .15;
  if (run.phase === 'over') gameAudio.result('over', delay);
  else if (run.phase === 'complete') gameAudio.result('cleared', delay);
  else if (outcome.recovered) gameAudio.result('recovered', delay);
  else if (outcome.correct) gameAudio.result('correct', delay);
  else gameAudio.result(isMiss(outcome) ? 'missed' : 'near', delay);
}

function displayOutcome(outcome) {
  const { scores, phase, seconds } = state.run;
  const number = scores.length;
  const over = phase === 'over';
  const complete = phase === 'complete';
  const correct = scores.filter(score => score.correct).length;
  const failed = isMiss(outcome);
  const result = outcome.timeout ? '時間切れ' : outcome.rate.toFixed(1) + '％';
  let message = failed ? 'ミス ' + missCount() + '回目' : outcome.correct ? '正解！' : 'おしい！';
  if (outcome.nearPerfect) message = outcome.recovered ? 'ぴったり！ ミスを１つ回復' : 'ぴったり！';
  let nextLabel = '次のお題 →';
  showTime(seconds);
  ui.undo.hidden = true;
  if (over || complete) {
    ui.prompt.textContent = over ? 'ゲームオーバー' : '全150問クリア！';
    const points = Math.round(scoreSum(scores)).toLocaleString('ja-JP');
    message += '　' + (state.run.highScore ? '自己ベスト ' : '合計 ') + points + '点　正解 ' + correct + ' / ' + number + '問';
    nextLabel = 'もう一度 ↻';
  } else if (number % SET_SIZE === 0) {
    const setCorrect = scores.slice(-SET_SIZE).filter(score => score.correct).length;
    message += '　このセットの正解 ' + setCorrect + ' / ' + SET_SIZE + '問';
    if (number % LEVEL_SIZE === 0) {
      ui.prompt.textContent = levels[state.level].name + 'クリア！';
      nextLabel = levels[state.level + 1].name + 'へ →';
    } else {
      nextLabel = state.run.rules === 2 && number === TOTAL - SET_SIZE ? '最上級へ →' : '次の10問へ →';
    }
  }
  const emphasis = document.createElement('strong');
  emphasis.textContent = result;
  ui.feedback.replaceChildren(emphasis, '　' + message);
  ui.feedback.setAttribute('aria-label', result + '。' + (outcome.values?.join('、') || '') + '。' + message);
  ui.next.textContent = nextLabel;
  ui.next.hidden = false;
  prepareResultShare(outcome);
  updateBgm();
  renderProgress();
}

board.addEventListener('pointerdown', event => {
  if (state.pointer || !event.isPrimary || event.button !== 0 || !clock()) return;
  void gameAudio.unlock();
  const start = point(event);
  state.pointer = { id: event.pointerId, start, end: start };
  board.setPointerCapture(event.pointerId);
  paint();
});
board.addEventListener('pointermove', event => {
  if (state.pointer?.id !== event.pointerId) return;
  state.pointer.end = point(event);
  paint();
});
board.addEventListener('pointerup', event => {
  if (state.pointer?.id !== event.pointerId) return;
  const { start } = state.pointer;
  state.pointer = null;
  if (clock()) {
    const swipe = [start, point(event)];
    state.run.swipes.push(swipe);
    if (cut(...swipe)) gameAudio.cut(state.item);
    else state.run.swipes.pop();
    saveRun();
  }
  paint();
});
function cancelDrag(event) {
  if (state.pointer?.id !== event.pointerId) return;
  state.pointer = null;
  paint();
}
board.addEventListener('pointercancel', cancelDrag);
board.addEventListener('lostpointercapture', cancelDrag);
ui.undo.addEventListener('click', () => {
  if (!clock()) return;
  state.run.swipes = [];
  saveRun();
  resetCut();
});
ui.start.addEventListener('click', () => {
  void gameAudio.unlock();
  beginQuestion();
});
ui['effects-toggle'].addEventListener('click', () => {
  gameAudio.toggle('effects');
  updateAudioButtons();
});
ui['music-toggle'].addEventListener('click', () => {
  gameAudio.toggle('music');
  updateAudioButtons();
});
ui.share.addEventListener('click', shareResultImage);
ui['copy-share'].addEventListener('click', copyRecordShare);
ui.next.addEventListener('click', () => {
  void gameAudio.unlock();
  if (state.run.phase === 'over' || state.run.phase === 'complete') {
    state.run = newRun();
    saveRun();
    installQuestion();
  } else if (state.run.phase === 'graded') {
    beginQuestion();
  }
});
window.addEventListener('pagehide', () => {
  gameAudio.track = null;
  stopBgm(false);
  gameAudio.context?.suspend().catch(() => {});
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) clock();
  gameAudio.syncMusic();
});

state.run = loadRun();
if (!state.run.id) {
  state.run.id = newRunId();
  saveRun();
}
updateAudioButtons();
renderHistory();
installQuestion();
