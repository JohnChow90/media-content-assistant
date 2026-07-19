import type {
  WorkflowRun,
  WorkflowStep,
  WorkflowStepType,
} from '@/lib/types/workflow';
import { emitStoreChange } from './store-events';
import { getFromStorage, setToStorage } from '@/lib/utils/storage';

const STORAGE_KEY = 'cc_workflows';

// StoreKey 已包含 'workflows'

/** 获取所有工作流运行记录 */
export function getWorkflowRuns(): WorkflowRun[] {
  return getFromStorage<WorkflowRun[]>(STORAGE_KEY, []);
}

/** 根据 ID 获取单个工作流运行记录 */
export function getWorkflowRunById(id: string): WorkflowRun | undefined {
  const runs = getWorkflowRuns();
  return runs.find((r) => r.id === id);
}

/** D15: 工作流记录最大保留数量，超过则删除最旧的 */
const MAX_WORKFLOW_RUNS = 50;

/** 创建工作流运行记录 */
export function createWorkflowRun(
  data: Omit<WorkflowRun, 'id' | 'createdAt' | 'updatedAt'>
): WorkflowRun {
  const runs = getWorkflowRuns();
  const now = new Date().toISOString();
  const newRun: WorkflowRun = {
    ...data,
    id: `wf_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    createdAt: now,
    updatedAt: now,
  };
  runs.unshift(newRun);
  // D15: 限制工作流记录数量，超过 MAX_WORKFLOW_RUNS 时删除最旧的。
  // 工作流记录含步骤 result（可能含图片引用/文章内容），不限制会撑爆 localStorage。
  // 保留策略：优先保留未完成的（pending/running），其次按时间倒序保留最新的。
  if (runs.length > MAX_WORKFLOW_RUNS) {
    // 先按状态排序：未完成的在前，已完成的在后；同状态按时间倒序
    runs.sort((a, b) => {
      const aActive = a.status === 'pending' || a.status === 'running';
      const bActive = b.status === 'pending' || b.status === 'running';
      if (aActive !== bActive) return aActive ? -1 : 1;
      return b.createdAt.localeCompare(a.createdAt);
    });
    runs.length = MAX_WORKFLOW_RUNS;
  }
  setToStorage(STORAGE_KEY, runs);
  emitStoreChange('workflows');
  return newRun;
}

/** 更新工作流运行记录 */
export function updateWorkflowRun(
  id: string,
  updates: Partial<Omit<WorkflowRun, 'id' | 'createdAt'>>
): WorkflowRun | undefined {
  const runs = getWorkflowRuns();
  const index = runs.findIndex((r) => r.id === id);
  if (index === -1) return undefined;

  runs[index] = {
    ...runs[index],
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  setToStorage(STORAGE_KEY, runs);
  emitStoreChange('workflows');
  return runs[index];
}

/** 更新工作流中某个步骤的状态 */
export function updateWorkflowStep(
  id: string,
  stepType: WorkflowStepType,
  updates: Partial<WorkflowStep>
): WorkflowRun | undefined {
  const runs = getWorkflowRuns();
  const index = runs.findIndex((r) => r.id === id);
  if (index === -1) return undefined;

  const run = runs[index];
  const stepIndex = run.steps.findIndex((s) => s.type === stepType);
  if (stepIndex === -1) return undefined;

  run.steps[stepIndex] = {
    ...run.steps[stepIndex],
    ...updates,
  };
  run.updatedAt = new Date().toISOString();

  setToStorage(STORAGE_KEY, runs);
  emitStoreChange('workflows');
  return run;
}

/** 删除工作流运行记录 */
export function deleteWorkflowRun(id: string): WorkflowRun[] {
  const runs = getWorkflowRuns();
  const filtered = runs.filter((r) => r.id !== id);
  setToStorage(STORAGE_KEY, filtered);
  emitStoreChange('workflows');
  return filtered;
}

/** 清空所有工作流运行记录 */
export function clearWorkflowRuns(): void {
  setToStorage(STORAGE_KEY, []);
  emitStoreChange('workflows');
}
