<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { motionPaused } from '../game/fx'

export type GpuFxMode = 'none' | 'sun' | 'rain' | 'snow' | 'mist' | 'storm' | 'embers' | 'victory'

const props = withDefaults(
  defineProps<{
    mode?: GpuFxMode
    paused?: boolean
    intensity?: number
  }>(),
  {
    mode: 'none',
    paused: false,
    intensity: 1,
  }
)

const canvasRef = ref<HTMLCanvasElement>()
const isWebGL2 = ref(false)
let gl: WebGL2RenderingContext | null = null
let ctx2d: CanvasRenderingContext2D | null = null
let program: WebGLProgram | null = null
let vao: WebGLVertexArrayObject | null = null
let quadBuf: WebGLBuffer | null = null
let instBuf: WebGLBuffer | null = null
let uTimeLoc: WebGLUniformLocation | null = null
let uModeLoc: WebGLUniformLocation | null = null
let uAspectLoc: WebGLUniformLocation | null = null
let uFlashLoc: WebGLUniformLocation | null = null

let instanceCount = 0
let instanceData = new Float32Array(0)
let raf = 0
let startTime = 0
let lastFrame = 0
let currentMode: GpuFxMode = 'none'
let inView = true
let io: IntersectionObserver | null = null
let ro: ResizeObserver | null = null

// 8 floats per GPU instance: x0, y0, vx, vy, size, alpha, phase, kind
const FLOATS_PER_INST = 8

const VS_SRC = `#version 300 es
precision mediump float;
precision mediump int;
layout(location = 0) in vec2 a_quad;
layout(location = 1) in vec4 a_posVel;   // x0, y0, vx, vy (0..1 space)
layout(location = 2) in vec4 a_style;    // sizePxNorm, alpha, phase, kind

uniform float u_time;
uniform int u_mode;
uniform float u_aspect;

out vec2 v_uv;
out float v_alpha;
out float v_kind;

void main() {
  v_uv = a_quad;
  v_kind = a_style.w;
  float t = u_time;
  float ph = a_style.z;
  vec2 p = a_posVel.xy;
  vec2 v = a_posVel.zw;

  if (u_mode == 1 || u_mode == 4) {
    // Rain / Storm: fast diagonal streaks wrapped seamlessly in GPU shader (0 CPU upload per frame!)
    p.x = fract(p.x + v.x * t);
    p.y = fract(p.y + v.y * t);
  } else if (u_mode == 2) {
    // Snow: gentle sinusoidal horizontal drift + steady fall
    p.x = fract(p.x + v.x * t + sin(t * 1.4 + ph) * 0.022);
    p.y = fract(p.y + v.y * t);
  } else if (u_mode == 3) {
    // Mist: slow drifting translucent clouds
    p.x = fract(p.x + v.x * t);
    p.y = p.y + sin(t * 0.35 + ph) * 0.015;
  } else if (u_mode == 5) {
    // Battle Embers: rising warm sparks
    p.x = fract(p.x + sin(t * 1.8 + ph) * 0.018 + v.x * t);
    p.y = 1.0 - fract(1.0 - p.y + v.y * t);
  } else if (u_mode == 6) {
    // Victory Gold Burst: radial fountain from castle crest (0.76, 0.30)
    float cycle = fract(t * 0.34 + ph);
    p.x = 0.76 + v.x * cycle;
    p.y = 0.28 + v.y * cycle + 0.42 * cycle * cycle;
  } else {
    // Sun dust motes
    p.x = fract(p.x + v.x * t);
    p.y = fract(p.y + sin(t * 0.5 + ph) * 0.01);
  }

  vec2 sz = vec2(a_style.x / max(0.5, u_aspect), a_style.x);
  vec2 q = a_quad;
  if (u_mode == 1 || u_mode == 4) {
    // Stretch and slant raindrops right in vertex shader
    sz.x *= 0.16;
    sz.y *= 1.9;
    float slant = (u_mode == 4) ? -0.42 : -0.24;
    q.x += q.y * slant;
  } else if (u_mode == 3) {
    sz.x *= 3.8;
    sz.y *= 1.15;
  } else if (u_mode == 6) {
    float ang = t * 4.0 + ph * 6.283;
    float c = cos(ang), s = sin(ang);
    q = vec2(q.x * c - q.y * s, q.x * s + q.y * c);
    sz.x *= 0.55;
    sz.y *= 1.15;
  }

  vec2 clip = (p * 2.0 - 1.0) * vec2(1.0, -1.0) + q * sz * 2.0;
  gl_Position = vec4(clip, 0.0, 1.0);

  float a = a_style.y;
  if (u_mode == 5) {
    a *= 0.35 + 0.65 * sin(t * 3.0 + ph);
  } else if (u_mode == 6) {
    float cyc = fract(t * 0.34 + ph);
    a *= smoothstep(0.0, 0.12, cyc) * (1.0 - smoothstep(0.68, 1.0, cyc));
  }
  v_alpha = clamp(a, 0.0, 1.0);
}
`

