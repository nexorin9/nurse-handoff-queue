package models

import (
	"encoding/json"
	"time"
)

// HandoffEvent represents a single nursing handover event
type HandoffEvent struct {
	HandoverID   string    `json:"handover_id"`
	NurseID      string    `json:"nurse_id"`
	ArrivalTime  time.Time `json:"arrival_time"`  // Time when the taking-over nurse arrives
	StartTime    time.Time `json:"start_time"`    // Time when handover starts
	EndTime      time.Time `json:"end_time"`      // Time when handover completes
}

// DeptInput represents input data for a department's queue analysis
type DeptInput struct {
	DeptID   string        `json:"dept_id"`
	DeptName string        `json:"dept_name"`
	C        int           `json:"c"`         // Number of nurses on duty
	Events   []HandoffEvent `json:"events"`   // Handover events
}

// DeptMetrics represents queueing theory metrics for a department
type DeptMetrics struct {
	DeptID      string  `json:"dept_id"`
	DeptName    string  `json:"dept_name"`
	Lambda      float64 `json:"lambda"`      // Arrival rate (per hour)
	Mu          float64 `json:"mu"`         // Service rate (per hour)
	C           int     `json:"c"`          // Number of servers (nurses)
	Rho         float64 `json:"rho"`         // Utilization factor
	Lq          float64 `json:"Lq"`          // Average queue length
	WqMinutes   float64 `json:"Wq_minutes"`  // Average waiting time in minutes
	P0          float64 `json:"P0"`          // Probability of zero customers in system
}

// Validate validates the DeptInput data
func (d *DeptInput) Validate() error {
	if d.DeptID == "" {
		return &ValidationError{Field: "dept_id", Message: "department ID cannot be empty"}
	}
	if d.C <= 0 {
		return &ValidationError{Field: "c", Message: "number of nurses must be positive"}
	}
	if len(d.Events) == 0 {
		return &ValidationError{Field: "events", Message: "at least one event is required"}
	}

	for i, e := range d.Events {
		if e.ArrivalTime.After(e.EndTime) || e.StartTime.After(e.EndTime) {
			return &ValidationError{
				Field:   "events",
				Message: "event has invalid timestamp order",
				Index:   i,
			}
		}
	}
	return nil
}

// ValidationError represents a data validation error
type ValidationError struct {
	Field  string
	Message string
	Index  int
}

func (e *ValidationError) Error() string {
	if e.Index >= 0 {
		return e.Field + ": " + e.Message + " (index " + string(rune(e.Index)) + ")"
	}
	return e.Field + ": " + e.Message
}

// ToJSON converts DeptMetrics to JSON bytes
func (m *DeptMetrics) ToJSON() ([]byte, error) {
	return json.MarshalIndent(m, "", "  ")
}