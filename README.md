# Secret Santa, Sorted 🎄

> **A little surprise, a lot of Christmas magic!**

Secret Santa, Sorted is a Christmas gift-exchange web app for friends and families living in different cities. It helps a group create an exchange, invite participants, collect private wishlists, set restricted pairs, run a fair Secret Santa draw, and reveal each person's match privately.

Built for the **AWS Winter Hackathon – WeMakeDevs**.

---

## Problem statement

Long-distance friend groups and families often want to run a Secret Santa, but coordinating it over chats and spreadsheets gets messy:
- people accidentally get themselves,
- couples/family members get matched awkwardly,
- wishlists get lost in group messages,
- someone drops out after names are drawn,
- and the organiser ends up knowing too much.

## Proposed solution

**Secret Santa, Sorted** provides a secure, festive, and easy-to-use platform where:
- organisers create a group with a budget and exchange date,
- participants join with an invite code,
- everyone saves a private wishlist,
- the organiser sets restricted pairs (people who must not be matched),
- AWS Lambda generates a valid random assignment that respects all rules,
- each participant sees **only their own match**,
- and if someone drops out after the draw, the organiser can trigger a safe reassignment without exposing the full assignment list.

## Key features

- **Christmas-themed responsive UI** – warm red/green/gold design, festive illustrations, smooth interactions, mobile-friendly layout.
- **Real authentication (Amazon Cognito)** – sign up, email confirmation, login, logout, JWT-protected API access.
- **Group management** – create groups, set budget (INR) and exchange date, generate/share invite code.
- **Participant management** – add by email, join by invite code, view status, remove before draw.
- **Restricted pairs** – prevent specific people from being matched (partners/family/roommates).
- **Private wishlists** – participants can edit their own wishlist; only the assigned giver can view a recipient's wishlist.
- **Smart Secret Santa draw (AWS Lambda)** – randomized backtracking algorithm with validation:
  - no self-assignments,
  - everyone gives and receives exactly once,
  - restricted pairs respected,
  - no duplicates,
  - meaningful error when no valid draw exists.
- **Private assignment reveal** – each authenticated user sees only their own recipient and permitted wishlist.
- **Late dropout handling** – organiser can mark a participant withdrawn after draw; backend attempts a minimal affected reassignment first, then falls back to a safe full recompute for remaining participants. No assignments are revealed and invalid draws are never saved.
- **Secure backend authorization** – identity comes from verified Cognito JWT (`sub`), not client-supplied user IDs.

## Technology stack

| Layer | Technology |
|---|---|
| Frontend | React + Vite, React Router, custom CSS |
| Hosting | **AWS Amplify** (frontend hosting) |
| Authentication | **Amazon Cognito** (User Pool, JWT) |
| API | Amazon API Gateway (HTTP API) + JWT authorizer |
| Backend logic | **AWS Lambda** (Node.js 20) |
| Database | **Amazon DynamoDB** (single-table design) |
| AWS SDK | **AWS SDK for JavaScript v3** (`@aws-sdk/client-dynamodb`, `@aws-sdk/lib-dynamodb`) |
| IaC / deploy | AWS SAM template (`infra/template.yaml`) |

## AWS architecture

```text
┌──────────────────────────────┐
│   User (Browser / Mobile)    │
└──────────────┬───────────────┘
               │ HTTPS
               ▼
┌──────────────────────────────┐
│        AWS Amplify           │  (hosts React frontend)
│   Secret Santa, Sorted UI    │
└──────────────┬───────────────┘
               │ sign up / sign in / JWT
               ▼
┌──────────────────────────────┐
│       Amazon Cognito         │  (User Pool + App Client)
│  authentication & identity   │
└──────────────┬───────────────┘
               │ Bearer JWT (ID token)
               ▼
┌──────────────────────────────┐
│   API Gateway (HTTP API)     │  (JWT authorizer validates token)
└──────────────┬───────────────┘
               │ invoke
               ▼
┌──────────────────────────────┐
│         AWS Lambda           │  (business logic)
│  groups / wishlist / draw /  │
│  restrictions / dropout      │
└──────────────┬───────────────┘
               │ AWS SDK v3
               ▼
┌──────────────────────────────┐
│       Amazon DynamoDB        │
│ groups, participants,        │
│ wishlists, restrictions,     │
│ assignments, memberships     │
└──────────────────────────────┘
```

Architecture diagram (SVG): [`docs/architecture.svg`](docs/architecture.svg)

## How the application works

