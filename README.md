# Mentor–Mentee Follow-up Management System (A–Z Student Dossier)

A campus-based **Mentor–Mentee Follow-up Management System** built with **Go (Gin)**, **React.js + Bootstrap 5**, and **MySQL 8.0**. It provides faculty mentors and Admins with a complete **21-module A–Z Student Dossier** to monitor academics, attendance, counselling, parent communication, arrears, discipline, internships, scholarships, career goals, and development plans, alongside a dedicated **read-only Student Portal**.

---

## Tech Stack

- **Frontend:** React.js (`^18.3.1`, JavaScript), React Router DOM (`^6.28.0`), Axios (`^1.7.9`), Bootstrap (`^5.3.3`), HTML5, CSS3, Google Identity Services *(UI placeholder; inactive in current demo)*
- **Backend:** Go (`1.27.4`), Gin Web Framework (`v1.12.0`), JWT (`github.com/golang-jwt/jwt/v5 v5.4.0`), `bcrypt` (`golang.org/x/crypto`), `godotenv`
- **Database:** MySQL 8.0 (`database/sql` + `github.com/go-sql-driver/mysql v1.11.0`)

---

## Installation Prerequisites

Verified tool and framework versions in the development environment:

| Component | Verified Version / Requirement | Notes |
| :--- | :--- | :--- |
| **Go** | `go1.27.4` (`windows/amd64`) | Required to build/run `backend/` |
| **Node.js** | `v22.20.0` | Required to run/build `frontend/` |
| **npm** | `10.9.3` | Bundled package manager for `frontend/` |
| **MySQL Server** | `8.0.44` (`Win64`) | Hosts the `mentor_mentee` database |
| **MySQL Workbench** | Optional GUI (or `mysql.exe` CLI) | Used on Windows to execute `schema.sql` and `seed.sql` |
| **React** | `^18.3.1` | Defined in `frontend/package.json` |
| **Gin** | `v1.12.0` | Defined in `backend/go.mod` |

Check installed versions on Windows (PowerShell or Command Prompt):

```powershell
go version
node --version
npm --version
mysql --version
```

> **Platform Note:** Setup commands in this README target **Windows PowerShell**.

---

## Key Features & UI Highlights

### Role-Based Access Control
1. **Mentor (`role = 'mentor'`):**
   - Login via email/password (`bcrypt` + JWT); optional **Google Sign-In** (`POST /auth/google`) is included as a scaffolded integration part but **does not work in this demo** (use email/password login)
   - ERP Dashboard with KPIs (Assigned Mentees, Low Attendance `< 75%`, Open Arrears, Recent Activities, and Follow-up Alerts)
   - View and edit own mentor profile (`GET/PUT /mentors/me`)
   - Search & filter **only assigned mentees** (`GET /mentor/mentees`)
   - Access the complete **A–Z Dossier (Modules 03–21)** and upload/remove student profile photos (`POST/DELETE /mentor/mentees/:studentId/photo`) for assigned mentees
2. **Admin (`role = 'admin'`):**
   - **Admin Oversight Dashboard (`/admin/dashboard`):** Live KPIs for active mentors, mentee coverage, **mentees per mentor**, **open arrears count**, **low-attendance flags (`< 75%`)**, and a filterable Risk Watchlist
   - **Scalable Mapping Console (`/admin/mappings`):** Built for large cohorts (`5,000+` students) with debounced server-side student search (`?search=&dept=&unassigned=true&limit=30`), searchable mentor selector, multi-select bulk assignment (`POST /admin/mentor-mentee/bulk`), and paginated mapping/mentor tables
   - Assign, bulk-assign, update, and soft-delete mentor–student mappings (`mentor_mentee_map`)
   - Access any student's dossier (`All Student Dossiers`)
3. **Student (`role = 'student'`, Read-Only Portal):**
   - Login via institutional email & password (Google Sign-In UI is an inactive demo placeholder)
   - Dedicated Navy-Blue Student Portal interface (`MY MENTORING RECORD`) with 8-item sidebar (`Dashboard`, `My Profile`, `Academic Progress`, `Achievements`, `Career Goals`, `Development Plan`, `My Mentor`, `Logout`)
   - View own academic summary, attendance, CIA marks, CGPA, arrears, PS/RP progress, achievements, career goals, development plan, student profile photo, and official mentor details (with empty-state handling when unassigned)
   - Automatic `Programme` label derivation (`B.E.` for `1`, `B.Tech.` for `2`) from institutional register numbers (`7376<YY><1|2><DEPT><ROLL>`, e.g., `7376222CS101`, `7376221EC201`)

### UI Architecture
- **Responsive Across Devices:** Adapts cleanly across mobile phones (bottom navigation / slide-out drawer), tablets, laptops, and desktop monitors.
- **Fixed Navigation:** Full-height left icon rail with expanding hover pills (including **Logout**) for Mentor/Admin, dedicated Navy-Blue sidebar for Student Portal, and a fixed top header bar with clickable **User Profile Modal**.
- **Paginated Data Tables:** Searchable and paginated tables across dossier sections, Mentee List, and Admin consoles, with status pill badges, add/edit modals, and soft-delete confirmation dialogs.
- **Sticky Dossier Layout:** Persistent student & parent contact header (`Module 03`) paired with a sticky left module sidebar (**Student Comprehensive Record**, `Modules 03–21`).

