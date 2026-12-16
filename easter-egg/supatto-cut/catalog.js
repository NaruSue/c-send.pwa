// Each family shares a drawing style. Individual materials vary in size, color and outline.
const catalogFamilies = [
  [
    ['wood', 49, '#a57145', 'ヒノキの角棒|杉の角棒|オークの板|メープルの板|ウォールナットの板|バルサ板|ベニヤの帯|竹ひご|木の丸棒|木製定規'],
    ['steel', 30, '#70899d', 'アルミの丸棒|ステンレスの丸棒|真鍮の丸棒|チタンの丸棒|銀の丸棒|アルミの角棒|アルミの平板|ステンレスの平板|金属定規|鉄道レール模型'],
    ['thread', 13, '#855957', '絹糸|綿糸|毛糸|麻ひも|タコ糸|紙ひも|ロープ|釣り糸|刺しゅう糸|ミシン糸'],
    ['copper', 14, '#92764e', '真鍮線|アルミ線|鉄線|ステンレス線|ビニール被覆線|電源コード|充電ケーブル|結束ワイヤー|ソルダーワイヤー|園芸ワイヤー'],
    ['ribbon', 42, '#7a61af', 'サテンテープ|ギンガムテープ|フェルトの帯|マスキングテープ|布テープ|反射テープ|ゴムバンド|ファスナーの帯|面ファスナーの帯|荷造りバンド'],
    ['plastic', 46, '#538a9b', 'アクリル棒|樹脂定規|透明ストロー|紙ストロー|シリコンチューブ|ビニールホース|ガラス管|樹脂パイプ|鉛筆の芯|樹脂レール'],
    ['chalk', 39, '#8fa778', '白チョーク|パステルの角棒|石けんの角棒|粘土の角棒|紙粘土の棒|和紙の帯|厚紙の帯|スポンジの帯|シリコンの帯|床マットの帯'],
    ['eraser', 53, '#a26a72', 'ゴムの角棒|ピンクの消しゴム|ラメ消しゴム|練り消しの棒|キャンドルの丸棒|ワックスの角棒|コルクの角棒|磁石の帯|緩衝材の帯|発泡スチロールの帯'],
    ['jelly', 44, '#aa6e46', '棒寒天|棒状の水ようかん|うどん１本|そば１本|そうめん１本|シナモンスティック|棒チョコ|プレッツェル棒|チーズスティック|ところてん１本'],
  ],
  [
    ['pizza', 'circle', '#ca6639', 'マルゲリータ|シーフードピザ|きのこピザ|照り焼きピザ|コーンピザ|丸いフォカッチャ|ピタパン|タルト・フランベ|丸いキッシュ|トルティーヤ'],
    ['okonomi', 'circle', '#a57c44', 'ねぎ焼き|チヂミ|丸いたまご焼き|そば粉のガレット|クレープ|インドのドーサ|米粉のおやき|平たいナン|丸いハッシュドポテト|丸いせんべい'],
    ['cake', 'circle', '#d89e9a', 'いちごタルト|ブルーベリータルト|レモンタルト|アップルパイ|パンプキンパイ|チーズケーキ|フルーツタルト|プリンタルト|チョコレートタルト|丸いティラミス'],
    ['pancake', 'ellipse', '#c58847', 'オーバルクッキー|楕円のビスケット|小判せんべい|楕円のラングドシャ|小判型フィナンシェ|楕円のワッフル|バターサブレ|楕円のショートブレッド|小判焼き|楕円のクラッカー'],
    ['castella', 'square', '#c18b51', 'フルーツパウンド|四角いマドレーヌ|ブラウニー|レモンケーキ|角トースト|食パン|ハニートースト|四角いビスケット|ラスク|厚焼きせんべい'],
    ['chocolate', 'square', '#85634f', 'ミルクチョコの板|ホワイトチョコの板|抹茶チョコの板|ルビーチョコの板|格子ワッフル|板状のヌガー|シリアルバー|四角いナッツバー|四角いウエハース|ブロック状のクッキー'],
    ['donut', 'ring', '#c68274', 'リングベーグル|ポンデケージョの輪|グレーズドドーナツ|シナモンドーナツ|抹茶ドーナツ|チョコリング|バニラリング|リングビスケット|揚げリング|オニオンリング'],
    ['cheese', 'triangle', '#d3b96d', '三角チーズ|三角クラッカー|三角サンド|三角もち|三角せんべい|三角ポテト|三角ピザ生地|三角ナチョス|三角クッキー|三角トースト'],
    ['dorayaki', 'polygon', '#ba9662', '六角クッキー|五角せんべい|四角のしょうゆせんべい|六角最中|八角ビスケット|八角ラスク|六角チョコ|五角ワッフル|六角クラッカー|四角のきなこ餅'],
  ],
  [
    ['cucumber', 'cucumber', '#587d40', 'ズッキーニ|長なす|ゴーヤ|青唐辛子|ししとう|とうもろこし|ヤングコーン|オクラ|さやいんげん|絹さや'],
    ['carrot', 'carrot', '#bd8050', '大根|さつまいも|ごぼう|パースニップ|山芋|根しょうが|たけのこ|細い蓮根|ビーツの根|ラディッシュ'],
    ['melon', 'wedge', '#c99456', 'かぼちゃのくし切り|メロンのくし切り|パイナップルの一片|グレープフルーツの切り身|梨のくし切り|リンゴのくし切り|あんずの切り身|白桃のくし切り|レモンのくし切り|ライムのくし切り'],
    ['cabbage', 'leaf', '#71844b', 'レタスの葉|白菜の葉|小松菜の葉|ほうれん草の葉|しその葉|チンゲン菜の葉|ケールの葉|バジルの葉|からし菜の葉|サニーレタス'],
    ['steak', 'steak', '#a45a52', 'サーロイン|ヒレ肉|リブロース|ランプ肉|牛タン|ハラミ|牛もも肉|ラムチョップ|鹿肉ステーキ|合鴨ロース'],
    ['chicken', 'chicken', '#ca8d76', '鶏ささみ|鶏もも肉|鶏手羽元|鶏手羽先|七面鳥の切り身|ローストチキン|鶏チャーシュー|豚ヒレ|豚肩ロース|豚もも肉'],
    ['pork', 'pork', '#b47972', 'ボンレスハム|ロースハム|モルタデッラ|チャーシュー|豚の角煮|牛すじ|皮付き豚バラ|パストラミ|コンビーフ|ミートローフ'],
    ['sausage', 'sausage', '#a96b4a', 'チョリソー|粗びきフランク|白ソーセージ|カレーソーセージ|サラミ|魚肉ソーセージ|長い焼きちくわ|海老の身|イカの足|タコの足'],
    ['salmon', 'salmon', '#ac7468', 'まぐろの切り身|たいの切り身|さばの切り身|ぶりの切り身|かつおのたたき|あじの切り身|ほっけの開き|うなぎの蒲焼き|すずきの切り身|たらの切り身'],
  ],
];

