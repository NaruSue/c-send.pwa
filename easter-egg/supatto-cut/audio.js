const cutSoundProfiles = {
  // Noise layers: filter, frequency, resonance, level, duration, offset.
  wood: { noise: [['bandpass', 1100, .7, .34, .085, 0], ['highpass', 2050, .7, .12, .045, .013]], tones: [[280, 140, .15, .052, 0]] },
  fiber: { noise: [['highpass', 3600, .7, .25, .044, 0]], tones: [[1300, 900, .05, .026, 0]] },
  paper: { noise: [['bandpass', 3550, .6, .31, .108, 0], ['highpass', 4300, .7, .12, .055, .033]] },
  metal: { noise: [['highpass', 4150, .7, .23, .056, 0]], tones: [[1580, 1410, .15, .135, .008], [2840, 2670, .065, .075, .01], [940, 890, .08, .10, 0]] },
  resin: { noise: [['bandpass', 2270, 1.1, .34, .077, 0]], tones: [[900, 490, .13, .049, 0]] },
  rubber: { noise: [['bandpass', 1260, 1.1, .19, .102, 0]], tones: [[410, 200, .15, .081, 0]] },
  grit: { noise: [['bandpass', 1780, .8, .41, .13, 0], ['highpass', 3900, .7, .12, .05, .025]] },
  soap: { noise: [['bandpass', 1600, 1.45, .29, .125, 0]], tones: [[480, 280, .08, .075, .017]] },
  clay: { noise: [['lowpass', 880, .7, .27, .12, 0]], tones: [[245, 118, .15, .072, .013]] },
  foam: { noise: [['bandpass', 2100, 1.4, .26, .135, 0], ['bandpass', 950, 1.7, .13, .045, .044]] },
  wax: { noise: [['bandpass', 1560, .8, .28, .07, 0]], tones: [[500, 330, .06, .058, .014]] },
  jelly: { noise: [['lowpass', 620, .7, .24, .12, 0]], tones: [[470, 145, .14, .094, .02]] },
  dough: { noise: [['lowpass', 1100, .7, .31, .117, 0], ['bandpass', 530, .9, .08, .086, .02]], tones: [[240, 140, .08, .063, .017]] },
  brittle: { noise: [['highpass', 2900, .8, .44, .039, 0], ['bandpass', 1750, 1.15, .24, .075, .016]], tones: [[1000, 510, .12, .042, 0]] },
  glass: { noise: [['highpass', 4400, .7, .21, .065, 0]], tones: [[2450, 2290, .12, .105, .005], [3500, 3390, .06, .08, .007]] },
  cheese: { noise: [['lowpass', 1200, .7, .25, .093, 0], ['bandpass', 2350, 1.1, .10, .04, .018]], tones: [[410, 270, .10, .055, .011]] },
  pizza: { noise: [['highpass', 2950, .7, .30, .047, 0], ['lowpass', 1430, .8, .38, .135, .028]], tones: [[455, 195, .13, .079, .029]] },
  pastry: { noise: [['bandpass', 2700, .85, .34, .08, 0], ['lowpass', 1260, .75, .18, .12, .024]] },
  cake: { noise: [['lowpass', 960, .85, .27, .12, 0]], tones: [[290, 180, .10, .07, .026]] },
  chewy: { noise: [['bandpass', 950, .85, .21, .114, 0]], tones: [[560, 195, .11, .115, .016]] },
  vegetable: { noise: [['highpass', 2520, .7, .39, .067, 0], ['bandpass', 1370, 1.35, .29, .091, .025]], tones: [[570, 270, .09, .05, .012]] },
  leaf: { noise: [['highpass', 2810, .8, .29, .066, 0], ['bandpass', 3400, 1.0, .23, .11, .027]] },
  fruit: { noise: [['bandpass', 2040, .8, .24, .068, 0], ['lowpass', 1050, .75, .24, .122, .023]], tones: [[400, 170, .13, .065, .025]] },
  meat: { noise: [['lowpass', 790, .75, .39, .14, 0], ['bandpass', 1110, 1.0, .21, .085, .036]], tones: [[205, 100, .16, .1, .016]] },
  fish: { noise: [['bandpass', 1120, .95, .24, .125, 0], ['lowpass', 660, .75, .22, .103, .018]], tones: [[340, 124, .15, .079, .015]] },
};

const baseCutSounds = {
  wood: 'wood', bamboo: 'wood', thread: 'fiber', ribbon: 'fiber', steel: 'metal', copper: 'metal',
  chalk: 'grit', plastic: 'resin', eraser: 'rubber', jelly: 'jelly',
  pizza: 'pizza', okonomi: 'dough', cake: 'cake', cheese: 'cheese', castella: 'cake',
  chocolate: 'brittle', dorayaki: 'dough', baum: 'cake', pancake: 'dough', donut: 'pastry',
  cucumber: 'vegetable', carrot: 'vegetable', melon: 'fruit', cabbage: 'leaf',
  steak: 'meat', chicken: 'meat', pork: 'meat', bacon: 'meat', sausage: 'meat', salmon: 'fish',
};

