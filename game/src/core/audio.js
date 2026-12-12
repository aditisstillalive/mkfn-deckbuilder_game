// Sound, synthesized with Web Audio (no sound files): card snaps, hits, ward clangs, the turn bell, coins.
// The context starts on the first click or key, as browsers require; S toggles sound.

export function createAudio() {
  let ac = null;
  let master = null;
  let muted = false;
  let noiseBuffer = null;

  function ensure() {
    if (ac || muted) return ac;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    ac = new Ctx();
    master = ac.createGain();
    master.gain.value = 0.35;
    master.connect(ac.destination);
    noiseBuffer = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    return ac;
  }

  function tone(freq, dur, type = 'sine', vol = 0.5, slide = 0, delay = 0) {
    if (!ensure() || muted) return;
    const t = ac.currentTime + delay;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  function noise(dur, freq, vol = 0.4, q = 1, delay = 0) {
    if (!ensure() || muted) return;
    const t = ac.currentTime + delay;
    const src = ac.createBufferSource();
    src.buffer = noiseBuffer;
    const f = ac.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ac.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(master);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  const sfx = {
    unlock: () => { ensure(); if (ac && ac.state === 'suspended') ac.resume(); },
    toggle() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.35; return !muted; },
    isOn: () => !muted,
    hover: () => tone(880, 0.05, 'triangle', 0.06),
    pick: () => { tone(520, 0.08, 'triangle', 0.18, 200); noise(0.06, 3000, 0.08, 2); },
    snap: () => { noise(0.09, 1800, 0.25, 1.5); tone(300, 0.1, 'triangle', 0.15, -120); },
    hit: (big) => { noise(big ? 0.28 : 0.16, big ? 500 : 900, big ? 0.7 : 0.45, 0.8); tone(big ? 90 : 140, big ? 0.3 : 0.16, 'sine', 0.5, -50); },
    ward: () => { tone(660, 0.25, 'triangle', 0.18); tone(990, 0.2, 'sine', 0.1, 0, 0.02); },
    block: () => { tone(420, 0.12, 'square', 0.08, -100); noise(0.08, 4000, 0.15, 3); },
    flame: () => { noise(0.4, 700, 0.3, 0.6); tone(200, 0.35, 'sawtooth', 0.06, 300); },
    kindle: () => { tone(740, 0.12, 'sine', 0.14, 240); tone(1110, 0.1, 'sine', 0.08, 200, 0.05); },
    debuff: () => tone(300, 0.3, 'sawtooth', 0.08, -160),
    bell: () => { tone(392, 1.1, 'sine', 0.22); tone(784, 0.8, 'sine', 0.08); tone(1176, 0.5, 'sine', 0.04); },
    enemyTurn: () => { tone(196, 0.8, 'sine', 0.22); tone(233, 0.6, 'sine', 0.08); },
    death: () => { noise(0.5, 300, 0.4, 0.5); tone(220, 0.6, 'triangle', 0.2, -160); },
    coin: () => { tone(1320, 0.08, 'square', 0.06); tone(1760, 0.12, 'square', 0.05, 0, 0.06); },
    win: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.4, 'triangle', 0.16, 0, i * 0.1)); },
    lose: () => { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.6, 'sine', 0.16, 0, i * 0.18)); },
    deny: () => tone(150, 0.15, 'square', 0.08),
    step: () => { noise(0.12, 400, 0.2, 1); tone(240, 0.1, 'triangle', 0.08); },
  };
  return sfx;
}