const catalogSounds = [
  [
    'wood wood wood wood wood wood wood wood wood wood',
    'metal metal metal metal metal metal metal metal metal metal',
    'fiber fiber fiber fiber fiber paper fiber fiber fiber fiber',
    'metal metal metal metal resin resin resin metal metal metal',
    'fiber fiber fiber paper fiber resin rubber metal fiber resin',
    'resin resin resin paper rubber rubber glass resin grit resin',
    'grit grit soap clay clay paper paper foam rubber foam',
    'rubber rubber rubber clay wax wax wood metal foam foam',
    'jelly jelly dough dough dough wood brittle brittle cheese jelly',
  ],
  [
    'pizza pizza pizza pizza pizza dough dough pizza pastry dough',
    'dough dough jelly pastry pastry dough dough dough vegetable brittle',
    'pastry pastry pastry pastry pastry cake pastry pastry pastry cake',
    'brittle brittle brittle brittle pastry pastry brittle brittle pastry brittle',
    'cake cake cake cake dough dough dough brittle brittle brittle',
    'brittle brittle brittle brittle pastry chewy chewy brittle brittle brittle',
    'dough pastry pastry pastry pastry pastry brittle brittle pastry vegetable',
    'cheese brittle dough chewy brittle vegetable pizza brittle brittle dough',
    'brittle brittle brittle brittle brittle brittle brittle pastry brittle chewy',
  ],
  [
    'vegetable vegetable vegetable vegetable vegetable vegetable vegetable vegetable vegetable vegetable',
    'vegetable vegetable vegetable vegetable vegetable vegetable vegetable vegetable vegetable vegetable',
    'vegetable fruit fruit fruit fruit fruit fruit fruit fruit fruit',
    'leaf leaf leaf leaf leaf leaf leaf leaf leaf leaf',
    'meat meat meat meat meat meat meat meat meat meat',
    'meat meat meat meat meat meat meat meat meat meat',
    'meat meat meat meat meat meat meat meat meat meat',
    'meat meat meat meat meat fish fish fish fish fish',
    'fish fish fish fish fish fish fish fish fish fish',
  ],
].map(tier => tier.map(family => family.split(' ')));

