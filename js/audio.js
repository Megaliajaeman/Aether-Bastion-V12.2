window.AetherV12 = window.AetherV12 || {};

(function (ns) {
  // MIDI note number to frequency (A4 = 69 = 440Hz)
  function midiToFreq(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  // Note helper map for clean chiptune composition
  const N = {
    _: 0,
    C2: 36, Cs2: 37, D2: 38, Eb2: 39, E2: 40, F2: 41, Fs2: 42, G2: 43, Ab2: 44, A2: 45, Bb2: 46, B2: 47,
    C3: 48, Cs3: 49, D3: 50, Eb3: 51, E3: 52, F3: 53, Fs3: 54, G3: 55, Ab3: 56, A3: 57, Bb3: 58, B3: 59,
    C4: 60, Cs4: 61, D4: 62, Eb4: 63, E4: 64, F4: 65, Fs4: 66, G4: 67, Ab4: 68, A4: 69, Bb4: 70, B4: 71,
    C5: 72, Cs5: 73, D5: 74, Eb5: 75, E5: 76, F5: 77, Fs5: 78, G5: 79, Ab5: 80, A5: 81, Bb5: 82, B5: 83,
    C6: 84, D6: 86, E6: 88
  };

  /*
   * 4 Original 8-Bit Chiptune BGM Tracks (64 16th-note steps = 4 bars each)
   * Channels:
   * - lead: square melody
   * - arp:  soft square/triangle harmony arpeggio
   * - bass: warm triangle/saw bassline
   * - drum: 'K' kick, 'S' snare, 'H' hi-hat, 'O' open-hat, '.' rest
   */
  const BGM_TRACKS = {
    // 1. LOBBY: Bright, bouncy 8-bit RPG/Subculture Hub Groove (C major -> Am -> F -> G)
    LOBBY: {
      bpm: 120,
      leadWave: 'square',
      arpWave: 'triangle',
      bassWave: 'triangle',
      leadVol: 0.055,
      arpVol: 0.042,
      bassVol: 0.09,
      lead: [
        N.E5, N._, N.G5, N._, N.A5, N._, N.G5, N.E5, N.C5, N._, N.D5, N._, N.E5, N._, N._, N._,
        N.E5, N._, N.D5, N._, N.C5, N._, N.A4, N._, N.C5, N._, N.E5, N._, N.D5, N._, N._, N._,
        N.F5, N._, N.E5, N._, N.D5, N._, N.C5, N._, N.A4, N._, N.C5, N._, N.D5, N._, N.E5, N._,
        N.G5, N._, N.F5, N._, N.E5, N._, N.D5, N._, N.C5, N._, N.D5, N.E5, N.G5, N._, N._, N._
      ],
      arp: [
        N.C4, N.E4, N.G4, N.C5, N.G4, N.E4, N.C4, N.E4, N.C4, N.E4, N.G4, N.C5, N.G4, N.E4, N.G4, N.E4,
        N.A3, N.C4, N.E4, N.A4, N.E4, N.C4, N.A3, N.C4, N.A3, N.C4, N.E4, N.A4, N.E4, N.C4, N.E4, N.C4,
        N.F3, N.A3, N.C4, N.F4, N.C4, N.A3, N.F3, N.A3, N.F3, N.A3, N.C4, N.F4, N.C4, N.A3, N.C4, N.A3,
        N.G3, N.B3, N.D4, N.G4, N.D4, N.B3, N.G3, N.B3, N.G3, N.B3, N.D4, N.G4, N.B4, N.G4, N.D4, N.B3
      ],
      bass: [
        N.C3, N._, N._, N.C3, N._, N._, N.G2, N._, N.C3, N._, N._, N.C3, N.G2, N._, N.B2, N._,
        N.A2, N._, N._, N.A2, N._, N._, N.E2, N._, N.A2, N._, N._, N.A2, N.E2, N._, N.G2, N._,
        N.F2, N._, N._, N.F2, N._, N._, N.C3, N._, N.F2, N._, N._, N.F2, N.C3, N._, N.F2, N._,
        N.G2, N._, N._, N.G2, N._, N._, N.D3, N._, N.G2, N._, N.A2, N._, N.B2, N._, N.G2, N._
      ],
      drum: 'K.H.S.H.K.H.S.H.K.H.S.H.K.K.S.H.K.H.S.H.K.H.S.H.K.H.S.H.K.S.K.O.'
    },

    // 2. SUMMON: Dreamy celestial subculture gacha theme (D major / Bm / G / A)
    SUMMON: {
      bpm: 106,
      leadWave: 'triangle',
      arpWave: 'sine',
      bassWave: 'triangle',
      leadVol: 0.075,
      arpVol: 0.05,
      bassVol: 0.08,
      lead: [
        N.Fs5, N._, N._, N.A5, N._, N._, N.D6, N._, N.Cs5, N._, N.A5, N._, N.Fs5, N._, N._, N._,
        N.D5,  N._, N._, N.Fs5,N._, N._, N.B5, N._, N.A5,  N._, N.Fs5,N._, N.D5,  N._, N._, N._,
        N.G5,  N._, N.B5,N._, N.D6, N._, N.B5, N._, N.A5,  N._, N.G5, N._, N.Fs5, N._, N._, N._,
        N.E5,  N._, N.A5,N._, N.Cs5,N._, N.E5, N._, N.A5,  N._, N.G5, N._, N.Fs5, N._, N.E5, N._
      ],
      arp: [
        N.D4, N.Fs4, N.A4, N.D5, N.A4, N.Fs4, N.D5, N.Fs5, N.D4, N.Fs4, N.A4, N.D5, N.A4, N.Fs4, N.A4, N.D5,
        N.B3, N.D4,  N.Fs4,N.B4, N.Fs4,N.D4,  N.B4, N.D5,  N.B3, N.D4,  N.Fs4,N.B4, N.Fs4,N.D4,  N.Fs4,N.B4,
        N.G3, N.B3,  N.D4, N.G4, N.D4, N.B3,  N.G4, N.B4,  N.G3, N.B3,  N.D4, N.G4, N.D4, N.B3,  N.D4, N.G4,
        N.A3, N.Cs4, N.E4, N.A4, N.E4, N.Cs4, N.A4, N.Cs5, N.A3, N.Cs4, N.E4, N.A4, N.E4, N.Cs4, N.E4, N.A4
      ],
      bass: [
        N.D3, N._, N._, N._, N._, N._, N.A2, N._, N.D3, N._, N._, N._, N.A2, N._, N._, N._,
        N.B2, N._, N._, N._, N._, N._, N.Fs2,N._, N.B2, N._, N._, N._, N.Fs2,N._, N._, N._,
        N.G2, N._, N._, N._, N._, N._, N.D3, N._, N.G2, N._, N._, N._, N.D3, N._, N._, N._,
        N.A2, N._, N._, N._, N._, N._, N.E2, N._, N.A2, N._, N._, N._, N.E2, N._, N.A2, N._
      ],
      drum: 'K...H...K...H...K...H...K...O...K...H...K...H...K...H...K...O...'
    },

    // 3. BATTLE: Energetic 8-Bit Heroic Tower Defense Action (E minor -> C -> D -> Bm/E)
    BATTLE: {
      bpm: 138,
      leadWave: 'square',
      arpWave: 'square',
      bassWave: 'triangle',
      leadVol: 0.056,
      arpVol: 0.028,
      bassVol: 0.095,
      lead: [
        N.E5, N._, N.E5, N.G5, N.B5, N._, N.A5, N.G5, N.Fs5, N._, N.G5, N.A5, N.B5, N._, N._, N._,
        N.C6, N._, N.B5, N._, N.A5, N._, N.G5, N._, N.E5, N._, N.G5, N.A5, N.G5, N._, N._, N._,
        N.D5, N._, N.Fs5,N._, N.A5, N._, N.G5, N.Fs5, N.E5, N._, N.D5, N._, N.Fs5,N._, N.A5, N._,
        N.B5, N._, N.A5, N.G5, N.Fs5,N._, N.E5, N.D5, N.E5, N._, N.G5, N._, N.E5, N._, N._, N._
      ],
      arp: [
        N.E4, N.G4, N.B4, N.E5, N.B4, N.G4, N.E4, N.G4, N.E4, N.G4, N.B4, N.E5, N.B4, N.G4, N.E4, N.B4,
        N.C4, N.E4, N.G4, N.C5, N.G4, N.E4, N.C4, N.E4, N.C4, N.E4, N.G4, N.C5, N.G4, N.E4, N.C4, N.G4,
        N.D4, N.Fs4,N.A4, N.D5, N.A4, N.Fs4,N.D4, N.Fs4,N.D4, N.Fs4,N.A4, N.D5, N.A4, N.Fs4,N.D4, N.A4,
        N.B3, N.D4, N.Fs4,N.B4, N.Fs4,N.D4, N.B3, N.Fs4,N.E4, N.G4, N.B4, N.E5, N.B4, N.G4, N.E4, N.G4
      ],
      bass: [
        N.E2, N.E2, N.E3, N._, N.E2, N.E2, N.G2, N._, N.E2, N.E2, N.B2, N._, N.E2, N.G2, N.B2, N._,
        N.C2, N.C2, N.C3, N._, N.C2, N.C2, N.G2, N._, N.C2, N.C2, N.C3, N._, N.C2, N.E2, N.G2, N._,
        N.D2, N.D2, N.D3, N._, N.D2, N.D2, N.A2, N._, N.D2, N.D2, N.D3, N._, N.D2, N.Fs2,N.A2, N._,
        N.B2, N.B2, N.Fs2,N._, N.B2, N.A2, N.G2, N.Fs2,N.E2, N.E2, N.E3, N._, N.B2, N.G2, N.Fs2,N._
      ],
      drum: 'K.H.S.H.K.K.S.H.K.H.S.H.K.K.S.O.K.H.S.H.K.K.S.H.K.H.S.H.K.S.S.O.'
    },

    // 4. BOSS: High-Octane 8-Bit Boss Showdown (F minor Phrygian, 158 BPM!)
    BOSS: {
      bpm: 158,
      leadWave: 'square',
      arpWave: 'sawtooth',
      bassWave: 'sawtooth',
      leadVol: 0.06,
      arpVol: 0.025,
      bassVol: 0.065,
      lead: [
        N.F5, N._, N.Fs5,N._, N.F5, N.Eb5,N.C5, N._, N.F5, N._, N.Ab5,N._, N.G5, N._, N._, N._,
        N.Bb5,N._, N.Ab5,N.G5, N.F5, N._, N.Eb5,N._, N.C5, N._, N.Eb5,N.F5, N.G5, N._, N._, N._,
        N.F5, N.F5,N.Ab5,N._, N.C6, N._, N.Bb5,N.Ab5,N.G5, N._, N.F5, N.Eb5,N.C5, N._, N.Eb5,N._,
        N.F5, N._, N.G5, N.Ab5,N.Bb5,N._, N.C6, N._, N.Ab5,N.G5,N.F5, N.Eb5,N.F5, N._, N._, N._
      ],
      arp: [
        N.F4, N.Ab4,N.C5, N.F4, N.Fs4,N.Bb4,N.Cs5,N.Fs4,N.F4, N.Ab4,N.C5, N.F4, N.G4, N.Bb4,N.D5, N.G4,
        N.Eb4,N.G4, N.Bb4,N.Eb4,N.C4, N.Eb4,N.G4, N.C4, N.Cs4,N.F4, N.Ab4,N.Cs4,N.C4, N.E4, N.G4, N.C4,
        N.F4, N.Ab4,N.C5, N.F4, N.Ab4,N.C5, N.Eb5,N.Ab4,N.G4, N.Bb4,N.D5, N.G4, N.C4, N.Eb4,N.G4, N.C4,
        N.Cs4,N.F4, N.Ab4,N.Cs4,N.Eb4,N.G4, N.Bb4,N.Eb4,N.C4, N.E4, N.G4, N.C5, N.F4, N.Ab4,N.C5, N.F4
      ],
      bass: [
        N.F2, N.F2, N.F3, N.F2, N.Fs2,N.Fs2,N.Fs3,N.Fs2,N.F2, N.F2, N.F3, N.F2, N.G2, N.G2, N.G3, N.G2,
        N.Eb2,N.Eb2,N.Eb3,N.Eb2,N.C2, N.C2, N.C3, N.C2, N.Cs2,N.Cs2,N.Cs3,N.Cs2,N.C2, N.C2, N.G2, N.C2,
        N.F2, N.F2, N.F3, N.F2, N.Ab2,N.Ab2,N.Ab3,N.Ab2,N.G2, N.G2, N.G3, N.G2, N.C2, N.C2, N.C3, N.C2,
        N.Cs2,N.Cs2,N.Cs3,N.Cs2,N.Eb2,N.Eb2,N.Eb3,N.Eb2,N.C2, N.E2, N.G2, N.C3, N.F2, N.F2, N.C2, N.F2
      ],
      drum: 'K.K.S.H.K.K.S.H.K.K.S.H.K.S.K.S.K.K.S.H.K.K.S.H.K.K.S.K.S.S.K.O.'
    }
  };

  class RetroAudio {
    constructor() {
      this.ctx = null;
      this.sfxGain = null;
      this.bgmGain = null;
      this.bgmFilter = null;
      this.noiseBuffer = null;

      this.sfxMuted = false;
      this.bgmMuted = false;
      this.lastPlayMap = {};

      // BGM Sequencer State
      this.currentTrack = 'LOBBY';
      this.bgmRunning = false;
      this.bgmTimerId = null;
      this.bgmStep = 0;
      this.bgmNextTime = 0;
      this.bgmBaseVol = 0.72;
      this.bgmDucked = false;
      this.bgmDuckLevel = 0.1;
      this.hiddenPaused = false;

      // Pause BGM cleanly when switching browser tabs
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          this.hiddenPaused = true;
          this.stopBgmTimer();
        } else {
          this.hiddenPaused = false;
          if (!this.bgmMuted && this.ctx && this.ctx.state === 'running' && this.currentTrack) {
            this.startBgmLoop();
          }
        }
      });
    }

    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();

        // Dedicated SFX Master Bus
        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = 1.0;
        this.sfxGain.connect(this.ctx.destination);

        // Dedicated Warm-Filtered 8-Bit BGM Bus
        this.bgmFilter = this.ctx.createBiquadFilter();
        this.bgmFilter.type = 'lowpass';
        this.bgmFilter.frequency.value = 3200;
        this.bgmFilter.Q.value = 0.7;

        this.bgmGain = this.ctx.createGain();
        this.bgmGain.gain.value = this.bgmMuted ? 0 : this.bgmBaseVol;
        this.bgmFilter.connect(this.bgmGain);
        this.bgmGain.connect(this.ctx.destination);

        // Reusable 1-second white noise buffer for crisp percussion & explosions
        const sr = this.ctx.sampleRate;
        this.noiseBuffer = this.ctx.createBuffer(1, sr, sr);
        const data = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < sr; i++) data[i] = Math.random() * 2 - 1;
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().then(() => {
          if (!this.bgmMuted && !this.hiddenPaused && this.currentTrack && !this.bgmRunning) {
            this.startBgmLoop();
          }
        }).catch(() => {});
      }
    }

    unlockAndStartBgm() {
      this.init();
      if (!this.bgmMuted && !this.hiddenPaused && this.currentTrack && !this.bgmRunning) {
        this.startBgmLoop();
      }
    }

    setSfxMuted(flag) {
      this.sfxMuted = !!flag;
    }

    setBgmMuted(flag) {
      this.bgmMuted = !!flag;
      if (this.bgmMuted) {
        this.stopBgmTimer();
        if (this.bgmGain && this.ctx) {
          this.bgmGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
        }
      } else {
        this.init();
        if (this.bgmGain && this.ctx) {
          const targetVol = this.bgmDucked ? this.bgmBaseVol * this.bgmDuckLevel : this.bgmBaseVol;
          this.bgmGain.gain.setTargetAtTime(targetVol, this.ctx.currentTime, 0.06);
        }
        if (this.currentTrack && !this.hiddenPaused) {
          this.startBgmLoop();
        }
      }
    }

    // Legacy compatibility wrapper
    setMuted(flag) {
      this.setSfxMuted(flag);
    }

    setBgmDuck(ducked, level = 0.12) {
      this.bgmDucked = !!ducked;
      this.bgmDuckLevel = level;
      if (this.bgmGain && this.ctx && !this.bgmMuted) {
        const target = this.bgmDucked ? this.bgmBaseVol * this.bgmDuckLevel : this.bgmBaseVol;
        this.bgmGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
      }
    }

    duckBgmBriefly(durationMs = 1600, level = 0.12) {
      clearTimeout(this._duckTimer);
      this.setBgmDuck(true, level);
      this._duckTimer = setTimeout(() => this.setBgmDuck(false), durationMs);
    }

    playBgm(trackName) {
      if (!BGM_TRACKS[trackName]) return;
      const changed = this.currentTrack !== trackName;
      this.currentTrack = trackName;
      if (changed) {
        this.bgmStep = 0;
      }
      if (this.bgmMuted || this.hiddenPaused) return;
      if (this.ctx && this.ctx.state === 'running') {
        if (!this.bgmRunning) {
          this.startBgmLoop();
        } else if (changed) {
          // Restart cleanly on track switch
          this.bgmNextTime = this.ctx.currentTime + 0.05;
        }
      }
    }

    startBgmLoop() {
      if (!this.ctx || this.bgmMuted || this.hiddenPaused) return;
      this.stopBgmTimer();
      this.bgmRunning = true;
      this.bgmNextTime = this.ctx.currentTime + 0.06;

      if (this.bgmGain) {
        const target = this.bgmDucked ? this.bgmBaseVol * this.bgmDuckLevel : this.bgmBaseVol;
        this.bgmGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.06);
      }

      const scheduleAhead = 0.14; // 140ms lookahead prevents any rhythm jitter
      this.bgmTimerId = setInterval(() => {
        if (!this.ctx || this.ctx.state !== 'running' || this.bgmMuted || this.hiddenPaused) return;
        const track = BGM_TRACKS[this.currentTrack];
        if (!track) return;
        const stepDur = (60 / track.bpm) / 4; // 16th note duration

        // Prevent catch-up burst if main thread stalled
        if (this.bgmNextTime < this.ctx.currentTime - 0.25) {
          this.bgmNextTime = this.ctx.currentTime + 0.04;
        }

        while (this.bgmNextTime < this.ctx.currentTime + scheduleAhead) {
          this.scheduleBgmStep(track, this.bgmStep, this.bgmNextTime, stepDur);
          this.bgmNextTime += stepDur;
          this.bgmStep = (this.bgmStep + 1) % 64;
        }
      }, 35);
    }

    stopBgmTimer() {
      this.bgmRunning = false;
      if (this.bgmTimerId) {
        clearInterval(this.bgmTimerId);
        this.bgmTimerId = null;
      }
    }

    scheduleBgmStep(track, step, t, stepDur) {
      // 1. Lead Channel
      const leadNote = track.lead[step];
      if (leadNote) {
        this.bgmTone(midiToFreq(leadNote), stepDur * 1.65, track.leadWave, track.leadVol, t);
      }

      // 2. Arpeggio / Harmony Channel
      const arpNote = track.arp[step];
      if (arpNote) {
        this.bgmTone(midiToFreq(arpNote), stepDur * 0.85, track.arpWave, track.arpVol, t);
      }

      // 3. Bass Channel
      const bassNote = track.bass[step];
      if (bassNote) {
        this.bgmTone(midiToFreq(bassNote), stepDur * 1.25, track.bassWave, track.bassVol, t);
      }

      // 4. Retro Drum Channel
      const d = track.drum[step];
      if (d === 'K') {
        this.bgmKick(t);
      } else if (d === 'S') {
        this.bgmNoisePerc(t, 0.085, 0.045, 1600);
      } else if (d === 'H') {
        this.bgmNoisePerc(t, 0.028, 0.02, 5200);
      } else if (d === 'O') {
        this.bgmNoisePerc(t, 0.095, 0.025, 4200);
      }
    }

    bgmTone(freq, dur, type, vol, t0) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(vol, t0 + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
      osc.connect(gain);
      gain.connect(this.bgmFilter);
      osc.start(t0);
      osc.stop(t0 + dur + 0.015);
    }

    bgmKick(t0) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(135, t0);
      osc.frequency.exponentialRampToValueAtTime(38, t0 + 0.085);
      gain.gain.setValueAtTime(0.11, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.095);
      osc.connect(gain);
      gain.connect(this.bgmFilter);
      osc.start(t0);
      osc.stop(t0 + 0.11);
    }

    bgmNoisePerc(t0, dur, vol, hpFreq) {
      if (!this.noiseBuffer) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'highpass';
      filt.frequency.setValueAtTime(hpFreq, t0);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
      src.connect(filt);
      filt.connect(gain);
      gain.connect(this.bgmGain);
      src.start(t0);
      src.stop(t0 + dur + 0.01);
    }

    // ==================== SFX ENGINE ====================
    throttle(key, minGapMs) {
      const now = performance.now();
      if (this.lastPlayMap[key] && now - this.lastPlayMap[key] < minGapMs) return false;
      this.lastPlayMap[key] = now;
      return true;
    }

    tone(freq, dur, type = 'square', gainVal = 0.08, delay = 0, slideTo = null) {
      if (this.sfxMuted) return;
      this.init();
      if (!this.ctx || !this.sfxGain) return;
      const t0 = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      }
      gain.gain.setValueAtTime(gainVal, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t0);
      osc.stop(t0 + dur + 0.015);
    }

    noise(dur, gainVal = 0.08, delay = 0) {
      if (this.sfxMuted) return;
      this.init();
      if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const gain = this.ctx.createGain();
      const t0 = this.ctx.currentTime + delay;
      gain.gain.setValueAtTime(gainVal, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(gain);
      gain.connect(this.sfxGain);
      src.start(t0);
      src.stop(t0 + dur + 0.015);
    }

    // ===== UI & CLASH LEVEL-UP SFX =====
    playClick() { this.tone(640, 0.045, 'square', 0.055, 0, 820); }
    playDeploy() {
      this.tone(330, 0.055, 'square', 0.075, 0);
      this.tone(523, 0.085, 'square', 0.075, 0.05);
    }
    playUpgrade() {
      [440, 554, 659, 880].forEach((f, i) => this.tone(f, 0.075, 'square', 0.07, i * 0.055));
    }
    playCardLevelUp() {
      const seq = [523, 659, 784, 1046, 1318];
      seq.forEach((f, i) => this.tone(f, 0.11, 'square', 0.085, i * 0.065));
      this.tone(1046, 0.28, 'triangle', 0.09, 0.34);
    }
    playSell() {
      this.tone(560, 0.06, 'triangle', 0.075, 0, 310);
      this.tone(760, 0.08, 'square', 0.06, 0.05);
    }
    playWaveStart() {
      [262, 330, 392, 523].forEach((f, i) => this.tone(f, 0.1, 'square', 0.08, i * 0.075));
    }
    playAugment() {
      [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.11, 'triangle', 0.09, i * 0.065));
    }
    playCoreHit() {
      if (!this.throttle('coreHit', 140)) return;
      this.tone(150, 0.18, 'sawtooth', 0.12, 0, 55);
      this.noise(0.12, 0.09);
    }
    playVictory() {
      this.duckBgmBriefly(2000, 0.08);
      const notes = [523, 659, 784, 1046, 784, 1046, 1318];
      const times = [0, 0.09, 0.18, 0.28, 0.42, 0.52, 0.64];
      notes.forEach((f, i) => this.tone(f, 0.15, 'square', 0.09, times[i]));
    }
    playDefeat() {
      this.duckBgmBriefly(1800, 0.08);
      [392, 349, 311, 233].forEach((f, i) => this.tone(f, 0.18, 'sawtooth', 0.09, i * 0.16));
    }

    // ===== SUBCULTURE GACHA CUTSCENE SFX =====
    playGachaCharge() {
      const notes = [262, 311, 370, 440, 523, 622, 740, 880];
      notes.forEach((f, i) => this.tone(f, 0.09, 'triangle', 0.065, i * 0.075));
    }
    playGachaMeteor() {
      this.noise(0.45, 0.07);
      this.tone(920, 0.55, 'sawtooth', 0.06, 0, 220);
    }
    playGachaFakeoutCrack() {
      this.noise(0.22, 0.13);
      this.tone(180, 0.18, 'sawtooth', 0.11, 0, 90);
      [523, 698, 880, 1175, 1568].forEach((f, i) => this.tone(f, 0.11, 'square', 0.09, 0.14 + i * 0.06));
    }
    playGachaImpact(rarity) {
      this.noise(0.2, 0.11);
      if (rarity === 'MYTHIC') {
        const seq = [523, 659, 784, 988, 1046, 1318, 1568, 2093];
        seq.forEach((f, i) => this.tone(f, 0.14, 'square', 0.095, i * 0.06));
      } else if (rarity === 'LEGENDARY') {
        const seq = [440, 554, 659, 880, 1108, 1318];
        seq.forEach((f, i) => this.tone(f, 0.13, 'square', 0.09, i * 0.065));
      } else if (rarity === 'EPIC') {
        [392, 494, 587, 784].forEach((f, i) => this.tone(f, 0.11, 'triangle', 0.085, i * 0.055));
      } else {
        this.tone(440, 0.12, 'square', 0.07, 0, 660);
      }
    }
    playPreRevealSwell(rarity) {
      if (rarity === 'MYTHIC') {
        this.noise(0.35, 0.09);
        this.tone(220, 0.38, 'sawtooth', 0.09, 0, 1760);
        this.tone(330, 0.38, 'square', 0.07, 0.04, 2093);
      } else if (rarity === 'LEGENDARY') {
        this.noise(0.28, 0.08);
        this.tone(240, 0.34, 'sawtooth', 0.08, 0, 1318);
      } else if (rarity === 'EPIC') {
        this.noise(0.18, 0.08);
        this.tone(320, 0.25, 'square', 0.075, 0, 988);
      }
    }
    playCardFlip(rarity) {
      if (rarity === 'MYTHIC') {
        this.noise(0.26, 0.13);
        this.tone(110, 0.22, 'sawtooth', 0.11, 0, 55);
        [523, 659, 784, 988, 1046, 1318, 1568, 2093].forEach((f, i) => this.tone(f, 0.15, 'square', 0.095, i * 0.055));
      } else if (rarity === 'LEGENDARY') {
        this.noise(0.22, 0.12);
        this.tone(130, 0.18, 'sawtooth', 0.10, 0, 65);
        [440, 554, 659, 880, 1108, 1318].forEach((f, i) => this.tone(f, 0.14, 'square', 0.09, i * 0.06));
      } else if (rarity === 'EPIC') {
        // Punchy violet lightning slam + bold 8-bit power chord!
        this.noise(0.16, 0.11);
        this.tone(165, 0.16, 'sawtooth', 0.095, 0, 82);
        [392, 494, 587, 784, 988].forEach((f, i) => this.tone(f, 0.11, 'square', 0.085, i * 0.048));
      } else {
        this.tone(580, 0.06, 'triangle', 0.07, 0, 880);
      }
    }
    playRareDeploy(rarity) {
      if (rarity === 'MYTHIC') {
        this.noise(0.18, 0.10);
        [523, 784, 1046, 1568].forEach((f, i) => this.tone(f, 0.11, 'square', 0.085, i * 0.045));
      } else if (rarity === 'LEGENDARY') {
        this.noise(0.14, 0.09);
        [440, 659, 880, 1318].forEach((f, i) => this.tone(f, 0.1, 'square', 0.08, i * 0.045));
      } else if (rarity === 'EPIC') {
        this.noise(0.1, 0.08);
        [392, 587, 784].forEach((f, i) => this.tone(f, 0.09, 'square', 0.075, i * 0.045));
      } else {
        this.playDeploy();
      }
    }

    // ===== TOWER ATTACK SFX =====
    playTowerSfx(key) {
      if (!this.throttle('t_' + key, 70)) return;
      switch (key) {
        case 'shoot':
          this.tone(520, 0.05, 'square', 0.042, 0, 210);
          break;
        case 'freeze':
          this.tone(920, 0.09, 'triangle', 0.05, 0, 1480);
          break;
        case 'mortar':
          this.noise(0.14, 0.068);
          this.tone(130, 0.15, 'sawtooth', 0.068, 0, 48);
          break;
        case 'tesla':
          this.tone(1100, 0.04, 'sawtooth', 0.05, 0, 480);
          this.tone(860, 0.05, 'square', 0.04, 0.035, 1320);
          break;
        case 'sniper':
          this.noise(0.06, 0.06);
          this.tone(980, 0.11, 'square', 0.065, 0, 160);
          break;
        case 'siuuu':
          this.tone(330, 0.08, 'square', 0.07, 0, 660);
          this.tone(784, 0.15, 'sawtooth', 0.075, 0.08, 392);
          break;
        case 'bark':
          this.tone(240, 0.04, 'sawtooth', 0.06, 0, 520);
          this.tone(420, 0.045, 'square', 0.055, 0.045, 180);
          break;
        case 'giga':
          this.tone(95, 0.18, 'sawtooth', 0.10, 0, 42);
          this.tone(190, 0.12, 'square', 0.05, 0.02, 70);
          break;
        case 'quake':
          this.noise(0.24, 0.11);
          this.tone(82, 0.28, 'sawtooth', 0.12, 0, 32);
          break;
        case 'rick':
          this.tone(440, 0.065, 'square', 0.055, 0);
          this.tone(494, 0.065, 'square', 0.055, 0.065);
          this.tone(587, 0.075, 'square', 0.055, 0.13);
          this.tone(494, 0.075, 'square', 0.055, 0.205);
          break;
        case 'doge':
          this.tone(360, 0.07, 'triangle', 0.06, 0, 740);
          this.tone(540, 0.09, 'square', 0.055, 0.06, 1080);
          break;
        default:
          this.tone(440, 0.05, 'square', 0.04);
      }
    }
  }

  ns.audio = new RetroAudio();
})(window.AetherV12);
