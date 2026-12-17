# GameScout: notes for Claude

[docs/ROADMAP.md](docs/ROADMAP.md) is the plan and explains the main design decisions. Read it before building anything new, and follow its phases and ground rules (one phase at a time, stop for review after each).

- **Current version:** `GameScout.Web`, a React site plus Vercel functions in `GameScout.Web/api`. The server stores nothing.
- **Old version:** `GameScout.Api`, `GameScout.Tests` and the Dockerfile. Don't extend them; they get deleted in Phase 2 of the roadmap.

If the roadmap and the code disagree, trust the code, point out the conflict to the user and propose an adjustment.
