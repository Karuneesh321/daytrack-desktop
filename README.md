\# DayTrack



\### Your day. Your tasks. Your progress.



\*\*DayTrack\*\* is a Windows desktop productivity application designed to help you organize daily tasks, manage schedules, track progress, and build consistency.



Built with \*\*Electron, React, TypeScript, and SQLite\*\*, DayTrack focuses on a clean desktop experience with local data storage and practical task management features.



\---



\## Overview



DayTrack helps you stay organized by bringing your daily tasks, progress tracking, and activity history into one place.



Instead of simply maintaining a checklist, DayTrack lets you monitor how much work you've completed, carry unfinished tasks into the next day, and review your productivity over time.



\## Features



\- \*\*Task Management\*\* — Create, organize, update, and delete tasks.

\- \*\*Task Scheduling\*\* — Assign dates and times to individual tasks.

\- \*\*Progress Tracking\*\* — Track task completion with individual progress percentages.

\- \*\*Daily Dashboard\*\* — Get an overview of your daily tasks and progress.

\- \*\*Weekly Analytics\*\* — Monitor weekly productivity and task completion.

\- \*\*Automatic Task Carry-Forward\*\* — Move unfinished tasks to the current day automatically.

\- \*\*Activity History\*\* — Review task creation, updates, deletions, and carry-forward activity.

\- \*\*Local Data Persistence\*\* — Store your tasks locally using SQLite.

\- \*\*Soft Deletion\*\* — Keep activity records even after deleting tasks.



\## Technology Stack



| Technology | Purpose |

|---|---|

| Electron | Windows desktop application |

| React | User interface |

| TypeScript | Type-safe development |

| Vite | Development and build tooling |

| SQLite (sql.js) | Local database |

| Lucide React | Interface icons |



\## Application Structure



```text

DayTrack/

│

├── electron/

│   ├── database/

│   │   └── database.ts

│   ├── services/

│   │   └── task.service.ts

│   ├── main.ts

│   └── preload.ts

│

├── public/

│

├── src/

│   ├── assets/

│   ├── App.tsx

│   ├── App.css

│   ├── index.css

│   └── main.tsx

│

├── electron-builder.json5

├── package.json

├── package-lock.json

├── tsconfig.json

└── vite.config.ts

```



\## Getting Started



\### Prerequisites



Make sure you have installed:



\- \[Node.js](https://

