export interface ECGLead {
  leadName: string;
  samplingRate: number;
  duration: number;
  samples: number[];
  rPeaks: RPeak[];
}

export interface RPeak {
  index: number;
  time: number;
  amplitude: number;
}

export interface HRVData {
  heartRate: number;
  sdnn: number;
  rmssd: number;
  pnn50: number;
  nnIntervals: number[];
}

export interface ArrhythmiaEvent {
  eventType: 'normal' | 'tachycardia' | 'bradycardia' | 'st_elevation' | 'atrial_fibrillation' | 'premature_ventricular_contraction';
  confidence: number;
  description: string;
  timestamp: number;
}

export interface ECGAnalysisResponse {
  lead: ECGLead;
  hrv: HRVData;
  arrhythmiaEvents: ArrhythmiaEvent[];
  rhythmDiagnosis: string;
}

export interface ECGAnalysisRequest {
  leadName: string;
  duration: number;
  samplingRate: number;
  heartRate: number;
}

export const DIAGNOSIS_CATEGORIES = [
  'normal',
  'tachycardia',
  'bradycardia',
  'st_elevation',
  'atrial_fibrillation',
  'afib_tachy',
  'premature_ventricular_contraction',
] as const;

export type DiagnosisCategory = typeof DIAGNOSIS_CATEGORIES[number];

export interface ECGRecord {
  id: string;
  createdAt: number;
  leadName: string;
  heartRate: number;
  rhythmDiagnosis: string;
  diagnosisCategory: DiagnosisCategory;
  lead: ECGLead;
  hrv: HRVData;
  arrhythmiaEvents: ArrhythmiaEvent[];
  note?: string;
}

export interface ECGRecordSummary {
  id: string;
  createdAt: number;
  leadName: string;
  heartRate: number;
  rhythmDiagnosis: string;
  diagnosisCategory: DiagnosisCategory;
  note?: string;
}

export interface RecordListResponse {
  total: number;
  records: ECGRecordSummary[];
}

export interface RecordFilterParams {
  leadName?: string;
  diagnosisCategory?: string;
  minHeartRate?: number;
  maxHeartRate?: number;
  search?: string;
  skip?: number;
  limit?: number;
}

export const DIAGNOSIS_CATEGORY_LABELS: Record<DiagnosisCategory, string> = {
  normal: '正常窦性心律',
  tachycardia: '窦性心动过速',
  bradycardia: '窦性心动过缓',
  st_elevation: 'ST 段抬高',
  atrial_fibrillation: '房颤',
  afib_tachy: '快速房颤',
  premature_ventricular_contraction: '室性早搏',
};

export const LEAD_NAMES: string[] = [
  'I', 'II', 'III', 'aVR', 'aVL', 'aVF', 'V1', 'V2', 'V3', 'V4', 'V5', 'V6'
];
