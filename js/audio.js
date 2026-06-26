// js/audio.js

class GameAudioSynthesizer {
  constructor() {
    this.ctx = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.isPlayingMusic = false;
    this.schedulerTimer = null;
    
    // Music track variables
    this.currentWorld = 1;
    this.tempo = 120;
    this.nextNoteTime = 0.0;
    this.currentBeat = 0;
    
    // Notes databases for BGM loops
    // Notes are MIDI numbers
    this.tracks = {
      1: { // World 1: Cheerful & Relaxing Forest
        tempo: 105,
        melody: [60, 62, 64, 67, 69, 67, 64, 60, 65, 67, 69, 72, 72, 69, 67, 65], // C Major pentatonic feel
        bass: [48, 48, 52, 52, 53, 53, 55, 55, 48, 48, 52, 52, 53, 55, 48, 48],
        wave: 'triangle'
      },
      2: { // World 2: Marine Adventure Sea Shanty
        tempo: 110,
        melody: [57, 60, 62, 64, 62, 60, 57, 57, 60, 60, 64, 64, 62, 57, 59, 57], // A minor sea shanty rhythm
        bass: [45, 45, 48, 48, 45, 45, 47, 47, 45, 45, 48, 48, 43, 43, 45, 45],
        wave: 'sine'
      },
      3: { // World 3: Dark Shadows Epic (Minor/mysterious)
        tempo: 90,
        melody: [50, 53, 55, 57, 58, 57, 55, 53, 50, 52, 53, 55, 52, 50, 49, 50], // D minor/harmonic minor feel
        bass: [38, 38, 38, 38, 41, 41, 41, 41, 38, 38, 38, 38, 37, 37, 38, 38],
        wave: 'sawtooth'
      },
      4: { // World 4: Futuristic Space Techno (Fast & energetic)
        tempo: 135,
        melody: [72, 67, 70, 72, 74, 70, 72, 67, 72, 72, 75, 74, 72, 70, 67, 70], // Cyber pentatonic
        bass: [36, 48, 36, 48, 38, 50, 38, 50, 39, 51, 39, 51, 34, 46, 36, 48], // Octave jumping bass
        wave: 'square'
      }
    };
  }

