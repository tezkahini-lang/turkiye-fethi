// Visual detail only. Never use device capabilities for simulation or rewards.
const device = navigator as Navigator & {deviceMemory?:number}
const touch = matchMedia('(pointer:coarse)').matches
export const lightGraphics = (device.deviceMemory ?? 8)<=4 || (device.hardwareConcurrency || 8)<=4
export const battleFps = lightGraphics ? 20 : touch ? 30 : 60
export const particleFps = lightGraphics ? 12 : touch ? 20 : 30
export const renderScale = lightGraphics ? .52 : touch ? .7 : 1