---

## Student Portal Permissions (Read-Only Restrictions)

Students have strictly read-only access enforced on both the React frontend and Go backend:

- Students **can** log in using their own institutional email and password (`POST /auth/login`). *(Note: Google Sign-In is an inactive demo placeholder in this setup.)*
- Students **can** view only their own profile and permitted academic/development information (`GET /student/*`).
- Students **cannot** edit their own profile.
- Students **cannot** create, update, or delete dossier records (non-`GET` requests on `/student/*` are rejected by middleware with `403 Forbidden`, and `/mentor/*` routes return `403 Forbidden` via `RequireRoles("mentor", "admin")`).
- Students **cannot** access another student's information (`getAuthenticatedStudentID` derives `studentID` strictly from JWT claims and blocks query-parameter tampering such as `?student_id=5` with `403 Forbidden`).
- Students **cannot** access mentor or admin management functions (`403 Forbidden`).
- **Mentors** record and update student dossier information for their actively mapped mentees.
- **Admins** manage mentor–mentee mappings and view cross-department oversight dashboards.

### Implemented Student Portal Pages
1. **Dashboard** (`GET /student/dashboard`): Name, register number, department, derived year/semester, assigned mentor name, latest attendance percentage, latest CGPA, achievement count, active career goals count, open arrears count, and average development plan progress.
2. **My Profile** (`GET /student/me`): Read-only personal, parent/guardian, batch/section, derived programme, profile photo, and assigned mentor details. *(Note: Date of Birth is not a column in `student_profiles`.)*
3. **Academic Progress** (`GET /student/academic-progress`): Attendance records, periodical test marks, semester results/CGPA, arrear summary, PS progress, and RP progress.
4. **Achievements** (`GET /student/achievements`): Title, category/level, description, achievement date, and derived verification badge. *(Note: Certificate/document file links are not stored in `achievements`.)*
5. **Career Goals** (`GET /student/career-goals`): Goal type, description, milestone, target date, and goal status.
6. **Development Plan** (`GET /student/development-plan`): Title, description, target date, progress percentage, and plan status.
7. **My Mentor** (`GET /student/mentor`): Assigned mentor's name, department, official email, designation, cabin, and academic year (`data: null` empty state if unassigned).

> **Route Behavior Note:** Registered `/student/*` endpoints only define `GET` handlers. Sending an unregistered HTTP method such as `PUT /student/me` returns Gin's `404 page not found` (because Gin routes match method + path before group middleware), whereas attempting any write route under `/mentor/mentees/:studentId/...` or `/mentors/me` returns `403 Forbidden`.

---

## Complete 21-Module A–Z Dossier Coverage

- **Mentor-Level:** `01` Mentor Details, `02` Mentee List
- **Student Profile Header:** `03` Student & Parent Profile
- **Seeded Read + Mentor Remark:** `04` Attendance Monitoring (`<75%` flagged), `05` PS Skill Progress, `06` RP Reward Points, `07` Periodical Test Marks, `12` Semester Result Analysis
- **Mandatory Full CRUD:** `09` Counselling Record, `10` Parent Communication, `13` Arrear Follow-up, `16` Mentor Meeting Minutes, `20` Career Goal Tracking, `21` Student Development Plan
- **Workflow & Follow-up CRUD:** `08` Slow Learner Support, `11` Parental Visits, `14` Achievements, `15` Internship / Placement, `17` Dress Code Follow-up, `18` Discipline Monitoring, `19` Scholarship Monitoring

---

## Database Design & ER Diagram

The MySQL 8.0 schema ([`database/schema.sql`](database/schema.sql)) contains **22 tables**: **4 core identity/mapping tables** (`users`, `mentor_profiles`, `student_profiles`, `mentor_mentee_map`) and **18 student dossier tables** (Modules `04`–`21`).

### Entity Relationships Confirmed by `database/schema.sql`
- **Core Identity (`users`):** Stores all `admin`, `mentor`, and `student` accounts (`id` PK, unique `email`, unique nullable `register_no`).
- **One-to-One Profiles:** `mentor_profiles.user_id` and `student_profiles.user_id` each have a `UNIQUE` constraint and `FOREIGN KEY` referencing `users(id)` (`ON DELETE CASCADE`).
- **Mentor–Mentee Mapping (`mentor_mentee_map`):** Models a many-to-many relationship between mentors and students in `users` via `mentor_user_id -> users(id)` and `student_user_id -> users(id)`. A generated column `active_flag = IF(status = 1, 1, NULL)` combined with `UNIQUE (mentor_user_id, student_user_id, active_flag)` prevents duplicate active mappings for the same mentor–student pair while allowing historical soft-deleted rows (`status = 0`).
- **Dossier Records (`18 tables`):** Every dossier table links directly to the student via `student_user_id -> users(id)` (`ON DELETE CASCADE`) and records the faculty/admin author via `created_by -> users(id)`.