const FS_SRC = `#version 300 es
precision mediump float;
precision mediump int;
in vec2 v_uv;
in float v_alpha;
in float v_kind;

uniform int u_mode;
uniform float u_flash;

out vec4 fragColor;

void main() {
  float d = length(v_uv);
  float mask = 0.0;
  vec3 col = vec3(0.82, 0.94, 1.0);

  if (u_mode == 1 || u_mode == 4) {
    // Crisp streak with cheap linear falloff (no heavy blur)
    float core = max(0.0, 1.0 - abs(v_uv.x) * 1.15) * max(0.0, 1.0 - abs(v_uv.y));
    mask = core;
    col = mix(vec3(0.72, 0.90, 1.0), vec3(0.92, 0.98, 1.0), v_kind);
    col += vec3(u_flash * 0.28);
  } else if (u_mode == 2) {
    // Soft snowflake disc
    if (d > 1.0) discard;
    mask = 1.0 - d * d;
    col = vec3(0.96, 0.99, 1.0);
  } else if (u_mode == 3) {
    // Mist wisp (low alpha, bounded ellipse)
    if (d > 1.0) discard;
    float fall = 1.0 - d;
    mask = fall * fall * 0.55;
    col = vec3(0.84, 0.94, 0.96);
  } else if (u_mode == 5) {
    // Glowing battle ember
    if (d > 1.0) discard;
    mask = 1.0 - d * d;
    col = mix(vec3(1.0, 0.62, 0.22), vec3(1.0, 0.92, 0.58), v_kind);
  } else if (u_mode == 6) {
    // Victory diamond sparkle
    float man = abs(v_uv.x) + abs(v_uv.y);
    if (man > 1.0) discard;
    mask = 1.0 - man * 0.45;
    col = mix(vec3(1.0, 0.85, 0.42), vec3(1.0, 0.98, 0.82), v_kind);
  } else {
    // Sun dust mote
    if (d > 1.0) discard;
    mask = (1.0 - d) * 0.7;
    col = vec3(1.0, 0.92, 0.66);
  }

  float alpha = mask * v_alpha;
  if (alpha < 0.01) discard;
  // Premultiplied alpha output minimizes blend overhead
  fragColor = vec4(col * alpha, alpha);
}
`

function modeToInt(m: GpuFxMode): number {
  switch (m) {
    case 'rain': return 1
    case 'snow': return 2
    case 'mist': return 3
    case 'storm': return 4
    case 'embers': return 5
    case 'victory': return 6
    case 'sun': return 7
    default: return 0
  }
}

function hash01(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123
  return x - Math.floor(x)
}

