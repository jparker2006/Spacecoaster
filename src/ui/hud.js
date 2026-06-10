import './styles.css'

const MODE_LABELS = { intro: 'INTRO', ride: 'RIDE', chase: 'CHASE', orbit: 'ORBIT' }
const HINT_FADE_MS = 4500

export function createHud(root) {
  root.innerHTML = `
    <div class="overlay" id="overlay">
      <div class="overlay-word">SPACECOASTER</div>
      <div class="overlay-status" id="overlay-status">LOADING</div>
    </div>
    <div class="hud corner-tl">
      <div class="wordmark">SPACECOASTER</div>
    </div>
    <div class="hud corner-bl">
      <div class="readout">
        <span id="mode-label">INTRO</span>
        <span class="sep"></span>
        <span id="speed-label">0 km/h</span>
        <span id="mult-label" class="dim"></span>
        <span id="paused-label" class="warn"></span>
      </div>
    </div>
    <div class="hud corner-br">
      <div class="buttons">
        <button data-mode="ride" id="btn-ride">RIDE</button>
        <button data-mode="chase" id="btn-chase">CHASE</button>
        <button data-mode="orbit" id="btn-orbit">ORBIT</button>
        <button id="btn-mute">SOUND ON</button>
      </div>
    </div>
    <div class="hud hints" id="hints">
      1 ride &nbsp; 2 chase &nbsp; 3 orbit &nbsp; space pause &nbsp; - / = speed &nbsp; m mute &nbsp; h hide
    </div>
  `

  const overlay = root.querySelector('#overlay')
  const overlayStatus = root.querySelector('#overlay-status')
  const modeLabel = root.querySelector('#mode-label')
  const speedLabel = root.querySelector('#speed-label')
  const multLabel = root.querySelector('#mult-label')
  const pausedLabel = root.querySelector('#paused-label')
  const hints = root.querySelector('#hints')
  const muteBtn = root.querySelector('#btn-mute')
  const modeButtons = Array.from(root.querySelectorAll('button[data-mode]'))

  let hintTimer = 0

  function wakeHints() {
    hints.classList.remove('faded')
    clearTimeout(hintTimer)
    hintTimer = setTimeout(() => hints.classList.add('faded'), HINT_FADE_MS)
  }
  window.addEventListener('pointermove', wakeHints)
  window.addEventListener('keydown', wakeHints)
  wakeHints()

  return {
    setReady(onBegin) {
      overlayStatus.outerHTML = '<button class="begin" id="begin">BEGIN RIDE</button>'
      const begin = root.querySelector('#begin')
      begin.addEventListener('click', () => {
        overlay.classList.add('gone')
        setTimeout(() => overlay.remove(), 1400)
        onBegin()
      })
    },
    setMode(mode) {
      modeLabel.textContent = MODE_LABELS[mode] || mode.toUpperCase()
      for (const b of modeButtons) {
        b.classList.toggle('active', b.dataset.mode === mode)
      }
    },
    setSpeed(kmh, multiplier) {
      speedLabel.textContent = `${Math.round(kmh)} km/h`
      multLabel.textContent = multiplier === 1 ? '' : `${multiplier.toFixed(2).replace(/0+$/, '').replace(/\.$/, '')}x`
    },
    setPaused(paused) {
      pausedLabel.textContent = paused ? 'PAUSED' : ''
    },
    setMuted(muted) {
      muteBtn.textContent = muted ? 'SOUND OFF' : 'SOUND ON'
    },
    toggleHidden() {
      document.body.classList.toggle('ui-hidden')
    },
    onModeClick(fn) {
      for (const b of modeButtons) {
        b.addEventListener('click', () => fn(b.dataset.mode))
      }
    },
    onMuteClick(fn) {
      muteBtn.addEventListener('click', fn)
    }
  }
}
