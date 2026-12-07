# API & Security Demo Guide (`docs/api-demos.md`)

Base URL: `http://localhost:8080`

All protected routes require:
```http
Authorization: Bearer <JWT_TOKEN>
```

---

## 1. Authentication (Get JWT Tokens)

### Login as Mentor A (Dr. Ananya Sharma — CSE, assigned Students `4`, `5`, `6`)
```bash
curl -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"ananya.mentor@iecc.edu\",\"password\":\"Password@123\"}"
```
**Expected (`200 OK`):**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "<MENTOR_A_TOKEN>",
    "user": {
      "id": 2,
      "name": "Dr. Ananya Sharma",
      "email": "ananya.mentor@iecc.edu",
      "role": "mentor",
      "dept": "CSE",
      "status": 1
    }
  }
}
```

### Login as Admin
```bash
curl -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"admin@iecc.edu\",\"password\":\"Password@123\"}"
```

---

## 2. Happy Path — Mentor Opens Own Mentee Dossier

### 2.1 View Mentor Profile (Module 01)
```bash
curl http://localhost:8080/mentors/me \
  -H "Authorization: Bearer <MENTOR_A_TOKEN>"
```
**Expected (`200 OK`):** Returns Dr. Ananya Sharma's profile (`user_id: 2`, `mentee_count: 3`).

### 2.2 List Assigned Mentees (Module 02)
```bash
curl "http://localhost:8080/mentor/mentees?search=Aarav" \
  -H "Authorization: Bearer <MENTOR_A_TOKEN>"
```
**Expected (`200 OK`):** Returns only Mentor A's mapped mentees matching `"Aarav"` (Student `4`, `7376222CS101`).

### 2.3 Open Mentee Profile Header (Module 03)
```bash
curl http://localhost:8080/mentor/mentees/4 \
  -H "Authorization: Bearer <MENTOR_A_TOKEN>"
```
**Expected (`200 OK`):** Returns Aarav Patel's full student + parent details.

### 2.4 Read Attendance & Update Mentor Remark (Module 04)
```bash
curl http://localhost:8080/mentor/mentees/5/attendance \
  -H "Authorization: Bearer <MENTOR_A_TOKEN>"
```
**Expected (`200 OK`):** Returns Priya Nair's attendance rows with `"is_low_attendance": true` for `< 75%`.

```bash
curl -X PUT http://localhost:8080/mentor/mentees/4/attendance/1 \
  -H "Authorization: Bearer <MENTOR_A_TOKEN>" \
  -H "Content-Type: application/json" \
  -d "{\"remark\":\"Verified morning lab attendance register.\"}"
```

---

## 3. IDOR Blocked (`403 Forbidden`) & Validation (`400 Bad Request`)

Student `7` (`Sneha Reddy`, `7376221EC201`) is assigned to **Mentor B** (`rajesh.mentor@iecc.edu`), NOT Mentor A.

### 3.1 Mentor A Attempts to Read Mentor B's Student Profile
```bash
curl -i http://localhost:8080/mentor/mentees/7 \
  -H "Authorization: Bearer <MENTOR_A_TOKEN>"
```
**Expected (`403 Forbidden`):**
```json
{
  "success": false,
  "error": "Access denied: this student is not assigned to you"
}
```

### 3.2 Mentor A Attempts to Read/Write Nested Dossier Section of Mentor B's Mentee
```bash
curl -i http://localhost:8080/mentor/mentees/7/counselling \
  -H "Authorization: Bearer <MENTOR_A_TOKEN>"
```
**Expected (`403 Forbidden`):**
```json
{
  "success": false,
  "error": "Access denied: this student is not assigned to you"
}
```

### 3.3 Invalid / Zero Student ID (`400 Bad Request`)
```bash
curl -i http://localhost:8080/mentor/mentees/0/counselling \
  -H "Authorization: Bearer <MENTOR_A_TOKEN>"
