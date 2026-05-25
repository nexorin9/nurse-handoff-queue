package queuing

import (
	"testing"
	"time"

	"github.com/xxx/nurse-handoff-queue/pkg/models"
)

func TestFactorial(t *testing.T) {
	tests := []struct {
		n      int
		expect float64
	}{
		{0, 1},
		{1, 1},
		{2, 2},
		{3, 6},
		{4, 24},
		{5, 120},
	}

	for _, tt := range tests {
		got := factorial(tt.n)
		if got != tt.expect {
			t.Errorf("factorial(%d) = %v, want %v", tt.n, got, tt.expect)
		}
	}
}

func TestCalculateUtilization(t *testing.T) {
	tests := []struct {
		name   string
		lambda float64
		mu     float64
		c      int
		want   float64
	}{
		{"normal", 10, 15, 2, 0.333},
		{"overloaded", 40, 15, 2, 1.0}, // capped at 1.0
		{"zero mu", 10, 0, 2, 0},
		{"zero c", 10, 15, 0, 0},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got := calculateUtilization(tt.lambda, tt.mu, tt.c)
			diff := got - tt.want
			if diff < -0.001 || diff > 0.001 {
				t.Errorf("calculateUtilization(%v, %v, %d) = %v, want %v",
					tt.lambda, tt.mu, tt.c, got, tt.want)
			}
		})
	}
}

func TestCalculateP0(t *testing.T) {
	// Test with c=1 (M/M/1)
	p0 := calculateP0(3, 4, 1) // lambda=3, mu=4, c=1, rho=0.75
	if p0 < 0 || p0 > 1 {
		t.Errorf("P0 should be between 0 and 1, got %v", p0)
	}

	// Test overloaded case
	p0Overload := calculateP0(10, 5, 2) // rho = 10/(2*5) = 1.0 >= 1.0
	if p0Overload != 0.0 {
		t.Errorf("overloaded system should have P0=0, got %v", p0Overload)
	}
}

func TestCalculateLq(t *testing.T) {
	// M/M/1 with rho=0.5, Lq = rho^2/(1-rho) = 0.5
	p0 := calculateP0(5, 10, 1) // rho=0.5
	lq := calculateLq(5, 10, 1, p0)
	// Expected Lq = (P0 * r^1 * rho) / (1! * (1-rho)^2)
	// r = 0.5, rho = 0.5, P0 = 0.5
	// Lq = (0.5 * 0.5^1 * 0.5) / (1 * 0.5^2) = 0.125 / 0.25 = 0.5
	if lq < 0.45 || lq > 0.55 {
		t.Errorf("Lq for M/M/1 rho=0.5 should be ~0.5, got %v", lq)
	}
}

func TestProcessDeptData(t *testing.T) {
	input := models.DeptInput{
		DeptID:   "ICU-3",
		DeptName: "ICU三病区",
		C:        2,
		Events: []models.HandoffEvent{
			{
				HandoverID: "H001",
				NurseID:    "N1001",
				ArrivalTime: time.Date(2024, 1, 15, 8, 0, 0, 0, time.UTC),
				StartTime:   time.Date(2024, 1, 15, 8, 2, 0, 0, time.UTC),
				EndTime:     time.Date(2024, 1, 15, 8, 5, 0, 0, time.UTC),
			},
			{
				HandoverID: "H002",
				NurseID:    "N1002",
				ArrivalTime: time.Date(2024, 1, 15, 8, 10, 0, 0, time.UTC),
				StartTime:   time.Date(2024, 1, 15, 8, 12, 0, 0, time.UTC),
				EndTime:     time.Date(2024, 1, 15, 8, 15, 0, 0, time.UTC),
			},
		},
	}

	metrics := ProcessDeptData(input)

	if metrics.DeptID != "ICU-3" {
		t.Errorf("DeptID = %v, want ICU-3", metrics.DeptID)
	}
	if metrics.C != 2 {
		t.Errorf("C = %v, want 2", metrics.C)
	}
	if metrics.Rho < 0 || metrics.Rho > 1 {
		t.Errorf("Rho should be between 0 and 1, got %v", metrics.Rho)
	}
}