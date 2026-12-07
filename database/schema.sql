-- ============================================================================
-- Mentor-Mentee Follow-up Management System (A-Z Mentee Dossier)
-- Phase 2: Complete MySQL 8.0 Database Schema
-- Database: mentor_mentee
-- Soft-delete convention: status = 1 (Active), status = 0 (Soft-deleted)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS mentor_mentee
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE mentor_mentee;

-- Drop tables in reverse dependency order for clean re-runs during setup
DROP TABLE IF EXISTS development_plan_items;
DROP TABLE IF EXISTS career_goals;
DROP TABLE IF EXISTS scholarship_monitoring;
DROP TABLE IF EXISTS discipline_records;
DROP TABLE IF EXISTS dress_code_followups;
DROP TABLE IF EXISTS mentor_meeting_minutes;
DROP TABLE IF EXISTS internship_placement;
DROP TABLE IF EXISTS achievements;
DROP TABLE IF EXISTS arrear_followups;
DROP TABLE IF EXISTS semester_result_analysis;
DROP TABLE IF EXISTS parental_visits;
DROP TABLE IF EXISTS parent_communications;
DROP TABLE IF EXISTS counselling_records;
DROP TABLE IF EXISTS slow_learner_records;
DROP TABLE IF EXISTS periodical_test_marks;
DROP TABLE IF EXISTS rp_support_progress;
DROP TABLE IF EXISTS ps_support_progress;
DROP TABLE IF EXISTS attendance_monitoring;
DROP TABLE IF EXISTS mentor_mentee_map;
DROP TABLE IF EXISTS student_profiles;
DROP TABLE IF EXISTS mentor_profiles;
DROP TABLE IF EXISTS users;

-- ============================================================================
-- CORE TABLES (4)
-- ============================================================================

-- 1. Users table: central authentication and identity table for all roles
CREATE TABLE users (
    id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name          VARCHAR(120) NOT NULL,
    email         VARCHAR(150) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role          ENUM('mentor', 'student', 'admin') NOT NULL,
    dept          VARCHAR(80) NOT NULL,
    register_no   VARCHAR(50) NULL,
    phone         VARCHAR(25) NULL,
    status        TINYINT NOT NULL DEFAULT 1 COMMENT '1 = Active, 0 = Soft-deleted',
    created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_users_email UNIQUE (email),
    CONSTRAINT uq_users_register_no UNIQUE (register_no),
    INDEX idx_users_role_status (role, status),
    INDEX idx_users_dept (dept)
) ENGINE=InnoDB;

-- 2. Mentor Profiles table (Module 01: Mentor Details)
CREATE TABLE mentor_profiles (
    id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id     BIGINT UNSIGNED NOT NULL,
    cabin       VARCHAR(50) NOT NULL DEFAULT '',
    phone       VARCHAR(25) NOT NULL DEFAULT '',
    designation VARCHAR(100) NOT NULL DEFAULT 'Assistant Professor',
    bio         TEXT NULL,
    status      TINYINT NOT NULL DEFAULT 1,
    created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_mentor_profiles_user UNIQUE (user_id),
    CONSTRAINT fk_mentor_profiles_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_mentor_profiles_status (status)
) ENGINE=InnoDB;

-- 3. Student Profiles table (Module 03: Student Profile)
CREATE TABLE student_profiles (
    id           BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id      BIGINT UNSIGNED NOT NULL,
    batch        VARCHAR(30) NOT NULL,
    section      VARCHAR(20) NOT NULL,
    parent_name  VARCHAR(120) NOT NULL,
    parent_phone VARCHAR(25) NOT NULL,
    address      TEXT NULL,
    blood_group  VARCHAR(10) NULL,
    photo_url    VARCHAR(255) NULL,
    status       TINYINT NOT NULL DEFAULT 1,
    created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_student_profiles_user UNIQUE (user_id),
    CONSTRAINT fk_student_profiles_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_student_profiles_batch (batch),
    INDEX idx_student_profiles_status (status)
) ENGINE=InnoDB;

