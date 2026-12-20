let pendingShare = null;

function clearResultShare() {
  pendingShare = null;
  ui.share.hidden = true;
  ui['copy-share'].hidden = true;
  ui['share-status'].textContent = '';
}

function resultImage(outcome, record) {
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 700;
  const ctx = canvas.getContext('2d');
  const stage = isMasterRound() ? '最上級' : levels[state.level].name;
  const rate = outcome.timeout ? '時間切れ' : outcome.rate.toFixed(1) + '％';
  ctx.fillStyle = '#162d27';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#ffaa69';
  ctx.font = '800 26px system-ui, sans-serif';
  ctx.fillText('スパッとカット！', 36, 53);
  ctx.fillStyle = '#f7f1df';
  ctx.font = '800 32px system-ui, sans-serif';
  ctx.fillText(record ? '自己ベスト更新！' : state.item.name + ' · ' + state.count + '等分', 36, 105, 555);
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillText(record
    ? stage + '　クリア ' + record.cleared + ' / ' + record.attempted + '問'
    : stage + '　第' + (state.index + 1) + '問', 36, 137);
  ctx.textAlign = 'right';
  ctx.font = '900 36px system-ui, sans-serif';
  ctx.fillStyle = '#ffaa69';
  ctx.fillText(record ? record.points.toLocaleString('ja-JP') + '点' : rate, 864, record ? 106 : 134);
  ctx.textAlign = 'left';

  const scale = 828 / WIDTH;
  ctx.save();
  ctx.translate(36, 158);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.roundRect(0, 0, WIDTH, HEIGHT, 15);
  ctx.clip();
  ctx.fillStyle = getComputedStyle(board.parentElement).getPropertyValue('--board-color').trim() || '#f1e6ce';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = '#b5a28465';
  for (let y = 10; y < HEIGHT; y += 17) {
    for (let x = 10; x < WIDTH; x += 17) ctx.fillRect(x, y, 1.5, 1.5);
  }
  ctx.shadowColor = '#67492f57';
  ctx.shadowBlur = 13;
  ctx.shadowOffsetY = 7;
  for (const piece of state.pieces) ctx.drawImage(piece.art, piece.x, piece.y);
  ctx.shadowColor = 'transparent';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 18px system-ui, sans-serif';
  for (const marker of ui.pieces.children) {
    const x = parseFloat(marker.style.left) / 100 * WIDTH;
    const y = parseFloat(marker.style.top) / 100 * HEIGHT;
    const width = ctx.measureText(marker.textContent).width + 20;
    ctx.fillStyle = '#1d342c';
    ctx.beginPath();
    ctx.roundRect(x - width / 2, y - 15, width, 30, 15);
    ctx.fill();
    ctx.fillStyle = '#fff9ea';
    ctx.fillText(marker.textContent, x, y + 1);
  }
  ctx.restore();
  if (record) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffaa69';
    ctx.font = '800 22px system-ui, sans-serif';
    ctx.fillText(state.item.name + ' · ' + state.count + '等分', 450, 682, 828);
  }
  return canvas;
}

function prepareResultShare(outcome) {
  clearResultShare();
  const record = state.run.highScore ? resultEntry(state.run) : null;
  if (state.level < 2 && !record) return;

  const title = 'スパッとカット！';
  const text = record
    ? 'スパッとカット！で自己ベスト ' + record.points.toLocaleString('ja-JP') + '点 · クリア ' + record.cleared + ' / ' + record.attempted + '問'
      + '\nc-sendのロゴをすばやく５回タップ／クリックすると遊べます。\nhttps://narusue.github.io/c-send.pwa/'
    : (isMasterRound() ? '最上級' : levels[state.level].name) + ' · ' + state.item.name + ' ' + state.count + '等分';
  const share = { title, text, file: null };
  pendingShare = share;
  ui['copy-share'].hidden = !record;
  try {
    resultImage(outcome, record).toBlob(blob => {
      if (pendingShare !== share) return;
      if (!blob) {
        ui['share-status'].textContent = '画像を作成できませんでした。';
        return;
      }
      const filename = record ? 'supatto-high-score.png' : 'supatto-result.png';
      share.file = new File([blob], filename, { type: 'image/png' });
      ui.share.textContent = record ? '自己ベストを共有' : '画像を共有';
      ui.share.hidden = false;
    }, 'image/png');
  } catch {
    ui['share-status'].textContent = '画像を作成できませんでした。';
  }
}

async function copyRecordShare() {
  const share = pendingShare;
  if (!share || ui['copy-share'].hidden) return;
  try {
    await navigator.clipboard.writeText(share.text);
    if (pendingShare === share) ui['share-status'].textContent = '案内文とリンクをコピーしました。';
  } catch {
    if (pendingShare === share) ui['share-status'].textContent = share.text;
  }
}


function saveResultImage(file) {
  const url = URL.createObjectURL(file);
  const download = document.createElement('a');
  download.href = url;
  download.download = file.name;
  document.body.append(download);
  download.click();
  download.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

async function shareResultImage() {
  const result = pendingShare;
  if (!result?.file) return;
  const { file, title, text } = result;
  if (typeof navigator.share === 'function' && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title, text });
      return;
    } catch (error) {
      if (error.name === 'AbortError') return;
    }
  }
  saveResultImage(file);
}