function soundFor(item) {
  return item.sound || baseCutSounds[item.kind];
}

function makeNoise(context) {
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * .24), context.sampleRate);
  const noise = buffer.getChannelData(0);
  const random = randomSource(2479);
  for (let i = 0; i < noise.length; i++) noise[i] = random() * 2 - 1;
  return buffer;
}

function transient(context, output, now, level, duration) {
  const gain = context.createGain();
  gain.gain.setValueAtTime(.0001, now);
  gain.gain.exponentialRampToValueAtTime(level, now + .004);
  gain.gain.exponentialRampToValueAtTime(.0001, now + duration);
  gain.connect(output);
  return gain;
}

function synthesizeCut(context, output, noise, item, now) {
  const profile = cutSoundProfiles[soundFor(item)];
  if (!profile) return;
  let hash = 0;
  for (const char of item.name) hash = (Math.imul(hash, 37) + char.charCodeAt(0)) >>> 0;
  const pitch = .91 + (hash % 19) / 100;
  for (const [type, frequency, resonance, level, duration, offset] of profile.noise) {
    const source = context.createBufferSource();
    source.buffer = noise;
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency * pitch;
    filter.Q.value = resonance;
    const start = now + offset;
    source.connect(filter).connect(transient(context, output, start, level, duration));
    source.start(start, (hash % 22) / 1000, duration);
  }
  for (const [frequency, end, level, duration, offset] of profile.tones || []) {
    const oscillator = context.createOscillator();
    const start = now + offset;
    oscillator.frequency.setValueAtTime(frequency * pitch, start);
    oscillator.frequency.exponentialRampToValueAtTime(end * pitch, start + duration);
    oscillator.connect(transient(context, output, start, level, duration));
    oscillator.start(start);
    oscillator.stop(start + duration);
  }
}

function synthesizeCountdown(context, output, seconds) {
  const now = context.currentTime + .009;
  const oscillator = context.createOscillator();
  oscillator.frequency.value = seconds === 1 ? 1010 : 750;
  const duration = seconds === 1 ? .12 : .075;
  oscillator.connect(transient(context, output, now, .23, duration));
  oscillator.start(now);
  oscillator.stop(now + duration);
}

const resultCues = {
  correct: [[76, 0, .10], [81, .062, .14]],
  recovered: [[72, 0, .10], [76, .065, .105], [81, .13, .19]],
  cleared: [[72, 0, .12], [76, .075, .13], [79, .15, .15], [84, .23, .26], [79, .23, .24]],
  near: [[69, 0, .105], [67, .056, .13]],
  missed: [[65, 0, .12], [59, .078, .17]],
  over: [[62, 0, .13], [58, .10, .16], [53, .20, .18], [46, .31, .31]],
};

function synthesizeResult(context, output, cue, now) {
  const notes = resultCues[cue];
  if (!notes) return;
  for (const [midi, offset, duration] of notes) {
    const frequency = 440 * 2 ** ((midi - 69) / 12);
    musicNote(context, output, cue === 'over' || cue === 'missed' ? 'triangle' : 'sine', frequency, cue === 'near' ? .14 : .21, now + offset, duration, .008);
  }
}


function audioSetting(name) {
  try {
    return localStorage.getItem('supatto-audio-' + name) !== 'off';
  } catch {
    return true;
  }
}

const gameAudio = {
  effects: audioSetting('effects'),
  music: audioSetting('music'),
  context: null,
  track: null,

  async unlock() {
    if (!this.effects && !this.music) return;
    try {
      if (!this.context) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        this.context = new Audio();
        this.effectsBus = this.context.createGain();
        this.effectsBus.gain.value = this.effects ? .62 : 0;
        this.effectsBus.connect(this.context.destination);
        this.noise = makeNoise(this.context);
      }
      if (this.context.state !== 'running') await this.context.resume();
      this.syncMusic();
    } catch {
      // The game stays playable if device audio is unavailable.
    }
  },

  toggle(name) {
    this[name] = !this[name];
    try {
      localStorage.setItem('supatto-audio-' + name, this[name] ? 'on' : 'off');
    } catch {
      // The selection still applies until reload.
    }
    if (this.effectsBus) {
      this.effectsBus.gain.setTargetAtTime(this.effects ? .62 : 0, this.context.currentTime, .008);
    }
    this.syncMusic();
    if (this[name]) void this.unlock();
  },

  cut(item) {
    if (this.effects && this.context?.state === 'running') {
      synthesizeCut(this.context, this.effectsBus, this.noise, item, this.context.currentTime + .009);
    }
  },

  result(cue, delay) {
    if (this.effects && this.context?.state === 'running') {
      synthesizeResult(this.context, this.effectsBus, cue, this.context.currentTime + delay);
    }
  },

  countdown(seconds) {
    if (this.effects && !document.hidden && this.context?.state === 'running') {
      synthesizeCountdown(this.context, this.effectsBus, seconds);
    }
  },

  syncMusic() {
    if (!this.music || this.track === null || document.hidden || this.context?.state !== 'running') {
      stopBgm();
      return;
    }
    playBgm(this.context, this.track);
  },
};