  init() {
    if (this.ctx) return;
    
    // Create Audio Context (standard + webkit fallback)
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    
    this.ctx = new AudioContextClass();
    
    // Master volume controls
    this.musicGain = this.ctx.createGain();
    this.sfxGain = this.ctx.createGain();
    
    // Set initial volumes from config
    const settings = window.dataManager ? window.dataManager.state.settings : { musicVolume: 0.4, sfxVolume: 0.5, musicEnabled: true, sfxEnabled: true };
    this.musicGain.gain.value = settings.musicEnabled ? settings.musicVolume : 0;
    this.sfxGain.gain.value = settings.sfxEnabled ? settings.sfxVolume : 0;
    
    // Connect to destination
    this.musicGain.connect(this.ctx.destination);
    this.sfxGain.connect(this.ctx.destination);
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  setMusicVolume(volume) {
    this.init();
    if (!this.musicGain) return;
    const settings = window.dataManager.state.settings;
    if (settings.musicEnabled) {
      this.musicGain.gain.value = volume;
    }
  }

  setSfxVolume(volume) {
    this.init();
    if (!this.sfxGain) return;
    const settings = window.dataManager.state.settings;
    if (settings.sfxEnabled) {
      this.sfxGain.gain.value = volume;
    }
  }

  toggleMusic(enabled) {
    this.init();
    if (!this.musicGain) return;
    const volume = window.dataManager.state.settings.musicVolume;
    this.musicGain.gain.value = enabled ? volume : 0;
    
    if (enabled && !this.isPlayingMusic) {
      this.startMusicLoop();
    } else if (!enabled && this.isPlayingMusic) {
      this.stopMusicLoop();
    }
  }

  toggleSfx(enabled) {
    this.init();
    if (!this.sfxGain) return;
    const volume = window.dataManager.state.settings.sfxVolume;
    this.sfxGain.gain.value = enabled ? volume : 0;
  }

  midiToFreq(note) {
    return 440 * Math.pow(2, (note - 69) / 12);
  }

  // --- Background Music Sequencer ---

  playBgm(worldNum) {
    this.init();
    this.resume();
    this.currentWorld = worldNum;
    
    const settings = window.dataManager ? window.dataManager.state.settings : { musicEnabled: true };
    if (settings.musicEnabled && !this.isPlayingMusic) {
      this.startMusicLoop();
    }
  }

  startMusicLoop() {
    this.isPlayingMusic = true;
    this.nextNoteTime = this.ctx.currentTime;
    this.currentBeat = 0;
    this.scheduler();
  }

  stopMusicLoop() {
    this.isPlayingMusic = false;
    if (this.schedulerTimer) {
      clearTimeout(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }

  scheduler() {
    if (!this.isPlayingMusic) return;
    
    // Schedule notes for the next 200ms
    while (this.nextNoteTime < this.ctx.currentTime + 0.2) {
      this.scheduleNote(this.currentBeat, this.nextNoteTime);
      this.advanceNote();
    }
    
    // Run scheduler again in 100ms
    this.schedulerTimer = setTimeout(() => this.scheduler(), 100);
  }

  advanceNote() {
    const track = this.tracks[this.currentWorld];
    const secondsPerBeat = 60.0 / track.tempo;
    // Each step in our array is an 8th note
    this.nextNoteTime += 0.5 * secondsPerBeat;
    
    this.currentBeat = (this.currentBeat + 1) % 16;
  }

  scheduleNote(beatNumber, time) {
    const track = this.tracks[this.currentWorld];
    
    // --- 1. Play Melody Synth ---
    const melodyNote = track.melody[beatNumber];
    if (melodyNote) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = track.wave;
      osc.frequency.setValueAtTime(this.midiToFreq(melodyNote), time);
      
      // Chords/arpeggio decay
      gain.gain.setValueAtTime(0.08, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.3);
      
      osc.connect(gain);
      gain.connect(this.musicGain);
      
      osc.start(time);
      osc.stop(time + 0.35);
    }
    
    // --- 2. Play Bass Synth ---
    const bassNote = track.bass[beatNumber];
    if (bassNote) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      // Bass is always warmer triangle/sine
      osc.type = (this.currentWorld === 4) ? 'square' : 'triangle';
      osc.frequency.setValueAtTime(this.midiToFreq(bassNote), time);
      
      gain.gain.setValueAtTime(0.12, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.4);
      
      osc.connect(gain);
      gain.connect(this.musicGain);
      
      osc.start(time);
      osc.stop(time + 0.45);
    }
    
    // --- 3. Synthesize simple drum beats ---
    // World 2 and 4 have slightly stronger rhythms
    if (this.currentWorld === 4 || this.currentWorld === 2) {
      if (beatNumber % 4 === 0) { // Kick drum
        this.scheduleKick(time);
      } else if (beatNumber % 4 === 2) { // Snare/Noise
        this.scheduleSnare(time);
      }
    }
  }

  scheduleKick(time) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.frequency.setValueAtTime(120, time);
    osc.frequency.exponentialRampToValueAtTime(0.01, time + 0.1);
    
    gain.gain.setValueAtTime(0.1, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.12);
    
    osc.connect(gain);
    gain.connect(this.musicGain);
    
    osc.start(time);
    osc.stop(time + 0.15);
  }

