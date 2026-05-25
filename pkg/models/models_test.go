package models

import (
	"testing"
	"time"
)

func TestHandoffEventValidation(t *testing.T) {
	validEvent := HandoffEvent{
		HandoverID:  "H001",
		NurseID:    "N1001",
		ArrivalTime: time.Date(2024, 1, 15, 8, 0, 0, 0, time.UTC),
		StartTime:   time.Date(2024, 1, 15, 8, 2, 0, 0, time.UTC),
		EndTime:     time.Date(2024, 1, 15, 8, 5, 0, 0, time.UTC),
	}

	if validEvent.ArrivalTime.After(validEvent.EndTime) {
		t.Error("valid event should not fail timestamp order check")
	}
}

func TestDeptInputValidation(t *testing.T) {
	tests := []struct {
		name    string
		input   DeptInput
		wantErr bool
	}{
		{
			name: "valid input",
			input: DeptInput{
				DeptID:   "ICU-3",
				DeptName: "ICU三病区",
				C:        2,
				Events: []HandoffEvent{
					{
						HandoverID:  "H001",
						ArrivalTime: time.Date(2024, 1, 15, 8, 0, 0, 0, time.UTC),
						StartTime:   time.Date(2024, 1, 15, 8, 2, 0, 0, time.UTC),
						EndTime:     time.Date(2024, 1, 15, 8, 5, 0, 0, time.UTC),
					},
				},
			},
			wantErr: false,
		},
		{
			name: "empty dept_id",
			input: DeptInput{
				DeptID: "",
				C:      2,
				Events: []HandoffEvent{},
			},
			wantErr: true,
		},
		{
			name: "zero nurses",
			input: DeptInput{
				DeptID: "ICU-3",
				C:      0,
				Events: []HandoffEvent{},
			},
			wantErr: true,
		},
		{
			name: "no events",
			input: DeptInput{
				DeptID: "ICU-3",
				C:      2,
				Events: []HandoffEvent{},
			},
			wantErr: true,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			err := tt.input.Validate()
			if (err != nil) != tt.wantErr {
				t.Errorf("DeptInput.Validate() error = %v, wantErr %v", err, tt.wantErr)
			}
		})
	}
}

func TestDeptMetricsToJSON(t *testing.T) {
	metrics := DeptMetrics{
		DeptID:      "ICU-3",
		DeptName:    "ICU三病区",
		Lambda:      12.5,
		Mu:          15.0,
		C:           2,
		Rho:         0.42,
		Lq:          0.15,
		WqMinutes:   0.72,
		P0:          0.35,
	}

	jsonBytes, err := metrics.ToJSON()
	if err != nil {
		t.Errorf("DeptMetrics.ToJSON() error = %v", err)
	}

	if len(jsonBytes) == 0 {
		t.Error("DeptMetrics.ToJSON() returned empty bytes")
	}
}