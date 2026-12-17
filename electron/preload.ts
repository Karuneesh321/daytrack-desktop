
import { contextBridge, ipcRenderer } from 'electron'

const dayTrackAPI = {
  createTask: (input: {
    title: string
    category: string
    time?: string
    scheduledDate?: string
  }) => ipcRenderer.invoke('tasks:create', input),

  getTasks: (date?: string) =>
    ipcRenderer.invoke('tasks:list', date),

  getAllTasks: () =>
    ipcRenderer.invoke('tasks:list-all'),

  updateTaskProgress: (id: number, progress: number) =>
    ipcRenderer.invoke('tasks:update-progress', { id, progress }),

  deleteTask: (id: number) =>
    ipcRenderer.invoke('tasks:delete', id),

  getTaskActivity: () =>
    ipcRenderer.invoke('tasks:activity')
}

contextBridge.exposeInMainWorld('dayTrack', dayTrackAPI)
