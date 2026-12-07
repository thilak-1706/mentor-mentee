package models

import "time"

// ============================================================================
// Read + Mentor Remark Sections (Modules 04, 05, 06, 07, 12)
// ============================================================================

type AttendanceRecord struct {
	ID              uint64    `json:"id"`
	StudentUserID   uint64    `json:"student_user_id"`
	Month           string    `json:"month"`
	Year            int       `json:"year"`
	Percentage      float64   `json:"percentage"`
	ClassesHeld     int       `json:"classes_held"`
	ClassesAttended int       `json:"classes_attended"`
	Remark          string    `json:"remark"`
	IsLowAttendance bool      `json:"is_low_attendance"`
	CreatedBy       uint64    `json:"created_by"`
	CreatedAt       time.Time `json:"created_at"`
	UpdatedAt       time.Time `json:"updated_at"`
}

type PSProgressRecord struct {
	ID              uint64    `json:"id"`
	StudentUserID   uint64    `json:"student_user_id"`
	SkillArea       string    `json:"skill_area"`
	Target          string    `json:"target"`
	ProgressPercent int       `json:"progress_percent"`
	SupportGiven    string    `json:"support_given"`
	Remark          string    `json:"remark"`
	CreatedBy       uint64    `json:"created_by"`
	CreatedAt       time.Time `json:"created_at"`
	UpdatedAt       time.Time `json:"updated_at"`
}

type RPProgressRecord struct {
	ID             uint64    `json:"id"`
	StudentUserID  uint64    `json:"student_user_id"`
	PointsEarned   int       `json:"points_earned"`
	PointsRedeemed int       `json:"points_redeemed"`
	PeriodLabel    string    `json:"period_label"`
	MentorNote     string    `json:"mentor_note"`
	CreatedBy      uint64    `json:"created_by"`
	CreatedAt      time.Time `json:"created_at"`
	UpdatedAt      time.Time `json:"updated_at"`
}

type PeriodicalTestRecord struct {
	ID            uint64    `json:"id"`
	StudentUserID uint64    `json:"student_user_id"`
	TestName      string    `json:"test_name"`
	Subject       string    `json:"subject"`
	MarksObtained float64   `json:"marks_obtained"`
	MaxMarks      float64   `json:"max_marks"`
	Percentage    float64   `json:"percentage"`
	MentorRemark  string    `json:"mentor_remark"`
	CreatedBy     uint64    `json:"created_by"`
	CreatedAt     time.Time `json:"created_at"`
	UpdatedAt     time.Time `json:"updated_at"`
}

type SemesterResultRecord struct {
	ID             uint64    `json:"id"`
	StudentUserID  uint64    `json:"student_user_id"`
	Semester       int       `json:"semester"`
	GPA            float64   `json:"gpa"`
	CGPA           float64   `json:"cgpa"`
	SubjectsFailed int       `json:"subjects_failed"`
	AnalysisNote   string    `json:"analysis_note"`
	CreatedBy      uint64    `json:"created_by"`
	CreatedAt      time.Time `json:"created_at"`
	UpdatedAt      time.Time `json:"updated_at"`
}

// UpdateRemarkRequest is shared across read+remark modules so mentors can update only their remark.
type UpdateRemarkRequest struct {
	Remark string `json:"remark"`
}

// ============================================================================
// Six Mandatory Full-CRUD Modules (Modules 09, 10, 13, 16, 20, 21)
// ============================================================================

type CounsellingRecord struct {
	ID             uint64    `json:"id"`
	StudentUserID  uint64    `json:"student_user_id"`
	CounselDate    string    `json:"counsel_date"`
	Category       string    `json:"category"`
	Notes          string    `json:"notes"`
	FollowupAction string    `json:"followup_action"`
	CreatedBy      uint64    `json:"created_by"`
	CreatedAt      time.Time `json:"created_at"`
	UpdatedAt      time.Time `json:"updated_at"`
}

type CounsellingRequest struct {
	CounselDate    string `json:"counsel_date" binding:"required"`
	Category       string `json:"category" binding:"required"`
	Notes          string `json:"notes" binding:"required"`
	FollowupAction string `json:"followup_action"`
}

type ParentCommunicationRecord struct {
	ID            uint64    `json:"id"`
	StudentUserID uint64    `json:"student_user_id"`
	ContactDate   string    `json:"contact_date"`
	Mode          string    `json:"mode"`
	Summary       string    `json:"summary"`
	Outcome       string    `json:"outcome"`
	CreatedBy     uint64    `json:"created_by"`
	CreatedAt     time.Time `json:"created_at"`
	UpdatedAt     time.Time `json:"updated_at"`
}

type ParentCommunicationRequest struct {
	ContactDate string `json:"contact_date" binding:"required"`
	Mode        string `json:"mode" binding:"required"`
	Summary     string `json:"summary" binding:"required"`
	Outcome     string `json:"outcome"`
}

