-- ============================================================================
-- Mentor-Mentee Follow-up Management System (A-Z Mentee Dossier)
-- Phase 2: Realistic Sample Seed Data
--
-- Note on password_hash:
--   All seeded demo accounts use the verified bcrypt hash below for:
--   Password@123
-- ============================================================================

USE mentor_mentee;

-- Clear existing data safely for repeatable seeding
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE development_plan_items;
TRUNCATE TABLE career_goals;
TRUNCATE TABLE scholarship_monitoring;
TRUNCATE TABLE discipline_records;
TRUNCATE TABLE dress_code_followups;
TRUNCATE TABLE mentor_meeting_minutes;
TRUNCATE TABLE internship_placement;
TRUNCATE TABLE achievements;
TRUNCATE TABLE arrear_followups;
TRUNCATE TABLE semester_result_analysis;
TRUNCATE TABLE parental_visits;
TRUNCATE TABLE parent_communications;
TRUNCATE TABLE counselling_records;
TRUNCATE TABLE slow_learner_records;
TRUNCATE TABLE periodical_test_marks;
TRUNCATE TABLE rp_support_progress;
TRUNCATE TABLE ps_support_progress;
TRUNCATE TABLE attendance_monitoring;
TRUNCATE TABLE mentor_mentee_map;
TRUNCATE TABLE student_profiles;
TRUNCATE TABLE mentor_profiles;
TRUNCATE TABLE users;
SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================================
-- 1. USERS (1 Admin + 2 Mentors + 7 Students)
-- ============================================================================
INSERT INTO users (id, name, email, password_hash, role, dept, register_no, phone, status) VALUES
(1,  'Dr. Ramesh Babu (Admin)',  'admin@iecc.edu',         '$2a$10$jXXR5s4PZ34YqT3VAupPEOEhqzdJwhtSvzqLRPusfUl12fSt/ynKy', 'admin',   'CSE', NULL,       '9840010001', 1),
(2,  'Dr. Ananya Sharma',      'ananya.mentor@iecc.edu', '$2a$10$jXXR5s4PZ34YqT3VAupPEOEhqzdJwhtSvzqLRPusfUl12fSt/ynKy', 'mentor',  'CSE', NULL,       '9840020001', 1),
(3,  'Prof. Rajesh Kumar',     'rajesh.mentor@iecc.edu', '$2a$10$jXXR5s4PZ34YqT3VAupPEOEhqzdJwhtSvzqLRPusfUl12fSt/ynKy', 'mentor',  'ECE', NULL,       '9840020002', 1),
(4,  'Aarav Patel',            'aarav.student@iecc.edu', '$2a$10$jXXR5s4PZ34YqT3VAupPEOEhqzdJwhtSvzqLRPusfUl12fSt/ynKy', 'student', 'CSE', '7376222CS101', '9840030101', 1),
(5,  'Priya Nair',             'priya.student@iecc.edu', '$2a$10$jXXR5s4PZ34YqT3VAupPEOEhqzdJwhtSvzqLRPusfUl12fSt/ynKy', 'student', 'CSE', '7376222CS102', '9840030102', 1),
(6,  'Karthik Verma',          'karthik.student@iecc.edu','$2a$10$jXXR5s4PZ34YqT3VAupPEOEhqzdJwhtSvzqLRPusfUl12fSt/ynKy','student', 'CSE', '7376222CS103', '9840030103', 1),
(7,  'Sneha Reddy',            'sneha.student@iecc.edu', '$2a$10$jXXR5s4PZ34YqT3VAupPEOEhqzdJwhtSvzqLRPusfUl12fSt/ynKy', 'student', 'ECE', '7376221EC201', '9840030201', 1),
(8,  'Vikram Singh',           'vikram.student@iecc.edu','$2a$10$jXXR5s4PZ34YqT3VAupPEOEhqzdJwhtSvzqLRPusfUl12fSt/ynKy', 'student', 'ECE', '7376221EC202', '9840030202', 1),
(9,  'Meera Iyer',             'meera.student@iecc.edu', '$2a$10$jXXR5s4PZ34YqT3VAupPEOEhqzdJwhtSvzqLRPusfUl12fSt/ynKy', 'student', 'ECE', '7376221EC203', '9840030203', 1),
(10, 'Divya Menon',            'divya.student@iecc.edu', '$2a$10$jXXR5s4PZ34YqT3VAupPEOEhqzdJwhtSvzqLRPusfUl12fSt/ynKy', 'student', 'CSE', '7376222CS104', '9840030104', 1);

