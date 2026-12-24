const qr = require('qrcode-generator');
const fs = require('node:fs');
const path = require('node:path');
const code = qr(0, 'M');
code.addData('https://loose.bz/c-send/');
code.make();
fs.writeFileSync(path.join(__dirname, '..', 'invite-qr.svg'), code.createSvgTag({ cellSize: 6, margin: 24, scalable: true }));
