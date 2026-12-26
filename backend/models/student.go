package models

// MenteeListItem represents one student row in Module 02 (Mentee List).
type MenteeListItem struct {
	StudentID        uint64   `json:"student_id"`
	Name             string   `json:"name"`
	RegisterNo       string   `json:"register_no"`
	Dept             string   `json:"dept"`
	Email            string   `json:"email"`
	Batch            string   `json:"batch"`
	Section          string   `json:"section"`
	AcademicYear     string   `json:"academic_year"`
	PhotoURL         *string  `json:"photo_url"`
	LatestAttendance *float64 `json:"latest_attendance"`
	OpenArrears      int      `json:"open_arrears"`
}

// StudentProfileResponse represents full Module 03 (Student Profile) shown in the Dossier Header.
type StudentProfileResponse struct {
	StudentID    uint64  `json:"student_id"`
	Name         string  `json:"name"`
	RegisterNo   string  `json:"register_no"`
	Dept         string  `json:"dept"`
	Email        string  `json:"email"`
	Phone        string  `json:"phone"`
	Batch        string  `json:"batch"`
	Section      string  `json:"section"`
	ParentName   string  `json:"parent_name"`
	ParentPhone  string  `json:"parent_phone"`
	Address      string  `json:"address"`
	BloodGroup   string  `json:"blood_group"`
	PhotoURL     *string `json:"photo_url"`
	MentorName   string  `json:"mentor_name"`
	AcademicYear string  `json:"academic_year"`
}

// MentorMenteeMapping represents a row returned by GET /admin/mentor-mentee.
type MentorMenteeMapping struct {
	ID           uint64 `json:"id"`
	MentorID     uint64 `json:"mentor_user_id"`
	MentorName   string `json:"mentor_name"`
	MentorEmail  string `json:"mentor_email"`
	MentorDept   string `json:"mentor_dept"`
	StudentID    uint64 `json:"student_user_id"`
	StudentName  string `json:"student_name"`
	StudentEmail string `json:"student_email"`
	StudentDept  string `json:"student_dept"`
	RegisterNo   string `json:"register_no"`
	AcademicYear string `json:"academic_year"`
}

// CreateMappingRequest validates POST /admin/mentor-mentee.
type CreateMappingRequest struct {
	MentorUserID  uint64 `json:"mentor_user_id" binding:"required"`
	StudentUserID uint64 `json:"student_user_id" binding:"required"`
	AcademicYear  string `json:"academic_year" binding:"required"`
}

// BulkCreateMappingRequest validates POST /admin/mentor-mentee/bulk for batch assignments.
type BulkCreateMappingRequest struct {
	MentorUserID   uint64   `json:"mentor_user_id" binding:"required"`
	StudentUserIDs []uint64 `json:"student_user_ids" binding:"required,min=1"`
	AcademicYear   string   `json:"academic_year" binding:"required"`
	Reassign       bool     `json:"reassign"`
}

// UpdateMappingRequest validates PUT /admin/mentor-mentee/:id.
type UpdateMappingRequest struct {
	MentorUserID uint64 `json:"mentor_user_id" binding:"required"`
	AcademicYear string `json:"academic_year" binding:"required"`
}

// AdminStudentSummary represents a student in the Admin directory.
type AdminStudentSummary struct {
	ID         uint64  `json:"id"`
	Name       string  `json:"name"`
	Email      string  `json:"email"`
	Dept       string  `json:"dept"`
	RegisterNo string  `json:"register_no"`
	Batch      string  `json:"batch"`
	Section    string  `json:"section"`
	MentorName *string `json:"mentor_name"`
}

// ============================================================================
// Read-Only Student Portal DTOs
// ============================================================================

type StudentDashboardResponse struct {
	StudentID               uint64   `json:"student_id"`
	Name                    string   `json:"name"`
	RegisterNo              string   `json:"register_no"`
	Dept                    string   `json:"dept"`
	Batch                   string   `json:"batch"`
	Section                 string   `json:"section"`
	Year                    int      `json:"year"`
	Semester                int      `json:"semester"`
	MentorName              string   `json:"mentor_name"`
	AttendancePercentage    *float64 `json:"attendance_percentage"`
	CurrentCGPA             *float64 `json:"current_cgpa"`
	TotalAchievements       int      `json:"total_achievements"`
	ActiveCareerGoals       int      `json:"active_career_goals"`
	DevelopmentPlanProgress int      `json:"development_plan_progress"`
	DevelopmentPlanCount    int      `json:"development_plan_count"`
	OpenArrearsCount        int      `json:"open_arrears_count"`
}