-- ============================================================================
-- 2. MENTOR PROFILES (Module 01)
-- ============================================================================
INSERT INTO mentor_profiles (user_id, cabin, phone, designation, bio, status) VALUES
(2, 'Block A - 304', '9840020001', 'Associate Professor', 'Faculty mentor for III Year CSE students specializing in Distributed Systems and Career Readiness.', 1),
(3, 'Block B - 210', '9840020002', 'Assistant Professor', 'Faculty mentor for III Year ECE students focusing on Embedded Systems and Core Placements.', 1);

-- ============================================================================
-- 3. STUDENT PROFILES (Module 03)
-- ============================================================================
INSERT INTO student_profiles (user_id, batch, section, parent_name, parent_phone, address, blood_group, photo_url, status) VALUES
(4,  '2022-2026', 'A', 'Suresh Patel',   '9840040101', '14, Gandhi Nagar, Anna Salai, Chennai - 600028',       'O+',  NULL, 1),
(5,  '2022-2026', 'A', 'Mohan Nair',     '9840040102', '27, Lake View Road, Adyar, Chennai - 600020',          'A+',  NULL, 1),
(6,  '2022-2026', 'B', 'Ramesh Verma',   '9840040103', '88, Cross Cut Road, Gandhipuram, Coimbatore - 641012','B+',  NULL, 1),
(7,  '2022-2026', 'A', 'Venkat Reddy',   '9840040201', '52, Jubilee Hills, Road No 5, Hyderabad - 500033',     'AB+', NULL, 1),
(8,  '2022-2026', 'A', 'Harish Singh',   '9840040202', '19, Civil Lines, Trichy - 620001',                   'O-',  NULL, 1),
(9,  '2022-2026', 'B', 'Subramanian Iyer','9840040203','05, West Masi Street, Madurai - 625001',             'A-',  NULL, 1),
(10, '2022-2026', 'B', 'Gopal Menon',    '9840040104', '33, MG Road, Kochi - 682016',                        'B-',  NULL, 1);

-- ============================================================================
-- 4. MENTOR-MENTEE MAPPINGS
--    Mentor A (id=2) -> Students 4, 5, 6
--    Mentor B (id=3) -> Students 7, 8, 9
--    Student 10 is unassigned (for Admin mapping demo)
-- ============================================================================
INSERT INTO mentor_mentee_map (mentor_user_id, student_user_id, academic_year, status) VALUES
(2, 4, '2025-2026', 1),
(2, 5, '2025-2026', 1),
(2, 6, '2025-2026', 1),
(3, 7, '2025-2026', 1),
(3, 8, '2025-2026', 1),
(3, 9, '2025-2026', 1);

-- ============================================================================
-- DOSSIER MODULES (04 - 21)
-- Student 4 (Aarav Patel) has complete records across ALL 18 sections!
-- ============================================================================

-- Module 04: Attendance Monitoring Record
INSERT INTO attendance_monitoring (student_user_id, month, year, percentage, classes_held, classes_attended, remark, created_by, status) VALUES
(4, 'August',    2026, 86.00, 50, 43, 'Consistent attendance in morning lab sessions.', 2, 1),
(4, 'September', 2026, 82.00, 50, 41, 'Took 2 days medical leave; submitted certificate.', 2, 1),
(4, 'October',   2026, 88.89, 45, 40, 'Good regularity.', 2, 1),
(5, 'September', 2026, 68.00, 50, 34, 'Below 75% threshold. Parent notified and warned.', 2, 1),
(5, 'October',   2026, 71.11, 45, 32, 'Improving slightly, needs daily monitoring.', 2, 1),
(6, 'October',   2026, 91.11, 45, 41, 'Excellent attendance.', 2, 1),
(7, 'October',   2026, 84.44, 45, 38, 'Regular in core theory and lab classes.', 3, 1);

-- Module 05: Personalized Skill (PS) Support Progress
INSERT INTO ps_support_progress (student_user_id, skill_area, target, progress_percent, support_given, remark, created_by, status) VALUES
(4, 'Backend Development (Go & SQL)', 'Build 2 REST APIs with MySQL integration', 80, 'Assigned weekly code reviews and SQL optimization exercises.', 'Strong grasp of relational joins.', 2, 1),
(4, 'Aptitude & Problem Solving',     'Solve 150 medium DSA problems',            65, 'Enrolled in weekend campus coding club.',                      'Needs faster time management in DP.', 2, 1),
(5, 'Core Java & DBMS',               'Complete foundational lab sheets',         50, 'Paired with peer tutor for extra practice.',                   'Steady progress over last 2 weeks.', 2, 1),
(7, 'Embedded C & RTOS',              'Interface STM32 sensors via UART',         75, 'Provided hardware kit access after class hours.',              'Demonstrated working prototype.', 3, 1);

