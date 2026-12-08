// Small synthesised sound effects: no audio files, no network, just the Web
// Audio API. The context is created lazily on the first user gesture.
export function createAudio() {
  let context = null;

  function ensure() {
    if (context === null) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      context = new AudioCtor();
    }
    if (context.state === 'suspended') context.resume();
    return context;
  }

  function tone(frequency, duration, volume, type = 'sine', slide = 0) {
    const ac = ensure();
    if (!ac) return;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, ac.currentTime);
    if (slide !== 0) osc.frequency.linearRampToValueAtTime(frequency + slide, ac.currentTime + duration);
    gain.gain.setValueAtTime(volume, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + duration);
    osc.connect(gain).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + duration + 0.02);
  }

  function noise(duration, volume, cutoff) {
    const ac = ensure();
    if (!ac) return;
    const frames = Math.floor(ac.sampleRate * duration);
    const buffer = ac.createBuffer(1, frames, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    const source = ac.createBufferSource();
    source.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = cutoff;
    const gain = ac.createGain();
    gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(ac.destination);
    source.start();
  }

  return {
    unlock() { ensure(); },
    kick() { tone(150, 0.11, 0.22, 'triangle', -70); noise(0.06, 0.12, 900); },
    whistle() { tone(1850, 0.18, 0.10, 'sine', 120); setTimeout(() => tone(2050, 0.16, 0.08, 'sine', -80), 170); },
    cheer() { noise(1.5, 0.20, 640); tone(520, 0.7, 0.05, 'sine', 90); },
    goal() { this.whistle(); this.cheer(); },
  };
}
