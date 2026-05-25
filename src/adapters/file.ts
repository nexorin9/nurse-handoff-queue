/**
 * File input adapters for reading handoff data from various sources
 */

import * as fs from 'fs';
import * as path from 'path';
import type { HandoffEvent, DeptInput } from '../types';

/**
 * Parse ISO date string to Unix timestamp in milliseconds
 */
function parseTimestamp(dateStr: string): number {
  return new Date(dateStr).getTime();
}

/**
 * Read and parse JSON input file
 * @param filePath Path to JSON file containing DeptInput array
 * @returns Array of DeptInput objects
 */
export function readJsonInput(filePath: string): DeptInput[] {
  const rawData = fs.readFileSync(filePath, 'utf-8');
  const data = JSON.parse(rawData);

  // Handle single DeptInput or array
  const inputArray = Array.isArray(data) ? data : [data];

  return inputArray.map((dept: any) => {
    // Convert snake_case to camelCase if needed
    const deptId = dept.deptId || dept.dept_id || '';
    const deptName = dept.deptName || dept.dept_name || '';
    const nurseCount = dept.nurseCount || dept.nurse_count || dept.c || 1;
    const events = (dept.events || []).map((e: any) => ({
      arrivalTime: e.arrivalTime || e.arrival_time || parseTimestamp(e.arrival_time || e.arrivalTime),
      startTime: e.startTime || e.start_time || parseTimestamp(e.start_time || e.startTime),
      endTime: e.endTime || e.end_time || parseTimestamp(e.end_time || e.endTime),
      deptId: e.deptId || e.dept_id || deptId,
      nurseId: e.nurseId || e.nurse_id || e.nurseId || '',
    }));

    return {
      deptId,
      deptName,
      nurseCount,
      events,
    };
  });
}

/**
 * Read and parse CSV input file
 * Expected CSV format:
 * dept_id,dept_name,nurse_count,arrival_time,start_time,end_time,nurse_id
 *
 * @param filePath Path to CSV file
 * @returns Array of DeptInput objects
 */
export function readCsvInput(filePath: string): DeptInput[] {
  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.trim().split('\n');

  if (lines.length < 2) {
    throw new Error('CSV file must have at least a header row and one data row');
  }

  const header = lines[0].split(',').map(h => h.trim().toLowerCase());
  const deptMap = new Map<string, DeptInput>();

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',').map(v => v.trim());
    const row: Record<string, string> = {};
    header.forEach((col, idx) => {
      row[col] = values[idx] || '';
    });

    const deptId = row['dept_id'] || row['deptid'] || row['department_id'] || '';
    const deptName = row['dept_name'] || row['deptname'] || row['department_name'] || '';
    const nurseCount = parseInt(row['nurse_count'] || row['nursecount'] || row['c'] || '1', 10);

    if (!deptId) {
      continue;
    }

    if (!deptMap.has(deptId)) {
      deptMap.set(deptId, {
        deptId,
        deptName,
        nurseCount,
        events: [],
      });
    }

    const event: HandoffEvent = {
      arrivalTime: parseTimestamp(row['arrival_time'] || row['arrivaltime']),
      startTime: parseTimestamp(row['start_time'] || row['starttime']),
      endTime: parseTimestamp(row['end_time'] || row['endtime']),
      deptId,
      nurseId: row['nurse_id'] || row['nurseid'] || '',
    };

    deptMap.get(deptId)!.events.push(event);
  }

  return Array.from(deptMap.values());
}

/**
 * Unified interface for parsing input data from any supported format
 * Automatically detects format based on file extension
 *
 * @param data Either a file path string or raw data object
 * @returns Array of DeptInput objects
 */
export function parseInput(data: string | object): DeptInput[] {
  if (typeof data === 'string') {
    const filePath = data;
    const ext = path.extname(filePath).toLowerCase();

    if (ext === '.json' || ext === '.jsonl') {
      return readJsonInput(filePath);
    } else if (ext === '.csv') {
      return readCsvInput(filePath);
    } else {
      // Try JSON first, then CSV
      try {
        return readJsonInput(filePath);
      } catch {
        return readCsvInput(filePath);
      }
    }
  }

  // Raw object/array data
  if (Array.isArray(data)) {
    return data.map((item: any) => {
      if (typeof item === 'string') {
        return parseInput(item)[0];
      }
      return normalizeDeptInput(item);
    });
  }

  return [normalizeDeptInput(data)];
}

/**
 * Normalize DeptInput to ensure consistent field names
 */
function normalizeDeptInput(input: any): DeptInput {
  return {
    deptId: input.deptId || input.dept_id || '',
    deptName: input.deptName || input.dept_name || '',
    nurseCount: input.nurseCount || input.nurse_count || input.c || 1,
    events: (input.events || []).map((e: any) => ({
      arrivalTime: e.arrivalTime || e.arrival_time || e.arrivalTime,
      startTime: e.startTime || e.start_time || e.startTime,
      endTime: e.endTime || e.end_time || e.endTime,
      deptId: e.deptId || e.dept_id || input.deptId || input.dept_id || '',
      nurseId: e.nurseId || e.nurse_id || e.nurseId || '',
    })),
  };
}