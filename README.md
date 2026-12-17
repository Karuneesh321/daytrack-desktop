\# DayTrack



<p align="center">

&#x20; <strong>A simple way to plan your day and track your progress.</strong>

&#x20; <br />

&#x20; A lightweight Windows desktop task manager built for everyday productivity.

&#x20; <br /><br />

&#x20; <img src="https://img.shields.io/badge/Electron-30-47848F?logo=electron\&logoColor=white" />

&#x20; <img src="https://img.shields.io/badge/React-18-61DAFB?logo=react\&logoColor=black" />

&#x20; <img src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript\&logoColor=white" />

&#x20; <img src="https://img.shields.io/badge/SQLite-Local%20Storage-003B57?logo=sqlite\&logoColor=white" />

&#x20; <br />

&#x20; <img src="https://img.shields.io/badge/Platform-Windows-0078D4?logo=windows\&logoColor=white" />

&#x20; <img src="https://img.shields.io/badge/Status-In%20Development-orange" />

</p>



\---



\### About



DayTrack is a desktop productivity application that helps you organize tasks, schedule your work, and monitor your progress throughout the day.



It combines a minimal interface with practical features to make daily planning easier, without unnecessary complexity.



\### Features



| Feature | Description |

|---|---|

| Task Management | Create, organize, update, and delete tasks. |

| Scheduling | Assign dates and times to tasks. |

| Progress Tracking | Monitor individual task completion. |

| Daily Dashboard | View your daily tasks and overall progress. |

| Weekly Overview | Review productivity across the week. |

| Auto Carry-Forward | Automatically move unfinished tasks to the current day. |

| Activity History | Review task updates and previous activity. |

| Local Database | Store application data locally using SQLite. |



\### Built With



| Technology | Usage |

|---|---|

| Electron | Desktop application framework |

| React | User interface |

| TypeScript | Application logic |

| Vite | Development and build tooling |

| sql.js | SQLite database |

| Lucide React | Icons |



\### Getting Started



\*\*Requirements:\*\* Node.js and Git.



```bash

git clone https://github.com/Karuneesh321/daytrack-desktop.git

cd daytrack-desktop

npm install

npm run dev

```



\### Data Storage



DayTrack uses a local SQLite database. On Windows, application data is stored at:



```text

%APPDATA%/daytrack/database/daytrack.db

```



Your task data remains on your computer and does not require a cloud database.



\### Project Structure



```text

DayTrack/

├── electron/

│   ├── database/

│   ├── services/

│   ├── main.ts

│   └── preload.ts

├── public/

├── src/

│   ├── App.tsx

│   ├── App.css

│   ├── index.css

│   └── main.tsx

├── package.json

├── electron-builder.json5

└── vite.config.ts

```



\### Roadmap



\- \[x] Task creation and management

\- \[x] Date-based scheduling

\- \[x] Individual progress tracking

\- \[x] Daily and weekly dashboard

\- \[x] Automatic unfinished-task carry-forward

\- \[x] Activity history

\- \[x] Local database persistence

\- \[ ] Windows installer

\- \[ ] Desktop reminders and notifications

\- \[ ] Backup and restore

\- \[ ] Enhanced productivity analytics



\### License



Released under the \[MIT License](LICENSE).



\---



<p align="center

