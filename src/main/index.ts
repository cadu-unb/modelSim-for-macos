/** Main process entry point: wires the window, the menu and the IPC handlers together. */
import { app, BrowserWindow } from 'electron'
import { PERF_ENV } from '@shared/contract'
import { buildMenu } from './app/menu'
import { attachSmokeTest } from './app/smoke'
import { createWindow, mainWindow, sendLog } from './app/window'
import { registerIpc } from './ipc/handlers'

/**
 * Tell the Transcript which graphics renderer Chromium got and whether it composites on the GPU.
 * Under WSL2 a software renderer (llvmpipe) makes the whole window slow.
 */
async function logGpu() {
  let renderer: string
  try {
    const info = (await app.getGPUInfo('basic')) as {
      auxAttributes?: { glRenderer?: string }
      gpuDevice?: { active?: boolean; vendorId: number; deviceId: number; driverVendor?: string }[]
    }
    const device = info.gpuDevice?.find((d) => d.active) ?? info.gpuDevice?.[0]
    // 'basic' may come without the GL strings; the device ids still tell a real card from a software one
    renderer =
      info.auxAttributes?.glRenderer ||
      (device?.vendorId ? `${device.driverVendor || 'device'} ${device.vendorId.toString(16)}:${device.deviceId.toString(16)}` : 'unknown')
  } catch (e) {
    // Electron rejects when the GPU process is gone (e.g. it crashed and Chromium fell back to software)
    renderer = `unavailable (${(e as Error).message})`
  }
  sendLog('info', `perf: gpu ${renderer} · compositing ${app.getGPUFeatureStatus().gpu_compositing}`)
}

function openWindow() {
  const win = createWindow()
  attachSmokeTest(win)
  if (process.env[PERF_ENV] === '1') win.webContents.once('did-finish-load', () => void logGpu())
}

app.whenReady().then(() => {
  app.setName('VHDL Sim')
  buildMenu()
  registerIpc(mainWindow)
  openWindow()
  app.on('activate', () => BrowserWindow.getAllWindows().length === 0 && openWindow())
})
app.on('window-all-closed', () => app.quit())