type ArrearFollowupRecord struct {
	ID             uint64    `json:"id"`
	StudentUserID  uint64    `json:"student_user_id"`
	SubjectCode    string    `json:"subject_code"`
	SubjectName    string    `json:"subject_name"`
	Attempts       int       `json:"attempts"`
	Plan           string    `json:"plan"`
	FollowupStatus string    `json:"followup_status"`
	CreatedBy      uint64    `json:"created_by"`
	CreatedAt      time.Time `json:"created_at"`
	UpdatedAt      time.Time `json:"updated_at"`
}

type ArrearFollowupRequest struct {
	SubjectCode    string `json:"subject_code" binding:"required"`
	SubjectName    string `json:"subject_name" binding:"required"`
	Attempts       int    `json:"attempts" binding:"required,min=1"`
	Plan           string `json:"plan" binding:"required"`
	FollowupStatus string `json:"followup_status" binding:"required"`
}

type MeetingMinuteRecord struct {
	ID            uint64    `json:"id"`
	StudentUserID uint64    `json:"student_user_id"`
	MeetingDate   string    `json:"meeting_date"`
	Agenda        string    `json:"agenda"`
	Minutes       string    `json:"minutes"`
	NextAction    string    `json:"next_action"`
	CreatedBy     uint64    `json:"created_by"`
	CreatedAt     time.Time `json:"created_at"`
	UpdatedAt     time.Time `json:"updated_at"`
}

type MeetingMinuteRequest struct {
	MeetingDate string `json:"meeting_date" binding:"required"`
	Agenda      string `json:"agenda" binding:"required"`
	Minutes     string `json:"minutes" binding:"required"`
	NextAction  string `json:"next_action"`
}

type CareerGoalRecord struct {
	ID            uint64    `json:"id"`
	StudentUserID uint64    `json:"student_user_id"`
	GoalType      string    `json:"goal_type"`
	Description   string    `json:"description"`
	TargetDate    *string   `json:"target_date"`
	Milestone     string    `json:"milestone"`
	GoalStatus    string    `json:"goal_status"`
	CreatedBy     uint64    `json:"created_by"`
	CreatedAt     time.Time `json:"created_at"`
	UpdatedAt     time.Time `json:"updated_at"`
}

type CareerGoalRequest struct {
	GoalType    string `json:"goal_type" binding:"required"`
	Description string `json:"description" binding:"required"`
	TargetDate  string `json:"target_date"`
	Milestone   string `json:"milestone"`
	GoalStatus  string `json:"goal_status" binding:"required"`
}

type DevelopmentPlanRecord struct {
	ID              uint64    `json:"id"`
	StudentUserID   uint64    `json:"student_user_id"`
	Title           string    `json:"title"`
	Description     string    `json:"description"`
	TargetDate      *string   `json:"target_date"`
	ProgressPercent int       `json:"progress_percent"`
	PlanStatus      string    `json:"plan_status"`
	CreatedBy       uint64    `json:"created_by"`
	CreatedAt       time.Time `json:"created_at"`
	UpdatedAt       time.Time `json:"updated_at"`
}

type DevelopmentPlanRequest struct {
	Title           string `json:"title" binding:"required"`
	Description     string `json:"description"`
	TargetDate      string `json:"target_date"`
	ProgressPercent int    `json:"progress_percent" binding:"min=0,max=100"`
	PlanStatus      string `json:"plan_status" binding:"required"`
}

// ============================================================================
// Workflow & Additional Dossier Modules (Modules 08, 11, 14, 15, 17, 18, 19)
// ============================================================================

type SlowLearnerRecord struct {
	ID                 uint64    `json:"id"`
	StudentUserID      uint64    `json:"student_user_id"`
	Reason             string    `json:"reason"`
	IdentificationDate string    `json:"identification_date"`
	SupportPlan        string    `json:"support_plan"`
	ReviewDate         *string   `json:"review_date"`
	RecordStatus       string    `json:"record_status"`
	CreatedBy          uint64    `json:"created_by"`
	CreatedAt          time.Time `json:"created_at"`
	UpdatedAt          time.Time `json:"updated_at"`
}

type SlowLearnerRequest struct {
	Reason             string `json:"reason" binding:"required"`
	IdentificationDate string `json:"identification_date" binding:"required"`
	SupportPlan        string `json:"support_plan" binding:"required"`
	ReviewDate         string `json:"review_date"`
	RecordStatus       string `json:"record_status" binding:"required"`
}

