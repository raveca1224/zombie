/* Infinite-loop procedural Web Audio BGM engine:
 * - 'base'   (Title / Saves / Briefing / Base): warm, cozy lo-fi camp electric-piano & soft acoustic pulse (84 BPM)
 * - 'forest' (Forest 20m map): upbeat retro arcade synth action groove with 32-bar cycling phrases (134 BPM)
 * - 'coast'  (Coast 10m map): high-octane coastal highway synthwave turbo beat (148 BPM)
 */
(() => {
  'use strict';

  const midiToHz = m => 440 * Math.pow(2, (m - 69) / 12);

  class BgmEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.filter = null;
      this.noiseBuf = null;
      this.enabled = false;
      this.track = null;       // 'base' | 'forest' | 'coast'
      this.ducked = false;
      this.timer = null;
      this.step = 0;
      this.nextTime = 0;
    }

    ensureContext(audioCtx) {
      if (!audioCtx) return false;
      if (this.ctx === audioCtx && this.master) return true;
      this.ctx = audioCtx;
      this.filter = audioCtx.createBiquadFilter();
      this.filter.type = 'lowpass';
      this.filter.frequency.value = 4200;
      this.filter.Q.value = 0.5;

      this.master = audioCtx.createGain();
      this.master.gain.value = 0.0001;
      this.filter.connect(this.master);
      this.master.connect(audioCtx.destination);

      // Short white-noise buffer for crisp snare/hi-hat/brush percussion
      const len = Math.floor(audioCtx.sampleRate * 0.25);
      const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuf = buf;
      return true;
    }

    targetGain() {
      if (!this.enabled || !this.track) return 0.0001;
      const base = this.track === 'base' ? 0.17 : this.track === 'coast' ? 0.165 : 0.16;
      return this.ducked ? base * 0.48 : base;
    }

    applyGain(fadeSec = 0.32) {
      if (!this.ctx || !this.master) return;
      const now = this.ctx.currentTime;
      const g = this.master.gain;
      g.cancelScheduledValues(now);
      g.setValueAtTime(Math.max(0.0001, g.value), now);
      g.exponentialRampToValueAtTime(Math.max(0.0001, this.targetGain()), now + fadeSec);
    }

    setEnabled(on, audioCtx = null) {
      this.enabled = !!on;
      if (audioCtx) this.ensureContext(audioCtx);
      if (!this.enabled) {
        this.applyGain(0.18);
        if (this.timer) { clearInterval(this.timer); this.timer = null; }
        return;
      }
      if (this.ctx && this.track) {
        if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
        this.startLoop();
        this.applyGain(0.35);
      }
    }

    setDuck(duck) {
      if (this.ducked === !!duck) return;
      this.ducked = !!duck;
      if (this.enabled) this.applyGain(0.22);
    }

    setTrack(name, audioCtx = null) {
      const next = (name === 'forest' || name === 'coast') ? name : 'base';
      if (audioCtx) this.ensureContext(audioCtx);
      const changed = this.track !== next;
      this.track = next;
      if (changed) {
        this.step = 0;
        if (this.ctx) {
          this.nextTime = this.ctx.currentTime + 0.06;
          this.filter.frequency.setTargetAtTime(next === 'base' ? 2500 : next === 'coast' ? 5200 : 4400, this.ctx.currentTime, 0.25);
        }
      }
      if (this.enabled && this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
        this.startLoop();
        this.applyGain(changed ? 0.45 : 0.25);
      }
    }

    startLoop() {
      if (this.timer || !this.ctx) return;
      this.nextTime = this.ctx.currentTime + 0.05;
      this.timer = setInterval(() => this.scheduler(), 45);
    }

    stepDuration() {
      // 16th-note step duration in seconds
      const bpm = this.track === 'base' ? 84 : this.track === 'coast' ? 148 : 134;
      return 60 / bpm / 4;
    }

    scheduler() {
      if (!this.enabled || !this.ctx || !this.track || this.ctx.state !== 'running') return;
      const ahead = 0.16;
      const dur = this.stepDuration();
      if (this.nextTime < this.ctx.currentTime - 0.1) this.nextTime = this.ctx.currentTime + 0.04;
      while (this.nextTime < this.ctx.currentTime + ahead) {
        if (this.track === 'base') this.playBaseStep(this.step, this.nextTime, dur);
        else if (this.track === 'forest') this.playForestStep(this.step, this.nextTime, dur);
        else this.playCoastStep(this.step, this.nextTime, dur);
        this.step = (this.step + 1) % 256; // 16-bar infinite seamless loop!
        this.nextTime += dur;
      }
    }

    // --- Synth Voices ---
    note(midi, t, dur, type, vol, detune = 0, attack = 0.012) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(midiToHz(midi), t);
      if (detune) osc.detune.setValueAtTime(detune, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(attack + 0.02, dur));
      osc.connect(g);
      g.connect(this.filter);
      osc.start(t);
      osc.stop(t + dur + 0.03);
    }

    kick(t, vol = 0.38, punch = 135) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(punch, t);
      osc.frequency.exponentialRampToValueAtTime(36, t + 0.12);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      osc.connect(g);
      g.connect(this.filter);
      osc.start(t);
      osc.stop(t + 0.18);
    }

    snare(t, vol = 0.22, toneFreq = 190) {
      const ctx = this.ctx;
      if (this.noiseBuf) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuf;
        const hp = ctx.createBiquadFilter();
        hp.type = 'bandpass';
        hp.frequency.value = 1800;
        const g = ctx.createGain();
        g.gain.setValueAtTime(vol, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
        src.connect(hp); hp.connect(g); g.connect(this.filter);
        src.start(t); src.stop(t + 0.13);
      }
      const osc = ctx.createOscillator();
      const og = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(toneFreq, t);
      osc.frequency.exponentialRampToValueAtTime(95, t + 0.07);
      og.gain.setValueAtTime(vol * 0.55, t);
      og.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
      osc.connect(og); og.connect(this.filter);
      osc.start(t); osc.stop(t + 0.09);
    }

    hat(t, vol = 0.08, open = false) {
      if (!this.noiseBuf) return;
      const ctx = this.ctx;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 6200;
      const g = ctx.createGain();
      const d = open ? 0.12 : 0.038;
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      src.connect(hp); hp.connect(g); g.connect(this.filter);
      src.start(t); src.stop(t + d + 0.02);
    }

    // =========================================================================
    // 1) BASE / TITLE TRACK — Warm cozy lo-fi camp Rhodes & acoustic bell (84 BPM)
    // =========================================================================
    playBaseStep(step, t, d) {
      const bar = Math.floor(step / 16) % 8; // 8-bar cozy chord cycle
      const s = step % 16;
      // Fmaj7 -> Dm9 -> Bbmaj7 -> C6 -> Am7 -> Dm7 -> Gm7 -> C9
      const chords = [
        [53, 57, 60, 64], [50, 53, 57, 64], [46, 50, 53, 57], [48, 52, 55, 57],
        [45, 48, 52, 55], [50, 53, 57, 60], [43, 46, 50, 53], [48, 52, 55, 62]
      ];
      const bassNotes = [41, 38, 34, 36, 33, 38, 31, 36];
      const chord = chords[bar];

      // Soft Rhodes electric piano pad on beat 1 & gentle syncopation on beat 3.5
      if (s === 0) {
        for (const m of chord) {
          this.note(m, t, d * 14, 'sine', 0.075, 0, 0.06);
          this.note(m + 12, t, d * 10, 'triangle', 0.028, 3, 0.05);
        }
        this.note(bassNotes[bar], t, d * 11, 'sine', 0.16, 0, 0.03);
      }
      if (s === 10) {
        this.note(chord[1], t, d * 5, 'sine', 0.05, 0, 0.04);
        this.note(chord[3], t, d * 5, 'sine', 0.045, 0, 0.04);
      }

      // Gentle melodic camp bell / music-box motifs (2 alternating 4-bar phrases)
      const melA = [
        [69, 0, 0, 72, 0, 0, 69, 0, 67, 0, 65, 0, 64, 0, 0, 0],
        [64, 0, 0, 67, 0, 0, 65, 0, 62, 0, 0, 0, 60, 0, 0, 0],
        [62, 0, 65, 0, 69, 0, 0, 67, 65, 0, 62, 0, 60, 0, 0, 0],
        [64, 0, 67, 0, 72, 0, 0, 0, 69, 0, 67, 0, 64, 0, 0, 0]
      ];
      const melB = [
        [72, 0, 0, 74, 0, 0, 72, 0, 69, 0, 67, 0, 64, 0, 0, 0],
        [65, 0, 69, 0, 72, 0, 0, 69, 67, 0, 65, 0, 62, 0, 0, 0],
        [62, 0, 65, 0, 67, 0, 70, 0, 69, 0, 67, 0, 65, 0, 0, 0],
        [67, 0, 69, 0, 72, 0, 74, 0, 72, 0, 0, 0, 0, 0, 0, 0]
      ];
      const mel = (bar < 4 ? melA[bar] : melB[bar - 4])[s];
      if (mel) {
        this.note(mel, t, d * 3.8, 'triangle', 0.09, 0, 0.015);
        this.note(mel + 12, t, d * 2.2, 'sine', 0.025, 0, 0.02);
      }

      // Soft lo-fi brush rhythm
      if (s === 0 || s === 10) this.kick(t, 0.14, 92);
      if (s === 4 || s === 12) this.hat(t, 0.032, false);
      if (s === 8) this.snare(t, 0.055, 160);
    }

    // =========================================================================
    // 2) FOREST IN-GAME TRACK — Energetic Retro Arcade Synth Action (134 BPM)
    // =========================================================================
    playForestStep(step, t, d) {
      const section = Math.floor(step / 64) % 4; // 4 rotating sections over 16 bars
      const bar = Math.floor(step / 16) % 4;
      const s = step % 16;

      // D minor heroic arcade progression: Dm -> Bb -> C -> A7 (or F -> C -> Gm -> A7 in section B)
      const roots = section === 2 ? [41, 48, 43, 45] : [38, 46, 48, 45];
      const root = roots[bar];

      // Driving 16th-note octave synth bass
      const bassPat = [0, 0, 12, 0, 0, 12, 0, 7, 0, 0, 12, 0, 7, 12, 10, 7];
      const bNote = root + bassPat[s];
      this.note(bNote, t, d * 0.85, 'sawtooth', s % 4 === 0 ? 0.14 : 0.10, 0, 0.005);

      // Energetic arcade drum groove
      if (s === 0 || s === 6 || s === 8 || (bar === 3 && s === 14)) this.kick(t, 0.36, 145);
      if (s === 4 || s === 12) this.snare(t, 0.22, 205);
      if (s % 2 === 0) this.hat(t, s % 4 === 2 ? 0.09 : 0.045, s === 14);

      // Punchy square-wave chiptune-action lead melody (varies across sections 0..3)
      const leads0 = [
        [74, 0, 77, 0, 81, 0, 79, 77, 74, 0, 72, 0, 74, 0, 77, 0],
        [70, 0, 74, 0, 77, 0, 79, 0, 81, 0, 77, 0, 74, 0, 0, 0],
        [72, 0, 76, 0, 79, 0, 77, 76, 72, 0, 74, 0, 76, 0, 79, 0],
        [81, 0, 79, 0, 77, 0, 76, 0, 73, 0, 76, 0, 81, 0, 0, 0]
      ];
      const leads1 = [
        [86, 0, 84, 81, 79, 0, 77, 0, 81, 0, 77, 74, 77, 0, 81, 0],
        [82, 0, 81, 77, 74, 0, 77, 0, 82, 0, 86, 0, 84, 0, 81, 0],
        [84, 0, 82, 79, 76, 0, 79, 0, 84, 0, 88, 0, 86, 0, 84, 0],
        [81, 84, 85, 0, 81, 0, 79, 0, 76, 0, 73, 0, 76, 79, 81, 0]
      ];
      const leads2 = [
        [77, 0, 81, 0, 84, 0, 81, 0, 77, 79, 81, 0, 84, 0, 86, 0],
        [84, 0, 79, 0, 76, 0, 79, 0, 84, 0, 86, 0, 88, 0, 84, 0],
        [79, 0, 82, 0, 86, 0, 82, 0, 79, 81, 82, 0, 86, 0, 84, 0],
        [85, 0, 81, 0, 79, 0, 76, 0, 81, 0, 85, 0, 88, 0, 0, 0]
      ];
      const melTable = section === 1 ? leads1 : section === 2 ? leads2 : leads0;
      const lead = melTable[bar][s];
      if (lead) {
        this.note(lead, t, d * 1.75, 'square', 0.085, 4, 0.006);
        this.note(lead - 12, t, d * 1.4, 'triangle', 0.06, -4, 0.008);
      }

      // Shimmering 16th-note background arpeggio in sections 1 & 3
      if ((section === 1 || section === 3) && s % 2 === 1) {
        const arpOffsets = [12, 15, 19, 24];
        this.note(root + 12 + arpOffsets[(s >> 1) % 4], t, d * 0.9, 'triangle', 0.045, 0, 0.005);
      }
    }

    // =========================================================================
    // 3) COAST IN-GAME TRACK — Turbo Coastal Highway Synthwave (148 BPM)
    // =========================================================================
    playCoastStep(step, t, d) {
      const section = Math.floor(step / 64) % 4;
      const bar = Math.floor(step / 16) % 4;
      const s = step % 16;

      // Bright uplifting E minor / G major highway synthwave: Em -> C -> G -> D (Section B: Am -> Em -> C -> B7)
      const roots = section === 2 ? [45, 40, 48, 47] : [40, 48, 43, 50];
      const chords = section === 2
        ? [[57, 60, 64], [52, 55, 59], [60, 64, 67], [59, 63, 66]]
        : [[52, 55, 59], [60, 64, 67], [55, 59, 62], [50, 54, 57]];
      const root = roots[bar];
      const ch = chords[bar];

      // Pumping 8th-note synthwave bassline with octave leaps
      if (s % 2 === 0) {
        const oct = (s % 4 === 2) ? 12 : 0;
        this.note(root + oct, t, d * 1.5, 'sawtooth', 0.14, 0, 0.006);
      }

      // Four-on-the-floor turbo arcade percussion
      if (s % 4 === 0) this.kick(t, 0.38, 155);
      if (s === 4 || s === 12) this.snare(t, 0.24, 220);
      this.hat(t, s % 4 === 2 ? 0.10 : 0.038, s % 4 === 2);

      // Bright synthwave brass chord stabs
      if (s === 0 || s === 6 || s === 12) {
        for (const m of ch) {
          this.note(m, t, d * 2.6, 'sawtooth', 0.042, 6, 0.01);
          this.note(m, t, d * 2.6, 'triangle', 0.038, -6, 0.01);
        }
      }

      // Soaring highway synthwave lead melody
      const coastA = [
        [76, 0, 79, 0, 83, 0, 0, 81, 79, 0, 76, 0, 74, 0, 76, 0],
        [79, 0, 83, 0, 84, 0, 0, 83, 79, 0, 76, 0, 0, 0, 79, 0],
        [83, 0, 86, 0, 83, 0, 79, 0, 81, 0, 79, 0, 76, 0, 74, 0],
        [78, 0, 81, 0, 86, 0, 83, 0, 81, 0, 78, 0, 74, 0, 0, 0]
      ];
      const coastB = [
        [88, 0, 86, 0, 83, 0, 86, 88, 83, 0, 79, 0, 83, 0, 0, 0],
        [84, 0, 83, 0, 79, 0, 83, 84, 79, 0, 76, 0, 79, 0, 0, 0],
        [86, 0, 83, 0, 79, 0, 81, 83, 86, 0, 88, 0, 86, 0, 83, 0],
        [86, 83, 81, 0, 78, 0, 81, 0, 86, 0, 88, 0, 91, 0, 0, 0]
      ];
      const lead = (section % 2 === 0 ? coastA : coastB)[bar][s];
      if (lead) {
        this.note(lead, t, d * 2.1, 'sawtooth', 0.072, 5, 0.008);
        this.note(lead, t, d * 2.1, 'square', 0.045, -5, 0.008);
      }

      // Sparkling 16th coastal arpeggio
      const arp = ch[s % 3] + (s >= 8 ? 24 : 12);
      this.note(arp, t, d * 0.75, 'triangle', 0.036, 0, 0.004);
    }
  }

  const engine = new BgmEngine();
  globalThis.IronBgm = {
    setEnabled: (on, ctx) => engine.setEnabled(on, ctx),
    setTrack: (track, ctx) => engine.setTrack(track, ctx),
    setDuck: duck => engine.setDuck(duck),
    current: () => ({ track: engine.track, enabled: engine.enabled, ducked: engine.ducked })
  };
})();
