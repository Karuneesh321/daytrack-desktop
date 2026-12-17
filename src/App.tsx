import { useEffect, useState } from "react";
import {
  Sun,
  ListTodo,
  ChartNoAxesColumn,
  History,
  Settings,
  Plus,
  Bell,
  CalendarDays,
  Menu,
  X,
  Circle,
  CircleCheck,
  Clock,
  Trash2,
} from "lucide-react";
import "./App.css";

type Page = "Today" | "All Tasks" | "Progress" | "History" | "Settings";

type Task = {
  id: number;
  title: string;
  category: string;
  time: string;
  scheduledDate: string;
  progress: number;
  completed: boolean;
};

type TaskActivity = {
  id: number;
  taskId: number;
  taskTitle: string;
  action: string;
  oldValue: string | null;
  newValue: string | null;
  createdAt: string;
};

const navigation = [
  { name: "Today" as Page, icon: Sun },
  { name: "All Tasks" as Page, icon: ListTodo },
  { name: "Progress" as Page, icon: ChartNoAxesColumn },
  { name: "History" as Page, icon: History },
];

function getLocalDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatShortDate(dateString: string) {
  const [year, month, day] = dateString.split("-").map(Number);

  return new Date(year, month - 1, day).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function mapTask(task: DayTrackTask): Task {
  return {
    id: task.id,
    title: task.title,
    category: task.category || "Other",
    time: task.time,
    scheduledDate: task.scheduledDate,
    progress: task.progress,
    completed: task.status === "completed",
  };
}

function App() {
  const [activePage, setActivePage] = useState<Page>("Today");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showAddTask, setShowAddTask] = useState(false);

  const [activities, setActivities] = useState<TaskActivity[]>([]);
  const [historySearch, setHistorySearch] = useState("");
  const [historyDate, setHistoryDate] = useState("");
  const [tasks, setTasks] = useState<Task[]>([]);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskCategory, setTaskCategory] = useState("Personal");
  const [taskTime, setTaskTime] = useState("09:00");
  const [taskDate, setTaskDate] = useState(getLocalDate());

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const todayDate = getLocalDate();

  const todayTasks = tasks.filter((task) => task.scheduledDate === todayDate);

  const todayObject = new Date();
  const monday = new Date(
    todayObject.getFullYear(),
    todayObject.getMonth(),
    todayObject.getDate() - ((todayObject.getDay() + 6) % 7),
  );

  const weekStart = getLocalDateFromDate(monday);

  function getLocalDateFromDate(date: Date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  const filteredActivities = activities.filter((activity) => {
    const matchesSearch = activity.taskTitle
      .toLowerCase()
      .includes(historySearch.toLowerCase());

    const activityDate = activity.createdAt.slice(0, 10);
    const matchesDate = !historyDate || activityDate === historyDate;

    return matchesSearch && matchesDate;
  });

  function getActivityLabel(activity: TaskActivity) {
    if (activity.action === "created") return "Task created";

    if (activity.action === "carried_forward") {
      return "Task carried forward";
    }

    if (activity.action === "deleted") {
      return "Task deleted";
    }

    if (activity.action === "progress_updated") {
      if (activity.newValue === "100") return "Task completed";
      return "Progress updated";
    }

    return activity.action;
  }

  function getActivityDescription(activity: TaskActivity) {
    if (activity.action === "created") {
      return "Task added to your schedule";
    }

    if (activity.action === "carried_forward") {
      return `Rescheduled from ${activity.oldValue} to ${activity.newValue}`;
    }

    if (activity.action === "deleted") {
      return "Task removed from your active task list";
    }

    if (activity.action === "progress_updated") {
      return `Progress changed from ${activity.oldValue}% to ${activity.newValue}%`;
    }

    return "Task activity recorded";
  }

  const weekDates = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    return getLocalDateFromDate(date);
  });

  const weekTasks = tasks.filter(
    (task) =>
      task.scheduledDate >= weekStart && task.scheduledDate <= weekDates[6],
  );

  const weekProgress = weekTasks.length
    ? Math.round(
        weekTasks.reduce((total, task) => total + task.progress, 0) /
          weekTasks.length,
      )
    : 0;

  const inProgressTasks = weekTasks.filter(
    (task) => task.progress > 0 && task.progress < 100,
  ).length;

  const pendingTasks = weekTasks.filter((task) => task.progress === 0).length;

  const dailyActivity = weekDates.map((date) => {
    const dayTasks = tasks.filter((task) => task.scheduledDate === date);

    const dayProgress = dayTasks.length
      ? Math.round(
          dayTasks.reduce((total, task) => total + task.progress, 0) /
            dayTasks.length,
        )
      : 0;

    return {
      date,
      count: dayTasks.length,
      progress: dayProgress,
    };
  });

  const visibleTasks =
    activePage === "All Tasks"
      ? tasks
      : activePage === "Today"
        ? todayTasks
        : [];

  const completedTasks = todayTasks.filter((task) => task.completed).length;

  const progress = todayTasks.length
    ? Math.round(
        todayTasks.reduce((total, task) => total + task.progress, 0) /
          todayTasks.length,
      )
    : 0;

  const today = new Date();

  const formattedDate = today.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  async function refreshTasks() {
    const savedTasks = await window.dayTrack.getAllTasks();
    setTasks(savedTasks.map(mapTask));
  }

  async function refreshHistory() {
    const history = await window.dayTrack.getTaskActivity();
    setActivities(history);
  }

  useEffect(() => {
    async function loadTasks() {
      try {
        await refreshTasks();
        await refreshHistory();
      } catch (err) {
        console.error("Failed to load tasks:", err);
        setError("Unable to load your tasks. Please restart DayTrack.");
      } finally {
        setLoading(false);
      }
    }

    void loadTasks();
  }, []);

  async function addTask() {
    if (!taskTitle.trim()) return;

    try {
      setError("");

      await window.dayTrack.createTask({
        title: taskTitle.trim(),
        category: taskCategory,
        time: taskTime,
        scheduledDate: taskDate,
      });

      await refreshTasks();

      setTaskTitle("");
      setTaskCategory("Personal");
      setTaskTime("09:00");
      setTaskDate(getLocalDate());
      setShowAddTask(false);
    } catch (err) {
      console.error("Failed to create task:", err);
      setError("Could not save the task. Please try again.");
    }
  }

  async function toggleTask(id: number) {
    const task = tasks.find((item) => item.id === id);
    if (!task) return;

    const newProgress = task.completed ? 0 : 100;

    try {
      setError("");
      await window.dayTrack.updateTaskProgress(id, newProgress);
      await refreshTasks();
    } catch (err) {
      console.error("Failed to update task:", err);
      setError("Could not update the task. Please try again.");
    }
  }

  async function updateProgress(id: number, value: number) {
    try {
      setError("");
      await window.dayTrack.updateTaskProgress(id, value);
      await refreshTasks();
    } catch (err) {
      console.error("Failed to update progress:", err);
      setError("Could not save progress. Please try again.");
    }
  }

  async function deleteTask(id: number) {
    try {
      setError("");
      await window.dayTrack.deleteTask(id);
      await refreshTasks();
      await refreshHistory();
    } catch (err) {
      console.error("Failed to delete task:", err);
      setError("Could not delete the task. Please try again.");
    }
  }

  return (
    <div className="app-container">
      {/* Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-icon">
            <CalendarDays size={21} />
          </div>
          <span>DayTrack</span>
          <button
            className="mobile-close icon-button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X size={19} />
          </button>
        </div>

        <div className="nav-section">
          <p className="nav-heading">MENU</p>

          {navigation.map(({ name, icon: Icon }) => (
            <button
              key={name}
              className={`nav-item ${activePage === name ? "active" : ""}`}
              onClick={() => {
                setActivePage(name);
                setSidebarOpen(false);
              }}
            >
              <Icon size={19} strokeWidth={1.8} />
              <span>{name}</span>
            </button>
          ))}
        </div>

        <div className="sidebar-bottom">
          <button
            className={`nav-item ${activePage === "Settings" ? "active" : ""}`}
            onClick={() => {
              setActivePage("Settings");
              setSidebarOpen(false);
            }}
          >
            <Settings size={19} />
            <span>Settings</span>
          </button>

          <div className="sidebar-footer">
            <div className="footer-avatar">D</div>
            <div>
              <strong>My Workspace</strong>
              <small>Personal account</small>
            </div>
          </div>
        </div>
      </aside>

      {sidebarOpen && (
        <button
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close navigation overlay"
        />
      )}

      {/* Main area */}
      <main className="main-area">
        <header className="topbar">
          <button
            className="icon-button mobile-menu"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open navigation"
          >
            <Menu size={21} />
          </button>

          <div className="breadcrumb">
            <span>DayTrack</span>
            <span className="breadcrumb-separator">/</span>
            <strong>{activePage}</strong>
          </div>

          <button className="icon-button" aria-label="Notifications">
            <Bell size={19} />
          </button>
        </header>

        <section className="page-content">
          <div className="page-heading">
            <div>
              <p className="eyebrow">YOUR PERSONAL WORKSPACE</p>
              <h1>{activePage}</h1>
              <p className="page-description">
                {activePage === "Today"
                  ? formattedDate
                  : `Manage and review your ${activePage.toLowerCase()}.`}
              </p>
            </div>

            {(activePage === "Today" || activePage === "All Tasks") && (
              <button
                className="primary-button"
                onClick={() => setShowAddTask(true)}
              >
                <Plus size={18} />
                Add task
              </button>
            )}
          </div>

          {error && (
            <div role="alert" className="error-message">
              {error}
            </div>
          )}

          {/* Today and All Tasks */}
          {(activePage === "Today" || activePage === "All Tasks") && (
            <>
              {activePage === "Today" && (
                <div className="daily-progress">
                  <div className="daily-progress-header">
                    <div>
                      <h3>Today's progress</h3>
                      <p>
                        {completedTasks} of {todayTasks.length} tasks completed
                        {" · "}
                        {todayTasks.length - completedTasks} remaining
                      </p>
                    </div>
                    <strong>{progress}%</strong>
                  </div>

                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="task-section-heading">
                <h2>
                  {activePage === "Today" ? "Today's tasks" : "All tasks"}
                </h2>
                <span>{visibleTasks.length} tasks</span>
              </div>

              {loading ? (
                <div className="welcome-panel">
                  <div>
                    <h2>Loading tasks...</h2>
                    <p>Getting your saved tasks.</p>
                  </div>
                </div>
              ) : visibleTasks.length === 0 ? (
                <div className="welcome-panel">
                  <div className="welcome-icon">
                    <Sun size={23} />
                  </div>
                  <div>
                    <h2>No tasks yet</h2>
                    <p>Add your first task and start planning your day.</p>
                  </div>
                </div>
              ) : (
                <div className="task-list">
                  {visibleTasks.map((task) => (
                    <div className="task-card" key={task.id}>
                      <button
                        className={`task-check ${task.completed ? "checked" : ""}`}
                        onClick={() => void toggleTask(task.id)}
                        aria-label={
                          task.completed ? "Mark incomplete" : "Complete task"
                        }
                      >
                        {task.completed ? (
                          <CircleCheck size={21} />
                        ) : (
                          <Circle size={21} />
                        )}
                      </button>

                      <div className="task-details">
                        <h3 className={task.completed ? "task-completed" : ""}>
                          {task.title}
                        </h3>

                        <div className="task-meta">
                          <span>{task.category}</span>
                          <span className="meta-divider">·</span>
                          <Clock size={13} />
                          <span>{task.time || "No time set"}</span>
                          {activePage === "All Tasks" && (
                            <>
                              <span className="meta-divider">·</span>
                              <span>{task.scheduledDate}</span>
                            </>
                          )}
                        </div>

                        {!task.completed && (
                          <div className="task-progress-control">
                            <select
                              value={task.progress}
                              onChange={(event) =>
                                void updateProgress(
                                  task.id,
                                  Number(event.target.value),
                                )
                              }
                              aria-label={`Progress for ${task.title}`}
                            >
                              <option value={0}>0% completed</option>
                              <option value={20}>20% completed</option>
                              <option value={40}>40% completed</option>
                              <option value={60}>60% completed</option>
                              <option value={80}>80% completed</option>
                              <option value={100}>100% completed</option>
                            </select>
                          </div>
                        )}
                      </div>

                      <button
                        className="icon-button delete-button"
                        onClick={() => void deleteTask(task.id)}
                        aria-label={`Delete ${task.title}`}
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* Other sections - coming next */}
          {activePage === "Progress" && (
            <div className="progress-page">
              <div className="progress-overview">
                <div className="progress-overview-card">
                  <span>Today's progress</span>
                  <strong>{progress}%</strong>
                  <p>{todayTasks.length} tasks scheduled</p>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>

                <div className="progress-overview-card">
                  <span>This week's progress</span>
                  <strong>{weekProgress}%</strong>
                  <p>{weekTasks.length} tasks scheduled</p>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{ width: `${weekProgress}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="progress-breakdown">
                <h2>Weekly task breakdown</h2>

                <div className="progress-stats">
                  <div className="progress-stat">
                    <strong>
                      {weekTasks.filter((task) => task.completed).length}
                    </strong>
                    <span>Completed</span>
                  </div>

                  <div className="progress-stat">
                    <strong>{inProgressTasks}</strong>
                    <span>In progress</span>
                  </div>

                  <div className="progress-stat">
                    <strong>{pendingTasks}</strong>
                    <span>Not started</span>
                  </div>
                </div>
              </div>

              <div className="weekly-activity">
                <div className="weekly-activity-heading">
                  <div>
                    <h2>Daily activity</h2>
                    <p>Your progress from Monday to Sunday</p>
                  </div>
                </div>

                <div className="weekly-activity-list">
                  {dailyActivity.map((day) => (
                    <div className="activity-day" key={day.date}>
                      <div className="activity-day-label">
                        <strong>{formatShortDate(day.date)}</strong>
                        <span>{day.count} tasks</span>
                      </div>

                      <div className="activity-bar-track">
                        <div
                          className="activity-bar-fill"
                          style={{ width: `${day.progress}%` }}
                        />
                      </div>

                      <strong className="activity-percentage">
                        {day.progress}%
                      </strong>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activePage === "History" && (
            <div className="history-page">
              <div className="history-filters">
                <input
                  type="search"
                  placeholder="Search tasks..."
                  value={historySearch}
                  onChange={(event) => setHistorySearch(event.target.value)}
                />

                <input
                  type="date"
                  value={historyDate}
                  onChange={(event) => setHistoryDate(event.target.value)}
                  aria-label="Filter history by date"
                />

                <button
                  className="secondary-button"
                  onClick={() => {
                    setHistorySearch("");
                    setHistoryDate("");
                  }}
                >
                  Clear filters
                </button>
              </div>

              <div className="history-heading">
                <h2>Activity timeline</h2>
                <span>{filteredActivities.length} activities</span>
              </div>

              {filteredActivities.length === 0 ? (
                <div className="welcome-panel">
                  <div className="welcome-icon">
                    <History size={23} />
                  </div>
                  <div>
                    <h2>No activity found</h2>
                    <p>Your task activities will appear here.</p>
                  </div>
                </div>
              ) : (
                <div className="history-list">
                  {filteredActivities.map((activity) => (
                    <div className="history-card" key={activity.id}>
                      <div className="history-icon">
                        <History size={18} />
                      </div>

                      <div className="history-details">
                        <h3>{activity.taskTitle}</h3>
                        <strong>{getActivityLabel(activity)}</strong>
                        <p>{getActivityDescription(activity)}</p>
                        <span>
                          {new Date(activity.createdAt).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activePage === "Settings" && (
            <div className="welcome-panel">
              <div className="welcome-icon">
                <Settings size={23} />
              </div>
              <div>
                <h2>Settings</h2>
                <p>
                  This section will be implemented in the next development
                  steps.
                </p>
              </div>
            </div>
          )}
        </section>
      </main>

      {/* Add task popup */}
      {showAddTask && (
        <div
          className="modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowAddTask(false);
            }
          }}
        >
          <div className="task-modal">
            <div className="modal-header">
              <div>
                <h2>Add a new task</h2>
                <p>What would you like to accomplish?</p>
              </div>

              <button
                className="icon-button"
                onClick={() => setShowAddTask(false)}
                aria-label="Close popup"
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                void addTask();
              }}
            >
              <label htmlFor="task-title">Task name</label>
              <input
                id="task-title"
                type="text"
                placeholder="e.g. Practice Python"
                value={taskTitle}
                onChange={(event) => setTaskTitle(event.target.value)}
                autoFocus
                required
              />

              <label htmlFor="task-category">Category</label>
              <select
                id="task-category"
                value={taskCategory}
                onChange={(event) => setTaskCategory(event.target.value)}
              >
                <option>Personal</option>
                <option>Learning</option>
                <option>Work</option>
                <option>Project</option>
                <option>Health</option>
                <option>Other</option>
              </select>

              <label htmlFor="task-date">Scheduled date</label>
              <input
                id="task-date"
                type="date"
                value={taskDate}
                onChange={(event) => setTaskDate(event.target.value)}
                required
              />

              <label htmlFor="task-time">Scheduled time</label>
              <input
                id="task-time"
                type="time"
                value={taskTime}
                onChange={(event) => setTaskTime(event.target.value)}
                required
              />

              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setShowAddTask(false)}
                >
                  Cancel
                </button>

                <button type="submit" className="primary-button">
                  <Plus size={17} />
                  Create task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
