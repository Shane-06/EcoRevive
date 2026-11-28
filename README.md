# EcoRevive 🌿

**Plan a planting site, verify the planted tree, and track its care over time.**

EcoRevive is a full-stack tree planting and stewardship platform. It connects site assessment, geotagged planting records, coordinator review, QR-linked public profiles, and field health observations. Each approved tree has a permanent record that a project team can find again after planting day.

[Live application](https://eco-revive-lake.vercel.app/) · [Explore the map](https://eco-revive-lake.vercel.app/map) · [Diagrams](#diagrams) · [Run locally](#run-locally) · [Project documents](#project-documents)

## Where EcoRevive helps

Planting drives often record how many saplings were planted. The next visit raises different questions: which tree is this, who verified it, and when was it last inspected? EcoRevive gives each team a way to answer those questions from one record.

| Setting | How the team would use EcoRevive |
| --- | --- |
| College and university campuses | Map a planting drive, verify student submissions, and hand over inspection records to the next student team. |
| NGOs and community restoration projects | Coordinate submissions from volunteers and keep evidence and health observations connected across field visits. |
| Neighbourhood and resident associations | Coordinate tree care, share verified profiles through field QR tags, and identify records that need follow-up. |
| Municipal or institutional greening pilots | Review site and planting records across locations, then track verified trees and inspection coverage. |

## How it works

Choose a location on the map and review the available weather, soil, and species guidance. After planting, the contributor submits the species, coordinates, date, and any photo evidence. A coordinator reviews the record and records an approval or a rejection reason. Approval creates the Tree ID, enables the public profile and QR code, and credits **50 reward points**. Caretakers use the Tree ID to log what they observe on later visits.

| Role | Main tasks | Entry point |
| --- | --- | --- |
| **Public visitor** | Explore verified trees and open a public tree profile from a shared link or scanned QR code. | `/map`, `/tree/:treeId` |
| **Contributor** | Register plantings, follow verification progress, view earned points, and open profiles for verified records. | `/dashboard`, `/trees`, `/rewards` |
| **Caretaker** | Find verified trees, record field observations, and review previous inspections. | `/monitor` |
| **Coordinator** | Review evidence, approve or reject submissions, and monitor platform-wide activity. | `/admin/dashboard`, `/admin/verifications` |

Public registration creates a contributor account. Caretaker and coordinator accounts are provisioned separately. Signed-in users keep their workspace navigation when moving between their records, Map, EcoGuide, and tree profiles.

## Diagrams

| Diagram | What it explains |
| --- | --- |
| [Planting lifecycle](#planting-lifecycle) | The nine stages from site discovery to ongoing tracking. |
| [Use case diagram](#use-case-diagram) | Which actions each role can perform. |
| [Activity diagram](#activity-diagram) | How a submitted planting is reviewed and what happens after approval or rejection. |
| [Verification state diagram](#verification-state-diagram) | The four record states and the permitted transitions. |
| [System architecture diagram](#system-architecture-diagram) | How the frontend, API, database, storage, and external services connect. |
| [Entity relationship diagram](#entity-relationship-diagram) | How accounts, tree records, reviews, observations, and rewards relate. |
| [EcoGuide sequence diagram](#ecoguide-sequence-diagram) | How a question becomes an answer backed by approved material and permitted data. |

### Planting lifecycle

The lifecycle groups the work into planning, verification, and stewardship. The reward is issued during approval and does not depend on a later health observation.

```mermaid
flowchart TB
    subgraph Planning["Planning and planting"]
        direction LR
        Discover["Discover"] --> Assess["Assess"] --> Plant["Plant"]
    end
    subgraph Verification["Evidence and verification"]
        direction LR
        Prove["Prove"] --> Verify["Verify"] --> Identify["Identify"]
    end
    subgraph Stewardship["Stewardship and tracking"]
        direction LR
        Monitor["Monitor"] --> Track["Track"]
        Reward["Reward"] --> Track
    end
    Plant --> Prove
    Identify --> Monitor
    Verify -->|"On approval"| Reward
```

### Use case diagram

The four actors interact with the same platform. EcoGuide is available to signed-in roles, with data access scoped to each user.

```mermaid
flowchart LR
    Visitor["Public visitor"]
    Contributor["Contributor"]
    Caretaker["Caretaker"]
    Coordinator["Coordinator"]

    subgraph EcoRevive["EcoRevive platform"]
        PublicMap(["Browse map and assess a site"])
        PublicProfile(["Open a verified profile or QR"])
        Register(["Register a planting"])
        Track(["Track own plantings and rewards"])
        Observe(["Look up a tree and log its health"])
        Review(["Review evidence and decide"])
        Monitor(["View platform metrics"])
        Ask(["Ask EcoGuide"])
    end

    Visitor --- PublicMap
    Visitor --- PublicProfile
    Contributor --- PublicMap
    Contributor --- Register
    Contributor --- Track
    Contributor --- Ask
    Caretaker --- Observe
    Caretaker --- Ask
    Coordinator --- Review
    Coordinator --- Monitor
    Coordinator --- Ask
```

### Activity diagram

A rejected submission keeps its reason for the contributor to read. An approved submission becomes a verified record that can be identified in the field and monitored over time.

```mermaid
flowchart TD
    Start(("Start")) --> Plan["Contributor selects a site and checks suitability"]
    Plan --> Submit["Contributor plants and submits the record and any evidence"]
    Submit --> Pending["System creates a Pending record"]
    Pending --> Inspect["Coordinator starts review and inspects the evidence"]
    Inspect --> Decision{"Approve the record?"}
    Decision -->|"Reject"| Rejected["Save the rejection reason and mark Rejected"]
    Rejected --> Stop(("Review closed"))
    Decision -->|"Approve"| Approved["Mark Verified, assign Tree ID, and credit 50 points"]
    Approved --> Public["Serve the public profile and QR code"]
    Public --> Log["Caretaker finds the verified tree and records an observation"]
    Log --> FollowUp["Review dated health observations and plan follow-up"]
    FollowUp -.->|"Next inspection"| Log
```

### Verification state diagram

The API enforces these transitions and records the coordinator’s decision. Verified and Rejected are terminal states in the current review workflow.

```mermaid
stateDiagram-v2
    state "Under Review" as UnderReview
    [*] --> Pending: Contributor submits
    Pending --> UnderReview: Coordinator starts review
    UnderReview --> Verified: Coordinator approves
    UnderReview --> Rejected: Coordinator saves a reason
    Verified --> [*]
    Rejected --> [*]
```

### System architecture diagram

A React frontend calls an Express REST API. The API handles business rules, authentication, database operations, and environmental provider requests. Leaflet loads the OpenStreetMap basemap in the browser.

```mermaid
flowchart TD
    Browser["Browser · public pages and workspaces"]
    Web["React, Vite, Tailwind and Leaflet · Vercel"]
    Tiles["OpenStreetMap basemap"]
    API["Node.js and Express REST API · Render"]
    Records["Plantings, verification, identity, health, and rewards"]
    Environment["Environmental lookup and suitability rules"]
    Guide["EcoGuide and health intelligence"]
    DB[("PostgreSQL with PostGIS")]
    Photos[("Evidence storage · local or configured object storage")]
    Sources["Open-Meteo, MET Norway, and ISRIC SoilGrids"]
    OptionalAI["Optional Gemini provider"]

    Browser --> Web
    Web --> Tiles
    Web -->|"REST and JWT on protected routes"| API
    API --> Records
    API --> Environment
    API --> Guide
    Records --> DB
    Records --> Photos
    Environment --> DB
    Environment --> Sources
    Guide --> DB
    Guide -.-> OptionalAI
```

### Entity relationship diagram

The internal tree UUID connects reviews and observations. The public `ER-PLT-XXXXX` identifier is assigned at approval. Reward rows are linked to the contributor account. Species rules, environmental caches, and EcoGuide knowledge chunks support the main workflow.

```mermaid
erDiagram
    USERS ||--o{ TREES : registers
    USERS ||--o{ VERIFICATIONS : reviews
    USERS ||--o{ HEALTH_LOGS : records
    USERS ||--o{ REWARDS : earns
    TREES ||--o{ VERIFICATIONS : has
    TREES ||--o{ HEALTH_LOGS : has

    USERS {
        uuid id PK
        string name
        string email UK
        string role
    }
    TREES {
        uuid id PK
        string tree_id UK
        uuid contributor_id FK
        string species
        point location
        string status
        date planted_on
    }
    VERIFICATIONS {
        uuid id PK
        uuid tree_id FK
        uuid reviewer_id FK
        string decision
        string reason
        timestamptz timestamp
    }
    HEALTH_LOGS {
        uuid id PK
        uuid tree_id FK
        uuid submitted_by FK
        string health_status
        string notes
        timestamptz recorded_at
    }
    REWARDS {
        uuid id PK
        uuid user_id FK
        integer points
        string activity
        timestamptz created_at
    }
```

The [database design](docs/Database_Design_V1.0.md) and [migrations](database/migrations/) contain the full schema.

### EcoGuide sequence diagram

EcoGuide answers questions about planting, verification, suitability, and tree health. It uses PostgreSQL full-text search over approved documentation and may fetch live data through read-only tools. The local mock provider is the default. Gemini is optional.

```mermaid
sequenceDiagram
    actor User as Signed-in user
    participant Guide as EcoGuide API
    participant KB as Approved knowledge
    participant Tools as Read-only data tools
    participant Provider as Configured answer provider

    User->>Guide: Ask a question
    Guide->>KB: Search approved material
    KB-->>Guide: Return relevant passages and source details
    Guide->>Provider: Send approved passages and allowed tools
    alt Provider requests live platform data
        Provider-->>Guide: Request an allowed tool
        Guide->>Tools: Request data with role and record scope
        Tools-->>Guide: Return permitted data or an access result
        Guide->>Provider: Compose using the available evidence
        Provider-->>Guide: Return the combined answer
    else The question can be handled directly
        Provider-->>Guide: Return an answer or explain missing evidence
    end
    Guide-->>User: Display the answer and source citations
```

## Features and limits

- **Site assessment.** Select a map point or enter coordinates. The backend compares available conditions with rules for ten seeded species. Assessments are explainable and can show insufficient data. Weather and soil come from external models and providers, so availability and freshness vary by location.
- **Verification and public identity.** Coordinators review records and evidence. Approval assigns the Tree ID and credits the contributor in the same transaction. The verified profile offers a shareable link and a downloadable QR image. Private account details and restricted evidence are excluded from the public profile.
- **Field monitoring.** Caretakers can report `Healthy`, `Good`, `Needs Attention`, or `Dead`. Observations have server timestamps. Health intelligence can highlight trends and stale observations. A tree without an observation has an unknown health status.
- **Project tracking.** Contributors see their own planting records and points. Coordinators see aggregate counts for submissions, verification, monitored trees, and rewards.
- **Field evaluation.** The proposal sets a target of 80% approval within 48 hours for an eligible pilot cohort. Turnaround, survival, and field suitability still need measurements from a documented pilot. Site assessment helps compare planting options. Land permission and field validation remain separate decisions.

Offline field submissions, automated evidence verification, and survival prediction remain future work.

## Run locally

You need Node.js and npm, plus a local PostgreSQL database with PostGIS available. The migration account must have permission to enable PostGIS.

### Install and configure

```bash
git clone https://github.com/Shane-06/EcoRevive.git
cd EcoRevive
npm --prefix backend ci
npm --prefix frontend ci
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

In PowerShell, use `Copy-Item backend/.env.example backend/.env` and `Copy-Item frontend/.env.example frontend/.env` for the two copy commands.

1. Create a local database named `ecorevive`. In `backend/.env`, point `DATABASE_URL` at that database. See the [backend template](backend/.env.example) for the configuration options.
2. Set `JWT_SECRET` to a locally generated secret. Leave `AI_PROVIDER=mock` to run EcoGuide without an external AI key.
3. Use `APP_URL=http://localhost:5173` for QR links and `CORS_ORIGIN=http://localhost:5173` for local browser requests.
4. Set `VITE_API_BASE_URL=http://localhost:5000/api/v1` in `frontend/.env`. See the [frontend template](frontend/.env.example).

### Prepare the database and start the app

```bash
npm --prefix backend run db:migrate
npm --prefix backend run db:seed
npm --prefix backend run db:ingest
```

Run each server command in its own terminal.

```bash
npm --prefix backend run dev
npm --prefix frontend run dev
```

Open the [local app](http://localhost:5173) and check the [local API health endpoint](http://localhost:5000/api/v1/health). A signed-out visitor can open the map. Register a contributor account to try the planting workflow.

## Testing

Use a separate PostGIS-enabled database for Jest. Set `TEST_DATABASE_URL` to its connection URI and use the same URI for `DATABASE_URL` during test database preparation.

```bash
export TEST_DATABASE_URL='postgresql://postgres:YOUR_PASSWORD@localhost:5432/ecorevive_test'
DATABASE_URL="$TEST_DATABASE_URL" npm --prefix backend run db:migrate
DATABASE_URL="$TEST_DATABASE_URL" npm --prefix backend run db:seed
DATABASE_URL="$TEST_DATABASE_URL" npm --prefix backend run db:ingest
npm --prefix backend test -- --runInBand
npm --prefix frontend test
npm --prefix backend run lint
npm --prefix frontend run lint
npm --prefix frontend run build
```

The 28 November 2026 verification recorded **558 backend tests** and **233 frontend tests** passing at commit [`e2c182d`](https://github.com/Shane-06/EcoRevive/commit/e2c182d11783d3c5b71cc9dca7950d2d90c3abe5). The backend run used a disposable PostgreSQL/PostGIS database. These results measure software behaviour in the test environment.

## API at a glance

The REST API is rooted at `/api/v1`. Protected routes use an `Authorization: Bearer <token>` header.

| Workflow | Representative endpoints |
| --- | --- |
| Service status | `GET /health` |
| Account access | `POST /auth/register` · `POST /auth/login` |
| Map and site assessment | `GET /trees/map` · `GET /environment` · `GET /species` · `GET /suitability` |
| Contributor records | `POST /trees` · `GET /trees/mine` |
| Coordinator review | `GET /admin/verifications` · `PATCH /admin/verifications/:treeId/start` · `PATCH /admin/verifications/:treeId/approve` · `PATCH /admin/verifications/:treeId/reject` |
| Public identity | `GET /public/trees/:treeId` · `GET /public/trees/:treeId/qr` |
| Field observations | `GET /trees/:treeId/health-logs` · `POST /trees/:treeId/health-logs` |
| Rewards and dashboards | `GET /rewards/me` · `GET /dashboard/me` · `GET /admin/dashboard` |
| EcoGuide and health insights | `POST /ai/chat` · `GET /health-intelligence` |

See the [API specification](docs/API_Specification_V1.0.md) and [route definitions](backend/src/routes/) for additional endpoints, access rules, and request formats.

## Project documents

| What you need | Where to look |
| --- | --- |
| Project objectives, intended settings, and pilot measures | [Project proposal](docs/Project_Proposal.md) |
| Requirements and intended product scope | [V1 requirements](docs/SRS_V1.0.md) · [V2 product requirements](docs/EcoRevive_PRD_V2.0.md) |
| System and data design | [Architecture](docs/System_Architecture_V1.0.md) · [Database design](docs/Database_Design_V1.0.md) |
| EcoGuide permissions and integration | [Authorized tools](docs/V2_M3_Authorized_Live_Data_Tools_Design.md) · [Integration validation](docs/V2_M5_EcoGuide_Integration_Validation.md) |
| Historical release test results | [V2 release readiness report](docs/EcoRevive_V2_Release_Readiness_Report.md) |
| Environmental provider behaviour and deployment troubleshooting | [Environmental reliability](docs/Environmental_Data_Reliability_Report.md) · [Provider alternatives](docs/Environmental_Alternate_Access.md) · [Render deployment](docs/Render_Deployment.md) |

Source code is organised into [frontend](frontend/), [backend](backend/), [database](database/), and [docs](docs/).
