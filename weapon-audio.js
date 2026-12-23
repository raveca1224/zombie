(() => {
  'use strict';

  // Each WAV contains three single-shot takes followed by the four reload cues.
  const clips = {
    shot: [[0, .32], [.36, .32], [.72, .32]],
    remove: [[1.08, .33]],
    insert: [[1.42, .23]],
    rack: [[1.66, .17]],
    latch: [[1.84, .12]]
  };
  const weapons = ['pistol', 'rifle'];
  const handlingGain = {remove: .22, insert: .25, rack: .30, latch: .10};
  const shotPitch = {pistol: .74, rifle: .70, shotgun: .46, chainsaw: .52};
  const downloads = new Map();
  const players = new WeakMap();
  const voiceLimit = 12;

  function download(weapon) {
    if (!downloads.has(weapon)) {
      downloads.set(weapon, fetch(`assets/audio/${weapon}.wav?v=${weapon === 'rifle' ? 65 : 66}`)
        .then(response => {
          if (!response.ok) throw new Error('Weapon audio download failed');
          return response.arrayBuffer();
        })
        .catch(() => {
          downloads.delete(weapon);
          return null;
        }));
    }
    return downloads.get(weapon);
  }

  class Player {
    constructor(context) {
      this.context = context;
      this.buffers = new Map();
      this.loading = new Map();
      this.voices = new Set();
      this.nextShot = {pistol: 0, rifle: 0, shotgun: 0, chainsaw: 0};
      this.revision = 0;
      this.bus = context.createDynamicsCompressor();
      this.bus.threshold.value = -13;
      this.bus.knee.value = 10;
      this.bus.ratio.value = 4;
      this.bus.attack.value = .002;
      this.bus.release.value = .065;
      this.bus.connect(context.destination);
      // Warm low-pass filter on gunshots to soften ear-fatiguing high transients.
      this.shotFilter = context.createBiquadFilter();
      this.shotFilter.type = 'lowpass';
      this.shotFilter.frequency.value = 2300;
      this.shotFilter.Q.value = .55;
      this.shotFilter.connect(this.bus);
    }

    load(weapon) {
      if (this.buffers.has(weapon)) return Promise.resolve(this.buffers.get(weapon));
      if (!this.loading.has(weapon)) {
        this.loading.set(weapon, download(weapon)
          .then(bytes => bytes && this.context.decodeAudioData(bytes.slice(0)))
          .catch(() => null)
          .then(buffer => {
            if (buffer) this.buffers.set(weapon, buffer);
            this.loading.delete(weapon);
            return buffer;
          }));
      }
      return this.loading.get(weapon);
    }

    play(weapon, kind, delay) {
      if (weapon === 'chainsaw') {
        if (kind === 'shot') this.playChainsaw(this.context.currentTime + delay);
        return;
      }
      const when = this.context.currentTime + delay;
      const revision = this.revision;
      const sampleKey = weapon === 'pistol' ? 'pistol' : 'rifle';
      const buffer = this.buffers.get(sampleKey);
      if (buffer) {
        this.start(buffer, weapon, kind, when);
        return;
      }
      return this.load(sampleKey).then(loaded => {
        if (loaded && revision === this.revision && this.context.currentTime - when < .10) {
          this.start(loaded, weapon, kind, when);
        }
      });
    }

    start(buffer, weapon, kind, when) {
      const context = this.context;
      if (context.state !== 'running') return;
      const takes = clips[kind];
      const take = kind === 'shot' ? this.nextShot[weapon]++ % takes.length : 0;
      const [offset, duration] = takes[take];
      if (this.voices.size >= voiceLimit) {
        const oldest = this.voices.values().next().value;
        this.voices.delete(oldest);
        oldest.stop();
      }

      const source = context.createBufferSource();
      const gain = context.createGain();
      source.buffer = buffer;
      if (kind === 'shot') {
        const basePitch = shotPitch[weapon] ?? .72;
        source.playbackRate.value = basePitch + (Math.random() - .5) * .045;
        gain.gain.value = weapon === 'shotgun' ? .56 : .38;
        source.connect(gain);
        gain.connect(this.shotFilter);
        if (weapon === 'shotgun') {
          // Deep sub-bass 12G shotgun punch layer
          const t0 = Math.max(when, context.currentTime);
          const osc = context.createOscillator(), og = context.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(92, t0);
          osc.frequency.exponentialRampToValueAtTime(28, t0 + .16);
          og.gain.setValueAtTime(.24, t0);
          og.gain.exponentialRampToValueAtTime(.001, t0 + .18);
          osc.connect(og); og.connect(this.bus);
          osc.start(t0); osc.stop(t0 + .19);
        }
      } else {
        source.playbackRate.value = weapon === 'shotgun' ? .84 : .94;
        gain.gain.value = weapon === 'shotgun' ? handlingGain[kind] * 1.25 : handlingGain[kind];
        source.connect(gain);
        gain.connect(this.bus);
      }
      this.voices.add(source);
      const release = () => {
        this.voices.delete(source);
        source.disconnect();
        gain.disconnect();
      };
      source.addEventListener('ended', release, {once: true});
      try {
        source.start(Math.max(when, context.currentTime), offset, duration);
      } catch {
        release();
      }
    }

    playChainsaw(when) {
      const context = this.context;
      if (context.state !== 'running') return;
      const t0 = Math.max(when, context.currentTime);
      // Throttle rapid overlapping swings so multi-cleaves stay heavy and never stack harshly
      if (this._lastChainsawAt && t0 - this._lastChainsawAt < .16) return;
      this._lastChainsawAt = t0;
      // Heavy, slow-sweeping low-RPM 2-stroke bass saw grind (zero harsh high-frequency whine)
      const saw = context.createOscillator(), sub = context.createOscillator();
      const filter = context.createBiquadFilter(), g = context.createGain();
      saw.type = 'sawtooth';
      sub.type = 'triangle';
      const pitchJitter = (Math.random() - .5) * 4;
      saw.frequency.setValueAtTime(48 + pitchJitter, t0);
      saw.frequency.exponentialRampToValueAtTime(74 + pitchJitter, t0 + .12);
      saw.frequency.exponentialRampToValueAtTime(58 + pitchJitter, t0 + .28);
      saw.frequency.exponentialRampToValueAtTime(34 + pitchJitter, t0 + .38);
      sub.frequency.setValueAtTime(42, t0);
      sub.frequency.exponentialRampToValueAtTime(52, t0 + .12);
      sub.frequency.exponentialRampToValueAtTime(24, t0 + .37);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(210, t0);
      filter.frequency.exponentialRampToValueAtTime(390, t0 + .12);
      filter.frequency.exponentialRampToValueAtTime(290, t0 + .27);
      filter.frequency.exponentialRampToValueAtTime(145, t0 + .38);
      filter.Q.value = .72;
      g.gain.setValueAtTime(.001, t0);
      g.gain.linearRampToValueAtTime(.145, t0 + .045);
      g.gain.setValueAtTime(.125, t0 + .25);
      g.gain.exponentialRampToValueAtTime(.001, t0 + .39);
      saw.connect(filter); sub.connect(filter); filter.connect(g); g.connect(this.bus);
      saw.start(t0); sub.start(t0);
      saw.stop(t0 + .40); sub.stop(t0 + .40);
    }

    stop() {
      this.revision++;
      for (const source of this.voices) source.stop();
      this.voices.clear();
    }
  }

  function playerFor(context) {
    if (!context || typeof fetch !== 'function') return null;
    if (!players.has(context)) {
      try {
        players.set(context, new Player(context));
      } catch {
        return null;
      }
    }
    return players.get(context);
  }

  function preload() {
    if (typeof fetch === 'function') return Promise.all(weapons.map(download));
  }

  function prepare(context) {
    const player = playerFor(context);
    if (player) return Promise.all(weapons.map(weapon => player.load(weapon)));
  }

  function play(context, weapon, kind, delay = 0) {
    if (context?.state === 'running' && Object.hasOwn(clips, kind)) {
      const w = weapon === 'pistol' ? 'pistol' : weapon === 'shotgun' ? 'shotgun' : weapon === 'chainsaw' ? 'chainsaw' : 'rifle';
      return playerFor(context)?.play(w, kind, delay);
    }
  }

  function stop(context) {
    players.get(context)?.stop();
  }

  globalThis.IronWeaponAudio = {preload, prepare, play, stop};
})();