```mermaid
erDiagram
    users {
        BIGINT id PK
        VARCHAR name
        VARCHAR email UK
        VARCHAR password_hash
        ENUM role "mentor|student|admin"
        VARCHAR dept
        VARCHAR register_no UK
        TINYINT status "1=Active,0=Deleted"
    }

    mentor_profiles {
        BIGINT id PK
        BIGINT user_id FK,UK
        VARCHAR cabin
        VARCHAR phone
        VARCHAR designation
        TINYINT status
    }

    student_profiles {
        BIGINT id PK
        BIGINT user_id FK,UK
        VARCHAR batch
        VARCHAR section
        VARCHAR parent_name
        VARCHAR parent_phone
        VARCHAR photo_url
        TINYINT status
    }

    mentor_mentee_map {
        BIGINT id PK
        BIGINT mentor_user_id FK
        BIGINT student_user_id FK
        VARCHAR academic_year
        TINYINT status
        TINYINT active_flag
    }

    attendance_monitoring {
        BIGINT id PK
        BIGINT student_user_id FK
        BIGINT created_by FK
        VARCHAR month
        SMALLINT year
        DECIMAL percentage
        TINYINT status
    }

    ps_support_progress {
        BIGINT id PK
        BIGINT student_user_id FK
        BIGINT created_by FK
        VARCHAR skill_area
        TINYINT progress_percent
        TINYINT status
    }

    rp_support_progress {
        BIGINT id PK
        BIGINT student_user_id FK
        BIGINT created_by FK
        INT points_earned
        INT points_redeemed
        TINYINT status
    }

    periodical_test_marks {
        BIGINT id PK
        BIGINT student_user_id FK
        BIGINT created_by FK
        VARCHAR test_name
        VARCHAR subject
        DECIMAL marks_obtained
        TINYINT status
    }

    slow_learner_records {
        BIGINT id PK
        BIGINT student_user_id FK
        BIGINT created_by FK
        DATE identification_date
        ENUM record_status
        TINYINT status
    }

    counselling_records {
        BIGINT id PK
        BIGINT student_user_id FK
        BIGINT created_by FK
        DATE counsel_date
        VARCHAR category
        TINYINT status
    }

    parent_communications {
        BIGINT id PK
        BIGINT student_user_id FK
        BIGINT created_by FK
        DATE contact_date
        ENUM mode
        TINYINT status
    }

    parental_visits {
        BIGINT id PK
        BIGINT student_user_id FK
        BIGINT created_by FK
        DATE visit_date
        VARCHAR visitor_name
        TINYINT status
    }

    semester_result_analysis {
        BIGINT id PK
        BIGINT student_user_id FK
        BIGINT created_by FK
        TINYINT semester
        DECIMAL gpa
        DECIMAL cgpa
        TINYINT status
    }

    arrear_followups {
        BIGINT id PK
        BIGINT student_user_id FK
        BIGINT created_by FK
        VARCHAR subject_code
        ENUM followup_status
        TINYINT status
    }

    achievements {
        BIGINT id PK
        BIGINT student_user_id FK
        BIGINT created_by FK
        VARCHAR title
        ENUM level
        TINYINT status
    }

    internship_placement {
        BIGINT id PK
        BIGINT student_user_id FK
        BIGINT created_by FK
        VARCHAR company
        ENUM placement_status
        TINYINT status
    }

    mentor_meeting_minutes {
        BIGINT id PK
        BIGINT student_user_id FK
        BIGINT created_by FK
        DATE meeting_date
        VARCHAR agenda
        TINYINT status
    }

    dress_code_followups {
        BIGINT id PK
        BIGINT student_user_id FK
        BIGINT created_by FK
        DATE incident_date
        ENUM followup_status
        TINYINT status
    }

    discipline_records {
        BIGINT id PK
        BIGINT student_user_id FK
        BIGINT created_by FK
        DATE incident_date
        ENUM severity
        TINYINT status
    }

    scholarship_monitoring {
        BIGINT id PK
        BIGINT student_user_id FK
        BIGINT created_by FK
        VARCHAR scheme_name
        ENUM docs_status
        TINYINT status
    }

    career_goals {
        BIGINT id PK
        BIGINT student_user_id FK
        BIGINT created_by FK
        ENUM goal_type
        ENUM goal_status
        TINYINT status
    }

    development_plan_items {
        BIGINT id PK
        BIGINT student_user_id FK
        BIGINT created_by FK
        VARCHAR title
        TINYINT progress_percent
        ENUM plan_status
        TINYINT status
    }

    users ||--o| mentor_profiles : "has profile"
    users ||--o| student_profiles : "has profile"
    users ||--o{ mentor_mentee_map : "mentor_user_id"
    users ||--o{ mentor_mentee_map : "student_user_id"

    users ||--o{ attendance_monitoring : "student & creator"
    users ||--o{ ps_support_progress : "student & creator"
    users ||--o{ rp_support_progress : "student & creator"
    users ||--o{ periodical_test_marks : "student & creator"
    users ||--o{ slow_learner_records : "student & creator"
    users ||--o{ counselling_records : "student & creator"
    users ||--o{ parent_communications : "student & creator"
    users ||--o{ parental_visits : "student & creator"
    users ||--o{ semester_result_analysis : "student & creator"
    users ||--o{ arrear_followups : "student & creator"
    users ||--o{ achievements : "student & creator"
    users ||--o{ internship_placement : "student & creator"
    users ||--o{ mentor_meeting_minutes : "student & creator"
    users ||--o{ dress_code_followups : "student & creator"
    users ||--o{ discipline_records : "student & creator"
    users ||--o{ scholarship_monitoring : "student & creator"
    users ||--o{ career_goals : "student & creator"
    users ||--o{ development_plan_items : "student & creator"
```

