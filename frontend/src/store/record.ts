import { defineStore } from 'pinia';
import { ref, computed, watch } from 'vue';
import type {
  ECGRecord,
  ECGRecordSummary,
  RecordFilterParams,
  DiagnosisCategory,
  ECGAnalysisResponse,
} from '../types';
import { DIAGNOSIS_CATEGORIES, DIAGNOSIS_CATEGORY_LABELS } from '../types';

const STORAGE_KEY = 'ecg_records';

function getDiagnosisCategory(analysis: ECGAnalysisResponse): DiagnosisCategory {
  const eventTypes = analysis.arrhythmiaEvents.map((e) => e.eventType);

  if (eventTypes.includes('st_elevation')) {
    return 'st_elevation';
  }
  if (eventTypes.includes('tachycardia') && eventTypes.includes('atrial_fibrillation')) {
    return 'afib_tachy';
  }
  if (eventTypes.includes('tachycardia')) {
    return 'tachycardia';
  }
  if (eventTypes.includes('bradycardia')) {
    return 'bradycardia';
  }
  if (eventTypes.includes('atrial_fibrillation')) {
    return 'atrial_fibrillation';
  }
  if (eventTypes.includes('premature_ventricular_contraction')) {
    return 'premature_ventricular_contraction';
  }
  return 'normal';
}

