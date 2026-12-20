# Swan

**A desktop study planner built with React and Electron.** Plan a study session, check off the work and see how your week went.

[Watch the short demo (WebM)](https://raw.githubusercontent.com/SARAH-SA-KURA/Swan/main/docs/swan.webm) · [Run Swan locally](#run-swan-locally) · [Explore the planner](src/components/Planner)

![Swan dashboard showing two completed Java tasks, daily habits, a focus summary and the next class](docs/dashboard.png)

## Why I built Swan

I often spent more time planning my studies than starting them. I wanted to open one app and see the next small thing I could do. For my Java project, “study Java” became “create a Flashcard class” and “display a question with JSP.” Each step gives me something concrete to finish.

I chose the swan as a visual theme for a quiet study space. The illustrations, soft colors and small timer are details I wanted to see every day.

## From a class to a completed task

| 1 · Plan the work | 2 · Start a session |
| --- | --- |
| ![Planner showing a class and a separate checklist](docs/planner.png) | ![Focus timer with a weekly activity chart](docs/focus.png) |
| Pick a date, open a study folder and schedule a practice exercise. | Start the timer, keep it visible while coding and review the time spent. |

A French class at 10:30 is an **event**. Practicing ten sentences afterwards is a **task**. Swan keeps the class on the calendar and counts the practice toward my progress.

- **Planner and Dashboard** share checkboxes. Prefix a Google Calendar event with `[Task] ` to display it as a task in Swan. Some study and routine titles are [recognized automatically](src/utils/agenda.js).
- **Study folders** collect steps across dates for Java, Oracle, networks, web development, data, systems and portfolio projects.
- **Notes and Focus** keep questions, reflections, a floating timer and optional background sounds close at hand.
- **Habits and Reports** show streaks, weekly activity, sleep and focus history. The dashboard also tracks water and displays prayer times.

The screenshots and demo use sample data. Calendar entries in the demo are simulated.

## How it works

| Tool | What it does in Swan |
| --- | --- |
| React 19, JavaScript and CSS | Build reusable cards, page layouts and interactive charts. |
| React Context and [custom hooks](src/hooks) | Keep the same task and progress state available across views. |
| Electron | Provide desktop windows, tray controls and the floating focus timer. |
| Supabase Auth | Identify the signed-in user through email or a configured OAuth provider. |
| Google Calendar API | Read scheduled events and optionally send new events from Planner. |
| Vite and electron-builder | Serve the development interface and package the desktop app. |

**Where your data lives.** Notes, tasks, habits and checkmarks stay in local storage in the app profile. Signing in on another device does not restore those records. Each recurring calendar entry has its own completion state. Checking it off in Swan leaves the Google Calendar event unchanged and does not create a Google Tasks item.

## Run Swan locally

Use Git, Node.js 22.12+ and npm. You need your own Supabase project for sign-in.

```sh
git clone https://github.com/SARAH-SA-KURA/Swan.git
cd Swan
npm ci
```

1. Copy [`.env.example`](.env.example) to `.env` in the project root.
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. Enable email sign-in or configure Google or GitHub in Supabase.
3. For desktop OAuth, allow `http://127.0.0.1:43822/swan-auth-callback` as a Supabase redirect URL.
4. For optional calendar access, enable the Google Calendar API and set `VITE_GOOGLE_CLIENT_ID` and `VITE_GOOGLE_CLIENT_SECRET` from a Google **Desktop app** OAuth client. Connect Google Calendar in Planner.

```sh
npm run electron:dev
```

Keep `.env` out of Git. Vite bundles client variables into the app, so never put server credentials or Supabase service-role keys there. The desktop source is distributed without a backend or personal credentials. Optional voice features depend on speech recognition support and may require a separately configured AI provider.

| Command | Purpose |
| --- | --- |
| `npm test` | Check task classification, duplicate handling and independent checkmarks for recurring entries. |
| `npm run dev` | Preview the React interface in a browser. Desktop-only integrations require Electron. |
| `npm run build` | Build the React interface. |
| `npm run electron:build` | Package the desktop application for the current platform. |

## What I learned

The hardest part was keeping the same task consistent across two screens. I used a [shared agenda](src/hooks/useAgenda.js) so Planner and Dashboard can read the same completion state. The [tests](test.cjs) cover a detail that matters every morning — completing yesterday’s exercise should leave today’s exercise unchecked.

Built by [Sara Abdelwahid](https://github.com/SARAH-SA-KURA).