---

## Security Implementation

### Password Security
- User passwords in `users.password_hash` are stored exclusively as **bcrypt** hashes (`$2a$10$...`).
- Login (`POST /auth/login` in [`auth_controller.go`](backend/controllers/auth_controller.go)) verifies credentials using `bcrypt.CompareHashAndPassword`.
- Plain-text passwords are never stored in MySQL, and `User.PasswordHash` carries the struct tag `` `json:"-"` `` in [`user.go`](backend/models/user.go) so password hashes are never serialized in JSON responses.

### JWT Authentication
- Authenticated logins issue a signed **HS256** JWT token via `utils.GenerateToken` ([`jwt.go`](backend/utils/jwt.go)), signed with `JWT_SECRET` from `backend/.env`.
- Token lifetime is controlled by `JWT_EXPIRY_HOURS` (defaults to `24` hours if omitted or invalid).
- Protected endpoints require the HTTP header `Authorization: Bearer <token>`.
- [`AuthMiddleware`](backend/middleware/auth.go) calls `utils.ValidateToken`, strictly enforcing HMAC signing (`*jwt.SigningMethodHMAC`) to prevent algorithm-confusion attacks, validating signature and expiration, and storing verified `user_id`, `email`, `role`, and `name` in Gin request context. Controllers read user identity from context rather than trusting client-supplied IDs.

### Role-Based Access Control (RBAC)
Enforced via [`RequireRoles(...)`](backend/middleware/role.go):
- **Admin (`admin`):** Accesses `/admin/*` endpoints (Admin dashboard, mapping CRUD, bulk assignments, mentor/student directories) and `/mentor/mentees` + `/mentor/mentees/:studentId/...` for any active student.
- **Mentor (`mentor`):** Accesses `/mentors/me`, `/mentor/dashboard`, `/mentor/mentees`, and dossier endpoints `/mentor/mentees/:studentId/...` strictly for assigned mentees. Blocked (`403`) from `/admin/*` and `/student/*`.
- **Student (`student`):** Accesses only read-only `/student/*` endpoints (`GET`). Blocked (`403`) from `/mentor/*`, `/mentors/me`, and `/admin/*`.

### Student Ownership Validation (IDOR Prevention)
Every route under `/mentor/mentees/:studentId/...` passes through [`RequireStudentAccess(db)`](backend/middleware/ownership.go):
1. Validates `:studentId` as a positive integer (`400 Bad Request` on `0`, negative, or non-numeric IDs).
2. For `mentor` callers, executes `AssertMentorOwnsStudent(db, callerID, studentID)` against `mentor_mentee_map` (`status = 1`) joined with active students (`users.status = 1`).
3. Rejects unauthorized cross-mentor or unmapped student access with **`403 Forbidden`**.
4. **HTTP `401` vs `403`:**
   - **`401 Unauthorized`:** Missing, malformed, invalid, or expired `Authorization: Bearer` JWT token.
   - **`403 Forbidden`:** Valid JWT token, but wrong role (`RequireRoles`) or valid mentor attempting to access a student not mapped to them (`RequireStudentAccess`), or student tampering with query parameters.

### SQL Injection Prevention
All MySQL queries use `database/sql` **parameterized `?` placeholders** so user inputs are bound as values rather than concatenated into SQL syntax. Example from [`AssertMentorOwnsStudent`](backend/middleware/ownership.go):

```go
query := `
    SELECT 1
    FROM mentor_mentee_map m
    INNER JOIN users s ON s.id = m.student_user_id AND s.role = 'student' AND s.status = 1
    WHERE m.mentor_user_id = ?
      AND m.student_user_id = ?
      AND m.status = 1
    LIMIT 1
`
err := db.QueryRow(query, mentorID, studentID).Scan(&exists)
```

### Soft Delete (`status = 1` / `status = 0`)
- Active records carry `status = 1`.
- Deletions execute `UPDATE ... SET status = 0` instead of `DELETE FROM ...`.
- All list, detail, ownership, and dashboard queries filter `status = 1`, preserving audit history in MySQL while hiding deleted records from lists (`GET`) and returning `404 Not Found` on detail lookups (`GET .../:id`).

