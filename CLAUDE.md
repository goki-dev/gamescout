# GameScout: notes for Claude

## Roadmap

[docs/ROADMAP.md](docs/ROADMAP.md) is the plan for future development. Read it before deciding how to build anything new, and follow its phases and ground rules (one phase at a time, stop for review after each).

The roadmap was written before the `feature/deployment-ready` branch (commit 822a1d9), so parts of its "Current state" section are out of date. The repo now has:

- A Dockerfile
- CI
- `/health`
- `DATABASE_URL` support
- One container that serves both the API and the website

Its hosting plan also differs: the roadmap splits the frontend to Vercel and the API to Render and moves the price refresh to a scheduled GitHub Actions job. As the roadmap itself says, trust the code where the two disagree. Point out each conflict to the user and propose an adjustment instead of forcing either side.