```
**Expected (`400 Bad Request`):**
```json
{
  "success": false,
  "error": "studentId must be a positive integer"
}
```

---

## 4. Soft-Delete Hidden From List & Detail (`status = 0`)

### 4.1 Create a New Counselling Record (Module 09)
```bash
curl -X POST http://localhost:8080/mentor/mentees/4/counselling \
  -H "Authorization: Bearer <MENTOR_A_TOKEN>" \
  -H "Content-Type: application/json" \
  -d "{\"counsel_date\":\"2026-12-05\",\"category\":\"Placement Prep\",\"notes\":\"Reviewed Go and MySQL architecture.\",\"followup_action\":\"Complete demo walkthrough.\"}"
```
**Expected (`201 Created`):** Returns `"data": {"id": <NEW_ID>}`.

### 4.2 Soft-Delete the Record
```bash
curl -X DELETE http://localhost:8080/mentor/mentees/4/counselling/<NEW_ID> \
  -H "Authorization: Bearer <MENTOR_A_TOKEN>"
```
**Expected (`200 OK`):** Sets `status = 0` in `counselling_records`.

### 4.3 Verify Soft-Deleted Record Is Hidden From List & Detail
```bash
curl http://localhost:8080/mentor/mentees/4/counselling \
  -H "Authorization: Bearer <MENTOR_A_TOKEN>"
```
**Expected (`200 OK`):** `<NEW_ID>` (and seeded `status = 0` row `id = 3`) are omitted from the list.

```bash
curl -i http://localhost:8080/mentor/mentees/4/counselling/<NEW_ID> \
  -H "Authorization: Bearer <MENTOR_A_TOKEN>"
```
**Expected (`404 Not Found`):**
```json
{
  "success": false,
  "error": "Counselling record not found"
}
```

---

## 5. Admin Mapping Endpoints

### 5.1 Assign Unmapped Student (`10`) to Mentor A (`2`)
```bash
curl -X POST http://localhost:8080/admin/mentor-mentee \
  -H "Authorization: Bearer <ADMIN_TOKEN>" \
  -H "Content-Type: application/json" \
  -d "{\"mentor_user_id\":2,\"student_user_id\":10,\"academic_year\":\"2025-2026\"}"
```
**Expected (`201 Created`):** Creates active mapping in `mentor_mentee_map`.

### 5.2 Soft-Delete Mapping
```bash
curl -X DELETE http://localhost:8080/admin/mentor-mentee/<MAPPING_ID> \
  -H "Authorization: Bearer <ADMIN_TOKEN>"
```
**Expected (`200 OK`):** Sets `status = 0` on the mapping row.

---

## 6. Student Portal (Strictly Read-Only Role)

### 6.1 Login as Student (`aarav.student@iecc.edu`)
```bash
curl -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"aarav.student@iecc.edu\",\"password\":\"Password@123\"}"
```

### 6.2 Student Self-Service Read Endpoints (JWT Scoped)
```bash
curl http://localhost:8080/student/dashboard -H "Authorization: Bearer <STUDENT_TOKEN>"
curl http://localhost:8080/student/me -H "Authorization: Bearer <STUDENT_TOKEN>"
curl http://localhost:8080/student/academic-progress -H "Authorization: Bearer <STUDENT_TOKEN>"
curl http://localhost:8080/student/achievements -H "Authorization: Bearer <STUDENT_TOKEN>"
curl http://localhost:8080/student/career-goals -H "Authorization: Bearer <STUDENT_TOKEN>"
curl http://localhost:8080/student/development-plan -H "Authorization: Bearer <STUDENT_TOKEN>"
curl http://localhost:8080/student/mentor -H "Authorization: Bearer <STUDENT_TOKEN>"
```

### 6.3 Student RBAC & IDOR Blocked (`403 Forbidden`)
```bash
# Student trying to pass another student_id -> 403 Forbidden
curl -i "http://localhost:8080/student/me?student_id=5" -H "Authorization: Bearer <STUDENT_TOKEN>"

# Student trying to access Mentor or Admin routes -> 403 Forbidden
curl -i http://localhost:8080/mentor/mentees -H "Authorization: Bearer <STUDENT_TOKEN>"
curl -i http://localhost:8080/admin/mentor-mentee -H "Authorization: Bearer <STUDENT_TOKEN>"
```