---

## Student Photo Upload Validation

Implemented in [`StudentController.UploadStudentPhoto` and `DeleteStudentPhoto`](backend/controllers/student_controller.go) for mentors (owned students) and admins:

- **Endpoints:** `POST /mentor/mentees/:studentId/photo` (multipart field `photo`) and `DELETE /mentor/mentees/:studentId/photo`.
- **Accepted Image Formats:** `image/jpeg` (`.jpg`), `image/png` (`.png`), and `image/webp` (`.webp`).
- **Maximum Allowed File Size:** `2 MB` (`2 * 1024 * 1024` bytes; minimum `1` byte).
- **Content-Type Validation:** Inspects the first `512` magic bytes using `http.DetectContentType` rather than trusting client extensions or MIME headers.
- **Filename Generation:** Generates a server-side safe name `student_<studentID>_<unixNano><ext>` using the validated numeric `studentID`, nanosecond timestamp, and server-mapped extension—ignoring user-supplied filenames.
- **Storage & Database Persistence:** Writes files to `uploads/students/` on local disk and stores `/uploads/students/<filename>` in `student_profiles.photo_url` (cleaning up any previous local file on replacement).
- **Access & Removal:** Served statically via Gin at `GET /uploads/*filepath` (`router.Static("/uploads", "./uploads")`). `DELETE /mentor/mentees/:studentId/photo` sets `photo_url = NULL` and deletes the file from `uploads/students/`.
- **Pending / Known Limitations:** Direct static requests to `/uploads/*filepath` are unauthenticated (no JWT check on image fetch), and uploaded images are stored as-is without server-side resizing/re-encoding.

---

## Project Structure

```text
mentor-mentee/
├── .gitignore
├── README.md
├── backend/
│   ├── config/database.go
│   ├── controllers/
│   │   ├── admin_controller.go
│   │   ├── auth_controller.go
│   │   ├── dossier_controller.go
│   │   ├── dossier_extra_controller.go
│   │   ├── mentor_controller.go
│   │   ├── student_controller.go
│   │   └── student_portal_controller.go
│   ├── middleware/
│   │   ├── auth.go
│   │   ├── auth_role_test.go
│   │   ├── cors.go
│   │   ├── ownership.go
│   │   ├── role.go
│   │   └── student_rbac_test.go
│   ├── models/
│   │   ├── dossier.go
│   │   ├── mentor.go
│   │   ├── student.go
│   │   └── user.go
│   ├── routes/routes.go
│   ├── utils/
│   │   ├── jwt.go
│   │   ├── jwt_test.go
│   │   ├── response.go
│   │   ├── soft_delete.go
│   │   ├── validation.go
│   │   └── validation_test.go
│   ├── .env.example
│   ├── go.mod
│   └── main.go
├── database/
│   ├── schema.sql
│   └── seed.sql
├── docs/
│   └── api-demos.md
└── frontend/
    ├── public/index.html
    ├── src/
    │   ├── assets/bit-logo.png
    │   ├── components/
    │   │   ├── AppSidebar.js
    │   │   ├── BitLogo.js
    │   │   ├── ConfirmModal.js
    │   │   ├── DossierSectionShell.js
    │   │   ├── Loading.js
    │   │   ├── Navbar.js
    │   │   ├── ProtectedRoute.js
    │   │   ├── Sidebar.js
    │   │   ├── StudentHeader.js
    │   │   ├── StudentLayout.js
    │   │   ├── UserProfileModal.js
    │   │   └── statusBadge.js
    │   ├── context/AuthContext.js
    │   ├── pages/
    │   │   ├── AdminDashboard.js
    │   │   ├── AdminMappings.js
    │   │   ├── Login.js
    │   │   ├── MenteeList.js
    │   │   ├── MentorDashboard.js
    │   │   ├── MentorProfile.js
    │   │   ├── StudentDossier.js
    │   │   └── student/
    │   │       ├── StudentAcademicProgress.js
    │   │       ├── StudentAchievements.js
    │   │       ├── StudentCareerGoals.js
    │   │       ├── StudentDashboard.js
    │   │       ├── StudentDevelopmentPlan.js
    │   │       ├── StudentMentor.js
    │   │       └── StudentProfile.js
    │   ├── sections/ (18 dossier module views)
    │   ├── services/api.js
    │   ├── App.css
    │   ├── App.js
    │   └── index.js
    ├── .env.example
    └── package.json
```

---

## REST API Overview

