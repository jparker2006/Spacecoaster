import { TRACK, RIDE } from '../config.js'

// Energy model: speed is a pure function of height, v^2 = 2g(H - y),
// clamped to a minimum so the cart never stalls on the crest.
// Positional form (no integration) keeps laps deterministic forever.
export function speedAtHeight(y, maxY) {
  const g = TRACK.gravity
  const h = maxY + TRACK.energyMargin - y
  return Math.sqrt(Math.max(TRACK.minSpeed * TRACK.minSpeed, 2 * g * h))
}

export class Ride {
  constructor(track) {
    this.track = track
    this.s = 0
    this.speed = speedAtHeight(track.heightAt(0), track.maxY)
    this.multiplier = 1
    this.paused = false
    this.maxSpeed = speedAtHeight(track.minY, track.maxY)
  }

  get speedNorm() {
    return Math.min(1, this.speed / this.maxSpeed)
  }

  update(dt) {
    if (this.paused) return
    const target = speedAtHeight(this.track.heightAt(this.s), this.track.maxY)
    // Light smoothing reads as inertia without risking energy drift
    this.speed += (target - this.speed) * Math.min(1, dt * RIDE.speedSmoothing)
    this.s = (this.s + this.speed * this.multiplier * dt) % this.track.length
  }

  nudgeMultiplier(dir) {
    const next = this.multiplier + dir * RIDE.multiplierStep
    this.multiplier = Math.min(RIDE.multiplierMax, Math.max(RIDE.multiplierMin, next))
    return this.multiplier
  }
}
