const bgmTracks = [
  { name: '初級', bpm: 104, root: 60, scale: [0, 2, 4, 5, 7, 9, 11], chords: [0, 3, 4, 0, 5, 3, 4, 0],
    lead: 'sine', bass: 'triangle', motif: [0, null, 2, null, 4, 5, 4, null, 2, null, 1, 2, 4, null, 2, null], style: 0 },
  { name: '中級', bpm: 116, root: 62, scale: [0, 2, 3, 5, 7, 9, 10], chords: [0, 3, 0, 4, 0, 6, 3, 4],
    lead: 'triangle', bass: 'sine', motif: [4, null, 2, 0, null, 2, 5, null, 3, 4, null, 2, null, 1, 0, null], style: 1 },
  { name: '上級', bpm: 125, root: 57, scale: [0, 2, 3, 5, 7, 8, 10], chords: [0, 5, 2, 4, 0, 6, 5, 4],
    lead: 'triangle', bass: 'triangle', motif: [0, 2, null, 4, 7, null, 4, 2, 5, 4, 2, null, 1, null, 2, 0], style: 2 },
  { name: '４等分', bpm: 130, root: 65, scale: [0, 2, 4, 6, 7, 9, 11], chords: [0, 1, 5, 4, 3, 1, 4, 0],
    lead: 'triangle', bass: 'sine', motif: [4, 2, 0, null, 2, null, 4, 6, 7, null, 6, 4, 2, 4, null, 2], style: 3 },
  { name: '５等分', bpm: 138, root: 58, scale: [0, 1, 3, 5, 7, 8, 10], chords: [0, 1, 0, 6, 3, 4, 1, 4],
    lead: 'square', bass: 'triangle', motif: [0, null, 2, 4, null, 2, 1, null, 4, 5, 4, null, 2, 1, null, 2], style: 4 },
  { name: '６等分', bpm: 145, root: 60, scale: [0, 2, 3, 5, 7, 8, 11], chords: [0, 5, 3, 4, 0, 2, 5, 4],
    lead: 'sawtooth', bass: 'triangle', motif: [0, 2, 4, 7, 9, 7, 4, 2, 5, 7, 8, 7, 4, 5, 2, 1], style: 5 },
];

let playingBgm = null;
let pausedBgm = null;

function noteFrequency(track, degree, octave = 0) {
  const step = track.scale[(degree % 7 + 7) % 7];
  const midi = track.root + step + 12 * (Math.floor(degree / 7) + octave);
  return 440 * 2 ** ((midi - 69) / 12);
}

function musicNote(context, output, wave, frequency, volume, time, duration, attack = .012) {
  const oscillator = context.createOscillator();
  const envelope = context.createGain();
  oscillator.type = wave;
  oscillator.frequency.value = frequency;
  envelope.gain.setValueAtTime(.0001, time);
  envelope.gain.exponentialRampToValueAtTime(volume, time + attack);
  envelope.gain.exponentialRampToValueAtTime(.0001, time + duration);
  oscillator.connect(envelope).connect(output);
  oscillator.start(time);
  oscillator.stop(time + duration);
}

function musicStep(context, output, track, beat, time, stepTime) {
  const step = beat % 8;
  const bar = Math.floor(beat / 8);
  const chord = track.chords[bar % track.chords.length];
  const degree = track.motif[beat % track.motif.length];
  if (degree !== null) {
    const transpose = bar % 4 === 3 && step >= 6 ? 1 : 0;
    musicNote(context, output, track.lead, noteFrequency(track, chord + degree + transpose),
      track.style >= 4 ? .15 : .27, time, stepTime * (track.style === 0 ? 1.45 : 1.02));
  }
  const bassSteps = [[0, 4], [0, 3, 6], [0, 4, 7], [0, 2, 4, 6], [0, 2, 5, 6], [0, 2, 3, 4, 6, 7]][track.style];
  if (bassSteps.includes(step)) {
    musicNote(context, output, track.bass, noteFrequency(track, chord + (step >= 4 ? 4 : 0), -2),
      .29, time, stepTime * 1.6);
  }
  if (step === 0 || (track.style >= 2 && step === 4)) {
    for (const harmony of [0, 2, 4]) {
      musicNote(context, output, 'sine', noteFrequency(track, chord + harmony, -1),
        .075, time, stepTime * (track.style >= 2 ? 3.7 : 6), .045);
    }
  }
  if (track.style >= 1 && (step === 0 || step === 4 || (track.style === 5 && step === 6))) {
    musicNote(context, output, 'sine', step === 4 ? 66 : 85, .14, time, .076, .006);
  }
}

function stopBgm(remember = true) {
  if (!remember) pausedBgm = null;
  if (!playingBgm) return;
  const { index, context, output, scheduler, startBeat, startedAt, stepTime } = playingBgm;
  if (remember) {
    const playedBeats = Math.max(0, Math.floor((context.currentTime - startedAt) / stepTime) + 1);
    pausedBgm = { index, context, beat: startBeat + playedBeats };
  }
  playingBgm = null;
  clearInterval(scheduler);
  if (context.state === 'running') {
    const now = context.currentTime;
    if (output.gain.cancelAndHoldAtTime) output.gain.cancelAndHoldAtTime(now);
    else {
      output.gain.cancelScheduledValues(now);
      output.gain.setValueAtTime(output.gain.value, now);
    }
    output.gain.linearRampToValueAtTime(0, now + .02);
    setTimeout(() => output.disconnect(), 180);
  } else {
    output.disconnect();
  }
}

function playBgm(context, index) {
  if (playingBgm?.index === index && playingBgm.context === context) return;
  stopBgm();
  const track = bgmTracks[index];
  if (!track) return;
  const output = context.createGain();
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = track.style >= 4 ? 1570 : 2350;
  filter.Q.value = .42;
  filter.connect(output).connect(context.destination);
  output.gain.setValueAtTime(0, context.currentTime);
  output.gain.setTargetAtTime(.18, context.currentTime, .04);
  const stepTime = 30 / track.bpm;
  const startBeat = pausedBgm?.index === index && pausedBgm.context === context ? pausedBgm.beat : 0;
  pausedBgm = null;
  let beat = startBeat;
  const startedAt = context.currentTime + .04;
  let next = startedAt;

  function schedule() {
    if (context.state !== 'running') return;
    const current = context.currentTime;
    if (next < current) {
      const missed = Math.ceil((current - next) / stepTime);
      beat += missed;
      next += missed * stepTime;
    }
    while (next < current + .14) {
      musicStep(context, filter, track, beat, next, stepTime);
      beat++;
      next += stepTime;
    }
  }
  const scheduler = setInterval(schedule, 55);
  playingBgm = { index, context, output, scheduler, startBeat, startedAt, stepTime };
  schedule();
}
