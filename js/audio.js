/* The Last Echo — procedural soundtrack & sound effects (WebAudio, no external assets) */
(function () {
  'use strict';
  const TLE = window.TLE;
  const A = (TLE.Audio = {});
  let ctx = null, master, comp, conv, mDry, mWet, mGain, sDry, sWet, noiseBuf;
  let musicVol = 0.7, sfxVol = 0.8;
  let curName = null, curTrack = null, wantName, pendingName = null, fade = 0, fadeTarget = 0, swapped = true;
  let timer = null, nextTime = 0, stepIdx = 0, leadDeg = 6, leadIdle = 0;
  const SCALES = {
    minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], harm: [0, 2, 3, 5, 7, 8, 11],
    phryg: [0, 1, 3, 5, 7, 8, 10], majPent: [0, 2, 4, 7, 9], lyd: [0, 2, 4, 6, 7, 9, 11],
  };
  const TRACKS = {
    title: { bpm: 62, root: 57, scale: 'minor', chords: [0, 5, 2, 6], chordLen: 32, pad: { oct: 0, vol: 0.036, cut: 850, type: 'triangle' }, arp: { every: 2, pat: [0, 2, 4, 5, 4, 2, 0, 2], oct: 24, vol: 0.085, prob: 0.6, decay: 1.5, type: 'bell' }, bass: { pat: [0], oct: -24, vol: 0.15, dur: 30, type: 'sine' }, lead: { prob: 0.16, oct: 12, vol: 0.05, type: 'flute' }, wet: 0.55 },
    vault: { bpm: 70, root: 62, scale: 'dorian', chords: [0, 3, 5, 4], chordLen: 32, pad: { oct: 0, vol: 0.034, cut: 700, type: 'triangle' }, arp: { every: 4, pat: [0, 2, 4, 2], oct: 12, vol: 0.075, prob: 0.55, decay: 1.7, type: 'bell' }, bass: { pat: [0, 16], oct: -24, vol: 0.13, dur: 14, type: 'sine' }, lead: { prob: 0.12, oct: 12, vol: 0.048, type: 'flute' }, wet: 0.5 },
    grove: { bpm: 88, root: 65, scale: 'majPent', chords: [0, 4, 1, 3], chordLen: 32, pad: { oct: 0, vol: 0.03, cut: 1100, type: 'triangle' }, arp: { every: 2, pat: [0, 2, 4, 2, 5, 4, 2, 0], oct: 12, vol: 0.07, prob: 0.7, decay: 0.6, type: 'pluck' }, bass: { pat: [0, 8, 16, 24], oct: -24, vol: 0.12, dur: 6, type: 'triangle' }, lead: { prob: 0.24, oct: 12, vol: 0.058, type: 'flute' }, wet: 0.36, perc: { hat: [2, 6, 10, 14], hvol: 0.02 } },
    forge: { bpm: 96, root: 50, scale: 'phryg', chords: [0, 1, 0, 6], chordLen: 16, pad: { oct: 0, vol: 0.03, cut: 600, type: 'sawtooth' }, arp: { every: 2, pat: [0, 1, 4, 1, 0, 3, 4, 3], oct: 12, vol: 0.065, prob: 0.75, decay: 0.35, type: 'pluck' }, bass: { pat: [0, 2, 4, 6, 8, 10, 12, 14], oct: -12, vol: 0.1, dur: 2, type: 'square' }, lead: { prob: 0.1, oct: 12, vol: 0.045, type: 'reed' }, wet: 0.28, perc: { kick: [0, 4, 8, 12], kvol: 0.15, snare: [6, 14], svol: 0.05, hat: [1, 3, 5, 7, 9, 11, 13, 15], hvol: 0.02 } },
    tarn: { bpm: 74, root: 64, scale: 'minor', chords: [0, 5, 3, 4], chordLen: 32, pad: { oct: 0, vol: 0.04, cut: 900, type: 'sine' }, arp: { every: 2, pat: [0, 2, 4, 2, 5, 4, 2, 4], oct: 24, vol: 0.07, prob: 0.62, decay: 1.9, type: 'bell' }, bass: { pat: [0, 16], oct: -24, vol: 0.15, dur: 18, type: 'sine' }, lead: { prob: 0.2, oct: 12, vol: 0.06, type: 'flute' }, wet: 0.62 },
    belfry: { bpm: 66, root: 61, scale: 'harm', chords: [0, 5, 3, 4], chordLen: 32, pad: { oct: 0, vol: 0.028, cut: 760, type: 'sawtooth' }, arp: { every: 4, pat: [0, 2, 4, 5, 4, 2], oct: 24, vol: 0.06, prob: 0.55, decay: 1.9, type: 'bell' }, bass: { pat: [0, 16, 24], oct: -24, vol: 0.15, dur: 12, type: 'triangle' }, lead: { prob: 0.2, oct: 12, vol: 0.05, type: 'choir' }, wet: 0.6, perc: { kick: [0, 10], kvol: 0.11 } },
    boss: { bpm: 138, root: 50, scale: 'harm', chords: [0, 5, 6, 4], chordLen: 16, pad: { oct: 0, vol: 0.026, cut: 900, type: 'sawtooth' }, arp: { every: 1, pat: [0, 4, 2, 4, 0, 4, 2, 4], oct: 12, vol: 0.045, prob: 0.82, decay: 0.22, type: 'pluck' }, bass: { pat: [0, 2, 4, 6, 8, 10, 12, 14], oct: -12, vol: 0.11, dur: 2, type: 'sawtooth' }, lead: { prob: 0.28, oct: 12, vol: 0.05, type: 'reed' }, wet: 0.28, perc: { kick: [0, 6, 8, 12, 14], kvol: 0.2, snare: [4, 12], svol: 0.09, hat: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], hvol: 0.026 } },
    boss_final: { bpm: 146, root: 49, scale: 'harm', chords: [0, 5, 6, 4], chordLen: 16, pad: { oct: 0, vol: 0.03, cut: 1000, type: 'sawtooth' }, arp: { every: 1, pat: [0, 2, 4, 2, 5, 4, 2, 4], oct: 24, vol: 0.05, prob: 0.85, decay: 0.25, type: 'bell' }, bass: { pat: [0, 2, 4, 6, 8, 10, 12, 14], oct: -12, vol: 0.12, dur: 2, type: 'sawtooth' }, lead: { prob: 0.34, oct: 12, vol: 0.055, type: 'choir' }, wet: 0.4, perc: { kick: [0, 3, 6, 8, 11, 14], kvol: 0.22, snare: [4, 12], svol: 0.1, hat: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], hvol: 0.03 } },
    ending: { bpm: 68, root: 60, scale: 'lyd', chords: [0, 4, 5, 3], chordLen: 32, pad: { oct: 0, vol: 0.04, cut: 1300, type: 'triangle' }, arp: { every: 2, pat: [0, 2, 4, 5, 4, 2], oct: 24, vol: 0.09, prob: 0.7, decay: 1.5, type: 'bell' }, bass: { pat: [0, 16], oct: -24, vol: 0.15, dur: 20, type: 'sine' }, lead: { prob: 0.28, oct: 12, vol: 0.07, type: 'flute' }, wet: 0.6 },
  };

  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  function degMidi(tr, deg, oct) {
    const sc = SCALES[tr.scale], n = sc.length, o = Math.floor(deg / n);
    return tr.root + sc[deg - o * n] + 12 * o + (oct || 0);
  }
  function mkGain(v, dest) { const g = ctx.createGain(); g.gain.value = v; if (dest) g.connect(dest); return g; }
  function env(t, a, peak, dur, dest, linear) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    if (linear) g.gain.linearRampToValueAtTime(0.0001, t + dur); else g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    if (dest) g.connect(dest); return g;
  }
  function osc(type, f, t, dur, dest, opt = {}) {
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (opt.f2) o.frequency.exponentialRampToValueAtTime(Math.max(1, opt.f2), t + (opt.glide || dur));
    if (opt.detune) o.detune.setValueAtTime(opt.detune, t);
    if (opt.vib) {
      const l = ctx.createOscillator(), lg = ctx.createGain();
      l.frequency.value = opt.vib; lg.gain.value = opt.vibDepth || f * 0.012;
      l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + 0.08);
    }
    o.connect(dest); o.start(t); o.stop(t + dur + 0.08); return o;
  }
  function nz(t, dur, dest, opt = {}) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; let n = s;
    if (opt.type) {
      const f = ctx.createBiquadFilter(); f.type = opt.type; f.Q.value = opt.q || 0.8;
      f.frequency.setValueAtTime(opt.f || 1000, t);
      if (opt.f2) f.frequency.exponentialRampToValueAtTime(opt.f2, t + dur);
      s.connect(f); n = f;
    }
    n.connect(dest); s.start(t, Math.random() * 1.4); s.stop(t + dur + 0.04); return s;
  }

  // ---------------- Music voices ----------------
  function padVoice(t, midi, cfg, hold) {
    const f = hz(midi), g = ctx.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(cfg.vol, t + 1.7);
    g.gain.setValueAtTime(cfg.vol, t + hold); g.gain.linearRampToValueAtTime(0, t + hold + 2.6);
    const flt = ctx.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = cfg.cut; flt.Q.value = 0.5;
    g.connect(flt); flt.connect(mGain);
    for (const d of [-9, 8]) {
      const o = ctx.createOscillator(); o.type = cfg.type; o.frequency.value = f; o.detune.value = d;
      o.connect(g); o.start(t); o.stop(t + hold + 2.7);
    }
    if (cfg.type === 'sine' || cfg.type === 'triangle') {
      const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = f * 2;
      const g2 = mkGain(0.16, g); o2.connect(g2); o2.start(t); o2.stop(t + hold + 2.7);
    }
  }
  function bassVoice(t, midi, cfg, sd) {
    const f = hz(midi), dur = Math.max(0.12, sd * cfg.dur + 0.22);
    const g = env(t, 0.012, cfg.vol, dur, null);
    const flt = ctx.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = 440; flt.Q.value = 0.7;
    g.connect(flt); flt.connect(mGain);
    osc(cfg.type, f, t, dur, g);
  }
  function arpVoice(t, midi, cfg) {
    const f = hz(midi), d = cfg.decay;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(cfg.vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.1); g.connect(mGain);
    if (cfg.type === 'bell') {
      const c = ctx.createOscillator(); c.type = 'sine'; c.frequency.value = f; c.connect(g); c.start(t); c.stop(t + d + 0.12);
      const m = ctx.createOscillator(); m.type = 'sine'; m.frequency.value = f * (cfg.ratio || 3.01);
      const mg = ctx.createGain(); mg.gain.setValueAtTime(f * 1.3, t); mg.gain.exponentialRampToValueAtTime(f * 0.02, t + d * 0.45 + 0.02);
      m.connect(mg); mg.connect(c.frequency); m.start(t); m.stop(t + d + 0.12);
      const c2 = ctx.createOscillator(); c2.type = 'sine'; c2.frequency.value = f * 2.0;
      const g2 = mkGain(0, g); g2.gain.setValueAtTime(0.3, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + d * 0.5);
      c2.connect(g2); c2.start(t); c2.stop(t + d + 0.12);
    } else {
      osc('triangle', f, t, d + 0.1, g);
      const c2 = ctx.createOscillator(); c2.type = 'sawtooth'; c2.frequency.value = f; c2.detune.value = 6;
      const g2 = mkGain(0.2, g); c2.connect(g2); c2.start(t); c2.stop(t + d + 0.12);
    }
  }
  function leadVoice(t, midi, cfg, dur) {
    const f = hz(midi), g = env(t, 0.09, cfg.vol, dur, null, true);
    g.gain.setValueAtTime(cfg.vol, t + dur - 0.35);
    const flt = ctx.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = 1500;
    g.connect(flt); flt.connect(mGain);
    if (cfg.type === 'choir') {
      osc('sawtooth', f, t, dur, g, { detune: -6, vib: 5, vibDepth: f * 0.006 });
      const g2 = mkGain(0.35, g); osc('sine', f * 2, t, dur, g2, { vib: 5, vibDepth: f * 0.01 });
    } else if (cfg.type === 'reed') {
      osc('square', f, t, dur, g, { vib: 5, vibDepth: f * 0.008 });
    } else {
      osc('triangle', f, t, dur, g, { vib: 4.5, vibDepth: f * 0.01 });
      const g2 = mkGain(0.2, g); osc('sine', f * 2, t, dur, g2);
    }
  }
  function kick(t, vol) { const g = env(t, 0.002, vol, 0.26, mGain); osc('sine', 150, t, 0.26, g, { f2: 42, glide: 0.12 }); }
  function snare(t, vol) {
    const g = env(t, 0.002, vol, 0.15, mGain); nz(t, 0.14, g, { type: 'bandpass', f: 1900, q: 0.8 });
    const g2 = env(t, 0.002, vol * 0.5, 0.1, mGain); osc('triangle', 190, t, 0.1, g2, { f2: 110, glide: 0.07 });
  }
  function hat(t, vol) { const g = env(t, 0.001, vol, 0.05, mGain); nz(t, 0.045, g, { type: 'highpass', f: 7000 }); }

  function scheduleStep(step, t) {
    const tr = curTrack; if (!tr) return;
    const sd = 60 / tr.bpm / 4, chLen = tr.chordLen || 16;
    const local = step % chLen, chordRoot = tr.chords[Math.floor(step / chLen) % tr.chords.length];
    if (local === 0 && tr.pad) {
      const hold = chLen * sd;
      [0, 2, 4].forEach((off) => padVoice(t + off * 0.02, degMidi(tr, chordRoot + off, tr.pad.oct), tr.pad, hold));
    }
    if (tr.bass && tr.bass.pat.indexOf(local) >= 0) bassVoice(t, degMidi(tr, chordRoot, tr.bass.oct), tr.bass, sd);
    if (tr.arp && local % tr.arp.every === 0 && Math.random() < tr.arp.prob) {
      const idx = (local / tr.arp.every) % tr.arp.pat.length;
      arpVoice(t, degMidi(tr, chordRoot + tr.arp.pat[idx], tr.arp.oct), tr.arp);
    }
    if (tr.lead && local % 4 === 2) {
      if (Math.random() < tr.lead.prob) {
        const stepDir = [-2, -1, -1, 1, 1, 2, 0, 3, -3][(Math.random() * 9) | 0];
        leadDeg = Math.max(1, Math.min(11, leadDeg + stepDir));
        leadIdle = 0;
        leadVoice(t, degMidi(tr, chordRoot + leadDeg, tr.lead.oct), tr.lead, sd * 9 + 0.6);
      } else leadIdle++;
    }
    if (tr.perc) {
      const p = tr.perc;
      if (p.kick && p.kick.indexOf(local) >= 0) kick(t, p.kvol || 0.15);
      if (p.snare && p.snare.indexOf(local) >= 0) snare(t, p.svol || 0.07);
      if (p.hat && p.hat.indexOf(local) >= 0) hat(t, (p.hvol || 0.02) * (local % 2 ? 0.65 : 1));
    }
  }

  function tick() {
    if (!ctx) return;
    fade += (fadeTarget - fade) * (ctx.state === 'running' ? 0.09 : 0);
    if (mGain) mGain.gain.value = fade;
    if (fadeTarget === 0 && fade < 0.06 && !swapped) {
      swapped = true; curName = pendingName; curTrack = curName ? TRACKS[curName] : null;
      stepIdx = 0; leadDeg = 6;
      if (curTrack) { nextTime = ctx.currentTime + 0.12; fadeTarget = 1; } else { fade = 0; mGain && (mGain.gain.value = 0); }
    }
    if (ctx.state !== 'running' || !curTrack) return;
    const now = ctx.currentTime, sd = 60 / curTrack.bpm / 4;
    if (nextTime < now - 0.3) nextTime = now + 0.04;
    let guard = 0;
    while (nextTime < now + 0.16 && guard++ < 24) {
      try { scheduleStep(stepIdx, nextTime); } catch (e) { /* keep the song alive */ }
      stepIdx++; nextTime += sd;
    }
  }

  A.init = function () {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { ctx = new AC(); } catch (e) { ctx = null; return; }
    master = mkGain(0.85, null);
    comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 18; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.22;
    master.connect(comp); comp.connect(ctx.destination);
    // reverb impulse
    const len = Math.floor(ctx.sampleRate * 2.6), ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch); let lp = 0;
      for (let i = 0; i < len; i++) { const n = Math.random() * 2 - 1; lp += (n - lp) * 0.35; d[i] = lp * Math.pow(1 - i / len, 2.6) * (i < 400 ? i / 400 : 1); }
    }
    conv = ctx.createConvolver(); conv.buffer = ir;
    const convOut = mkGain(0.85, master); conv.connect(convOut);
    mDry = mkGain(1, master); mWet = mkGain(1, conv);
    mGain = mkGain(0, null); mGain.connect(mDry); mGain.connect(mWet);
    sDry = mkGain(1, master); sWet = mkGain(1, conv);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    A.setVolumes(musicVol, sfxVol);
    timer = setInterval(tick, 40);
    if (wantName !== undefined && wantName !== null) { const n = wantName; wantName = null; A.setMusic(n); }
  };
  A.unlock = function () {
    if (!ctx) A.init();
    if (ctx && ctx.state === 'suspended') { ctx.resume().catch(() => {}); }
  };
  A.setVolumes = function (m, s) {
    musicVol = m; sfxVol = s;
    if (mDry) { mDry.gain.value = musicVol; mWet.gain.value = musicVol * 0.75; sDry.gain.value = sfxVol; sWet.gain.value = sfxVol * 0.8; }
  };
  A.setMusic = function (name) {
    if (!ctx) { if (wantName !== name) wantName = name; return; }
    if (name === curName && swapped && (name === null || fadeTarget === 1)) { if (name === null) pendingName = null; return; }
    if (name === pendingName && !swapped) return;
    if (name === null && curName === null) { pendingName = null; fadeTarget = 0; return; }
    pendingName = name;
    if (name === curName) { fadeTarget = 1; swapped = true; }
    else { fadeTarget = 0; swapped = false; }
  };
  A.current = () => curName;
  A.sfx = function (name, opt) {
    if (!ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime + ((opt && opt.delay) || 0), v = opt && opt.vol !== undefined ? opt.vol : 1;
    const out = (vol, wet = 0.15) => { const g = mkGain(vol, sDry); if (wet > 0) { const w = mkGain(wet, sWet); g.connect(w); } return g; };
    try {
      switch (name) {
        case 'jump': { const g = out(0.15, 0.06); const e = env(t, 0.004, 1, 0.17, g); osc('triangle', 310, t, 0.17, e, { f2: 640, glide: 0.12 }); nz(t, 0.07, env(t, 0.002, 0.25, 0.07, g), { type: 'highpass', f: 2400 }); break; }
        case 'djump': { const g = out(0.16, 0.2); const e = env(t, 0.004, 1, 0.24, g); osc('sine', 520, t, 0.24, e, { f2: 1100, glide: 0.15 }); osc('triangle', 780, t, 0.2, env(t, 0.004, 0.35, 0.2, g), { f2: 1560, glide: 0.14 }); break; }
        case 'land': { const g = out(0.2, 0.05); osc('sine', 150, t, 0.11, env(t, 0.002, 1, 0.11, g), { f2: 55, glide: 0.08 }); nz(t, 0.07, env(t, 0.002, 0.4, 0.07, g), { type: 'lowpass', f: 600 }); break; }
        case 'dash': { const g = out(0.24, 0.12); nz(t, 0.22, env(t, 0.01, 0.9, 0.22, g), { type: 'bandpass', f: 2600, f2: 420, q: 1.3 }); osc('sawtooth', 430, t, 0.2, env(t, 0.005, 0.35, 0.2, g), { f2: 130, glide: 0.18 }); break; }
        case 'slash': { const g = out(0.16 * (opt && opt.vol || 1), 0.1); nz(t, 0.1, env(t, 0.008, 0.9, 0.1, g), { type: 'bandpass', f: 3400, f2: 900, q: 1.6 }); osc('triangle', 900, t, 0.07, env(t, 0.004, 0.4, 0.07, g), { f2: 480, glide: 0.06 }); break; }
        case 'heavy': { const g = out(0.3, 0.2); nz(t, 0.32, env(t, 0.02, 0.9, 0.32, g), { type: 'bandpass', f: 1500, f2: 260, q: 1.1 }); osc('sawtooth', 190, t, 0.3, env(t, 0.01, 0.5, 0.3, g), { f2: 55, glide: 0.26 }); osc('sine', 640, t, 0.22, env(t, 0.004, 0.4, 0.22, g), { f2: 300, glide: 0.2 }); break; }
        case 'hit': { const g = out(0.3, 0.08); osc('sine', 210, t, 0.14, env(t, 0.002, 1, 0.14, g), { f2: 55, glide: 0.1 }); nz(t, 0.09, env(t, 0.002, 0.7, 0.09, g), { type: 'lowpass', f: 2100, f2: 300 }); break; }
        case 'hitHeavy': { const g = out(0.36, 0.16); osc('sine', 160, t, 0.24, env(t, 0.002, 1, 0.24, g), { f2: 38, glide: 0.18 }); nz(t, 0.18, env(t, 0.002, 0.8, 0.18, g), { type: 'lowpass', f: 2400, f2: 220 }); osc('square', 330, t, 0.12, env(t, 0.002, 0.25, 0.12, g), { f2: 90, glide: 0.1 }); break; }
        case 'clang': { const g = out(0.22, 0.3); osc('sine', 1350, t, 0.28, env(t, 0.002, 0.6, 0.28, g)); osc('sine', 2010, t, 0.2, env(t, 0.002, 0.4, 0.2, g)); nz(t, 0.05, env(t, 0.001, 0.5, 0.05, g), { type: 'highpass', f: 5000 }); break; }
        case 'hurt': { const g = out(0.32, 0.15); osc('sawtooth', 260, t, 0.32, env(t, 0.004, 0.6, 0.32, g), { f2: 70, glide: 0.28, vib: 28, vibDepth: 30 }); nz(t, 0.18, env(t, 0.004, 0.6, 0.18, g), { type: 'lowpass', f: 900, f2: 200 }); break; }
        case 'enemyDie': { const g = out(0.24, 0.2); nz(t, 0.26, env(t, 0.004, 0.8, 0.26, g), { type: 'bandpass', f: 1600, f2: 280, q: 1 }); osc('triangle', 540, t, 0.24, env(t, 0.004, 0.5, 0.24, g), { f2: 120, glide: 0.2 }); break; }
        case 'bossDie': { const g = out(0.5, 0.5); nz(t, 1.0, env(t, 0.01, 1, 1.0, g), { type: 'lowpass', f: 1400, f2: 70 }); osc('sine', 115, t, 1.1, env(t, 0.01, 0.9, 1.1, g), { f2: 28, glide: 0.9 }); [392, 523, 659, 784, 1047].forEach((f, i) => osc('sine', f, t + 0.15 + i * 0.09, 1.4, env(t + 0.15 + i * 0.09, 0.01, 0.28, 1.4, g))); break; }
        case 'pickup': { const g = out(0.22, 0.4); [1318, 1975].forEach((f, i) => { const tt = t + i * 0.085; osc('sine', f, tt, 0.55, env(tt, 0.004, 0.7, 0.55, g)); osc('sine', f * 3.01, tt, 0.2, env(tt, 0.004, 0.14, 0.2, g)); }); break; }
        case 'relic': { const g = out(0.24, 0.45); [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => { const tt = t + i * 0.075; osc('sine', f, tt, 0.9, env(tt, 0.004, 0.6, 0.9, g)); osc('sine', f * 3.01, tt, 0.25, env(tt, 0.004, 0.15, 0.25, g)); }); break; }
        case 'secret': { const g = out(0.26, 0.4); [659, 880, 1109, 1319, 1760].forEach((f, i) => { const tt = t + i * 0.06; osc('triangle', f, tt, 0.6, env(tt, 0.004, 0.55, 0.6, g)); }); break; }
        case 'lumen': { const g = out(0.1, 0.15); osc('sine', 920 + Math.random() * 160, t, 0.09, env(t, 0.003, 0.8, 0.09, g), { f2: 1500, glide: 0.07 }); break; }
        case 'heal': { const g = out(0.22, 0.4); [659, 784, 988, 1319].forEach((f, i) => { const tt = t + i * 0.075; osc('triangle', f, tt, 0.55, env(tt, 0.006, 0.6, 0.55, g)); }); nz(t, 0.4, env(t, 0.15, 0.12, 0.4, g), { type: 'highpass', f: 5000 }); break; }
        case 'spell': { const g = out(0.24, 0.28); osc('sine', 300, t, 0.24, env(t, 0.01, 0.8, 0.24, g), { f2: 1050, glide: 0.16 }); osc('triangle', 620, t + 0.02, 0.2, env(t + 0.02, 0.01, 0.4, 0.2, g), { f2: 1900, glide: 0.15 }); nz(t, 0.22, env(t, 0.02, 0.5, 0.22, g), { type: 'bandpass', f: 1400, f2: 4200, q: 2 }); break; }
        case 'waveHit': { const g = out(0.22, 0.3); nz(t, 0.14, env(t, 0.004, 0.9, 0.14, g), { type: 'bandpass', f: 1900, f2: 600, q: 1.2 }); osc('sine', 760, t, 0.12, env(t, 0.004, 0.4, 0.12, g), { f2: 380, glide: 0.1 }); break; }
        case 'bell': { const g = out(0.34, 0.6); const base = (opt && opt.f) || 196; [[1, 0.8, 2.8], [2.0, 0.5, 2.0], [2.76, 0.35, 1.6], [4.07, 0.22, 1.1], [5.43, 0.16, 0.8]].forEach(([r, a, d]) => { const e = env(t, 0.004, a, d, g); osc('sine', base * r, t, d, e); osc('sine', base * r * 1.004, t, d, e); }); nz(t, 0.06, env(t, 0.001, 0.5, 0.06, g), { type: 'bandpass', f: 3200, q: 1 }); break; }
        case 'break': { const g = out(0.34, 0.15); nz(t, 0.38, env(t, 0.004, 1, 0.38, g), { type: 'lowpass', f: 2600, f2: 180 }); osc('sine', 95, t, 0.3, env(t, 0.004, 0.8, 0.3, g), { f2: 40, glide: 0.25 }); for (let i = 0; i < 4; i++) nz(t + 0.04 + i * 0.05, 0.05, env(t + 0.04 + i * 0.05, 0.001, 0.5, 0.05, g), { type: 'bandpass', f: 800 + Math.random() * 1500, q: 2 }); break; }
        case 'roar': { const g = out(0.36, 0.4); osc('sawtooth', 98, t, 0.95, env(t, 0.06, 0.6, 0.95, g), { f2: 52, glide: 0.9, vib: 17, vibDepth: 14 }); osc('square', 146, t, 0.8, env(t, 0.08, 0.22, 0.8, g), { f2: 68, glide: 0.75, vib: 21, vibDepth: 10 }); nz(t, 0.85, env(t, 0.08, 0.5, 0.85, g), { type: 'lowpass', f: 700, f2: 220 }); break; }
        case 'uiMove': { const g = out(0.1, 0.05); osc('sine', 640, t, 0.06, env(t, 0.003, 0.8, 0.06, g), { f2: 700, glide: 0.04 }); break; }
        case 'uiConfirm': { const g = out(0.14, 0.18); osc('triangle', 660, t, 0.14, env(t, 0.004, 0.8, 0.14, g)); osc('triangle', 990, t + 0.07, 0.24, env(t + 0.07, 0.004, 0.8, 0.24, g)); break; }
        case 'uiBack': { const g = out(0.12, 0.1); osc('triangle', 520, t, 0.15, env(t, 0.004, 0.8, 0.15, g), { f2: 320, glide: 0.12 }); break; }
        case 'deny': { const g = out(0.12, 0.05); osc('square', 190, t, 0.11, env(t, 0.003, 0.5, 0.11, g)); osc('square', 150, t + 0.09, 0.12, env(t + 0.09, 0.003, 0.5, 0.12, g)); break; }
        case 'death': { const g = out(0.38, 0.5); osc('sawtooth', 220, t, 1.5, env(t, 0.03, 0.6, 1.5, g), { f2: 50, glide: 1.4, vib: 4, vibDepth: 6 }); osc('sine', 110, t, 1.6, env(t, 0.03, 0.7, 1.6, g), { f2: 36, glide: 1.4 }); osc('sine', 392, t + 0.2, 1.6, env(t + 0.2, 0.02, 0.25, 1.6, g), { f2: 196, glide: 1.4 }); break; }
        case 'splash': { const g = out(0.2, 0.25); nz(t, 0.32, env(t, 0.006, 0.9, 0.32, g), { type: 'bandpass', f: 1200, f2: 450, q: 0.9 }); break; }
        case 'shockwave': { const g = out(0.32, 0.15); osc('sine', 120, t, 0.42, env(t, 0.005, 1, 0.42, g), { f2: 34, glide: 0.3 }); nz(t, 0.36, env(t, 0.005, 0.8, 0.36, g), { type: 'lowpass', f: 520, f2: 110 }); break; }
        case 'teleport': { const g = out(0.18, 0.35); osc('sine', 300, t, 0.28, env(t, 0.02, 0.7, 0.28, g), { f2: 1400, glide: 0.22 }); nz(t, 0.24, env(t, 0.03, 0.4, 0.24, g), { type: 'highpass', f: 2800 }); break; }
        case 'shoot': { const g = out(0.16, 0.18); osc('square', 760, t, 0.15, env(t, 0.004, 0.5, 0.15, g), { f2: 310, glide: 0.12 }); break; }
        case 'erupt': { const g = out(0.28, 0.12); nz(t, 0.32, env(t, 0.05, 0.9, 0.32, g), { type: 'lowpass', f: 260, f2: 1900 }); osc('sine', 160, t, 0.3, env(t, 0.01, 0.7, 0.3, g), { f2: 65, glide: 0.2 }); break; }
        case 'step': { const g = out(0.05, 0.02); nz(t, 0.035, env(t, 0.002, 0.6, 0.035, g), { type: 'bandpass', f: 700 + Math.random() * 500, q: 1.2 }); break; }
        case 'warn': { const g = out(0.14, 0.25); osc('sine', 880, t, 0.1, env(t, 0.004, 0.6, 0.1, g)); osc('sine', 1175, t + 0.08, 0.18, env(t + 0.08, 0.004, 0.6, 0.18, g)); break; }
      }
    } catch (e) { /* ignore audio errors */ }
  };
})();
