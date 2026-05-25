import { DeptInput, DeptMetrics } from '../../types';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:3000';

export interface BatchResult {
  results: DeptMetrics[];
  total: number;
  successful: number;
  failed: number;
  errors?: { deptId: string; error: string }[];
}

export async function uploadAndCalculate(
  file: File,
  onProgress?: (percent: number) => void
): Promise<BatchResult> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        const percent = Math.round((event.loaded / event.total) * 50);
        onProgress(percent);
      }
    };

    reader.onload = async (event) => {
      try {
        const text = event.target?.result as string;
        let inputs: DeptInput[];

        if (file.name.endsWith('.json')) {
          const data = JSON.parse(text);
          inputs = Array.isArray(data) ? data : [data];
        } else if (file.name.endsWith('.csv')) {
          inputs = parseCsvToDeptInputs(text);
        } else {
          throw new Error('Unsupported file type');
        }

        if (onProgress) onProgress(60);

        const response = await fetch(`${API_BASE}/api/calculate-batch`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(inputs),
        });

        if (onProgress) onProgress(90);

        if (!response.ok) {
          throw new Error(`Upload failed: ${response.statusText}`);
        }

        const result: BatchResult = await response.json();

        if (onProgress) onProgress(100);

        resolve(result);
      } catch (err) {
        reject(err);
      }
    };

    reader.onerror = () => {
      reject(new Error('Failed to read file'));
    };

    reader.readAsText(file);
  });
}

function parseCsvToDeptInputs(csvText: string): DeptInput[] {
  const lines = csvText.trim().split('\n');
  if (lines.length < 2) {
    throw new Error('CSV file must have header and at least one data row');
  }

  const header = lines[0].split(',').map((h) => h.trim().toLowerCase());
  const requiredCols = ['deptid', 'arrivaltime', 'starttime', 'endtime'];
  const missing = requiredCols.filter((col) => !header.includes(col));
  if (missing.length > 0) {
    throw new Error(`Missing required columns: ${missing.join(', ')}`);
  }

  const deptMap = new Map<string, DeptInput>();

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',').map((v) => v.trim());
    const row: Record<string, string> = {};
    header.forEach((col, idx) => {
      row[col] = values[idx] || '';
    });

    const deptId = row.deptid;
    if (!deptId) continue;

    if (!deptMap.has(deptId)) {
      deptMap.set(deptId, {
        deptId,
        deptName: row.deptname || deptId,
        events: [],
      });
    }

    deptMap.get(deptId)!.events.push({
      arrivalTime: row.arrivaltime,
      startTime: row.starttime,
      endTime: row.endtime,
    });
  }

  return Array.from(deptMap.values());
}