type ParentalVisitRecord struct {
	ID            uint64    `json:"id"`
	StudentUserID uint64    `json:"student_user_id"`
	VisitDate     string    `json:"visit_date"`
	VisitorName   string    `json:"visitor_name"`
	Relation      string    `json:"relation"`
	Purpose       string    `json:"purpose"`
	Remarks       string    `json:"remarks"`
	CreatedBy     uint64    `json:"created_by"`
	CreatedAt     time.Time `json:"created_at"`
	UpdatedAt     time.Time `json:"updated_at"`
}

type ParentalVisitRequest struct {
	VisitDate   string `json:"visit_date" binding:"required"`
	VisitorName string `json:"visitor_name" binding:"required"`
	Relation    string `json:"relation" binding:"required"`
	Purpose     string `json:"purpose" binding:"required"`
	Remarks     string `json:"remarks"`
}

type AchievementRecord struct {
	ID              uint64    `json:"id"`
	StudentUserID   uint64    `json:"student_user_id"`
	Title           string    `json:"title"`
	AchievementDate string    `json:"achievement_date"`
	Level           string    `json:"level"`
	Description     string    `json:"description"`
	CreatedBy       uint64    `json:"created_by"`
	CreatedAt       time.Time `json:"created_at"`
	UpdatedAt       time.Time `json:"updated_at"`
}

type AchievementRequest struct {
	Title           string `json:"title" binding:"required"`
	AchievementDate string `json:"achievement_date" binding:"required"`
	Level           string `json:"level" binding:"required"`
	Description     string `json:"description"`
}

type InternshipRecord struct {
	ID              uint64    `json:"id"`
	StudentUserID   uint64    `json:"student_user_id"`
	Company         string    `json:"company"`
	RoleTitle       string    `json:"role_title"`
	StartDate       string    `json:"start_date"`
	EndDate         *string   `json:"end_date"`
	PlacementStatus string    `json:"placement_status"`
	CreatedBy       uint64    `json:"created_by"`
	CreatedAt       time.Time `json:"created_at"`
	UpdatedAt       time.Time `json:"updated_at"`
}

type InternshipRequest struct {
	Company         string `json:"company" binding:"required"`
	RoleTitle       string `json:"role_title" binding:"required"`
	StartDate       string `json:"start_date" binding:"required"`
	EndDate         string `json:"end_date"`
	PlacementStatus string `json:"placement_status" binding:"required"`
}

type DressCodeRecord struct {
	ID             uint64    `json:"id"`
	StudentUserID  uint64    `json:"student_user_id"`
	IncidentDate   string    `json:"incident_date"`
	Observation    string    `json:"observation"`
	ActionTaken    string    `json:"action_taken"`
	FollowupStatus string    `json:"followup_status"`
	CreatedBy      uint64    `json:"created_by"`
	CreatedAt      time.Time `json:"created_at"`
	UpdatedAt      time.Time `json:"updated_at"`
}

type DressCodeRequest struct {
	IncidentDate   string `json:"incident_date" binding:"required"`
	Observation    string `json:"observation" binding:"required"`
	ActionTaken    string `json:"action_taken"`
	FollowupStatus string `json:"followup_status" binding:"required"`
}

type DisciplineRecord struct {
	ID             uint64    `json:"id"`
	StudentUserID  uint64    `json:"student_user_id"`
	IncidentDate   string    `json:"incident_date"`
	Severity       string    `json:"severity"`
	Description    string    `json:"description"`
	ActionTaken    string    `json:"action_taken"`
	FollowupStatus string    `json:"followup_status"`
	CreatedBy      uint64    `json:"created_by"`
	CreatedAt      time.Time `json:"created_at"`
	UpdatedAt      time.Time `json:"updated_at"`
}

type DisciplineRequest struct {
	IncidentDate   string `json:"incident_date" binding:"required"`
	Severity       string `json:"severity" binding:"required"`
	Description    string `json:"description" binding:"required"`
	ActionTaken    string `json:"action_taken"`
	FollowupStatus string `json:"followup_status" binding:"required"`
}

type ScholarshipRecord struct {
	ID            uint64    `json:"id"`
	StudentUserID uint64    `json:"student_user_id"`
	SchemeName    string    `json:"scheme_name"`
	Amount        float64   `json:"amount"`
	PeriodLabel   string    `json:"period_label"`
	DocsStatus    string    `json:"docs_status"`
	MentorNote    string    `json:"mentor_note"`
	CreatedBy     uint64    `json:"created_by"`
	CreatedAt     time.Time `json:"created_at"`
	UpdatedAt     time.Time `json:"updated_at"`
}

type ScholarshipRequest struct {
	SchemeName  string  `json:"scheme_name" binding:"required"`
	Amount      float64 `json:"amount" binding:"min=0"`
	PeriodLabel string  `json:"period_label" binding:"required"`
	DocsStatus  string  `json:"docs_status" binding:"required"`
	MentorNote  string  `json:"mentor_note"`
}