| Group | Endpoints | Access |
| :--- | :--- | :--- |
| **Health & Static** | `GET /health`, `GET /uploads/*filepath` | Public |
| **Auth** | `POST /auth/login`, `POST /auth/google`, `GET /auth/me` | Public / JWT |
| **Mentor** | `GET /mentors/me`, `PUT /mentors/me`, `GET /mentor/dashboard` | Mentor |
| **Mentees & Photos** | `GET /mentor/mentees`, `GET /mentor/mentees/:studentId`, `POST/DELETE /mentor/mentees/:studentId/photo` | Mentor (owned) / Admin |
| **Dossier (18 sections)** | `GET`, `GET /:id`, `POST`, `PUT /:id`, `DELETE /:id` under `/mentor/mentees/:studentId/:section` | Mentor (owned) / Admin |
| **Student Portal (Read-Only)** | `GET /student/dashboard`, `/me`, `/academic-progress`, `/achievements`, `/career-goals`, `/development-plan`, `/mentor` | Student (self via JWT) |
| **Admin** | `GET /admin/dashboard`, `GET/POST /admin/mentor-mentee`, `POST /admin/mentor-mentee/bulk`, `PUT/DELETE /admin/mentor-mentee/:id`, `GET /admin/mentors`, `GET /admin/students` (supports `search`, `dept`, `batch`, `unassigned`, `limit`) | Admin |

---

## API Response Examples

All JSON responses follow the envelope defined in [`backend/utils/response.go`](backend/utils/response.go) (`success` + `message` + `data` on success; `success: false` + `error` on failure).

### A. Successful Login (`POST /auth/login` → `HTTP 200 OK`)
Authenticates active user credentials via bcrypt and returns a signed HS256 JWT along with sanitized user metadata (`password_hash` omitted).

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "<signed_jwt_token>",
    "user": {
      "id": 2,
      "name": "Dr. Ananya Sharma",
      "email": "ananya.mentor@iecc.edu",
      "role": "mentor",
      "dept": "CSE",
      "phone": "9944892796",
      "status": 1,
      "created_at": "2026-12-05T15:14:23+05:30",
      "updated_at": "2026-12-05T17:46:24+05:30"
    }
  }
}
```

### B. Invalid Email or Password (`POST /auth/login` → `HTTP 401 Unauthorized`)
Returned when the email does not exist (`status = 1`) or `bcrypt.CompareHashAndPassword` fails.

```json
{
  "success": false,
  "error": "Invalid email or password"
}
```

### C. Missing or Invalid JWT (`GET /mentors/me` → `HTTP 401 Unauthorized`)
Returned by `AuthMiddleware` when the `Authorization` header is missing, malformed, or fails signature/expiry validation.

```json
{
  "success": false,
  "error": "Authorization header is required"
}
```

```json
{
  "success": false,
  "error": "Invalid or expired token"
}
```

### D. Mentor Accessing an Unassigned Student's Record (`GET /mentor/mentees/7` → `HTTP 403 Forbidden`)
Returned by `RequireStudentAccess` when Mentor A (`user_id = 2`) requests a student mapped to Mentor B (`studentId = 7`).

```json
{
  "success": false,
  "error": "Access denied: this student is not assigned to you"
}
```

### E. Successful Authenticated Request (`GET /student/me` → `HTTP 200 OK`)
Returned to an authenticated student (`aarav.student@iecc.edu`) with identity extracted strictly from JWT claims.

```json
{
  "success": true,
  "message": "Student profile fetched",
  "data": {
    "student_id": 4,
    "name": "Aarav Patel",
    "register_no": "7376222CS101",
    "email": "aarav.student@iecc.edu",
    "dept": "CSE",
    "programme": "B.Tech. - CSE",
    "batch": "2022-2026",
    "section": "A",
    "year": 3,
    "semester": 5,
    "phone": "9840030101",
    "parent_name": "Suresh Patel",
    "parent_phone": "9840040101",
    "address": "14, Gandhi Nagar, Anna Salai, Chennai - 600028",
    "blood_group": "O+",
    "photo_url": "/uploads/students/student_4_1796540006489255300.jpg",
    "mentor_name": "Dr. Ananya Sharma",
    "academic_year": "2025-2026"
  }
}
```

---

## Setup & Running Instructions

### 1. Database Setup (MySQL 8.0 via MySQL Workbench)
Use **MySQL Workbench** on Windows (since Windows PowerShell does not support `<` input redirection) to execute the SQL scripts in order:

1. Open **MySQL Workbench** and connect to your local MySQL 8.0 server instance.
2. **Step 1 — Create schema:** Choose **File → Open SQL Script...**, select [`database/schema.sql`](database/schema.sql), and click **Execute** (lightning bolt icon) to create the `mentor_mentee` database and all 22 tables.
3. **Step 2 — Load sample data:** Choose **File → Open SQL Script...**, select [`database/seed.sql`](database/seed.sql), and click **Execute** to insert 1 Admin, 2 Mentors, 7 Students, active mappings, and sample records across all 18 student dossier sections (Student `4` Aarav Patel is populated across all 18 sections).
   > **Note:** Running [`database/seed.sql`](database/seed.sql) truncates and **resets all sample data** back to the initial seeded state.

*(Optional Windows PowerShell alternative without `<` redirection: run `mysql -u <YOUR_MYSQL_USER> -p -e "SOURCE database/schema.sql"` followed by `mysql -u <YOUR_MYSQL_USER> -p mentor_mentee -e "SOURCE database/seed.sql"` from the repository root.)*

### 2. Backend Setup (Go + Gin)
```powershell
cd backend
copy .env.example .env
# Edit backend/.env with your local MySQL credentials, JWT_SECRET, and optional GOOGLE_CLIENT_ID
go mod download
go test ./... -v
go run .
```
The API server runs on `http://localhost:8080` (`GET /health` verifies MySQL connectivity).

