package models

// MentorProfileResponse combines user identity, mentor_profiles fields, and active mentee count.
type MentorProfileResponse struct {
	UserID      uint64 `json:"user_id"`
	Name        string `json:"name"`
	Email       string `json:"email"`
	Dept        string `json:"dept"`
	Designation string `json:"designation"`
	Cabin       string `json:"cabin"`
	Phone       string `json:"phone"`
	Bio         string `json:"bio"`
	MenteeCount int    `json:"mentee_count"`
}

// UpdateMentorProfileRequest validates editable fields for PUT /mentors/me.
type UpdateMentorProfileRequest struct {
	Name        string `json:"name" binding:"required"`
	Dept        string `json:"dept" binding:"required"`
	Designation string `json:"designation" binding:"required"`
	Cabin       string `json:"cabin"`
	Phone       string `json:"phone"`
	Bio         string `json:"bio"`
}

// MentorDashboardActivity represents a recent follow-up item on the mentor's dashboard.
type MentorDashboardActivity struct {
	Section     string `json:"section"`
	StudentID   uint64 `json:"student_id"`
	StudentName string `json:"student_name"`
	RegisterNo  string `json:"register_no"`
	Summary     string `json:"summary"`
	ActivityAt  string `json:"activity_at"`
}

// MentorDashboardResponse returns summary counts and recent activity for Screen 2.
type MentorDashboardResponse struct {
	Mentor             MentorProfileResponse     `json:"mentor"`
	TotalMentees       int                       `json:"total_mentees"`
	LowAttendanceCount int                       `json:"low_attendance_count"`
	OpenArrearsCount   int                       `json:"open_arrears_count"`
	RecentActivities   []MentorDashboardActivity `json:"recent_activities"`
}