-- 4. Mentor-Mentee Mapping table (IDOR & Access Control foundation)
-- active_flag ensures a pair (mentor_user_id, student_user_id) can only have ONE active mapping (status = 1),
-- while allowing historical soft-deleted rows (status = 0).
CREATE TABLE mentor_mentee_map (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    mentor_user_id  BIGINT UNSIGNED NOT NULL,
    student_user_id BIGINT UNSIGNED NOT NULL,
    academic_year   VARCHAR(20) NOT NULL,
    status          TINYINT NOT NULL DEFAULT 1 COMMENT '1 = Active, 0 = Soft-deleted',
    active_flag     TINYINT GENERATED ALWAYS AS (IF(status = 1, 1, NULL)) STORED,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_active_mentor_student UNIQUE (mentor_user_id, student_user_id, active_flag),
    CONSTRAINT fk_map_mentor FOREIGN KEY (mentor_user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_map_student FOREIGN KEY (student_user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_map_mentor_status (mentor_user_id, status),
    INDEX idx_map_student_status (student_user_id, status)
) ENGINE=InnoDB;

-- ============================================================================
-- DOSSIER TABLES (18 Student-Level Modules: Modules 04 to 21)
-- ============================================================================

-- Module 04: Attendance Monitoring Record
CREATE TABLE attendance_monitoring (
    id               BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    student_user_id  BIGINT UNSIGNED NOT NULL,
    month            VARCHAR(20) NOT NULL,
    year             SMALLINT UNSIGNED NOT NULL,
    percentage       DECIMAL(5,2) NOT NULL,
    classes_held     INT UNSIGNED NOT NULL DEFAULT 0,
    classes_attended INT UNSIGNED NOT NULL DEFAULT 0,
    remark           TEXT NULL,
    created_by       BIGINT UNSIGNED NOT NULL,
    created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    status           TINYINT NOT NULL DEFAULT 1,
    CONSTRAINT fk_attendance_student FOREIGN KEY (student_user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_attendance_creator FOREIGN KEY (created_by) REFERENCES users(id),
    INDEX idx_attendance_student_status (student_user_id, status)
) ENGINE=InnoDB;

-- Module 05: Personalized Skill (PS) Support Progress
CREATE TABLE ps_support_progress (
    id               BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    student_user_id  BIGINT UNSIGNED NOT NULL,
    skill_area       VARCHAR(120) NOT NULL,
    target           VARCHAR(200) NOT NULL,
    progress_percent TINYINT UNSIGNED NOT NULL DEFAULT 0,
    support_given    TEXT NULL,
    remark           TEXT NULL,
    created_by       BIGINT UNSIGNED NOT NULL,
    created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    status           TINYINT NOT NULL DEFAULT 1,
    CONSTRAINT fk_ps_student FOREIGN KEY (student_user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_ps_creator FOREIGN KEY (created_by) REFERENCES users(id),
    INDEX idx_ps_student_status (student_user_id, status)
) ENGINE=InnoDB;

-- Module 06: Reward and Point (RP) Support Progress
CREATE TABLE rp_support_progress (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    student_user_id BIGINT UNSIGNED NOT NULL,
    points_earned   INT NOT NULL DEFAULT 0,
    points_redeemed INT NOT NULL DEFAULT 0,
    period_label    VARCHAR(60) NOT NULL,
    mentor_note     TEXT NULL,
    created_by      BIGINT UNSIGNED NOT NULL,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    status          TINYINT NOT NULL DEFAULT 1,
    CONSTRAINT fk_rp_student FOREIGN KEY (student_user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_rp_creator FOREIGN KEY (created_by) REFERENCES users(id),
    INDEX idx_rp_student_status (student_user_id, status)
) ENGINE=InnoDB;

-- Module 07: Periodical Test Mark Report
CREATE TABLE periodical_test_marks (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    student_user_id BIGINT UNSIGNED NOT NULL,
    test_name       VARCHAR(80) NOT NULL,
    subject         VARCHAR(120) NOT NULL,
    marks_obtained  DECIMAL(6,2) NOT NULL,
    max_marks       DECIMAL(6,2) NOT NULL,
    mentor_remark   TEXT NULL,
    created_by      BIGINT UNSIGNED NOT NULL,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    status          TINYINT NOT NULL DEFAULT 1,
    CONSTRAINT fk_test_student FOREIGN KEY (student_user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_test_creator FOREIGN KEY (created_by) REFERENCES users(id),
    INDEX idx_test_student_status (student_user_id, status)
) ENGINE=InnoDB;

-- Module 08: Slow Learner Identification
CREATE TABLE slow_learner_records (
    id                  BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    student_user_id     BIGINT UNSIGNED NOT NULL,
    reason              TEXT NOT NULL,
    identification_date DATE NOT NULL,
    support_plan        TEXT NOT NULL,
    review_date         DATE NULL,
    record_status       ENUM('open', 'in_progress', 'closed') NOT NULL DEFAULT 'open',
    created_by          BIGINT UNSIGNED NOT NULL,
    created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    status              TINYINT NOT NULL DEFAULT 1,
    CONSTRAINT fk_slow_student FOREIGN KEY (student_user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_slow_creator FOREIGN KEY (created_by) REFERENCES users(id),
    INDEX idx_slow_student_status (student_user_id, status)
) ENGINE=InnoDB;

-- Module 09: Counselling Record (Mandatory full CRUD)
CREATE TABLE counselling_records (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    student_user_id BIGINT UNSIGNED NOT NULL,
    counsel_date    DATE NOT NULL,
    category        VARCHAR(100) NOT NULL,
    notes           TEXT NOT NULL,
    followup_action TEXT NULL,
    created_by      BIGINT UNSIGNED NOT NULL,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    status          TINYINT NOT NULL DEFAULT 1,
    CONSTRAINT fk_counselling_student FOREIGN KEY (student_user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_counselling_creator FOREIGN KEY (created_by) REFERENCES users(id),
    INDEX idx_counselling_student_status (student_user_id, status)
) ENGINE=InnoDB;

-- Module 10: Parent Communication Record (Mandatory full CRUD)
CREATE TABLE parent_communications (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    student_user_id BIGINT UNSIGNED NOT NULL,
    contact_date    DATE NOT NULL,
    mode            ENUM('Call', 'SMS', 'Meeting') NOT NULL,
    summary         TEXT NOT NULL,
    outcome         TEXT NULL,
    created_by      BIGINT UNSIGNED NOT NULL,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    status          TINYINT NOT NULL DEFAULT 1,
    CONSTRAINT fk_parent_comm_student FOREIGN KEY (student_user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_parent_comm_creator FOREIGN KEY (created_by) REFERENCES users(id),
    INDEX idx_parent_comm_student_status (student_user_id, status)
) ENGINE=InnoDB;

-- Module 11: Parental Visit to College
CREATE TABLE parental_visits (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    student_user_id BIGINT UNSIGNED NOT NULL,
    visit_date      DATE NOT NULL,
    visitor_name    VARCHAR(120) NOT NULL,
    relation        VARCHAR(60) NOT NULL,
    purpose         TEXT NOT NULL,
    remarks         TEXT NULL,
    created_by      BIGINT UNSIGNED NOT NULL,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    status          TINYINT NOT NULL DEFAULT 1,
    CONSTRAINT fk_visit_student FOREIGN KEY (student_user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_visit_creator FOREIGN KEY (created_by) REFERENCES users(id),
    INDEX idx_visit_student_status (student_user_id, status)
) ENGINE=InnoDB;

-- Module 12: Semester Result Analysis
CREATE TABLE semester_result_analysis (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    student_user_id BIGINT UNSIGNED NOT NULL,
    semester        TINYINT UNSIGNED NOT NULL,
    gpa             DECIMAL(4,2) NOT NULL,
    cgpa            DECIMAL(4,2) NOT NULL,
    subjects_failed INT UNSIGNED NOT NULL DEFAULT 0,
    analysis_note   TEXT NULL,
    created_by      BIGINT UNSIGNED NOT NULL,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    status          TINYINT NOT NULL DEFAULT 1,
    CONSTRAINT fk_sem_student FOREIGN KEY (student_user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_sem_creator FOREIGN KEY (created_by) REFERENCES users(id),
    INDEX idx_sem_student_status (student_user_id, status)
) ENGINE=InnoDB;

-- Module 13: Student Arrear Follow-up Record (Mandatory full CRUD)
CREATE TABLE arrear_followups (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    student_user_id BIGINT UNSIGNED NOT NULL,
    subject_code    VARCHAR(30) NOT NULL,
    subject_name    VARCHAR(150) NOT NULL,
    attempts        INT UNSIGNED NOT NULL DEFAULT 1,
    plan            TEXT NOT NULL,
    followup_status ENUM('open', 'in_progress', 'closed') NOT NULL DEFAULT 'open',
    created_by      BIGINT UNSIGNED NOT NULL,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    status          TINYINT NOT NULL DEFAULT 1,
    CONSTRAINT fk_arrear_student FOREIGN KEY (student_user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_arrear_creator FOREIGN KEY (created_by) REFERENCES users(id),
    INDEX idx_arrear_student_status (student_user_id, status)
) ENGINE=InnoDB;

-- Module 14: Student Achievement Record
CREATE TABLE achievements (
    id               BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    student_user_id  BIGINT UNSIGNED NOT NULL,
    title            VARCHAR(150) NOT NULL,
    achievement_date DATE NOT NULL,
    level            ENUM('Department', 'College', 'National') NOT NULL,
    description      TEXT NULL,
    created_by       BIGINT UNSIGNED NOT NULL,
    created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    status           TINYINT NOT NULL DEFAULT 1,
    CONSTRAINT fk_achievement_student FOREIGN KEY (student_user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_achievement_creator FOREIGN KEY (created_by) REFERENCES users(id),
    INDEX idx_achievement_student_status (student_user_id, status)
) ENGINE=InnoDB;

-- Module 15: Internship / Placement Details
CREATE TABLE internship_placement (
    id               BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    student_user_id  BIGINT UNSIGNED NOT NULL,
    company          VARCHAR(150) NOT NULL,
    role_title       VARCHAR(120) NOT NULL,
    start_date       DATE NOT NULL,
    end_date         DATE NULL,
    placement_status ENUM('Applied', 'Joined', 'Completed') NOT NULL DEFAULT 'Applied',
    created_by       BIGINT UNSIGNED NOT NULL,
    created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    status           TINYINT NOT NULL DEFAULT 1,
    CONSTRAINT fk_internship_student FOREIGN KEY (student_user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_internship_creator FOREIGN KEY (created_by) REFERENCES users(id),
    INDEX idx_internship_student_status (student_user_id, status)
) ENGINE=InnoDB;

-- Module 16: Mentor Meeting Minutes Record (Mandatory full CRUD)
CREATE TABLE mentor_meeting_minutes (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    student_user_id BIGINT UNSIGNED NOT NULL,
    meeting_date    DATE NOT NULL,
    agenda          VARCHAR(255) NOT NULL,
    minutes         TEXT NOT NULL,
    next_action     TEXT NULL,
    created_by      BIGINT UNSIGNED NOT NULL,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    status          TINYINT NOT NULL DEFAULT 1,
    CONSTRAINT fk_minutes_student FOREIGN KEY (student_user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_minutes_creator FOREIGN KEY (created_by) REFERENCES users(id),
    INDEX idx_minutes_student_status (student_user_id, status)
) ENGINE=InnoDB;

-- Module 17: Student Dress Code / Attire Follow-up
CREATE TABLE dress_code_followups (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    student_user_id BIGINT UNSIGNED NOT NULL,
    incident_date   DATE NOT NULL,
    observation     TEXT NOT NULL,
    action_taken    TEXT NULL,
    followup_status ENUM('open', 'in_progress', 'closed') NOT NULL DEFAULT 'open',
    created_by      BIGINT UNSIGNED NOT NULL,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    status          TINYINT NOT NULL DEFAULT 1,
    CONSTRAINT fk_dress_student FOREIGN KEY (student_user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_dress_creator FOREIGN KEY (created_by) REFERENCES users(id),
    INDEX idx_dress_student_status (student_user_id, status)
) ENGINE=InnoDB;

-- Module 18: Student Discipline Monitoring Record
CREATE TABLE discipline_records (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    student_user_id BIGINT UNSIGNED NOT NULL,
    incident_date   DATE NOT NULL,
    severity        ENUM('Low', 'Medium', 'High') NOT NULL DEFAULT 'Low',
    description     TEXT NOT NULL,
    action_taken    TEXT NULL,
    followup_status ENUM('open', 'in_progress', 'closed') NOT NULL DEFAULT 'open',
    created_by      BIGINT UNSIGNED NOT NULL,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    status          TINYINT NOT NULL DEFAULT 1,
    CONSTRAINT fk_discipline_student FOREIGN KEY (student_user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_discipline_creator FOREIGN KEY (created_by) REFERENCES users(id),
    INDEX idx_discipline_student_status (student_user_id, status)
) ENGINE=InnoDB;

-- Module 19: Scholarship / Financial Support Monitoring
CREATE TABLE scholarship_monitoring (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    student_user_id BIGINT UNSIGNED NOT NULL,
    scheme_name     VARCHAR(150) NOT NULL,
    amount          DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    period_label    VARCHAR(60) NOT NULL,
    docs_status     ENUM('Pending', 'Submitted', 'Verified') NOT NULL DEFAULT 'Pending',
    mentor_note     TEXT NULL,
    created_by      BIGINT UNSIGNED NOT NULL,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    status          TINYINT NOT NULL DEFAULT 1,
    CONSTRAINT fk_scholarship_student FOREIGN KEY (student_user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_scholarship_creator FOREIGN KEY (created_by) REFERENCES users(id),
    INDEX idx_scholarship_student_status (student_user_id, status)
) ENGINE=InnoDB;

-- Module 20: Career Goal Tracking (Mandatory full CRUD)
CREATE TABLE career_goals (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    student_user_id BIGINT UNSIGNED NOT NULL,
    goal_type       ENUM('Job', 'Higher Studies', 'Government Job') NOT NULL,
    description     TEXT NOT NULL,
    target_date     DATE NULL,
    milestone       TEXT NULL,
    goal_status     ENUM('planned', 'in_progress', 'achieved', 'dropped') NOT NULL DEFAULT 'planned',
    created_by      BIGINT UNSIGNED NOT NULL,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    status          TINYINT NOT NULL DEFAULT 1,
    CONSTRAINT fk_career_student FOREIGN KEY (student_user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_career_creator FOREIGN KEY (created_by) REFERENCES users(id),
    INDEX idx_career_student_status (student_user_id, status)
) ENGINE=InnoDB;

-- Module 21: Student Development Plan (Mandatory full CRUD)
CREATE TABLE development_plan_items (
    id               BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    student_user_id  BIGINT UNSIGNED NOT NULL,
    title            VARCHAR(150) NOT NULL,
    description      TEXT NULL,
    target_date      DATE NULL,
    progress_percent TINYINT UNSIGNED NOT NULL DEFAULT 0,
    plan_status      ENUM('planned', 'in_progress', 'achieved', 'dropped') NOT NULL DEFAULT 'planned',
    created_by       BIGINT UNSIGNED NOT NULL,
    created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    status           TINYINT NOT NULL DEFAULT 1,
    CONSTRAINT fk_devplan_student FOREIGN KEY (student_user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_devplan_creator FOREIGN KEY (created_by) REFERENCES users(id),
    INDEX idx_devplan_student_status (student_user_id, status)
) ENGINE=InnoDB;