#### Backend Environment Variables (`backend/.env`)
| Variable | Example Placeholder | Description |
| :--- | :--- | :--- |
| `SERVER_PORT` | `8080` | Gin HTTP port |
| `DB_HOST` | `127.0.0.1` | MySQL host |
| `DB_PORT` | `3306` | MySQL port |
| `DB_USER` | `<your_mysql_user>` | MySQL username |
| `DB_PASSWORD` | `<your_mysql_password>` | MySQL password (never commit `.env`) |
| `DB_NAME` | `mentor_mentee` | Database name |
| `JWT_SECRET` | `<long_random_secret>` | Secret key for HS256 JWT signing |
| `JWT_EXPIRY_HOURS` | `24` | Token lifetime in hours |
| `CORS_ORIGIN` | `http://localhost:3000` | Allowed React origin(s) |
| `GOOGLE_CLIENT_ID` | `<optional_google_client_id>` | Optional Google OAuth Web Client ID for `POST /auth/google` *(inactive in current demo)* |

### 3. Frontend Setup (React + Bootstrap 5)
```powershell
cd frontend
copy .env.example .env
# Edit frontend/.env if using a custom API URL or Google OAuth Client ID
npm install
npm start
```
The React portal opens on `http://localhost:3000`. To build a production bundle: `npm run build`.

#### Frontend Environment Variables (`frontend/.env`)
| Variable | Example Placeholder | Description |
| :--- | :--- | :--- |
| `REACT_APP_API_URL` | `http://localhost:8080` | Base URL of the Go backend API |
| `REACT_APP_GOOGLE_CLIENT_ID` | `<optional_google_client_id>` | Optional Google OAuth Web Client ID *(inactive in current demo; requires matching `GOOGLE_CLIENT_ID` and real Google accounts matching DB emails)* |

---

## Sample Login Credentials

All seeded demo users in `database/seed.sql` use password: **`Password@123`**

> **Google Sign-In Demo Note:** The Google Sign-In button (`POST /auth/google`) is included only as a UI/backend integration placeholder and **currently does not work in this demo** (seeded accounts use `@iecc.edu` addresses without live Google OAuth app verification). Please sign in using the email and password credentials below or the **Quick Demo Login** buttons on `/login`.

| Role | Email | Notes |
| :--- | :--- | :--- |
| **Mentor A (CSE)** | `ananya.mentor@iecc.edu` | Mapped to Students `4, 5, 6` (`7376222CS101`–`103`) |
| **Mentor B (ECE)** | `rajesh.mentor@iecc.edu` | Mapped to Students `7, 8, 9` (`7376221EC201`–`203`) |
| **Admin** | `admin@iecc.edu` | Manages mentor–student mappings (`Student 10` starts unassigned in `seed.sql`) |
| **Student (Aarav)** | `aarav.student@iecc.edu` | `7376222CS101` — Full read-only Student Portal demo data |
| **Student (Priya)** | `priya.student@iecc.edu` | `7376222CS102` — Low attendance & arrear follow-up demo |
| **Student (Divya)** | `divya.student@iecc.edu` | `7376222CS104` — Unassigned mentor empty-state demo |

---

## Testing Documentation

### Automated Unit Tests (`go test ./... -v`)
Existing Go unit tests in `backend/middleware` and `backend/utils` pass:
- `TestAuthAndRoleMiddleware` (missing header, invalid format, admin role enforcement)
- `TestRequireStudentAccessRejectsInvalidIDs` (bad `:studentId` values → `400`)
- `TestStudentRoleIsolation` (student/mentor/admin route boundary checks)
- `TestGenerateAndValidateToken` (token creation, claims parsing, tampered token rejection)
- `TestParsePositiveID` & `TestIsValidEnum`

### IDOR Security Testing

**Test 1 – Authorized Access**
- **Logged-in user:** Mentor A (`User ID: 2`, `ananya.mentor@iecc.edu`)
- **Requested student:** Student ID `4` (`GET /mentor/mentees/4`)
- **Expected result:** `200 OK`
- **Actual result:** `200 OK`
- **Status:** `PASS`

**Test 2 – Unauthorized Access**
- **Logged-in user:** Mentor A (`User ID: 2`, `ananya.mentor@iecc.edu`)
- **Requested student:** Student ID `7` (assigned to Mentor B, `GET /mentor/mentees/7` & `/7/attendance`)
- **Expected result:** `403 Forbidden`
- **Actual result:** `403 Forbidden`
- **Status:** `PASS`