function generateId(): string {
  return 'record_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

function loadRecordsFromStorage(): ECGRecord[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (e) {
    console.error('Failed to load records from localStorage:', e);
  }
  return [];
}

function saveRecordsToStorage(records: ECGRecord[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch (e) {
    console.error('Failed to save records to localStorage:', e);
  }
}

export const useRecordStore = defineStore('record', () => {
  const records = ref<ECGRecord[]>([]);
  const recordSummaries = ref<ECGRecordSummary[]>([]);
  const totalCount = ref<number>(0);
  const isLoading = ref<boolean>(false);
  const isLoadingList = ref<boolean>(false);
  const selectedRecordId = ref<string | null>(null);
  const useBackend = ref<boolean>(false);
  const backendUrl = ref<string>('http://localhost:8000');

  const filters = ref<RecordFilterParams>({
    leadName: undefined,
    diagnosisCategory: undefined,
    minHeartRate: undefined,
    maxHeartRate: undefined,
    search: undefined,
  });

  const page = ref<number>(0);
  const pageSize = ref<number>(20);

  function initialize() {
    if (!useBackend.value) {
      records.value = loadRecordsFromStorage();
    } else {
      loadRecords();
    }
  }

  async function loadRecords() {
    if (!useBackend.value) return;

    isLoadingList.value = true;
    try {
      const params = new URLSearchParams();
      if (filters.value.leadName) params.append('lead_name', filters.value.leadName);
      if (filters.value.diagnosisCategory) params.append('diagnosis_category', filters.value.diagnosisCategory);
      if (filters.value.minHeartRate !== undefined) params.append('min_heart_rate', String(filters.value.minHeartRate));
      if (filters.value.maxHeartRate !== undefined) params.append('max_heart_rate', String(filters.value.maxHeartRate));
      if (filters.value.search) params.append('search', filters.value.search);
      params.append('skip', String(page.value * pageSize.value));
      params.append('limit', String(pageSize.value));

      const response = await fetch(`${backendUrl.value}/records?${params.toString()}`);
      if (response.ok) {
        const data = await response.json();
        totalCount.value = data.total;
        recordSummaries.value = data.records.map((r: any) => ({
          id: r.id,
          createdAt: r.created_at,
          leadName: r.lead_name,
          heartRate: r.heart_rate,
          rhythmDiagnosis: r.rhythm_diagnosis,
          diagnosisCategory: r.diagnosis_category as DiagnosisCategory,
          note: r.note,
        }));
      }
    } catch (error) {
      console.error('Failed to load records from backend:', error);
    } finally {
      isLoadingList.value = false;
    }
  }

  const filteredRecords = computed<ECGRecordSummary[]>(() => {
    if (useBackend.value) {
      return recordSummaries.value;
    }

    let result = [...records.value];

    if (filters.value.leadName) {
      result = result.filter((r) => r.leadName === filters.value.leadName);
    }

    if (filters.value.diagnosisCategory) {
      result = result.filter((r) => r.diagnosisCategory === filters.value.diagnosisCategory);
    }

    if (filters.value.minHeartRate !== undefined) {
      result = result.filter((r) => r.heartRate >= filters.value.minHeartRate!);
    }

    if (filters.value.maxHeartRate !== undefined) {
      result = result.filter((r) => r.heartRate <= filters.value.maxHeartRate!);
    }

    if (filters.value.search) {
      const searchLower = filters.value.search.toLowerCase();
      result = result.filter(
        (r) =>
          r.rhythmDiagnosis.toLowerCase().includes(searchLower) ||
          (r.note && r.note.toLowerCase().includes(searchLower))
      );
    }

    result.sort((a, b) => b.createdAt - a.createdAt);

    const start = page.value * pageSize.value;
    const end = start + pageSize.value;
    const paginated = result.slice(start, end);

    return paginated.map((r) => ({
      id: r.id,
      createdAt: r.createdAt,
      leadName: r.leadName,
      heartRate: r.heartRate,
      rhythmDiagnosis: r.rhythmDiagnosis,
      diagnosisCategory: r.diagnosisCategory,
      note: r.note,
    }));
  });

  const totalRecords = computed<number>(() => {
    if (useBackend.value) {
      return totalCount.value;
    }

    let result = [...records.value];

    if (filters.value.leadName) {
      result = result.filter((r) => r.leadName === filters.value.leadName);
    }

    if (filters.value.diagnosisCategory) {
      result = result.filter((r) => r.diagnosisCategory === filters.value.diagnosisCategory);
    }

    if (filters.value.minHeartRate !== undefined) {
      result = result.filter((r) => r.heartRate >= filters.value.minHeartRate!);
    }

    if (filters.value.maxHeartRate !== undefined) {
      result = result.filter((r) => r.heartRate <= filters.value.maxHeartRate!);
    }

    if (filters.value.search) {
      const searchLower = filters.value.search.toLowerCase();
      result = result.filter(
        (r) =>
          r.rhythmDiagnosis.toLowerCase().includes(searchLower) ||
          (r.note && r.note.toLowerCase().includes(searchLower))
      );
    }

    return result.length;
  });

  const totalPages = computed<number>(() => {
    return Math.ceil(totalRecords.value / pageSize.value);
  });

  const selectedRecord = computed<ECGRecord | null>(() => {
    if (!selectedRecordId.value) return null;
    return records.value.find((r) => r.id === selectedRecordId.value) || null;
  });

  const diagnosisCategories = computed(() => DIAGNOSIS_CATEGORIES);

  function getCategoryLabel(category: DiagnosisCategory | string): string {
    return DIAGNOSIS_CATEGORY_LABELS[category as DiagnosisCategory] || category;
  }

  function getCategoryColorClass(category: DiagnosisCategory | string): string {
    const colorMap: Record<string, string> = {
      normal: 'text-emerald-400 bg-emerald-900/20 border-emerald-700/30',
      tachycardia: 'text-red-400 bg-red-900/20 border-red-700/30',
      bradycardia: 'text-yellow-400 bg-yellow-900/20 border-yellow-700/30',
      st_elevation: 'text-orange-400 bg-orange-900/20 border-orange-700/30',
      atrial_fibrillation: 'text-purple-400 bg-purple-900/20 border-purple-700/30',
      afib_tachy: 'text-pink-400 bg-pink-900/20 border-pink-700/30',
      premature_ventricular_contraction: 'text-cyan-400 bg-cyan-900/20 border-cyan-700/30',
    };
    return colorMap[category] || 'text-gray-400 bg-gray-900/20 border-gray-700/30';
  }

  async function saveRecord(analysis: ECGAnalysisResponse, note?: string): Promise<ECGRecord | null> {
    isLoading.value = true;

    if (useBackend.value) {
      try {
        const response = await fetch(`${backendUrl.value}/records`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            analysis: {
              lead: {
                lead_name: analysis.lead.leadName,
                sampling_rate: analysis.lead.samplingRate,
                duration: analysis.lead.duration,
                samples: analysis.lead.samples,
                r_peaks: analysis.lead.rPeaks.map((rp) => ({
                  index: rp.index,
                  time: rp.time,
                  amplitude: rp.amplitude,
                })),
              },
              hrv: {
                heart_rate: analysis.hrv.heartRate,
                sdnn: analysis.hrv.sdnn,
                rmssd: analysis.hrv.rmssd,
                pnn50: analysis.hrv.pnn50,
                nn_intervals: analysis.hrv.nnIntervals,
              },
              arrhythmia_events: analysis.arrhythmiaEvents.map((evt) => ({
                event_type: evt.eventType,
                confidence: evt.confidence,
                description: evt.description,
                timestamp: evt.timestamp,
              })),
              rhythm_diagnosis: analysis.rhythmDiagnosis,
            },
            note,
          }),
        });
        const data = await response.json();
        const record: ECGRecord = {
          id: data.id,
          createdAt: data.created_at,
          leadName: data.lead_name,
          heartRate: data.heart_rate,
          rhythmDiagnosis: data.rhythm_diagnosis,
          diagnosisCategory: data.diagnosis_category as DiagnosisCategory,
          lead: {
            leadName: data.lead.lead_name,
            samplingRate: data.lead.sampling_rate,
            duration: data.lead.duration,
            samples: data.lead.samples,
            rPeaks: data.lead.r_peaks.map((rp: any) => ({
              index: rp.index,
              time: rp.time,
              amplitude: rp.amplitude,
            })),
          },
          hrv: {
            heartRate: data.hrv.heart_rate,
            sdnn: data.hrv.sdnn,
            rmssd: data.hrv.rmssd,
            pnn50: data.hrv.pnn50,
            nnIntervals: data.hrv.nn_intervals,
          },
          arrhythmiaEvents: data.arrhythmia_events.map((evt: any) => ({
            eventType: evt.event_type,
            confidence: evt.confidence,
            description: evt.description,
            timestamp: evt.timestamp,
          })),
          note: data.note,
        };
        records.value.push(record);
        isLoading.value = false;
        await loadRecords();
        return record;
      } catch (error) {
        console.error('Backend save record error:', error);
        isLoading.value = false;
        return null;
      }
    } else {
      const record: ECGRecord = {
        id: generateId(),
        createdAt: Date.now(),
        leadName: analysis.lead.leadName,
        heartRate: analysis.hrv.heartRate,
        rhythmDiagnosis: analysis.rhythmDiagnosis,
        diagnosisCategory: getDiagnosisCategory(analysis),
        lead: JSON.parse(JSON.stringify(analysis.lead)),
        hrv: JSON.parse(JSON.stringify(analysis.hrv)),
        arrhythmiaEvents: JSON.parse(JSON.stringify(analysis.arrhythmiaEvents)),
        note,
      };

      records.value.unshift(record);
      saveRecordsToStorage(records.value);
      isLoading.value = false;
      return record;
    }
  }

  async function deleteRecord(recordId: string): Promise<boolean> {
    if (useBackend.value) {
      try {
        const response = await fetch(`${backendUrl.value}/records/${recordId}`, {
          method: 'DELETE',
        });
        if (response.ok) {
          const idx = records.value.findIndex((r) => r.id === recordId);
          if (idx !== -1) {
            records.value.splice(idx, 1);
          }
          if (selectedRecordId.value === recordId) {
            selectedRecordId.value = null;
          }
          await loadRecords();
          return true;
        }
      } catch (error) {
        console.error('Backend delete record error:', error);
      }
      return false;
    } else {
      const idx = records.value.findIndex((r) => r.id === recordId);
      if (idx !== -1) {
        records.value.splice(idx, 1);
        saveRecordsToStorage(records.value);
        if (selectedRecordId.value === recordId) {
          selectedRecordId.value = null;
        }
        return true;
      }
      return false;
    }
  }

  async function updateRecordNote(recordId: string, note: string | undefined): Promise<boolean> {
    if (useBackend.value) {
      try {
        const response = await fetch(`${backendUrl.value}/records/${recordId}/note`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ note }),
        });
        if (response.ok) {
          const record = records.value.find((r) => r.id === recordId);
          if (record) {
            record.note = note;
          }
          await loadRecords();
          return true;
        }
      } catch (error) {
        console.error('Backend update note error:', error);
      }
      return false;
    } else {
      const record = records.value.find((r) => r.id === recordId);
      if (record) {
        record.note = note;
        saveRecordsToStorage(records.value);
        return true;
      }
      return false;
    }
  }

  async function loadRecordDetail(recordId: string): Promise<ECGRecord | null> {
    if (useBackend.value) {
      try {
        const response = await fetch(`${backendUrl.value}/records/${recordId}`);
        if (response.ok) {
          const data = await response.json();
          const record: ECGRecord = {
            id: data.id,
            createdAt: data.created_at,
            leadName: data.lead_name,
            heartRate: data.heart_rate,
            rhythmDiagnosis: data.rhythm_diagnosis,
            diagnosisCategory: data.diagnosis_category as DiagnosisCategory,
            lead: {
              leadName: data.lead.lead_name,
              samplingRate: data.lead.sampling_rate,
              duration: data.lead.duration,
              samples: data.lead.samples,
              rPeaks: data.lead.r_peaks.map((rp: any) => ({
                index: rp.index,
                time: rp.time,
                amplitude: rp.amplitude,
              })),
            },
            hrv: {
              heartRate: data.hrv.heart_rate,
              sdnn: data.hrv.sdnn,
              rmssd: data.hrv.rmssd,
              pnn50: data.hrv.pnn50,
              nnIntervals: data.hrv.nn_intervals,
            },
            arrhythmiaEvents: data.arrhythmia_events.map((evt: any) => ({
              eventType: evt.event_type,
              confidence: evt.confidence,
              description: evt.description,
              timestamp: evt.timestamp,
            })),
            note: data.note,
          };
          const idx = records.value.findIndex((r) => r.id === recordId);
          if (idx !== -1) {
            records.value[idx] = record;
          } else {
            records.value.push(record);
          }
          return record;
        }
      } catch (error) {
        console.error('Backend load record detail error:', error);
      }
      return null;
    } else {
      return records.value.find((r) => r.id === recordId) || null;
    }
  }

  function selectRecord(recordId: string | null) {
    selectedRecordId.value = recordId;
    if (recordId && useBackend.value) {
      loadRecordDetail(recordId);
    }
  }

  function setFilter(key: keyof RecordFilterParams, value: any) {
    (filters.value as any)[key] = value;
    page.value = 0;
    if (useBackend.value) {
      loadRecords();
    }
  }

  function resetFilters() {
    filters.value = {
      leadName: undefined,
      diagnosisCategory: undefined,
      minHeartRate: undefined,
      maxHeartRate: undefined,
      search: undefined,
    };
    page.value = 0;
    if (useBackend.value) {
      loadRecords();
    }
  }

  function setPage(pageNum: number) {
    if (pageNum >= 0 && pageNum < totalPages.value) {
      page.value = pageNum;
      if (useBackend.value) {
        loadRecords();
      }
    }
  }

  function setUseBackend(value: boolean) {
    useBackend.value = value;
    if (value) {
      page.value = 0;
      loadRecords();
    } else {
      records.value = loadRecordsFromStorage();
    }
  }

  function setBackendUrl(url: string) {
    backendUrl.value = url;
  }

  function formatDate(timestamp: number): string {
    const date = new Date(timestamp);
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  }

  return {
    records,
    recordSummaries,
    totalCount,
    isLoading,
    isLoadingList,
    selectedRecordId,
    selectedRecord,
    filters,
    page,
    pageSize,
    useBackend,
    backendUrl,
    filteredRecords,
    totalRecords,
    totalPages,
    diagnosisCategories,
    initialize,
    loadRecords,
    saveRecord,
    deleteRecord,
    updateRecordNote,
    loadRecordDetail,
    selectRecord,
    setFilter,
    resetFilters,
    setPage,
    setUseBackend,
    setBackendUrl,
    getCategoryLabel,
    getCategoryColorClass,
    formatDate,
  };
});
