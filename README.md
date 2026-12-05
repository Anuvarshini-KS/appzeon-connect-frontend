# Appzeon Connect — Frontend

Next.js UI for Appzeon Connect: dashboard, projects, tasks, team, comments, and notifications.

## Stack

- Next.js 14 (App Router)
- React 18
- JavaScript
- Tailwind CSS

## Prerequisites

- Node.js 18+
- Backend API running (default `http://localhost:8000`)

## Setup

```powershell
cd frontend
copy .env.example .env.local
npm install
```

### Environment

| Variable | Description |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Backend base URL (local: `http://localhost:8000`) |

## Run

```powershell
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

```powershell
npm run build
npm start
```

## Project structure

```text
frontend/
  app/                 # Pages (App Router)
  components/          # UI, forms, dropdowns, notifications
  context/             # Auth + workspace state
  lib/
    api.js             # API client bundle
    format.js
  vercel.json
```

## API client

```js
api.auth.login(body)
api.tasks.create(body) / api.tasks.update(id, body) / api.tasks.save(id, body)
api.projects.list() / api.projects.get(id)
api.comments.create(body)
api.notifications.list()
```

## User roles (UI mirrors backend RBAC)

### Admin
- Manage users (Team)
- Create / edit / delete projects; assign PMs
- View all projects and tasks
- Dashboard statistics for the whole workspace
- Can mark tasks **Completed**

### Project Manager
- See only assigned projects
- Create tasks and assign developers
- Set priority and deadlines
- Review work and mark **Completed**
- Comment on tasks
- Cannot create/delete projects (admin only)

### Developer
- My Tasks / assigned tasks only
- Update status (including **In Review** to submit work)
- Comments and checklist progress
- Personal dashboard stats
- No **Completed** / hold statuses in the dropdown
- No New Task / New Project / Team user management

> Buttons are hidden in the UI, but permission checks always run on the API.

## Features

- Status / project / assignee dropdowns
- Numbered description → checklist
- `@` mentions + assignment notifications
- Dashboard project filter

## Deploy (Vercel)

Root Directory: `frontend`  
Env: `NEXT_PUBLIC_API_URL` = live API URL  

See [../DEPLOY.md](../DEPLOY.md).

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Production build |
| `npm start` | Serve production build |