function buildInstances(mode: GpuFxMode) {
  currentMode = mode
  const scale = Math.max(0.4, Math.min(1.4, props.intensity || 1))
  let count = 0
  if (mode === 'rain') count = Math.round(58 * scale)
  else if (mode === 'storm') count = Math.round(82 * scale)
  else if (mode === 'snow') count = Math.round(44 * scale)
  else if (mode === 'mist') count = Math.round(9 * scale)
  else if (mode === 'embers') count = Math.round(18 * scale)
  else if (mode === 'victory') count = Math.round(38 * scale)
  else if (mode === 'sun') count = Math.round(10 * scale)

  instanceCount = count
  if (!count) {
    instanceData = new Float32Array(0)
    return
  }

  const data = new Float32Array(count * FLOATS_PER_INST)
  for (let i = 0; i < count; i++) {
    const o = i * FLOATS_PER_INST
    const r1 = hash01(i * 3.1 + 1)
    const r2 = hash01(i * 5.7 + 2)
    const r3 = hash01(i * 7.3 + 3)
    const r4 = hash01(i * 11.9 + 4)

    if (mode === 'rain' || mode === 'storm') {
      const near = r3 > 0.45
      const speedMult = mode === 'storm' ? 1.32 : 1.0
      data[o] = r1
      data[o + 1] = r2
      data[o + 2] = (mode === 'storm' ? -0.34 : -0.18) * (near ? 1.15 : 0.85) * speedMult
      data[o + 3] = (near ? 1.25 : 0.82) * speedMult
      data[o + 4] = near ? 0.022 : 0.014
      data[o + 5] = near ? 0.56 : 0.30
      data[o + 6] = r4 * 6.283
      data[o + 7] = near ? 1.0 : 0.0
    } else if (mode === 'snow') {
      const near = r3 > 0.45
      data[o] = r1
      data[o + 1] = r2
      data[o + 2] = (r4 - 0.5) * 0.05
      data[o + 3] = near ? 0.14 : 0.085
      data[o + 4] = near ? 0.011 : 0.0065
      data[o + 5] = near ? 0.72 : 0.42
      data[o + 6] = r4 * 6.283
      data[o + 7] = near ? 1.0 : 0.0
    } else if (mode === 'mist') {
      data[o] = r1
      data[o + 1] = 0.14 + r2 * 0.72
      data[o + 2] = (i % 2 ? 1 : -1) * (0.012 + r3 * 0.012)
      data[o + 3] = 0
      data[o + 4] = 0.15 + r3 * 0.09
      data[o + 5] = 0.18 + r4 * 0.11
      data[o + 6] = r4 * 6.283
      data[o + 7] = r3
    } else if (mode === 'embers') {
      data[o] = r1
      data[o + 1] = 0.35 + r2 * 0.65
      data[o + 2] = 0.015 + (r3 - 0.5) * 0.04
      data[o + 3] = 0.07 + r4 * 0.08
      data[o + 4] = 0.006 + r3 * 0.005
      data[o + 5] = 0.58 + r4 * 0.32
      data[o + 6] = r4 * 6.283
      data[o + 7] = r3
    } else if (mode === 'victory') {
      const ang = r1 * Math.PI * 2
      const spd = 0.16 + r2 * 0.36
      data[o] = 0.76
      data[o + 1] = 0.28
      data[o + 2] = Math.cos(ang) * spd
      data[o + 3] = Math.sin(ang) * spd * 0.65 - 0.18
      data[o + 4] = 0.012 + r3 * 0.008
      data[o + 5] = 0.92
      data[o + 6] = r4
      data[o + 7] = r3
    } else {
      // Sun dust motes
      data[o] = r1
      data[o + 1] = 0.08 + r2 * 0.75
      data[o + 2] = 0.008 + r3 * 0.01
      data[o + 3] = 0
      data[o + 4] = 0.007 + r3 * 0.006
      data[o + 5] = 0.22 + r4 * 0.14
      data[o + 6] = r4 * 6.283
      data[o + 7] = r3
    }
  }
  instanceData = data

  if (gl && instBuf) {
    gl.bindBuffer(gl.ARRAY_BUFFER, instBuf)
    gl.bufferData(gl.ARRAY_BUFFER, instanceData, gl.STATIC_DRAW)
  }
}

function compileShader(context: WebGL2RenderingContext, type: number, src: string): WebGLShader | null {
  const sh = context.createShader(type)
  if (!sh) return null
  context.shaderSource(sh, src)
  context.compileShader(sh)
  if (!context.getShaderParameter(sh, context.COMPILE_STATUS)) {
    context.deleteShader(sh)
    return null
  }
  return sh
}

