# Swan

A desktop study planner that turns a project into small, checkable steps. Schedule a task, start a focus session and see what you finished across the week.

[Watch the sample walkthrough](https://raw.githubusercontent.com/SARAH-SA-KURA/Swan/main/docs/swan.webm) · [Run locally](#run-swan-locally) · [Read the agenda logic](src/utils/agenda.js) · [Build checks](https://github.com/SARAH-SA-KURA/Swan/actions)

![Swan Dashboard with a task checklist, habit rings, event timeline and adjustable sleep dial](docs/dashboard.png)

## Why I built Swan

“Study Java” never told me what to do first. “Make the Show Answer button work” did. I built Swan so that the next step in a project stays visible alongside classes, habits and the time available to work.

## A study session in Swan

1. **Choose a step.** Open a study folder in Planner, pick an exercise and put it on a date. Switch between Day, Week and Month.
2. **Work on it.** Use the floating focus timer while coding. Capture questions in Notes or review a voice transcription before inserting it.
3. **Check it off.** Dashboard and Planner share task completion. Select a bar in Today’s Activity to find the next unfinished item.
4. **Look back.** Compare 7, 14 or 30 days in Reports. Select a date in the yearly grid to see recorded activity.

| Planner | Reports |
| --- | --- |
| ![Planner with separate events and tasks](docs/planner.png) | ![Focus and completion trends for a sample week](docs/reports.png) |

The screenshots and video use fictional data and a simulated calendar.

### What counts as progress?

- **Events** have their own timeline. Checking attendance updates Swan locally.
- **Tasks** can be added directly. Prefix a calendar title with `[Task] ` to show it as a checkbox. Swan also [recognizes some routine names](src/utils/agenda.js). These checks do not create Google Tasks or change the source event.
- **Habits** repeat independently. Set a time and category, or leave the habit flexible.
- **Goals** are separate annual checklists. The wheel opens each category without adding another task to the day.

The Dashboard also includes a water log and an adjustable sleep dial. Sleep labels compare duration with the user’s plan. Exact times and duration-only entries are supported.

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

## Storage and privacy

The desktop UI uses browser storage on the device. Treat a shared computer profile as shared storage. Signing out does not erase local records. The included source does not provide a private sync server. Calendar access is optional. Speech recognition may send audio to the speech provider.

## What I learned

The hardest part was keeping the same task consistent across two screens. I used a [shared agenda](src/hooks/useAgenda.js) so Planner and Dashboard can read the same completion state. The [tests](test.cjs) cover a detail that matters every morning — completing yesterday’s exercise should leave today’s exercise unchecked.

Built by [@SARAH-SA-KURA](https://github.com/SARAH-SA-KURA).
