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