-- Module 06: Reward and Point (RP) Support Progress
INSERT INTO rp_support_progress (student_user_id, points_earned, points_redeemed, period_label, mentor_note, created_by, status) VALUES
(4, 120, 40, 'Sem 5 - Odd 2026',  'Earned points from Smart India Hackathon prep & peer mentoring.', 2, 1),
(4, 85,  0,  'Sem 4 - Even 2026', 'Active participation in coding workshops.', 2, 1),
(5, 45,  10, 'Sem 5 - Odd 2026',  'Encouraged to join technical symposium events to boost RP.', 2, 1),
(7, 110, 25, 'Sem 5 - Odd 2026',  'Won department circuit debugging contest.', 3, 1);

-- Module 07: Periodical Test Mark Report
INSERT INTO periodical_test_marks (student_user_id, test_name, subject, marks_obtained, max_marks, mentor_remark, created_by, status) VALUES
(4, 'CIA-1', 'Database Management Systems', 44.00, 50.00, 'Strong performance in ER modeling and normalization.', 2, 1),
(4, 'CIA-1', 'Computer Networks',           39.00, 50.00, 'Revise subnetting numericals before CIA-2.', 2, 1),
(4, 'CIA-2', 'Operating Systems',           46.00, 50.00, 'Excellent clarity on process synchronization.', 2, 1),
(5, 'CIA-1', 'Database Management Systems', 21.00, 50.00, 'Failed CIA-1. Scheduled remedial coaching.', 2, 1),
(7, 'CIA-1', 'Digital Signal Processing',   42.00, 50.00, 'Good mathematical accuracy.', 3, 1);

-- Module 08: Slow Learner Identification
INSERT INTO slow_learner_records (student_user_id, reason, identification_date, support_plan, review_date, record_status, created_by, status) VALUES
(4, 'Initial difficulty in Automata Theory formal proofs during Sem 4.', '2026-02-10', 'Weekly 2-hour doubt-clearing sessions and solved question bank.', '2026-04-15', 'closed', 2, 1),
(5, 'Scored below 45% in DBMS and Discrete Mathematics CIA-1.',          '2026-09-12', 'Attend evening remedial classes Mon/Wed and submit weekly problem sets.', '2026-11-20', 'in_progress', 2, 1),
(8, 'Struggling with Analog Circuits frequency response derivations.',   '2026-09-18', 'Peer mentoring + guided lab worksheet revision.', '2026-11-25', 'open', 3, 1);

-- Module 09: Counselling Record (includes 1 soft-deleted row status=0 for testing)
INSERT INTO counselling_records (student_user_id, counsel_date, category, notes, followup_action, created_by, status) VALUES
(4, '2026-09-05', 'Academic Planning',  'Discussed balancing hackathon preparation with regular semester coursework.', 'Prepare weekly study timetable and review in next check-in.', 2, 1),
(4, '2026-10-14', 'Career Guidance',    'Evaluated backend engineering vs higher studies options after graduation.',   'Shortlist 5 target product companies and update resume.', 2, 1),
(4, '2026-08-01', 'General Check-in',   'Duplicate test entry created during orientation (soft-deleted example).',     'No action needed.', 2, 0),
(5, '2026-09-20', 'Attendance Warning', 'Student cited bus commute delays causing missed first-hour classes.',        'Advised catching earlier campus bus; monitor morning attendance.', 2, 1),
(7, '2026-10-08', 'Project Mentoring',  'Reviewed mini-project scope for IoT smart agriculture sensor node.',          'Finalize BOM and submit circuit schematic.', 3, 1);

-- Module 10: Parent Communication Record
INSERT INTO parent_communications (student_user_id, contact_date, mode, summary, outcome, created_by, status) VALUES
(4, '2026-09-10', 'Call',    'Updated father on CIA-1 performance and hackathon team selection.', 'Parent appreciated progress and assured support for weekend workshops.', 2, 1),
(4, '2026-10-18', 'SMS',     'Sent mid-semester attendance and academic progress summary.',        'Parent acknowledged via reply.', 2, 1),
(5, '2026-09-22', 'Meeting', 'Discussed attendance drop to 68% and DBMS CIA-1 score with father.', 'Parent agreed to monitor daily departure and attend next review.', 2, 1),
(7, '2026-10-11', 'Call',    'Informed parent about department contest award and internship readiness.', 'Parent expressed happiness.', 3, 1);

