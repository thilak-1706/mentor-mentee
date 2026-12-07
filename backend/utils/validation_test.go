package utils

import "testing"

func TestParsePositiveID(t *testing.T) {
	invalid := []string{"", "   ", "0", "-5", "abc", "12abc"}
	for _, input := range invalid {
		if _, err := ParsePositiveID(input, "studentId"); err == nil {
			t.Errorf("expected error for invalid ID %q, got nil", input)
		}
	}

	valid := map[string]uint64{
		"1":   1,
		"101": 101,
		" 42": 42,
	}
	for input, expected := range valid {
		got, err := ParsePositiveID(input, "studentId")
		if err != nil {
			t.Errorf("unexpected error for %q: %v", input, err)
		}
		if got != expected {
			t.Errorf("expected %d for %q, got %d", expected, input, got)
		}
	}
}

func TestIsValidEnum(t *testing.T) {
	if !IsValidEnum("in_progress", "open", "in_progress", "closed") {
		t.Error("expected in_progress to be valid")
	}
	if IsValidEnum("deleted", "open", "in_progress", "closed") {
		t.Error("expected deleted to be invalid")
	}
}

