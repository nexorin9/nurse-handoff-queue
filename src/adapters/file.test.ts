/**
 * Unit tests for data input adapters
 */

import { readJsonInput, readCsvInput, parseInput } from './index';
import * as fs from 'fs';
import * as path from 'path';

describe('readJsonInput', () => {
  const jsonPath = path.join(__dirname, '../../data/sample-input.json');

  it('should read and parse JSON input correctly', () => {
    const result = readJsonInput(jsonPath);

    expect(result).toHaveLength(3);
    expect(result[0].deptId).toBe('ICU-3');
    expect(result[0].deptName).toBe('ICU三病区');
    expect(result[0].nurseCount).toBe(2);
    expect(result[0].events).toHaveLength(5);
  });

  it('should handle snake_case fields from Golang JSON output', () => {
    const snakeCaseData = {
      dept_id: 'TEST-1',
      dept_name: '测试病区',
      c: 1,
      events: [
        {
          arrival_time: '2024-01-15T08:00:00Z',
          start_time: '2024-01-15T08:02:00Z',
          end_time: '2024-01-15T08:05:00Z',
        },
      ],
    };

    const tempFile = path.join(__dirname, '../../data/test-snake-case.json');
    fs.writeFileSync(tempFile, JSON.stringify(snakeCaseData));

    try {
      const result = readJsonInput(tempFile);
      expect(result[0].deptId).toBe('TEST-1');
      expect(result[0].nurseCount).toBe(1);
      expect(result[0].events[0].arrivalTime).toBeDefined();
    } finally {
      fs.unlinkSync(tempFile);
    }
  });
});

describe('readCsvInput', () => {
  const csvPath = path.join(__dirname, '../../data/sample-input.csv');

  it('should read and parse CSV input correctly', () => {
    const result = readCsvInput(csvPath);

    expect(result).toHaveLength(3);
    expect(result[0].deptId).toBe('ICU-3');
    expect(result[0].deptName).toBe('ICU三病区');
    expect(result[0].nurseCount).toBe(2);
    expect(result[0].events).toHaveLength(3); // 3 events for ICU-3 in CSV
  });

  it('should handle various column name variations', () => {
    const csvContent = `dept_id,deptname,nursecount,arrivaltime,starttime,endtime,nurseid
TEST-1,测试病区,1,2024-01-15T08:00:00Z,2024-01-15T08:02:00Z,2024-01-15T08:05:00Z,N0001`;

    const tempFile = path.join(__dirname, '../../data/test-columns.csv');
    fs.writeFileSync(tempFile, csvContent);

    try {
      const result = readCsvInput(tempFile);
      expect(result[0].deptId).toBe('TEST-1');
      expect(result[0].deptName).toBe('测试病区');
    } finally {
      fs.unlinkSync(tempFile);
    }
  });
});

describe('parseInput', () => {
  const jsonPath = path.join(__dirname, '../../data/sample-input.json');
  const csvPath = path.join(__dirname, '../../data/sample-input.csv');

  it('should auto-detect JSON format by extension', () => {
    const result = parseInput(jsonPath);
    expect(result).toHaveLength(3);
    expect(result[0].deptId).toBe('ICU-3');
  });

  it('should auto-detect CSV format by extension', () => {
    const result = parseInput(csvPath);
    expect(result).toHaveLength(3);
  });

  it('should handle raw object input', () => {
    const rawObj = {
      deptId: 'TEST-RAW',
      deptName: '原始对象测试',
      nurseCount: 2,
      events: [
        {
          arrivalTime: Date.now(),
          startTime: Date.now() + 120000,
          endTime: Date.now() + 300000,
          deptId: 'TEST-RAW',
          nurseId: 'N001',
        },
      ],
    };

    const result = parseInput(rawObj);
    expect(result).toHaveLength(1);
    expect(result[0].deptId).toBe('TEST-RAW');
  });

  it('should handle raw array input', () => {
    const rawArray = [
      {
        deptId: 'TEST-ARR1',
        deptName: '数组元素1',
        nurseCount: 1,
        events: [],
      },
      {
        deptId: 'TEST-ARR2',
        deptName: '数组元素2',
        nurseCount: 2,
        events: [],
      },
    ];

    const result = parseInput(rawArray);
    expect(result).toHaveLength(2);
  });

  it('should throw error for empty CSV', () => {
    const emptyFile = path.join(__dirname, '../../data/test-empty.csv');
    fs.writeFileSync(emptyFile, 'dept_id,dept_name\n');

    try {
      expect(() => readCsvInput(emptyFile)).toThrow('CSV file must have at least a header row and one data row');
    } finally {
      fs.unlinkSync(emptyFile);
    }
  });
});