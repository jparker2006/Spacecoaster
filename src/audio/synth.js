// Speed-reactive drone, pure WebAudio. Layered detuned saws and a sub
// sine through a lowpass whose cutoff rides cart speed, a noise whoosh
// that swells on dives, and a low rumble tied to banking.
export class Synth {
  constructor() {
    const ctx = new AudioContext()
    this.ctx = ctx
    this.muted = false

    this.master = ctx.createGain()
    this.master.gain.value = 0
    this.master.connect(ctx.destination)

    // Drone
    this.droneFilter = ctx.createBiquadFilter()
    this.droneFilter.type = 'lowpass'
    this.droneFilter.frequency.value = 220
    this.droneFilter.Q.value = 0.8

    this.droneGain = ctx.createGain()
    this.droneGain.gain.value = 0
    this.droneGain.connect(this.droneFilter)
    this.droneFilter.connect(this.master)

    this.oscA = ctx.createOscillator()
    this.oscA.type = 'sawtooth'
    this.oscA.frequency.value = 55
    this.oscB = ctx.createOscillator()
    this.oscB.type = 'sawtooth'
    this.oscB.frequency.value = 55
    this.oscB.detune.value = 9
    this.sub = ctx.createOscillator()
    this.sub.type = 'sine'
    this.sub.frequency.value = 27.5

    const oscMix = ctx.createGain()
    oscMix.gain.value = 0.32
    this.oscA.connect(oscMix)
    this.oscB.connect(oscMix)
    const subMix = ctx.createGain()
    subMix.gain.value = 0.5
    this.sub.connect(subMix)
    oscMix.connect(this.droneGain)
    subMix.connect(this.droneGain)

    // Shared noise source
    const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const data = noiseBuffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    this.noise = ctx.createBufferSource()
    this.noise.buffer = noiseBuffer
    this.noise.loop = true

    // Whoosh
    this.whooshFilter = ctx.createBiquadFilter()
    this.whooshFilter.type = 'bandpass'
    this.whooshFilter.frequency.value = 700
    this.whooshFilter.Q.value = 0.9
    this.whooshGain = ctx.createGain()
    this.whooshGain.gain.value = 0
    this.noise.connect(this.whooshFilter)
    this.whooshFilter.connect(this.whooshGain)
    this.whooshGain.connect(this.master)

    // Rumble
    this.rumbleFilter = ctx.createBiquadFilter()
    this.rumbleFilter.type = 'lowpass'
    this.rumbleFilter.frequency.value = 90
    this.rumbleGain = ctx.createGain()
    this.rumbleGain.gain.value = 0
    this.noise.connect(this.rumbleFilter)
    this.rumbleFilter.connect(this.rumbleGain)
    this.rumbleGain.connect(this.master)

    this.oscA.start()
    this.oscB.start()
    this.sub.start()
    this.noise.start()
  }

  start() {
    if (this.ctx.state === 'suspended') this.ctx.resume()
    this.master.gain.setTargetAtTime(this.muted ? 0 : 0.55, this.ctx.currentTime, 0.6)
  }

  // speedNorm 0..1, dive 0..1 (downward vertical velocity share),
  // bank 0..1 (absolute bank angle share), paused mutes the bed
  update(speedNorm, dive, bank, paused) {
    const t = this.ctx.currentTime
    const duck = paused ? 0 : 1

    this.droneGain.gain.setTargetAtTime(0.5 * duck, t, 0.25)
    this.droneFilter.frequency.setTargetAtTime(180 + 2300 * speedNorm * speedNorm, t, 0.12)
    const base = 55 * (1 + speedNorm * 0.14)
    this.oscA.frequency.setTargetAtTime(base, t, 0.2)
    this.oscB.frequency.setTargetAtTime(base, t, 0.2)
    this.sub.frequency.setTargetAtTime(base / 2, t, 0.2)

    this.whooshGain.gain.setTargetAtTime((0.04 + 0.22 * speedNorm + 0.3 * dive) * duck, t, 0.15)
    this.whooshFilter.frequency.setTargetAtTime(400 + 2000 * speedNorm, t, 0.15)

    this.rumbleGain.gain.setTargetAtTime((0.12 * bank + 0.1 * speedNorm) * duck, t, 0.2)
  }

  setMuted(muted) {
    this.muted = muted
    this.master.gain.setTargetAtTime(muted ? 0 : 0.55, this.ctx.currentTime, 0.15)
    return this.muted
  }
}