1. **Sign up / log in** with Amazon Cognito.
2. **Create a group** (name, INR budget, exchange date). The organiser gets an invite code.
3. **Invite participants** by email and/or share the invite code. Friends in other cities can join after logging in.
4. **Set restricted pairs** (optional) so certain people can't draw each other.
5. **Everyone adds a private wishlist** (gift ideas, preferences, notes).
6. **Organiser runs the draw**. Lambda computes a valid random assignment using backtracking + constraint checks and stores it in DynamoDB.
7. **Each participant reveals only their own match** and sees that recipient's wishlist.
8. **If someone drops out after draw**, the organiser marks them withdrawn. Lambda recalculates safely (minimal affected repair when possible) without revealing assignments.

## Database design

See full schema: [`docs/DATABASE_SCHEMA.md`](docs/DATABASE_SCHEMA.md)

**Single DynamoDB table** (`PK`/`SK`) with entities:
- `GROUP` (meta)
- `PARTICIPANT`
- `RESTRICTION`
- `WISHLIST` (private)
- `ASSIGNMENT` (private)
- `MEMBERSHIP` (user -> group index)
- `INVITE` (invite code lookup)

Key design choices:
- group-scoped items share `PK=GROUP#<groupId>` for efficient queries,
- user dashboard uses `PK=USER#<userId>` memberships,
- transactional writes prevent partial/conflicting draw saves,
- assignment records are stored per giver but only the authenticated giver's assignment is ever returned.

## Security implementation

- **Amazon Cognito User Pool** for registration/login and identity.
- **API Gateway JWT authorizer** validates Cognito JWTs on protected routes.
- **Backend authorization uses verified identity** (`requestContext.authorizer.jwt.claims.sub`) — never trusts user IDs from the browser.
- **Role checks**: only organiser can add/remove/withdraw participants, manage restrictions, and run draw.
- **Group membership checks**: only group members can view group details, save wishlist, or view their own assignment.
- **Wishlist privacy**: owner can write/read their own wishlist; assigned giver can read only their recipient's wishlist; organiser does not get wishlist access.
- **Assignment privacy**: no endpoint returns the full assignment list. `GET /groups/{id}/my-assignment` returns only the caller's match.
- **No secrets in frontend**: only Cognito pool/client ID and API URL are exposed (public by design). No AWS secret keys in frontend.
- **Input validation** on backend (emails, required fields, budget/date, restriction/participant existence).
- **Safe draw writes**: assignments validated before save; transactional updates used for critical operations.

## Project structure

```text
secret-santa-sorted/
├── amplify.yml                 # Amplify build config
├── index.html
├── package.json                # Frontend (Vite/React)
├── .env.example                # Frontend env template (no secrets)
├── .gitignore
├── README.md
├── backend/
│   ├── package.json            # Lambda dependencies (AWS SDK v3)
│   └── src/
│       ├── handlers/
│       │   └── api.mjs         # Lambda API handler (all routes)
│       └── lib/
│           ├── db.mjs          # DynamoDB Document client
│           ├── model.mjs       # Data access/helpers
│           └── utils.mjs       # Auth, response, validation helpers
├── infra/
│   └── template.yaml           # AWS SAM template (Cognito, DynamoDB, HTTP API, Lambda)
├── docs/
│   ├── ARCHITECTURE.md
│   ├── architecture.svg
│   ├── DATABASE_SCHEMA.md
│   └── TESTING.md
└── src/
    ├── App.jsx
    ├── main.jsx
    ├── components/
    ├── lib/                    # Amplify config, auth context, API client
    ├── pages/                  # Home, Auth, Dashboard, Join, Group
    └── styles/
```

## Setup instructions (local)

### Prerequisites
- Node.js 18+ (Node 20 recommended)
- npm
- AWS account
- AWS CLI configured (`aws configure`)
- AWS SAM CLI (for backend deployment)

### 1. Clone and install frontend
```bash
git clone <your-repo-url>
cd secret-santa-sorted
npm install
```

### 2. Configure frontend environment
Copy the example env file and fill in values from your AWS deployment:

```bash
# Windows PowerShell
Copy-Item .env.example .env.local

# macOS/Linux
cp .env.example .env.local
```

Set:
```env
VITE_AWS_REGION=us-east-1
VITE_COGNITO_USER_POOL_ID=us-east-1_XXXXXXXXX
VITE_COGNITO_CLIENT_ID=xxxxxxxxxxxxxxxxxxxxxxxxxx
VITE_API_BASE_URL=https://xxxxxxxxxx.execute-api.us-east-1.amazonaws.com/prod
```

> The frontend runs without AWS config (UI preview), but **auth and group features require real AWS configuration**.

### 3. Run locally
```bash
npm run dev
```
Open the URL shown by Vite (usually `http://localhost:5173`).