type StudentSelfProfileResponse struct {
	StudentID    uint64  `json:"student_id"`
	Name         string  `json:"name"`
	RegisterNo   string  `json:"register_no"`
	Email        string  `json:"email"`
	Dept         string  `json:"dept"`
	Programme    string  `json:"programme"`
	Batch        string  `json:"batch"`
	Section      string  `json:"section"`
	Year         int     `json:"year"`
	Semester     int     `json:"semester"`
	Phone        string  `json:"phone"`
	ParentName   string  `json:"parent_name"`
	ParentPhone  string  `json:"parent_phone"`
	Address      string  `json:"address"`
	BloodGroup   string  `json:"blood_group"`
	PhotoURL     *string `json:"photo_url"`
	MentorName   string  `json:"mentor_name"`
	AcademicYear string  `json:"academic_year"`
}

type StudentAcademicProgressResponse struct {
	Attendance        []AttendanceRecord     `json:"attendance"`
	OverallAttendance *float64               `json:"overall_attendance"`
	PeriodicalTests   []PeriodicalTestRecord `json:"periodical_tests"`
	SemesterResults   []SemesterResultRecord `json:"semester_results"`
	CurrentCGPA       *float64               `json:"current_cgpa"`
	Arrears           []ArrearFollowupRecord `json:"arrears"`
	PSProgress        []PSProgressRecord     `json:"ps_progress"`
	RPProgress        []RPProgressRecord     `json:"rp_progress"`
}

type StudentAchievementItem struct {
	ID                 uint64 `json:"id"`
	Title              string `json:"title"`
	Category           string `json:"category"`
	Description        string `json:"description"`
	AchievementDate    string `json:"achievement_date"`
	VerificationStatus string `json:"verification_status"`
}

type StudentMentorPublicInfo struct {
	MentorName   string `json:"mentor_name"`
	Dept         string `json:"dept"`
	Email        string `json:"email"`
	Phone        string `json:"phone"`
	Designation  string `json:"designation"`
	Cabin        string `json:"cabin"`
	AcademicYear string `json:"academic_year"`
}

// ============================================================================
// Admin Dashboard DTOs
// ============================================================================

// AdminMentorSummary shows each mentor's mentee count, open arrears, and low-attendance student flags.
type AdminMentorSummary struct {
	UserID             uint64 `json:"user_id"`
	Name               string `json:"name"`
	Email              string `json:"email"`
	Dept               string `json:"dept"`
	Designation        string `json:"designation"`
	Cabin              string `json:"cabin"`
	MenteeCount        int    `json:"mentee_count"`
	OpenArrearsCount   int    `json:"open_arrears_count"`
	LowAttendanceFlags int    `json:"low_attendance_flags"`
}

// AdminFlaggedStudent represents a student flagged for low attendance (<75%) and/or open arrears.
type AdminFlaggedStudent struct {
	StudentID        uint64   `json:"student_id"`
	Name             string   `json:"name"`
	RegisterNo       string   `json:"register_no"`
	Dept             string   `json:"dept"`
	Batch            string   `json:"batch"`
	Section          string   `json:"section"`
	MentorName       string   `json:"mentor_name"`
	LatestAttendance *float64 `json:"latest_attendance"`
	OpenArrearsCount int      `json:"open_arrears_count"`
	LowAttendance    bool     `json:"low_attendance"`
}

// AdminDashboardResponse powers GET /admin/dashboard for Admin oversight.
type AdminDashboardResponse struct {
	TotalMentors       int                   `json:"total_mentors"`
	TotalStudents      int                   `json:"total_students"`
	AssignedStudents   int                   `json:"assigned_students"`
	UnassignedStudents int                   `json:"unassigned_students"`
	OpenArrearsCount   int                   `json:"open_arrears_count"`
	LowAttendanceFlags int                   `json:"low_attendance_flags"`
	Mentors            []AdminMentorSummary  `json:"mentors"`
	FlaggedStudents    []AdminFlaggedStudent `json:"flagged_students"`
}

