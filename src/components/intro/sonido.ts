// Sonido sintetizado con Web Audio (sin archivos): zumbido de neón,
// whoosh al cruzar el portal, apertura y golpe grave al aterrizar.
import type { Sonido } from './estado'

/** Devuelve null si el navegador no deja reproducir audio (por ejemplo, sin un clic previo). */
export function crearSonido(): Sonido | null {
  const AC = window.AudioContext
  if (!AC) return null
  const ctx = new AC()
  if (ctx.state !== 'running') {
    void ctx.close()
    return null
  }
  const master = ctx.createGain()
  master.gain.value = 0.55
  master.connect(ctx.destination)

  const noiseBuf = (() => {
    const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const d = b.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    return b
  })()
  const noise = () => {
    const n = ctx.createBufferSource()
    n.buffer = noiseBuf
    n.loop = true
    return n
  }
  const now = () => ctx.currentTime
  let hum: { o: OscillatorNode; g: GainNode } | undefined

  return {
    encender() {
      const t = now()
      // "clac" del arranque + zumbido de tubo con parpadeo
      const o = ctx.createOscillator()
      o.type = 'sawtooth'
      o.frequency.value = 100
      const f = ctx.createBiquadFilter()
      f.type = 'lowpass'
      f.frequency.value = 900
      const g = ctx.createGain()
      g.gain.setValueAtTime(0, t)
      ;([[0.0, 0.09], [0.05, 0.0], [0.14, 0.07], [0.18, 0.01], [0.3, 0.08], [0.36, 0.03], [0.41, 0.06]] as const).forEach(([dt, v]) =>
        g.gain.setValueAtTime(v, t + dt),
      )
      g.gain.setTargetAtTime(0.035, t + 0.6, 0.4)
      o.connect(f).connect(g).connect(master)
      o.start(t)
      hum = { o, g }
    },
    whoosh() {
      const t = now()
      const n = noise()
      const bp = ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.Q.value = 1.2
      bp.frequency.setValueAtTime(180, t)
      bp.frequency.exponentialRampToValueAtTime(2600, t + 0.9)
      bp.frequency.exponentialRampToValueAtTime(400, t + 1.8)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(0.7, t + 0.75)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.9)
      n.connect(bp).connect(g).connect(master)
      n.start(t)
      n.stop(t + 2)
      // sub-impacto al cruzar
      const o = ctx.createOscillator()
      o.frequency.setValueAtTime(90, t + 0.15)
      o.frequency.exponentialRampToValueAtTime(32, t + 1.1)
      const og = ctx.createGain()
      og.gain.setValueAtTime(0.0001, t)
      og.gain.exponentialRampToValueAtTime(0.6, t + 0.2)
      og.gain.exponentialRampToValueAtTime(0.0001, t + 1.3)
      o.connect(og).connect(master)
      o.start(t)
      o.stop(t + 1.4)
    },
    abrir() {
      const t = now()
      const n = noise()
      const hp = ctx.createBiquadFilter()
      hp.type = 'highpass'
      hp.frequency.setValueAtTime(300, t)
      hp.frequency.exponentialRampToValueAtTime(5000, t + 1.3)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(0.35, t + 0.6)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5)
      n.connect(hp).connect(g).connect(master)
      n.start(t)
      n.stop(t + 1.6)
      if (hum) {
        hum.g.gain.setTargetAtTime(0, t + 0.3, 0.25)
        hum.o.stop(t + 2)
      }
    },
    aterrizar() {
      const t = now()
      const o = ctx.createOscillator()
      o.type = 'sine'
      o.frequency.setValueAtTime(70, t)
      o.frequency.exponentialRampToValueAtTime(38, t + 0.5)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(0.5, t + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7)
      o.connect(g).connect(master)
      o.start(t)
      o.stop(t + 0.8)
      // brillo cristalino
      ;[1318, 1976].forEach((fq, i) => {
        const s = ctx.createOscillator()
        s.frequency.value = fq
        const sg = ctx.createGain()
        sg.gain.setValueAtTime(0.0001, t + i * 0.06)
        sg.gain.exponentialRampToValueAtTime(0.05, t + 0.02 + i * 0.06)
        sg.gain.exponentialRampToValueAtTime(0.0001, t + 1.2)
        s.connect(sg).connect(master)
        s.start(t)
        s.stop(t + 1.3)
      })
    },
    parar() {
      try { hum?.o.stop() } catch {}
      void ctx.close()
    },
  }
}