**Conclusion:** The application prevents Insecure Direct Object Reference (IDOR) attacks by validating mentor–mentee ownership (`mentor_mentee_map`) on the backend for every student profile and nested dossier request.

### Soft Delete – Deleted Record Hidden from List and Detail

**Objective:** Verify that deleting a mentor–mentee mapping changes its status to inactive instead of permanently removing the database record.

#### Test Procedure

**Step 1 – Delete the mapping**

- Login as Admin (`admin@iecc.edu`).
- Send a `DELETE` request with Authorization: Bearer Token (Admin JWT):

```http
DELETE http://localhost:8080/admin/mentor-mentee/1
```

**Step 2 – Verify database status**

Execute the following SQL query in MySQL Workbench:

```sql
SELECT *
FROM mentor_mentee_map
WHERE id = 1;
```

Expected: The record remains in the database with `status = 0`.

**Step 3 – Verify the mentee list**

Login as Mentor A (`ananya.mentor@iecc.edu`) and send:

```http
GET http://localhost:8080/mentor/mentees
```

Expected: The deleted student (`Aarav Patel`, Student ID `4`) should not appear in the response.

**Step 4 – Verify deleted student's detail access**

Using the same Mentor A JWT token, send:

```http
GET http://localhost:8080/mentor/mentees/4
```

Expected: `403 Forbidden`.

#### Test Results

| Test case | Expected | Actual | Result |
| :--- | :--- | :--- | :--- |
| Delete mentor–mentee mapping | `status = 0` | `status = 0` | **PASS** |
| Deleted student hidden from list | Not displayed | Hidden | **PASS** |
| Deleted student's detail access | `403 Forbidden` | `403 Forbidden` | **PASS** |
| Database record retained | Record remains | Record remains | **PASS** |

#### Conclusion

The soft-delete functionality works correctly. The application marks the mentor–mentee mapping as inactive (`status = 0`) without permanently deleting the database record. Inactive mappings are excluded from the mentor's mentee list, and access to the deleted student's details is blocked with a `403 Forbidden` response.

**Note:** After completing the test, restore the mapping if required:

```sql
UPDATE mentor_mentee_map
SET status = 1
WHERE id = 1;
```

### Security & Functional Verification Checklist

| # | Test Case | Status | Observed Evidence / Notes |
| :--- | :--- | :--- | :--- |
| 1 | Valid login | **Passed** | `POST /auth/login` with `ananya.mentor@iecc.edu` returned HTTP `200` + JWT |
| 2 | Invalid login | **Passed** | `POST /auth/login` with wrong password returned HTTP `401` |
| 3 | Missing JWT | **Passed** | `GET /mentors/me` without `Authorization` header returned HTTP `401` |
| 4 | Expired JWT | **Not tested** | Tampered/invalid JWT returned HTTP `401`, but expired-timestamp (`exp < now`) JWT has no dedicated automated test yet |
| 5 | Mentor accessing assigned student | **Passed** | Mentor A (`ananya.mentor@iecc.edu`) `GET /mentor/mentees/4` returned HTTP `200` |
| 6 | Mentor accessing another mentor's student | **Passed** | Mentor A `GET /mentor/mentees/7` & `/7/attendance` returned HTTP `403` |
| 7 | Admin accessing any student dossier | **Passed** | Admin (`admin@iecc.edu`) `GET /mentor/mentees/7` returned HTTP `200` |
| 8 | Student viewing own profile | **Passed** | Student `4` (`aarav.student@iecc.edu`) `GET /student/me` returned HTTP `200` |
| 9 | Student attempting to edit own profile | **Passed** | `PUT /student/me` returned HTTP `404` (no `PUT` route registered; write routes on `/mentor/...` return `403`) |
| 10 | Student attempting to access another student's profile | **Passed** | `GET /student/me?student_id=7` → HTTP `403`; `GET /mentor/mentees/7` → HTTP `403` |
| 11 | Student attempting `POST`, `PUT`, and `DELETE` | **Passed** | `POST`, `PUT`, and `DELETE` on `/mentor/mentees/4/counselling*` returned HTTP `403` |
| 12 | Soft-deleted mapping access | **Passed** | Mentor A accessing unmapped student `9` (`status = 0` mapping) returned HTTP `403` |
| 13 | Invalid student ID | **Passed** | `GET /mentor/mentees/abc` and `/0` returned HTTP `400` (`studentId must be a positive integer`) |
| 14 | Duplicate mentor–mentee mapping | **Passed** | `POST /admin/mentor-mentee` for already-mapped Student `4` returned HTTP `409 Conflict` |
| 15 | Google Sign-In (`POST /auth/google`) | **Not active in demo** | Included as an optional integration placeholder; not functional with seeded `@iecc.edu` demo accounts |

Additional API examples are documented in [`docs/api-demos.md`](docs/api-demos.md).

---

## GitHub Submission Safety

`.gitignore` excludes `backend/.env`, `frontend/.env`, `node_modules/`, `frontend/build/`, and compiled binaries. Always verify `git status` before committing so database passwords, JWT secrets, and local `.env` files are never uploaded.
