# IT Services Company Web Application

A containerized company website with a services catalogue, contact form and protected admin API.

**Live URL:** `ADD-YOUR-RENDER-URL-HERE`

## Tech stack
Node.js 22 (no external dependencies), HTML/CSS/JavaScript, Docker, Render, GitHub, GitHub Actions.

## Architecture
```mermaid
flowchart LR
  Dev[Developer] -- git push --> GH[GitHub repository]
  GH --> CI[GitHub Actions: test and Docker build]
  GH --> R[Render: build from Dockerfile]
  R --> C[Docker container: Node.js server]
  U[Visitor] -- HTTPS --> E[Render edge and TLS] --> C
  EV[Render environment variables] --> C
```

## Project structure
| Path | Purpose |
|---|---|
| `src/server.js` | HTTP server and API |
| `public/` | Responsive frontend |
| `test/` | Automated tests |
| `scripts/verify-live.js` | Checks the live URL and response times |
| `Dockerfile` | Container definition |
| `render.yaml` | Render Blueprint (infrastructure as code) |
| `.github/workflows/ci.yml` | CI pipeline |

## API
| Method | Path | Description |
|---|---|---|
| GET | `/health` | Health check |
| GET | `/api/info` | Public company details |
| GET | `/api/services` | Service list |
| POST | `/api/contact` | Submit `{name, email, message}` |
| GET | `/api/messages` | Admin only: `Authorization: Bearer <ADMIN_TOKEN>` |

## Environment variables
| Name | Secret | Description |
|---|---|---|
| `PORT` | No | Set by Render. Defaults to 3000 locally |
| `COMPANY_NAME` | No | Name shown on the site |
| `CONTACT_EMAIL` | No | Public contact email |
| `ADMIN_TOKEN` | **Yes** | Protects `/api/messages`. If empty, the endpoint stays closed |

Secrets are never committed. `.env` is listed in `.gitignore` and `.dockerignore`; production values live in Render.

## Run locally
```bash
cp .env.example .env      # then fill in ADMIN_TOKEN
npm test
docker build -t it-services-app .
docker run --rm -p 3000:3000 --env-file .env it-services-app
```
Open http://localhost:3000

## Deploy to Render
1. Push this project to a GitHub repository (branch `main`).
2. Sign in at https://dashboard.render.com with GitHub.
3. Choose **New > Blueprint** and select the repository. Render reads `render.yaml`.
4. Enter `CONTACT_EMAIL` when asked, then apply.
5. Wait until the deploy status is **Live** and copy the `onrender.com` URL.

## Verify the live deployment
```bash
node scripts/verify-live.js https://YOUR-APP.onrender.com
```
Also open the URL on a phone and a desktop, and submit the contact form.

Read submitted messages (copy `ADMIN_TOKEN` from the Render **Environment** page):
```bash
curl -H "Authorization: Bearer YOUR_TOKEN" https://YOUR-APP.onrender.com/api/messages
```

## Verification results
| Check | Result |
|---|---|
| CI pipeline | _add result_ |
| Live health check | _add result_ |
| First request response time | _add result_ |
| Warm response time | _add result_ |
| Mobile and desktop layout | _add screenshots in `docs/`_ |

## Troubleshooting
| Problem | Check |
|---|---|
| Build fails | `Dockerfile` is in the repository root; read the Render build log |
| Deploy never goes live | Server must listen on `0.0.0.0:$PORT`; health path is `/health` |
| `/api/messages` returns 401 | Header must be `Bearer <token>` with the exact Render value |
| First visit is slow | Free service was asleep |

## Free-tier limitations
- The service sleeps after 15 minutes without traffic; waking takes about a minute.
- Contact messages are kept in memory only and are lost on restart or redeploy. Use a database for real business data.

Reference: https://render.com/docs/free
