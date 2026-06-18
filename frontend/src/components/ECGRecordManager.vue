<template>
  <div class="record-manager h-full flex flex-col bg-gray-900/40 rounded-lg border border-gray-800 overflow-hidden">
    <!-- Header -->
    <div class="p-4 border-b border-gray-800 bg-gray-900/60">
      <div class="flex items-center justify-between">
        <h2 class="text-lg font-semibold text-emerald-400 flex items-center gap-2">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          心电记录管理
        </h2>
        <div class="flex items-center gap-2">
          <span class="text-sm text-gray-400">共 {{ recordStore.totalRecords }} 条记录</span>
          <button
            @click="handleSaveCurrent"
            :disabled="!ecgStore.ecgData || isSaving"
            :class="[
              'px-3 py-1.5 rounded text-sm font-medium transition-all',
              !ecgStore.ecgData || isSaving
                ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white',
            ]"
          >
            {{ isSaving ? '保存中...' : '保存当前分析' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Filter Section -->
    <div class="p-4 border-b border-gray-800 bg-gray-900/30">
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
        <!-- Search -->
        <div>
          <label class="text-xs text-gray-400 mb-1 block">搜索</label>
          <input
            type="text"
            :value="recordStore.filters.search || ''"
            @input="recordStore.setFilter('search', ($event.target as HTMLInputElement).value || undefined)"
            placeholder="搜索诊断或备注..."
            class="w-full px-3 py-1.5 bg-gray-800 border border-gray-700 rounded text-sm text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500"
          />
        </div>

        <!-- Lead Filter -->
        <div>
          <label class="text-xs text-gray-400 mb-1 block">导联</label>
          <select
            :value="recordStore.filters.leadName || ''"
            @change="recordStore.setFilter('leadName', ($event.target as HTMLSelectElement).value || undefined)"
            class="w-full px-3 py-1.5 bg-gray-800 border border-gray-700 rounded text-sm text-white focus:outline-none focus:border-emerald-500"
          >
            <option value="">全部导联</option>
            <option v-for="lead in LEAD_NAMES" :key="lead" :value="lead">{{ lead }}</option>
          </select>
        </div>

        <!-- Diagnosis Category -->
        <div>
          <label class="text-xs text-gray-400 mb-1 block">诊断分类</label>
          <select
            :value="recordStore.filters.diagnosisCategory || ''"
            @change="recordStore.setFilter('diagnosisCategory', ($event.target as HTMLSelectElement).value || undefined)"
            class="w-full px-3 py-1.5 bg-gray-800 border border-gray-700 rounded text-sm text-white focus:outline-none focus:border-emerald-500"
          >
            <option value="">全部分类</option>
            <option v-for="cat in recordStore.diagnosisCategories" :key="cat" :value="cat">
              {{ recordStore.getCategoryLabel(cat) }}
            </option>
          </select>
        </div>

        <!-- Min Heart Rate -->
        <div>
          <label class="text-xs text-gray-400 mb-1 block">最低心率 (BPM)</label>
          <input
            type="number"
            min="30"
            max="200"
            :value="recordStore.filters.minHeartRate || ''"
            @input="handleMinHeartRateChange"
            placeholder="30"
            class="w-full px-3 py-1.5 bg-gray-800 border border-gray-700 rounded text-sm text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500"
          />
        </div>

        <!-- Max Heart Rate -->
        <div>
          <label class="text-xs text-gray-400 mb-1 block">最高心率 (BPM)</label>
          <input
            type="number"
            min="30"
            max="200"
            :value="recordStore.filters.maxHeartRate || ''"
            @input="handleMaxHeartRateChange"
            placeholder="200"
            class="w-full px-3 py-1.5 bg-gray-800 border border-gray-700 rounded text-sm text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      <div class="flex justify-end mt-3">
        <button
          @click="recordStore.resetFilters()"
          class="px-3 py-1 text-xs text-gray-400 hover:text-white transition-colors"
        >
          重置筛选
        </button>
      </div>
    </div>

    <!-- Record List -->
    <div class="flex-1 flex overflow-hidden">
      <!-- List Panel -->
      <div class="w-1/2 border-r border-gray-800 flex flex-col">
        <div class="flex-1 overflow-y-auto">
          <div v-if="recordStore.isLoadingList" class="flex items-center justify-center h-full py-8">
            <div class="animate-spin rounded-full h-6 w-6 border-b-2 border-emerald-500" />
            <span class="ml-3 text-gray-400 text-sm">加载中...</span>
          </div>
          <div v-else-if="recordStore.filteredRecords.length === 0" class="flex items-center justify-center h-full py-8">
            <p class="text-gray-500 text-sm">暂无记录</p>
          </div>
          <div v-else class="divide-y divide-gray-800">
            <div
              v-for="record in recordStore.filteredRecords"
              :key="record.id"
              @click="selectRecord(record.id)"
              :class="[
                'p-3 cursor-pointer transition-all',
                recordStore.selectedRecordId === record.id
                  ? 'bg-emerald-900/20 border-l-2 border-emerald-500'
                  : 'hover:bg-gray-800/50 border-l-2 border-transparent',
              ]"
            >
              <div class="flex items-start justify-between">
                <div class="flex-1 min-w-0">
                  <div class="flex items-center gap-2 mb-1">
                    <span class="text-sm font-medium text-white">导联 {{ record.leadName }}</span>
                    <span
                      :class="[
                        'px-2 py-0.5 rounded text-xs border',
                        recordStore.getCategoryColorClass(record.diagnosisCategory),
                      ]"
                    >
                      {{ recordStore.getCategoryLabel(record.diagnosisCategory) }}
                    </span>
                  </div>
                  <div class="text-xs text-gray-400 mb-1">
                    心率: <span class="text-cyan-400">{{ record.heartRate.toFixed(0) }} BPM</span>
                  </div>
                  <div class="text-xs text-gray-500 truncate">{{ record.rhythmDiagnosis }}</div>
                  <div v-if="record.note" class="text-xs text-gray-500 mt-1 truncate">
                    备注: {{ record.note }}
                  </div>
                </div>
                <div class="text-right ml-3 shrink-0">
                  <div class="text-xs text-gray-500">{{ recordStore.formatDate(record.createdAt) }}</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Pagination -->
        <div v-if="recordStore.totalRecords > 0" class="p-3 border-t border-gray-800 bg-gray-900/40">
          <div class="flex items-center justify-between">
            <span class="text-xs text-gray-400">
              第 {{ recordStore.page + 1 }} / {{ recordStore.totalPages }} 页
            </span>
            <div class="flex gap-1">
              <button
                @click="recordStore.setPage(recordStore.page - 1)"
                :disabled="recordStore.page === 0"
                :class="[
                  'px-2 py-1 rounded text-xs',
                  recordStore.page === 0
                    ? 'bg-gray-800 text-gray-600 cursor-not-allowed'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600',
                ]"
              >
                上一页
              </button>
              <button
                @click="recordStore.setPage(recordStore.page + 1)"
                :disabled="recordStore.page >= recordStore.totalPages - 1"
                :class="[
                  'px-2 py-1 rounded text-xs',
                  recordStore.page >= recordStore.totalPages - 1
                    ? 'bg-gray-800 text-gray-600 cursor-not-allowed'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600',
                ]"
              >
                下一页
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Detail Panel -->
      <div class="w-1/2 flex flex-col overflow-hidden">
        <div v-if="!recordStore.selectedRecordId" class="flex items-center justify-center h-full">
          <p class="text-gray-500 text-sm">选择一条记录查看详情</p>
        </div>
        <div v-else-if="!recordStore.selectedRecord && isLoadingDetail" class="flex items-center justify-center h-full">
          <div class="animate-spin rounded-full h-6 w-6 border-b-2 border-emerald-500" />
          <span class="ml-3 text-gray-400 text-sm">加载详情...</span>
        </div>
        <div v-else-if="recordStore.selectedRecord" class="flex-1 overflow-y-auto p-4 space-y-4">
          <!-- Detail Header -->
          <div class="flex items-start justify-between">
            <div>
              <h3 class="text-lg font-semibold text-white">
                导联 {{ recordStore.selectedRecord.leadName }}
              </h3>
              <p class="text-xs text-gray-500 mt-1">
                {{ recordStore.formatDate(recordStore.selectedRecord.createdAt) }}
              </p>
            </div>
            <div class="flex gap-2">
              <button
                @click="showNoteEditor = !showNoteEditor"
                class="px-2 py-1 text-xs bg-gray-700 hover:bg-gray-600 text-gray-300 rounded transition-colors"
              >
                {{ showNoteEditor ? '取消' : '编辑备注' }}
              </button>
              <button
                @click="handleDelete"
                class="px-2 py-1 text-xs bg-red-900/50 hover:bg-red-800 text-red-300 rounded transition-colors"
              >
                删除
              </button>
            </div>
          </div>

          <!-- Note Editor -->
          <div v-if="showNoteEditor" class="bg-gray-800/50 rounded-lg p-3 border border-gray-700">
            <label class="text-xs text-gray-400 mb-1 block">备注</label>
            <textarea
              v-model="noteText"
              rows="2"
              class="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded text-sm text-white focus:outline-none focus:border-emerald-500 resize-none"
              placeholder="添加备注..."
            />
            <div class="flex justify-end mt-2">
              <button
                @click="handleSaveNote"
                :disabled="isSavingNote"
                :class="[
                  'px-3 py-1 text-xs rounded',
                  isSavingNote
                    ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                    : 'bg-emerald-600 hover:bg-emerald-500 text-white',
                ]"
              >
                {{ isSavingNote ? '保存中...' : '保存备注' }}
              </button>
            </div>
          </div>

          <!-- Diagnosis Badge -->
          <div>
            <span
              :class="[
                'inline-block px-3 py-1 rounded-full text-sm border',
                recordStore.getCategoryColorClass(recordStore.selectedRecord.diagnosisCategory),
              ]"
            >
              {{ recordStore.getCategoryLabel(recordStore.selectedRecord.diagnosisCategory) }}
            </span>
          </div>

          <!-- Note Display -->
          <div v-if="recordStore.selectedRecord.note && !showNoteEditor" class="bg-gray-800/30 rounded-lg p-3 border border-gray-700/50">
            <div class="text-xs text-gray-400 mb-1">备注</div>
            <p class="text-sm text-gray-300">{{ recordStore.selectedRecord.note }}</p>
          </div>

          <!-- HRV Summary -->
          <div class="bg-gray-800/30 rounded-lg p-3 border border-gray-700/50">
            <h4 class="text-sm font-semibold text-cyan-400 mb-3">HRV 分析</h4>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <div class="text-xs text-gray-500">心率</div>
                <div class="text-lg font-semibold text-emerald-400">
                  {{ recordStore.selectedRecord.hrv.heartRate.toFixed(0) }} BPM
                </div>
              </div>
              <div>
                <div class="text-xs text-gray-500">SDNN</div>
                <div class="text-lg font-semibold text-cyan-400">
                  {{ recordStore.selectedRecord.hrv.sdnn.toFixed(1) }} ms
                </div>
              </div>
              <div>
                <div class="text-xs text-gray-500">RMSSD</div>
                <div class="text-lg font-semibold text-yellow-400">
                  {{ recordStore.selectedRecord.hrv.rmssd.toFixed(1) }} ms
                </div>
              </div>
              <div>
                <div class="text-xs text-gray-500">pNN50</div>
                <div class="text-lg font-semibold text-purple-400">
                  {{ recordStore.selectedRecord.hrv.pnn50.toFixed(1) }}%
                </div>
              </div>
            </div>
          </div>

          <!-- Arrhythmia Events -->
          <div class="bg-gray-800/30 rounded-lg p-3 border border-gray-700/50">
            <h4 class="text-sm font-semibold text-red-400 mb-3">心律失常事件</h4>
            <div v-if="recordStore.selectedRecord.arrhythmiaEvents.length === 0" class="text-gray-500 text-sm">
              无异常事件
            </div>
            <div v-else class="space-y-2">
              <div
                v-for="(event, idx) in recordStore.selectedRecord.arrhythmiaEvents"
                :key="idx"
                :class="[
                  'p-2 rounded border text-xs',
                  getEventColorClass(event.eventType),
                ]"
              >
                <div class="flex items-center justify-between">
                  <span class="font-medium">{{ getEventLabel(event.eventType) }}</span>
                  <span class="opacity-70">
                    置信度: {{ (event.confidence * 100).toFixed(0) }}%
                  </span>
                </div>
                <p class="mt-1 opacity-80">{{ event.description }}</p>
              </div>
            </div>
          </div>

          <!-- Signal Info -->
          <div class="bg-gray-800/30 rounded-lg p-3 border border-gray-700/50">
            <h4 class="text-sm font-semibold text-gray-300 mb-3">信号信息</h4>
            <div class="grid grid-cols-2 gap-2 text-xs">
              <div class="text-gray-500">
                采样率: <span class="text-gray-300">{{ recordStore.selectedRecord.lead.samplingRate }} Hz</span>
              </div>
              <div class="text-gray-500">
                时长: <span class="text-gray-300">{{ recordStore.selectedRecord.lead.duration }}s</span>
              </div>
              <div class="text-gray-500">
                采样点数: <span class="text-gray-300">{{ recordStore.selectedRecord.lead.samples.length }}</span>
              </div>
              <div class="text-gray-500">
                R 峰数: <span class="text-gray-300">{{ recordStore.selectedRecord.lead.rPeaks.length }}</span>
              </div>
            </div>
          </div>

          <!-- Diagnosis Summary -->
          <div class="bg-gray-800/30 rounded-lg p-3 border border-gray-700/50">
            <h4 class="text-sm font-semibold text-gray-300 mb-2">诊断摘要</h4>
            <p class="text-sm text-gray-400">{{ recordStore.selectedRecord.rhythmDiagnosis }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Save Confirmation Modal -->
    <div
      v-if="showSaveModal"
      class="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
      @click.self="showSaveModal = false"
    >
      <div class="bg-gray-900 rounded-lg border border-gray-700 p-5 w-full max-w-md mx-4">
        <h3 class="text-lg font-semibold text-white mb-4">保存当前分析</h3>
        <div class="mb-4">
          <label class="text-sm text-gray-400 mb-1 block">添加备注 (可选)</label>
          <textarea
            v-model="saveNoteText"
            rows="3"
            class="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded text-sm text-white focus:outline-none focus:border-emerald-500 resize-none"
            placeholder="例如：患者运动后记录..."
          />
        </div>
        <div class="flex justify-end gap-2">
          <button
            @click="showSaveModal = false"
            class="px-4 py-2 text-sm text-gray-400 hover:text-white transition-colors"
          >
            取消
          </button>
          <button
            @click="confirmSave"
            :disabled="isSaving"
            :class="[
              'px-4 py-2 text-sm rounded',
              isSaving
                ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white',
            ]"
          >
            {{ isSaving ? '保存中...' : '确认保存' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Delete Confirmation Modal -->
    <div
      v-if="showDeleteModal"
      class="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
      @click.self="showDeleteModal = false"
    >
      <div class="bg-gray-900 rounded-lg border border-gray-700 p-5 w-full max-w-md mx-4">
        <h3 class="text-lg font-semibold text-red-400 mb-2">确认删除</h3>
        <p class="text-sm text-gray-400 mb-4">确定要删除这条心电记录吗？此操作无法撤销。</p>
        <div class="flex justify-end gap-2">
          <button
            @click="showDeleteModal = false"
            class="px-4 py-2 text-sm text-gray-400 hover:text-white transition-colors"
          >
            取消
          </button>
          <button
            @click="confirmDelete"
            :disabled="isDeleting"
            :class="[
              'px-4 py-2 text-sm rounded',
              isDeleting
                ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                : 'bg-red-600 hover:bg-red-500 text-white',
            ]"
          >
            {{ isDeleting ? '删除中...' : '确认删除' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted } from 'vue';
import { useRecordStore } from '../store/record';
import { useECGStore } from '../store/ecg';
import { LEAD_NAMES } from '../types';

const recordStore = useRecordStore();
const ecgStore = useECGStore();

const showSaveModal = ref(false);
const showDeleteModal = ref(false);
const showNoteEditor = ref(false);
const isSaving = ref(false);
const isDeleting = ref(false);
const isSavingNote = ref(false);
const isLoadingDetail = ref(false);
const saveNoteText = ref('');
const noteText = ref('');

onMounted(() => {
  recordStore.initialize();
});

watch(() => recordStore.selectedRecordId, (newId) => {
  if (newId) {
    if (recordStore.useBackend) {
      isLoadingDetail.value = true;
      recordStore.loadRecordDetail(newId).finally(() => {
        isLoadingDetail.value = false;
      });
    }
    if (recordStore.selectedRecord) {
      noteText.value = recordStore.selectedRecord.note || '';
    }
    showNoteEditor.value = false;
  }
});

watch(() => recordStore.selectedRecord, (record) => {
  if (record) {
    noteText.value = record.note || '';
  }
});

function handleMinHeartRateChange(event: Event) {
  const value = (event.target as HTMLInputElement).value;
  recordStore.setFilter('minHeartRate', value ? Number(value) : undefined);
}

function handleMaxHeartRateChange(event: Event) {
  const value = (event.target as HTMLInputElement).value;
  recordStore.setFilter('maxHeartRate', value ? Number(value) : undefined);
}

function handleSaveCurrent() {
  if (!ecgStore.ecgData) return;
  saveNoteText.value = '';
  showSaveModal.value = true;
}

async function confirmSave() {
  if (!ecgStore.ecgData || !ecgStore.hrvData) return;

  isSaving.value = true;

  const analysis = {
    lead: ecgStore.ecgData,
    hrv: ecgStore.hrvData,
    arrhythmiaEvents: ecgStore.arrhythmiaEvents,
    rhythmDiagnosis: ecgStore.rhythmDiagnosis,
  };

  const result = await recordStore.saveRecord(analysis, saveNoteText.value || undefined);

  isSaving.value = false;
  showSaveModal.value = false;

  if (result) {
    recordStore.selectRecord(result.id);
  }
}

function selectRecord(recordId: string) {
  recordStore.selectRecord(recordId);
  showNoteEditor.value = false;
}

function handleDelete() {
  showDeleteModal.value = true;
}

async function confirmDelete() {
  if (!recordStore.selectedRecordId) return;

  isDeleting.value = true;
  await recordStore.deleteRecord(recordStore.selectedRecordId);
  isDeleting.value = false;
  showDeleteModal.value = false;
}

async function handleSaveNote() {
  if (!recordStore.selectedRecordId) return;

  isSavingNote.value = true;
  const success = await recordStore.updateRecordNote(
    recordStore.selectedRecordId,
    noteText.value || undefined
  );
  isSavingNote.value = false;

  if (success) {
    showNoteEditor.value = false;
  }
}

function getEventLabel(type: string): string {
  const labels: Record<string, string> = {
    normal: '正常窦性心律',
    tachycardia: '心动过速',
    bradycardia: '心动过缓',
    st_elevation: 'ST 段抬高',
    atrial_fibrillation: '房颤',
    premature_ventricular_contraction: '室性早搏',
  };
  return labels[type] || type;
}

function getEventColorClass(type: string): string {
  const colorMap: Record<string, string> = {
    normal: 'bg-emerald-900/20 border-emerald-700/30 text-emerald-300',
    tachycardia: 'bg-red-900/20 border-red-700/30 text-red-300',
    bradycardia: 'bg-yellow-900/20 border-yellow-700/30 text-yellow-300',
    st_elevation: 'bg-orange-900/20 border-orange-700/30 text-orange-300',
    atrial_fibrillation: 'bg-purple-900/20 border-purple-700/30 text-purple-300',
    premature_ventricular_contraction: 'bg-cyan-900/20 border-cyan-700/30 text-cyan-300',
  };
  return colorMap[type] || 'bg-gray-900/20 border-gray-700/30 text-gray-300';
}
</script>
