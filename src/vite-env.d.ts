
/// <reference types="vite/client" />

interface DayTrackTask {
  id: number
  title: string
  category: string
  scheduledDate: string
  time: string
  progress: number
  status: 'pending' | 'in_progress' | 'completed'
  createdAt: string
  updatedAt: string
  startedAt: string | null
  completedAt: string | null
}

interface DayTrackCreateTaskInput {
  title: string
  category: string
  time?: string
  scheduledDate?: string
}

interface Window {
  dayTrack: {
    createTask: (input: DayTrackCreateTaskInput) => Promise<DayTrackTask>
    getTasks: (date?: string) => Promise<DayTrackTask[]>
    getAllTasks: () => Promise<DayTrackTask[]>
    updateTaskProgress: (id: number, progress: number) => Promise<void>
    deleteTask: (id: number) => Promise<void>
    getTaskActivity: () => Promise<{
        id: number
        taskId: number
        taskTitle: string
        action: string
        oldValue: string | null
        newValue: string | null
        createdAt: string
    }[]>
  }
}