-- Module 11: Parental Visit to College
INSERT INTO parental_visits (student_user_id, visit_date, visitor_name, relation, purpose, remarks, created_by, status) VALUES
(4, '2026-08-22', 'Suresh Patel', 'Father', 'Semester orientation and hostel facility review.', 'Met mentor in cabin A-304; satisfied with academic plan.', 2, 1),
(5, '2026-09-22', 'Mohan Nair',   'Father', 'Responded to low-attendance mentor notice.',       'Signed attendance undertaking and met course faculty.', 2, 1),
(7, '2026-09-02', 'Venkat Reddy', 'Father', 'Submitted scholarship income verification docs.',  'Documents verified and forwarded to office.', 3, 1);

-- Module 12: Semester Result Analysis
INSERT INTO semester_result_analysis (student_user_id, semester, gpa, cgpa, subjects_failed, analysis_note, created_by, status) VALUES
(4, 3, 8.45, 8.32, 0, 'Cleared all papers in first attempt; improved math grade.', 2, 1),
(4, 4, 8.72, 8.45, 0, 'Consistent upward trajectory; top 15% of section.', 2, 1),
(5, 3, 6.40, 6.55, 1, 'One arrear in Discrete Mathematics; needs focused problem practice.', 2, 1),
(7, 4, 8.60, 8.50, 0, 'Strong lab grades across all ECE core subjects.', 3, 1);

-- Module 13: Student Arrear Follow-up Record
INSERT INTO arrear_followups (student_user_id, subject_code, subject_name, attempts, plan, followup_status, created_by, status) VALUES
(4, 'MA3354', 'Discrete Mathematics',       1, 'Cleared in Nov 2025 supplementary exam after guided problem-set practice.', 'closed', 2, 1),
(5, 'CS3351', 'Digital Principles & Design',2, 'Attending weekly arrear coaching on Tuesdays & solving past 5 year papers.', 'in_progress', 2, 1),
(5, 'MA3354', 'Discrete Mathematics',       1, 'Assigned formula sheet and unit-wise mock tests.', 'open', 2, 1),
(8, 'EC3353', 'Electronic Devices & Circuits',1,'Daily 30-min numerical practice with mentor review.', 'open', 3, 1);

-- Module 14: Student Achievement Record
INSERT INTO achievements (student_user_id, title, achievement_date, level, description, created_by, status) VALUES
(4, 'Smart India Hackathon Finalist',  '2026-09-28', 'National',   'Built an AI-assisted campus energy monitoring dashboard in 36 hours.', 2, 1),
(4, 'Inter-Department Code Sprint #1', '2026-08-19', 'Department', 'Secured 2nd place among 60 participants.', 2, 1),
(6, 'Annual Tech Fest Paper Presentation','2026-09-14','College',   'Presented paper on Edge Computing security.', 2, 1),
(7, 'National Robotics Challenge Semifinal','2026-10-03','National','Designed autonomous line-follower with PID control.', 3, 1);

-- Module 15: Internship / Placement Details
INSERT INTO internship_placement (student_user_id, company, role_title, start_date, end_date, placement_status, created_by, status) VALUES
(4, 'Zoho Corporation', 'Backend Engineering Intern', '2026-05-15', '2026-07-15', 'Completed', 2, 1),
(4, 'Freshworks',       'Software Engineer Intern',   '2026-12-10', NULL,         'Applied',   2, 1),
(6, 'TCS Research',     'Cloud Intern',               '2026-06-01', '2026-07-30', 'Completed', 2, 1),
(7, 'Bosch Global',     'Embedded Firmware Intern',   '2026-11-01', NULL,         'Joined',    3, 1);

-- Module 16: Mentor Meeting Minutes Record
INSERT INTO mentor_meeting_minutes (student_user_id, meeting_date, agenda, minutes, next_action, created_by, status) VALUES
(4, '2026-09-05', 'Monthly Academic & Attendance Review', 'Reviewed CIA-1 marks, attendance (82%), and hackathon schedule.', 'Submit CIA-2 study plan by 20th Sep.', 2, 1),
(4, '2026-10-14', 'Internship & Placement Readiness',     'Evaluated resume projects and mock interview feedback.',          'Complete 2 system design mock rounds.', 2, 1),
(5, '2026-09-25', 'Remedial Plan & Attendance Recovery',  'Discussed DBMS preparation gaps and morning punctuality.',         'Check attendance register every Friday.', 2, 1),
(7, '2026-10-08', 'Bosch Internship Onboarding Check',    'Verified academic leave approval for part-time internship.',      'Submit monthly internship logbook.', 3, 1);