function initGpu() {
  const c = canvasRef.value
  if (!c) return
  try {
    const context = c.getContext('webgl2', {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: true,
      preserveDrawingBuffer: false,
      powerPreference: 'low-power',
    })
    if (context) {
      const vs = compileShader(context, context.VERTEX_SHADER, VS_SRC)
      const fs = compileShader(context, context.FRAGMENT_SHADER, FS_SRC)
      if (vs && fs) {
        const prog = context.createProgram()!
        context.attachShader(prog, vs)
        context.attachShader(prog, fs)
        context.linkProgram(prog)
        context.deleteShader(vs)
        context.deleteShader(fs)
        if (context.getProgramParameter(prog, context.LINK_STATUS)) {
          gl = context
          isWebGL2.value = true
          program = prog
          uTimeLoc = gl.getUniformLocation(prog, 'u_time')
          uModeLoc = gl.getUniformLocation(prog, 'u_mode')
          uAspectLoc = gl.getUniformLocation(prog, 'u_aspect')
          uFlashLoc = gl.getUniformLocation(prog, 'u_flash')

          vao = gl.createVertexArray()
          gl.bindVertexArray(vao)

          // Single unit quad (2 triangles = 6 vertices) shared across ALL GPU instances!
          quadBuf = gl.createBuffer()
          gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf)
          gl.bufferData(
            gl.ARRAY_BUFFER,
            new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
            gl.STATIC_DRAW
          )
          gl.enableVertexAttribArray(0)
          gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

          instBuf = gl.createBuffer()
          gl.bindBuffer(gl.ARRAY_BUFFER, instBuf)
          const stride = FLOATS_PER_INST * 4
          gl.enableVertexAttribArray(1)
          gl.vertexAttribPointer(1, 4, gl.FLOAT, false, stride, 0)
          gl.vertexAttribDivisor(1, 1)
          gl.enableVertexAttribArray(2)
          gl.vertexAttribPointer(2, 4, gl.FLOAT, false, stride, 16)
          gl.vertexAttribDivisor(2, 1)

          gl.enable(gl.BLEND)
          gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
          gl.clearColor(0, 0, 0, 0)
          return
        }
        context.deleteProgram(prog)
      }
    }
  } catch {
    // Graceful fallback to low-DPR 2D canvas if WebGL2 is unavailable
  }
  ctx2d = c.getContext('2d', { alpha: true })
}

function resizeCanvas() {
  const c = canvasRef.value
  if (!c) return
  const rect = c.getBoundingClientRect()
  if (rect.width < 2 || rect.height < 2) return
  // Deliberately cap particle buffer resolution (0.7x mobile, 1.0x desktop) -> ~75% less GPU fillrate & heat!
  const isTouch = window.matchMedia('(pointer:coarse)').matches
  const scale = isTouch ? 0.72 : Math.min(window.devicePixelRatio || 1, 1.0)
  const w = Math.max(64, Math.round(rect.width * scale))
  const h = Math.max(64, Math.round(rect.height * scale))
  if (c.width !== w || c.height !== h) {
    c.width = w
    c.height = h
    if (gl) gl.viewport(0, 0, w, h)
  }
}

function draw2DFallback(t: number) {
  const c = canvasRef.value
  if (!ctx2d || !c) return
  const w = c.width, h = c.height
  ctx2d.clearRect(0, 0, w, h)
  if (!instanceCount) return
  const m = modeToInt(currentMode)
  if (m === 1 || m === 4) {
    ctx2d.strokeStyle = 'rgba(210, 240, 255, 0.45)'
    ctx2d.lineWidth = 1.4
    ctx2d.beginPath()
    const slant = m === 4 ? -11 : -6
    for (let i = 0; i < instanceCount; i++) {
      const o = i * FLOATS_PER_INST
      const x = (((instanceData[o] + instanceData[o + 2] * t) % 1) + 1) % 1 * w
      const y = (((instanceData[o + 1] + instanceData[o + 3] * t) % 1) + 1) % 1 * h
      ctx2d.moveTo(x, y)
      ctx2d.lineTo(x + slant, y + 18)
    }
    ctx2d.stroke()
  } else if (m === 2) {
    ctx2d.fillStyle = 'rgba(245, 252, 255, 0.72)'
    for (let i = 0; i < instanceCount; i++) {
      const o = i * FLOATS_PER_INST
      const x = ((((instanceData[o] + instanceData[o + 2] * t + Math.sin(t * 1.4 + instanceData[o + 6]) * 0.02) % 1) + 1) % 1) * w
      const y = (((instanceData[o + 1] + instanceData[o + 3] * t) % 1) + 1) % 1 * h
      const r = instanceData[o + 4] * h * 0.65
      ctx2d.fillRect(x, y, r, r)
    }
  } else if (m === 5 || m === 6) {
    ctx2d.fillStyle = m === 6 ? 'rgba(255, 224, 128, 0.85)' : 'rgba(255, 198, 96, 0.7)'
    for (let i = 0; i < instanceCount; i++) {
      const o = i * FLOATS_PER_INST
      let x = 0, y = 0
      if (m === 6) {
        const cyc = (t * 0.34 + instanceData[o + 6]) % 1
        x = (0.76 + instanceData[o + 2] * cyc) * w
        y = (0.28 + instanceData[o + 3] * cyc + 0.42 * cyc * cyc) * h
      } else {
        x = (((instanceData[o] + instanceData[o + 2] * t) % 1) + 1) % 1 * w
        y = (1 - ((((1 - instanceData[o + 1] + instanceData[o + 3] * t) % 1) + 1) % 1)) * h
      }
      ctx2d.fillRect(x, y, 3, 3)
    }
  }
}