### 4. Build
```bash
npm run build
npm run preview
```

## AWS deployment instructions

### A. Deploy backend (SAM) — creates Cognito, DynamoDB, API Gateway, Lambda

1. Install backend dependencies (for local packaging reference):
   ```bash
   cd backend
   npm install
   cd ..
   ```

2. Build and deploy with SAM:
   ```bash
   sam build -t infra/template.yaml
   sam deploy --guided -t infra/template.yaml
   ```

   Suggested answers during `--guided`:
   - Stack name: `secret-santa-sorted`
   - AWS Region: your region (e.g. `us-east-1`)
   - Parameter `AllowedOrigin`: `*` for initial testing, then your Amplify URL
   - Confirm changeset: `Y`
   - Allow SAM CLI IAM role creation: `Y`
   - Save arguments to config: `Y`

3. After deploy, note the SAM outputs:
   - `ApiBaseUrl` -> `VITE_API_BASE_URL`
   - `UserPoolId` -> `VITE_COGNITO_USER_POOL_ID`
   - `UserPoolClientId` -> `VITE_COGNITO_CLIENT_ID`
   - `Region` -> `VITE_AWS_REGION`

4. Update frontend `.env.local` with those values.

> **Important:** If you deploy the frontend to a real Amplify domain, redeploy backend with `AllowedOrigin` set to your Amplify URL (not `*`) for tighter CORS.

### B. Deploy frontend (AWS Amplify Hosting)

#### Option 1: Amplify Console (recommended)
1. Push this repo to GitHub.
2. In AWS Amplify Console: **New app > Host web app > GitHub**.
3. Select the repo/branch.
4. Amplify will detect `amplify.yml`. Keep the default build settings.
5. Add environment variables in Amplify app settings:
   - `VITE_AWS_REGION`
   - `VITE_COGNITO_USER_POOL_ID`
   - `VITE_COGNITO_CLIENT_ID`
   - `VITE_API_BASE_URL`
6. Deploy. Amplify will build and host the frontend.

#### Option 2: Manual build
```bash
npm run build
```
Upload the `dist/` folder to your static hosting target.

## Environment variables

Frontend (`.env.local`): see [`.env.example`](.env.example)

| Variable | Description |
|---|---|
| `VITE_AWS_REGION` | AWS region (e.g. `us-east-1`) |
| `VITE_COGNITO_USER_POOL_ID` | Cognito User Pool ID |
| `VITE_COGNITO_CLIENT_ID` | Cognito App Client ID |
| `VITE_API_BASE_URL` | API Gateway base URL (ends with `/prod`) |

Backend (set by SAM template):
- `TABLE_NAME` – DynamoDB table name
- `ALLOWED_ORIGIN` – CORS origin

**No AWS secret access keys are stored in frontend code.** Lambda uses its IAM role.

## Testing

See [`docs/TESTING.md`](docs/TESTING.md) for the full manual test checklist.

Quick smoke test:
1. Register and confirm email.
2. Log in.
3. Create a group.
4. Add participants (including a second real test account).
5. Join with invite code from second account.
6. Add restricted pair.
7. Save wishlists from both accounts.
8. Run draw as organiser.
9. Verify each user sees only their own match.
10. Mark one participant withdrawn and confirm reassignment succeeds without exposing assignments.

## Screenshots

Add screenshots after running the app (local or deployed):

- `docs/screenshots/home.png` – Home page
- `docs/screenshots/auth.png` – Login/Register
- `docs/screenshots/dashboard.png` – Dashboard / create group
- `docs/screenshots/group.png` – Group page (participants, restrictions, wishlist, draw)

> Tip: capture desktop and mobile views for the hackathon submission.

## Future improvements

- Email invitations via Amazon SES (send invite links/codes automatically)
- Group chat/announcements (with moderation)
- Gift status tracking ("purchased"/"shipped") without revealing identity
- Multi-currency support and city/timezone display
- Event reminders (EventBridge + SES)
- Admin audit log for organiser actions
- Custom domain + Amplify custom headers
- Automated tests (unit tests for assignment algorithm, integration tests for API)

## Hackathon alignment

- **Idea & impact:** solves a real seasonal coordination problem for distributed families/friends.
- **AWS implementation:** real Amplify + Cognito + Lambda + DynamoDB architecture (SAM-deployable).
- **Design & usability:** festive, professional, responsive UI with clear flows.
- **Execution & demo quality:** working MVP with secure private draw, restricted pairs, and dropout handling.

## License

MIT (or replace with your preferred license). 

---

**Secret Santa, Sorted** — making gift exchanges simple, fair, and magical. 🎁