-- Module 17: Student Dress Code / Attire Follow-up
INSERT INTO dress_code_followups (student_user_id, incident_date, observation, action_taken, followup_status, created_by, status) VALUES
(4, '2026-08-29', 'Forgot college ID card during morning lab inspection.', 'Counselled on campus security policy; wore ID card consistently afterwards.', 'closed', 2, 1),
(5, '2026-10-05', 'Reported in casual footwear during placement training.',  'Issued verbal reminder and shared formal dress code circular.', 'in_progress', 2, 1),
(8, '2026-10-12', 'Lab coat missing during afternoon electronics lab.',     'Instructed to bring lab coat for all practical sessions.', 'open', 3, 1);

-- Module 18: Student Discipline Monitoring Record
INSERT INTO discipline_records (student_user_id, incident_date, severity, description, action_taken, followup_status, created_by, status) VALUES
(4, '2026-09-02', 'Low',    'Used mobile phone briefly in corridor during lecture transition.', 'Advised on corridor etiquette; no repeat incident.', 'closed', 2, 1),
(5, '2026-09-30', 'Medium', 'Late submission of 3 consecutive lab records without prior permission.', 'Assigned completion deadline with lab in-charge sign-off.', 'in_progress', 2, 1),
(8, '2026-10-10', 'Low',    'Delayed return of borrowed oscilloscope probe to ECE lab.', 'Returned next morning after mentor reminder.', 'closed', 3, 1);

-- Module 19: Scholarship / Financial Support Monitoring
INSERT INTO scholarship_monitoring (student_user_id, scheme_name, amount, period_label, docs_status, mentor_note, created_by, status) VALUES
(4, 'First Graduate Tuition Waiver',  25000.00, '2025-2026', 'Verified',  'All bonafide and income certificates verified by scholarship cell.', 2, 1),
(5, 'Post-Matric Merit Scholarship',  15000.00, '2025-2026', 'Submitted', 'Awaiting bank passbook copy attestation.', 2, 1),
(7, 'Pragati AICTE Scholarship',      50000.00, '2025-2026', 'Verified',  'Disbursement approved for current academic year.', 3, 1);

-- Module 20: Career Goal Tracking (Mandatory full CRUD)
INSERT INTO career_goals (student_user_id, goal_type, description, target_date, milestone, goal_status, created_by, status) VALUES
(4, 'Job',            'Secure a Backend / Full-Stack Software Engineer role in a product company.', '2026-11-30', 'Complete 2 production-grade Go + React projects and 200 DSA problems.', 'in_progress', 2, 1),
(4, 'Higher Studies', 'Prepare for GATE CS as a backup option for M.Tech.',                      '2027-02-01', 'Finish core OS, DBMS, and CN syllabus revision.', 'planned', 2, 1),
(5, 'Job',            'Target IT Services & QA Automation campus placement.',                     '2026-12-15', 'Clear all standing arrears and score 75%+ in mock aptitude.', 'in_progress', 2, 1),
(7, 'Higher Studies', 'Apply for MS in Embedded Systems & VLSI.',                                '2027-01-15', 'Complete GRE preparation and publish IEEE conference paper.', 'in_progress', 3, 1);

-- Module 21: Student Development Plan (Mandatory full CRUD)
INSERT INTO development_plan_items (student_user_id, title, description, target_date, progress_percent, plan_status, created_by, status) VALUES
(4, 'Build Campus Mentor-Mentee Full-Stack Portfolio Project', 'Design normalized MySQL schema, Go/Gin REST API, and React UI.', '2026-12-07', 85, 'in_progress', 2, 1),
(4, 'AWS Cloud Practitioner Certification',                    'Complete official cloud fundamentals course and practice exam.',  '2026-11-28', 100, 'achieved', 2, 1),
(5, 'Clear Discrete Mathematics & Digital Principles Arrears', 'Complete 5 past question papers and attend weekly mentor quiz.',  '2026-12-20', 45, 'in_progress', 2, 1),
(7, 'Complete Bosch Embedded Firmware Internship Milestones',  'Deliver CAN bus driver module and final technical report.',     '2026-12-30', 60, 'in_progress', 3, 1);