// [bow, wave] offsets for the materials that bend or are supplied with a curve.
const catalogBends = [
  { 0: [26, 0], 2: [-33, 0], 5: [21, 17], 7: [0, -24], 8: [-32, 13] },
  { 0: [-22, 0], 2: [24, 0], 4: [0, 18], 5: [-18, 0], 9: [43, 0] },
  { 0: [0, 48], 1: [-37, 0], 2: [25, 28], 3: [38, 0], 4: [-25, -34], 5: [0, -39], 6: [-51, 16], 7: [45, 0], 8: [0, 36], 9: [-21, 33] },
  { 0: [-32, 0], 1: [0, 24], 2: [24, 0], 3: [0, -34], 4: [36, 23], 5: [-38, -21], 6: [0, 48], 7: [-30, 0], 8: [0, 30], 9: [42, -16] },
  { 0: [43, 18], 1: [0, 32], 2: [-35, 0], 3: [-22, 22], 4: [54, 0], 5: [0, -36], 6: [-43, 0], 7: [28, 0], 8: [0, -32], 9: [-35, -12] },
  { 2: [22, 0], 3: [0, -19], 4: [-37, 0], 5: [30, -26], 7: [24, 0] },
  { 3: [-23, 11], 4: [39, 0], 5: [0, -27], 6: [22, 18], 7: [-45, 0], 8: [0, 31] },
  { 0: [-35, 0], 3: [27, 20], 8: [0, -28] },
  { 2: [0, 45], 3: [-33, 0], 4: [24, -28], 5: [20, 0], 7: [-16, 0], 9: [-24, 19] },
];


function catalogTone(base, shift) {
  const values = base.slice(1).match(/../g).map(channel => parseInt(channel, 16));
  return '#' + values.map((value, index) => Math.max(0, Math.min(255, value + shift[index]))
    .toString(16).padStart(2, '0')).join('');
}

for (const [tier, families] of catalogFamilies.entries()) {
  for (const [familyIndex, [kind, form, pigment, names]] of families.entries()) {
    for (const [index, name] of names.split('|').entries()) {
      const wave = [0, 19, -21, 29, -13, 12, -8, 21, -27, 7][index];
      const color = catalogTone(pigment, [wave, (index % 4 - 2) * 9, (index % 5 - 2) * 10]);
      const item = {
        name, kind, color,
        sound: catalogSounds[tier][familyIndex][index],
        id: tier + '-' + familyIndex + '-' + index,
        stretchX: .78 + (index * 7 % 10) * .032,
        stretchY: .77 + (index * 3 % 10) * .035,
        skew: tier === 2 ? (index % 5 - 2) * .085 : 0,
      };
      if (tier === 0) {
        item.bend = catalogBends[familyIndex][index] ?? null;
        item.thickness = Math.max(7, form + (index % 5 - 2) * (form < 18 ? 2 : 5));
      } else {
        item.shape = form;
        item.sides = [6, 5, 4, 6, 8, 8, 6, 5, 6, 4][index];
      }
      levels[tier].items.push(item);
    }
  }
}

levels[2].items.push(
  { id: 'mosquito-coil', sound: 'grit', name: '蚊取り線香', kind: 'coil', shape: 'coil', color: '#4d6541', coilTurns: 3.7, coilWidth: 13 },
  { id: 'spiral-candy', sound: 'brittle', name: '渦巻きキャンディ', kind: 'coil', shape: 'coil', color: '#b74e7e', coilTurns: 3, coilWidth: 20 },
  { id: 'spiral-wire', sound: 'metal', name: '渦巻きの針金', kind: 'coil', shape: 'coil', color: '#a36a40', coilTurns: 3.4, coilWidth: 10 },
  { id: 'monstera', name: 'モンステラの葉', kind: 'cabbage', shape: 'monstera', color: '#346f47' },
  { id: 'bitten-cheese', name: 'かじられたチーズ', kind: 'cheese', shape: 'bitten', color: '#dba945' },
);

const masterNames = [
  ['ミルクレープ', 'cake', '#e2b39a'], ['丸いチョコムース', 'cake', '#805649'],
  ['抹茶の丸ケーキ', 'cake', '#759952'], ['丸いバターケーキ', 'pancake', '#c98f4b'],
  ['クアトロフォルマッジ', 'pizza', '#ceaa64'], ['丸いミートパイ', 'dorayaki', '#ba7a43'],
  ['洋梨のタルト', 'cake', '#d3b077'], ['丸いコーヒーゼリー', 'dorayaki', '#795444'],
  ['オレンジの輪切り', 'cheese', '#e49a3c'], ['グレープフルーツの輪切り', 'cheese', '#d9907c'],
  ['ショートケーキの台', 'castella', '#e0ac64'], ['丸い抹茶せんべい', 'dorayaki', '#7f9258'],
];
const masterSounds = ['cake', 'cake', 'cake', 'cake', 'pizza', 'pastry', 'pastry', 'jelly', 'fruit', 'fruit', 'cake', 'brittle'];
for (const [index, [name, kind, color]] of masterNames.entries()) {
  levels[2].items.push({ id: 'master-' + index, name, kind, color, sound: masterSounds[index], shape: 'circle', master: true });
}