  scheduleSnare(time) {
    // Generate buffer of white noise
    const bufferSize = this.ctx.sampleRate * 0.1; // 100ms
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(1000, time);
    
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.05, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.08);
    
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    
    noise.start(time);
    noise.stop(time + 0.1);
  }

  // --- Sound Effects (SFX) ---

  playCorrect() {
    this.init();
    this.resume();
    const settings = window.dataManager ? window.dataManager.state.settings : { sfxEnabled: true };
    if (!settings.sfxEnabled) return;
    
    const now = this.ctx.currentTime;
    
    // Chime 1
    const osc1 = this.ctx.createOscillator();
    const gain1 = this.ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(523.25, now); // C5
    gain1.gain.setValueAtTime(0.15, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc1.connect(gain1);
    gain1.connect(this.sfxGain);
    osc1.start(now);
    osc1.stop(now + 0.3);
    
    // Chime 2 (slightly delayed and higher pitch)
    const osc2 = this.ctx.createOscillator();
    const gain2 = this.ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(659.25, now + 0.1); // E5
    gain2.gain.setValueAtTime(0.15, now + 0.1);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc2.connect(gain2);
    gain2.connect(this.sfxGain);
    osc2.start(now + 0.1);
    osc2.stop(now + 0.4);
  }

  playWrong() {
    this.init();
    this.resume();
    const settings = window.dataManager ? window.dataManager.state.settings : { sfxEnabled: true };
    if (!settings.sfxEnabled) return;
    
    const now = this.ctx.currentTime;
    
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.linearRampToValueAtTime(80, now + 0.3);
    
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.linearRampToValueAtTime(0.001, now + 0.3);
    
    osc.connect(gain);
    gain.connect(this.sfxGain);
    
    osc.start(now);
    osc.stop(now + 0.35);
  }

  playCoin() {
    this.init();
    this.resume();
    const settings = window.dataManager ? window.dataManager.state.settings : { sfxEnabled: true };
    if (!settings.sfxEnabled) return;
    
    const now = this.ctx.currentTime;
    
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'square';
    osc.frequency.setValueAtTime(987.77, now); // B5
    osc.frequency.setValueAtTime(1318.51, now + 0.08); // E6
    
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    
    osc.connect(gain);
    gain.connect(this.sfxGain);
    
    osc.start(now);
    osc.stop(now + 0.4);
  }

  playHit() {
    this.init();
    this.resume();
    const settings = window.dataManager ? window.dataManager.state.settings : { sfxEnabled: true };
    if (!settings.sfxEnabled) return;
    
    const now = this.ctx.currentTime;
    
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.15);
    
    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    
    osc.connect(gain);
    gain.connect(this.sfxGain);
    
    osc.start(now);
    osc.stop(now + 0.18);
  }

  playBuy() {
    this.init();
    this.resume();
    const settings = window.dataManager ? window.dataManager.state.settings : { sfxEnabled: true };
    if (!settings.sfxEnabled) return;
    
    const now = this.ctx.currentTime;
    
    // Simulate register bell
    const osc1 = this.ctx.createOscillator();
    const gain1 = this.ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(2000, now);
    gain1.gain.setValueAtTime(0.05, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc1.connect(gain1);
    gain1.connect(this.sfxGain);
    osc1.start(now);
    osc1.stop(now + 0.12);
    
    // Quick coins jingling
    setTimeout(() => this.playCoin(), 50);
    setTimeout(() => this.playCoin(), 150);
  }

  playLevelUp() {
    this.init();
    this.resume();
    const settings = window.dataManager ? window.dataManager.state.settings : { sfxEnabled: true };
    if (!settings.sfxEnabled) return;
    
    const now = this.ctx.currentTime;
    const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50]; // C4, E4, G4, C5, E5, G5, C6
    
    notes.forEach((freq, index) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + index * 0.08);
      
      gain.gain.setValueAtTime(0.12, now + index * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + index * 0.08 + 0.25);
      
      osc.connect(gain);
      gain.connect(this.sfxGain);
      
      osc.start(now + index * 0.08);
      osc.stop(now + index * 0.08 + 0.3);
    });
  }

  playLaser() {
    this.init();
    this.resume();
    const settings = window.dataManager ? window.dataManager.state.settings : { sfxEnabled: true };
    if (!settings.sfxEnabled) return;
    
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1200, now);
    osc.frequency.exponentialRampToValueAtTime(300, now + 0.12);
    
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    
    osc.connect(gain);
    gain.connect(this.sfxGain);
    
    osc.start(now);
    osc.stop(now + 0.15);
  }

  playExplosion() {
    this.init();
    this.resume();
    const settings = window.dataManager ? window.dataManager.state.settings : { sfxEnabled: true };
    if (!settings.sfxEnabled) return;
    
    const now = this.ctx.currentTime;
    
    // Noise buffer explosion
    const bufferSize = this.ctx.sampleRate * 0.4;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(600, now);
    filter.frequency.exponentialRampToValueAtTime(40, now + 0.35);
    
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    
    noise.start(now);
    noise.stop(now + 0.4);
  }
}

// Global instance
const gameAudio = new GameAudioSynthesizer();
window.gameAudio = gameAudio;

// Try to auto-initialize on first click anywhere (browser autoplay policy workaround)
window.addEventListener('click', () => {
  gameAudio.init();
  gameAudio.resume();
}, { once: true });
