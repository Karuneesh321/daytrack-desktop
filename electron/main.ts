
import { app, BrowserWindow, ipcMain } from 'electron'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

import { initializeDatabase } from './database/database'
import {
  createTask,
  getTasks,
  getAllTasks,
  updateTaskProgress,
  deleteTask,
  carryForwardOverdueTasks,
  getTaskActivity,
  type CreateTaskInput
} from './services/task.service'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

process.env.APP_ROOT = path.join(__dirname, '..')

export const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL']
export const MAIN_DIST = path.join(process.env.APP_ROOT, 'dist-electron')
export const RENDERER_DIST = path.join(process.env.APP_ROOT, 'dist')

process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL
  ? path.join(process.env.APP_ROOT, 'public')
  : RENDERER_DIST

let win: BrowserWindow | null = null

function registerIpcHandlers() {
  ipcMain.handle('tasks:create', (_event, input: CreateTaskInput) => {
    return createTask(input)
  })

  ipcMain.handle('tasks:list', (_event, date?: string) => {
    return getTasks(date)
  })

  ipcMain.handle('tasks:list-all', () => {
    return getAllTasks()
  })

  ipcMain.handle(
    'tasks:update-progress',
    (_event, data: { id: number; progress: number }) => {
      return updateTaskProgress(data.id, data.progress)
    }
  )

  ipcMain.handle('tasks:delete', (_event, id: number) => {
    return deleteTask(id)
  })

  ipcMain.handle('tasks:activity', () => {
    return getTaskActivity()
  })
}

function createWindow() {
  win = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    icon: path.join(process.env.VITE_PUBLIC, 'electron-vite.svg'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.mjs'),
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL)
  } else {
    win.loadFile(path.join(RENDERER_DIST, 'index.html'))
  }
}

app.whenReady().then(async () => {
  try {
    await initializeDatabase()
    await carryForwardOverdueTasks()
    registerIpcHandlers()
    createWindow()
  } catch (error) {
    console.error('Failed to initialize DayTrack:', error)
    app.quit()
  }
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
    win = null
  }
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow()
  }
})
