# TranscriptAI

**Watch Less. Understand More.**

TranscriptAI is an AI video understanding platform. It helps users understand long-form video content through transcript extraction, transcript translation, AI summaries, key insights and structured notes.

See [PRODUCT.md](PRODUCT.md) for the product vision and scope, and [CLAUDE.md](CLAUDE.md) for development rules and the current repository state.

## Git Workflow

### 1. Repository Strategy

TranscriptAI uses a single Git repository (monorepo) containing:

| Path           | Contents                                   |
|----------------|--------------------------------------------|
| `PRODUCT.md`   | Product documentation (repository root)    |
| `fe/`          | Next.js frontend                           |
| `fe/DESIGN.md` | Frontend UI specifications                 |
| `service/`     | Python backend (planned FastAPI app)       |
| `db/`          | Database design (`db/db-design.md`)        |

The frontend and backend are separate applications with independent dependencies, testing and deployment.

### 2. Local Git Workflow

TranscriptAI currently uses local Git development only.

- No remote repository is required.
- Do not push commits.
- Do not pull from a remote.
- Do not create or configure GitHub/GitLab remotes.
- All commits and merges happen locally.

### 3. Branch Strategy

- `main` is the stable local branch.
- Use feature branches for development.
- Review and test changes before committing.
- Merge approved feature branches into `main` locally.
- Keep the commit history meaningful and easy to understand.

| Pattern        | Purpose            |
|----------------|--------------------|
| `feature/fe-*` | Frontend features  |
| `feature/be-*` | Backend features   |
| `fix/fe-*`     | Frontend bug fixes |
| `fix/be-*`     | Backend bug fixes  |
| `docs/*`       | Documentation changes |
| `refactor/*`   | Refactoring        |

Examples:

- `feature/fe-homepage`
- `feature/fe-workspace`
- `feature/be-transcript-service`
- `feature/be-translation`
- `fix/fe-responsive-layout`
- `docs/update-git-workflow`

### 4. Development Workflow

1. Start from the local `main` branch.
2. Create a branch for the task.
3. Implement only the approved task scope.
4. Run relevant tests, linting and build checks.
5. Review changed files with `git status` and `git diff`.
6. Commit using conventional commit messages.
7. Merge into `main` locally only after review and approval.
8. Delete the feature branch after a successful merge when it is no longer needed.

```bash
git checkout main
git checkout -b feature/be-transcript-service
# ...implement, test, review...
git status
git diff
git add <files>
git commit -m "feat(be): parse transcript segments"
git checkout main
git merge feature/be-transcript-service
```

### 5. Commit Strategy

Commit after each completed feature or meaningful change. Do not combine unrelated features into one commit.

Examples:

- `feat(fe): add homepage hero section`
- `feat(fe): add FAQ accordion`
- `fix(fe): fix responsive layout`
- `feat(be): implement caption discovery`
- `feat(be): parse transcript segments`
- `docs: update product requirements`

### 6. Commit Convention

We use [Conventional Commits](https://www.conventionalcommits.org/):

| Type        | Use for                         |
|-------------|---------------------------------|
| `feat:`     | New functionality               |
| `fix:`      | Bug fixes                       |
| `docs:`     | Documentation changes           |
| `refactor:` | Code refactoring                |
| `test:`     | Tests                           |
| `chore:`    | Configuration and maintenance   |
| `style:`    | Formatting and styling changes  |

Use the `fe` or `be` scope when a change targets one application.

### 7. Collaboration Rules

- Frontend developers primarily work inside `fe/`.
- Backend developers primarily work inside `service/`.
- Product documentation changes require Product Owner approval.
- Avoid modifying files outside the assigned task.
- Do not let multiple Claude sessions edit the same files simultaneously.
- Git worktrees may be used for independent parallel development.
- Coordinate API contract changes between FE and BE before implementation.

### 8. Git Safety Rules

- Never push.
- Never commit secrets or sensitive data (`.env` files, credentials, private keys, user data).
- Maintain `.env.example` with placeholder values only.
- Check `git status` and `git diff` before every commit.
- Never reset, clean or discard existing work without permission.
- Never commit directly to `main` for normal development.


# futuerr update
google login
signup email confirm
polish frontend
polish content
we need to think about loading process when change page when search video when click actions at result page
logo
seo data

big change
connect agentive service 
agentiev knowledge train

deploymet

free & pro version, to get pro user need to register and login



