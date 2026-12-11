# Graph Report - shortlink  (2026-12-11)

## Corpus Check
- Corpus is ~14,612 words - fits in a single context window. You may not need a graph.

## Summary
- 465 nodes · 650 edges · 44 communities (16 shown, 28 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 8 edges (avg confidence: 0.94)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Frontend Dependencies & Vite
- GitHub Actions CI Pipeline
- App Bootstrap & Auth Handlers
- Database Models & Policies
- Link Analytics & Handlers
- Routing, Redirects & API Tests
- Docker Compose Runtime
- Click Queue Jobs & Seeders
- Links Dashboard React Page
- Agent Skills & Framework Docs
- Welcome & Link Detail Views
- Auth & Error React Pages
- TypeScript Compiler Config
- NPM Build & Dev Scripts
- Database & CORS Config
- Cosmic Sky Hero Visuals
- Inspire Console Command
- Example Event & Listener
- Binary Entrypoint & Allocator
- Laravel Brand SVG Logo
- Test Harness Bootstrap
- Broadcast Channels Routes
- Users Table Migration
- Links Table Migration
- Link Clicks Migration
- External Services Config
- Docs Path Helper Script
- Project MIT License
- Cargo Package Manifest

## God Nodes (most connected - your core abstractions)
1. `User` - 27 edges
2. `Link` - 24 edges
3. `Index()` - 15 edges
4. `compilerOptions` - 13 edges
5. `scripts` - 11 edges
6. `AGENTS.md (Project Layout & Conventions)` - 11 edges
7. `queue` - 10 edges
8. `@inertiajs/react` - 10 edges
9. `LinkClick` - 10 edges
10. `app` - 9 edges

## Surprising Connections (you probably didn't know these)
- `AGENTS.md (Project Layout & Conventions)` --references--> `Auth & Authorization Skill`  [EXTRACTED]
  AGENTS.md → .agents/skills/auth-and-authorization/SKILL.md
- `LinkPolicy Cross-Tenant Isolation` --implements--> `Compile-Time Policy Pattern (#[policy])`  [INFERRED]
  README.md → .agents/skills/auth-and-authorization/SKILL.md
- `AGENTS.md (Project Layout & Conventions)` --references--> `Database & Models Skill`  [EXTRACTED]
  AGENTS.md → .agents/skills/database-and-models/SKILL.md
- `AGENTS.md (Project Layout & Conventions)` --references--> `Queues & Workflows Skill`  [EXTRACTED]
  AGENTS.md → .agents/skills/queues-and-workflows/SKILL.md
- `RecordLinkClick Queued Job` --implements--> `Background Work Primitive Selection`  [INFERRED]
  README.md → .agents/skills/queues-and-workflows/SKILL.md

## Import Cycles
- 2-file cycle: `src/models/link.rs -> src/models/link_click.rs -> src/models/link.rs`
- 2-file cycle: `src/models/link.rs -> src/models/user.rs -> src/models/link.rs`

## Hyperedges (group relationships)
- **Shortlink Core Architecture & Feature Set** — readme_shortlink, readme_recordlinkclick, readme_linkpolicy, readme_access_control_features, readme_analytics_features, readme_tech_stack [EXTRACTED 1.00]
- **Laravel for Rust Compile-Time & Boundary Security Guardrails** — _agents_skills_auth_and_authorization_skill_session_guard, _agents_skills_auth_and_authorization_skill_policy_pattern, _agents_skills_database_and_models_skill_typed_models, _agents_skills_validation_and_input_skill_typed_extractors, _agents_skills_inertia_frontend_skill_backend_bridge [INFERRED 0.85]

## Communities (44 total, 28 thin omitted)

### Community 0 - "Frontend Dependencies & Vite"
Cohesion: 0.07
Nodes (41): dependencies, @inertiajs/react@^3.8.0, @inertiajs/vite@^3.8.0, react-dom@^19.3.0, tailwindcss@^4.3.3, @tailwindcss/vite@^4.3.3, @types/react@^19.3.0, @types/react-dom@^19.3.0 (+33 more)

### Community 1 - "GitHub Actions CI Pipeline"
Cohesion: 0.05
Nodes (40): concurrency, cancel-in-progress, group, CARGO_BUILD_BUILD_DIR, CARGO_INCREMENTAL, CARGO_TERM_COLOR, DATABASE_URL, POSTGRES_DB (+32 more)

### Community 2 - "App Bootstrap & Auth Handlers"
Cohesion: 0.10
Nodes (12): configure(), create(), login(), LoginInput, logout(), register(), RegisterInput, show_login() (+4 more)

### Community 3 - "Database Models & Policies"
Cohesion: 0.13
Nodes (5): LinkClick, Link, LinkPolicy, User, UserFactory

### Community 4 - "Link Analytics & Handlers"
Cohesion: 0.12
Nodes (16): aggregate_daily(), aggregate_field(), BreakdownItem, DailyPoint, destroy(), generate_unique_slug(), index(), LinkItem (+8 more)

### Community 5 - "Routing, Redirects & API Tests"
Cohesion: 0.08
Nodes (7): show(), unlock(), UnlockLinkInput, routes(), routes(), the_api_reports_laravels_version(), guests_are_redirected_to_login()

### Community 6 - "Docker Compose Runtime"
Cohesion: 0.09
Nodes (26): build, container_name, env_file, environment, image, ports, restart, volumes (+18 more)

### Community 7 - "Click Queue Jobs & Seeders"
Cohesion: 0.10
Nodes (9): detect_browser(), detect_device(), detect_os(), RecordLinkClick, expired_links_render_unavailable_page(), record_link_click_job_logs_click_and_increments_counter(), users_can_create_update_and_delete_links(), users_cannot_access_another_users_link() (+1 more)

### Community 8 - "Links Dashboard React Page"
Cohesion: 0.11
Nodes (21): AuthUser, ChartIcon(), CloseIcon(), CopyIcon(), EMPTY_FORM, formatDate(), Index(), closeForm() (+13 more)

### Community 9 - "Agent Skills & Framework Docs"
Cohesion: 0.10
Nodes (14): Auth & Authorization Skill, Database & Models Skill, Inertia Frontend Skill, Queues & Workflows Skill, Testing Laravel for Rust Apps Skill, Upgrading Laravel for Rust Skill, Validation & Input Skill, Writing Laravel for Rust Applications Skill (+6 more)

### Community 10 - "Welcome & Link Detail Views"
Cohesion: 0.12
Nodes (14): react@^19.3.0, react, BackIcon(), BreakdownCard(), BreakdownItem, CopyIcon(), DailyPoint, formatDay() (+6 more)

### Community 11 - "Auth & Error React Pages"
Cohesion: 0.12
Nodes (6): @inertiajs/react, Props, LockIcon(), Password(), Props, Props

### Community 12 - "TypeScript Compiler Config"
Cohesion: 0.13
Nodes (14): compilerOptions, esModuleInterop, forceConsistentCasingInFileNames, isolatedModules, jsx, module, moduleResolution, noEmit (+6 more)

### Community 13 - "NPM Build & Dev Scripts"
Cohesion: 0.18
Nodes (11): scripts, build, build:ssr, check, check:fix, dev, dev:queue, dev:server (+3 more)

### Community 15 - "Cosmic Sky Hero Visuals"
Cohesion: 0.33
Nodes (7): Anime Digital Illustration Style, Crescent Moon, Shooting Star, and Planet Rim, Crimson Cosmic Sky and Nebula, Warm Coral-Lit Cumulus Cloud Horizon, sky.webp Cosmic Sky Hero Background, Light-Mode UI Top Hero Backdrop, Solid White Bottom Gradient Fade

### Community 19 - "Laravel Brand SVG Logo"
Cohesion: 0.60
Nodes (5): Laravel Framework Brand Identity, Adobe Illustrator 23.0.1 SVG Export, Laravel Isometric Cube Logomark, Laravel Brand Logo SVG, Laravel Vector Wordmark

## Knowledge Gaps
- **12 isolated node(s):** `shortlink`, `Writing Laravel for Rust Applications Skill`, `MIT License (Laravel Holdings Inc.)`, `Link Access Controls & Throttling`, `Click Analytics & QR Code Dashboard` (+7 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 179 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **28 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `User` connect `Database Models & Policies` to `App Bootstrap & Auth Handlers`, `Link Analytics & Handlers`, `Click Queue Jobs & Seeders`?**
  _High betweenness centrality (0.040) - this node is a cross-community bridge._
- **What connects `shortlink`, `Writing Laravel for Rust Applications Skill`, `MIT License (Laravel Holdings Inc.)` to the rest of the system?**
  _12 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Frontend Dependencies & Vite` be split into smaller, more focused modules?**
  _Cohesion score 0.06976744186046512 - nodes in this community are weakly interconnected._
- **Why does `@inertiajs/react` connect `Auth & Error React Pages` to `Frontend Dependencies & Vite`, `Links Dashboard React Page`, `Welcome & Link Detail Views`?**
  _High betweenness centrality (0.027) - this node is a cross-community bridge._
- **Should `GitHub Actions CI Pipeline` be split into smaller, more focused modules?**
  _Cohesion score 0.05365853658536585 - nodes in this community are weakly interconnected._
- **Why does `Link` connect `Database Models & Policies` to `Link Analytics & Handlers`, `Routing, Redirects & API Tests`, `Click Queue Jobs & Seeders`?**
  _High betweenness centrality (0.024) - this node is a cross-community bridge._
- **Should `App Bootstrap & Auth Handlers` be split into smaller, more focused modules?**
  _Cohesion score 0.09747899159663866 - nodes in this community are weakly interconnected._