function shouldRun(): boolean {
  return (
    !props.paused &&
    !motionPaused.value &&
    !document.hidden &&
    inView &&
    props.mode !== 'none' &&
    instanceCount > 0
  )
}

function clearCanvas() {
  if (gl) {
    gl.clear(gl.COLOR_BUFFER_BIT)
  } else if (ctx2d && canvasRef.value) {
    ctx2d.clearRect(0, 0, canvasRef.value.width, canvasRef.value.height)
  }
}

function stopLoop() {
  if (raf) {
    cancelAnimationFrame(raf)
    raf = 0
  }
}

function syncLoop() {
  stopLoop()
  if (props.mode === 'none') {
    clearCanvas()
    return
  }
  if (!shouldRun()) return
  resizeCanvas()
  if (!startTime) startTime = performance.now()
  // Cap to 28 FPS on mobile touch screens (prevents 120Hz phone heating!) & 40 FPS on desktop
  const isTouch = window.matchMedia('(pointer:coarse)').matches
  const minDelta = isTouch ? 1000 / 28 : 1000 / 40
  lastFrame = 0

  const frame = (now: number) => {
    if (!shouldRun()) {
      raf = 0
      return
    }
    if (lastFrame && now - lastFrame < minDelta) {
      raf = requestAnimationFrame(frame)
      return
    }
    lastFrame = now
    const t = (now - startTime) * 0.001

    if (gl && program && vao && canvasRef.value) {
      const m = modeToInt(currentMode)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.useProgram(program)
      gl.bindVertexArray(vao)
      gl.uniform1f(uTimeLoc, t)
      gl.uniform1i(uModeLoc, m)
      gl.uniform1f(uAspectLoc, canvasRef.value.width / Math.max(1, canvasRef.value.height))
      // Occasional soft storm lightning flash strictly in shader (zero extra DOM layers)
      const stormCycle = t % 9.5
      const flash = m === 4 && stormCycle > 2.2 && stormCycle < 2.42 ? 1.0 - Math.abs(stormCycle - 2.31) * 9.0 : 0.0
      gl.uniform1f(uFlashLoc, Math.max(0, flash))
      // ONE single GPU-instanced draw call for ALL particles!
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, instanceCount)
    } else {
      draw2DFallback(t)
    }
    raf = requestAnimationFrame(frame)
  }
  raf = requestAnimationFrame(frame)
}

function onVis() {
  syncLoop()
}

watch(
  () => [props.mode, props.intensity] as const,
  ([m]) => {
    buildInstances(m)
    syncLoop()
  }
)

watch(() => [props.paused, motionPaused.value], syncLoop)

onMounted(() => {
  initGpu()
  resizeCanvas()
  buildInstances(props.mode)
  document.addEventListener('visibilitychange', onVis)
  if (canvasRef.value && 'IntersectionObserver' in window) {
    io = new IntersectionObserver(([e]) => {
      inView = e.isIntersecting
      syncLoop()
    })
    io.observe(canvasRef.value)
  }
  if (canvasRef.value && 'ResizeObserver' in window) {
    ro = new ResizeObserver(() => resizeCanvas())
    ro.observe(canvasRef.value)
  }
  syncLoop()
})

onBeforeUnmount(() => {
  stopLoop()
  document.removeEventListener('visibilitychange', onVis)
  io?.disconnect()
  ro?.disconnect()
  if (gl) {
    if (quadBuf) gl.deleteBuffer(quadBuf)
    if (instBuf) gl.deleteBuffer(instBuf)
    if (vao) gl.deleteVertexArray(vao)
    if (program) gl.deleteProgram(program)
  }
})
</script>

<template>
  <canvas
    ref="canvasRef"
    class="gpu-fx-canvas"
    aria-hidden="true"
    :data-gpu-mode="mode"
    :data-webgl2="isWebGL2"
  />
</template>

<style scoped>
.gpu-fx-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 2;
  contain: strict;
}
</style>
