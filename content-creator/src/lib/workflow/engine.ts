/**
 * 工作流引擎（升级版新增）
 *
 * 客户端驱动的工作流状态机：
 * - 创建 WorkflowRun 记录到 localStorage
 * - 按顺序执行 7 个步骤
 * - 每个步骤完成后更新 WorkflowRun
 * - Step 2/4 通过 onChunk 回调实时输出流式内容
 * - 失败时停止并标记，支持重试单个步骤
 */

import type {
  WorkflowRun,
  WorkflowStep,
  WorkflowStepType,
} from '@/lib/types/workflow';
import {
  createWorkflowRun,
  getWorkflowRunById,
  updateWorkflowRun,
  updateWorkflowStep,
} from '@/lib/store/workflows';
import {
  stepGenerateTopic,
  stepGenerateContent,
  stepGenerateImages,
  stepDeAI,
  stepSaveDraft,
  stepCreateSchedule,
  stepSetupPublishReminder,
  type AIConfig,
} from './steps';

/**
 * C23 修复：每个 runId 关联一个 AbortController，cancelWorkflow 时 abort。
 * step 函数当前未透传 signal 到 fetch（架构改动较大，后续优化），
 * 但 abortController 可让流式 reader 提前退出（generate_content 的 reader.read() 循环），
 * 减少不必要的 token 消耗。
 */
const abortControllers = new Map<string, AbortController>();

function getAbortController(runId: string): AbortController {
  let controller = abortControllers.get(runId);
  if (!controller) {
    controller = new AbortController();
    abortControllers.set(runId, controller);
  }
  return controller;
}

/**
 * C25+C26 修复：安全的 workflow 状态更新
 *
 * 原问题：
 * - C25: catch 块里先 updateWorkflowStep 再 updateWorkflowRun，两次写入非原子。
 *   如果第二次写入抛错（QuotaExceededError），会留下 step=failed 但 run=running 的不一致状态。
 * - C26: catch 块里的 updateWorkflowRun/updateWorkflowStep 会二次抛 QuotaExceededError，
 *   冒到 executeNextStep 的调用方，导致 UI 看不到"步骤失败"的提示，只看到"存储配额不足"。
 *
 * 修复策略：
 * - 先更新 run（整体状态优先），再更新 step（细节）。这样即使 step 更新失败，run 已经是 failed。
 * - 两次更新都用 try-catch 包住，失败时 console.error 但不抛错。
 * - 保证 catch 块总能 return，不会二次抛错。
 */
function safeMarkStepFailed(
  runId: string,
  stepType: WorkflowStepType,
  errorMsg: string,
): void {
  try {
    updateWorkflowStep(runId, stepType, {
      status: 'failed',
      error: errorMsg,
      completedAt: new Date().toISOString(),
    });
  } catch (e) {
    if (process.env.NODE_ENV !== 'production') {
      console.error('[workflow] updateWorkflowStep 失败（步骤已失败但状态未写入）:', e);
    }
  }
}

function safeMarkRunFailed(
  runId: string,
  stepType: WorkflowStepType,
  errorMsg: string,
): void {
  try {
    updateWorkflowRun(runId, {
      status: 'failed',
      error: `步骤 ${stepType} 失败: ${errorMsg}`,
    });
  } catch (e) {
    if (process.env.NODE_ENV !== 'production') {
      console.error('[workflow] updateWorkflowRun 失败（run 状态未标记 failed）:', e);
    }
  }
}

function safeMarkRunCancelled(runId: string): void {
  try {
    updateWorkflowRun(runId, { status: 'cancelled' });
  } catch (e) {
    if (process.env.NODE_ENV !== 'production') {
      console.error('[workflow] updateWorkflowRun 失败（run 状态未标记 cancelled）:', e);
    }
  }
}

// ─── 类型定义 ───────────────────────────────────────────────────

export interface WorkflowStartParams {
  /** 起始热点 ID（与 topicId 二选一） */
  hotTopicId?: string;
  /** 已有选题 ID（传入则跳过 generate_topic 步骤，直接从 generate_content 开始） */
  topicId?: string;
  /** 是否生图（默认 true） */
  enableImages?: boolean;
  /** 是否去AI味（默认 true） */
  enableDeAI?: boolean;
  /** 排期日期（YYYY-MM-DD） */
  scheduleDate?: string;
  /** 排期时间（HH:mm） */
  scheduleTime?: string;
  /** AI 配置 */
  aiConfig: AIConfig;
}

export interface StepProgressEvent {
  runId: string;
  stepType: WorkflowStepType;
  status: 'running' | 'completed' | 'failed';
  /** 流式输出时的文本片段 */
  chunk?: string;
  /** 当前完整文本（流式输出时） */
  fullText?: string;
  /** 步骤产出 */
  result?: unknown;
  /** 错误信息 */
  error?: string;
}

export type ProgressCallback = (event: StepProgressEvent) => void;

// ─── 步骤顺序定义 ───────────────────────────────────────────────

/** 完整的 7 步顺序 */
const ALL_STEPS: WorkflowStepType[] = [
  'generate_topic',
  'generate_content',
  'generate_images',
  'de_ai',
  'save_draft',
  'create_schedule',
  'notify_publish',
];

/**
 * 根据启动参数计算实际要执行的步骤
 * （关闭生图/去AI味时跳过对应步骤）
 */
function computeSteps(params: WorkflowStartParams): WorkflowStepType[] {
  const enableImages = params.enableImages ?? true;
  const enableDeAI = params.enableDeAI ?? true;
  // 已有选题时跳过 generate_topic，直接从 generate_content 开始
  const hasExistingTopic = !!params.topicId;

  return ALL_STEPS.filter((step) => {
    if (step === 'generate_topic' && hasExistingTopic) return false;
    if (step === 'generate_images' && !enableImages) return false;
    if (step === 'de_ai' && !enableDeAI) return false;
    return true;
  });
}

/** 获取下一步未完成的步骤 */
function getNextPendingStep(run: WorkflowRun): WorkflowStep | undefined {
  return run.steps.find((s) => s.status === 'pending' || s.status === 'failed');
}

// ─── 引擎实现 ───────────────────────────────────────────────────

/**
 * 启动工作流
 *
 * 创建 WorkflowRun 记录，初始化所有步骤为 pending。
 * 调用方拿到 runId 后，调用 executeNextStep 推进。
 */
export function startWorkflow(params: WorkflowStartParams): string {
  const stepTypes = computeSteps(params);
  const steps: WorkflowStep[] = stepTypes.map((type) => ({
    type,
    status: 'pending',
  }));

  const run = createWorkflowRun({
    status: 'pending',
    currentStep: stepTypes[0],
    hotTopicId: params.hotTopicId,
    topicId: params.topicId,
    steps,
    enableImages: params.enableImages ?? true,
    enableDeAI: params.enableDeAI ?? true,
    scheduleDate: params.scheduleDate,
    scheduleTime: params.scheduleTime,
  });

  return run.id;
}

/**
 * 执行下一步
 *
 * 找到下一个 pending/failed 步骤并执行。
 * 完成后递归调用自身，直到所有步骤完成或失败。
 *
 * @param runId 工作流 ID
 * @param onProgress 进度回调（每个步骤状态变化、流式 chunk 都会回调）
 */
export async function executeNextStep(
  runId: string,
  onProgress?: ProgressCallback,
): Promise<WorkflowRun> {
  const run = getWorkflowRunById(runId);
  if (!run) {
    throw new Error(`工作流 ${runId} 不存在`);
  }

  if (run.status === 'completed' || run.status === 'cancelled') {
    return run;
  }

  // A4: 页面刷新等中断场景下，currentStep 可能停留在 'running' 状态。
  // getNextPendingStep 只找 pending/failed，会跳过 running，导致后续步骤错乱。
  // 这里把所有 running 的步骤重置为 pending，让它们重新执行。
  for (const step of run.steps) {
    if (step.status === 'running') {
      updateWorkflowStep(runId, step.type, {
        status: 'pending',
        startedAt: undefined,
      });
    }
  }

  // 重新读取（上面可能改了 steps）
  const refreshedRun = getWorkflowRunById(runId) ?? run;

  // 标记为运行中
  updateWorkflowRun(runId, { status: 'running' });

  const nextStep = getNextPendingStep(refreshedRun);
  if (!nextStep) {
    // 所有步骤完成
    const finalRun = updateWorkflowRun(runId, { status: 'completed' });
    // C23: 工作流进入终态，清理 AbortController 防止 Map 无限增长
    abortControllers.delete(runId);
    return finalRun!;
  }

  try {
    await executeStep(runId, nextStep.type, refreshedRun, onProgress);
  } catch (error) {
    // A1: 取消导致的 abort 不应标记为 failed
    const isAbort =
      error instanceof Error &&
      (error.name === 'AbortError' ||
        /aborted/i.test(error.message) ||
        /cancelled/i.test(error.message));
    const latestRun = getWorkflowRunById(runId);
    const isCancelled = latestRun?.status === 'cancelled';

    if (isAbort || isCancelled) {
      // 被 cancel 中断，保持 cancelled 状态，不标 failed
      if (!isCancelled) {
        // C26: 用 safe helper 避免 QuotaExceededError 二次抛出
        safeMarkRunCancelled(runId);
      }
      abortControllers.delete(runId); // C23: 清理
      onProgress?.({
        runId,
        stepType: nextStep.type,
        status: 'failed',
        error: '已取消',
      });
      return getWorkflowRunById(runId)!;
    }

    const errorMsg = error instanceof Error ? error.message : String(error);
    // C25: 先更新 run（整体状态优先），再更新 step（细节）。
    // 这样即使 step 更新失败，run 已经是 failed，UI 能正确显示终态。
    // C26: 两次更新都用 safe helper 包住，避免 QuotaExceededError 二次抛错。
    safeMarkRunFailed(runId, nextStep.type, errorMsg);
    safeMarkStepFailed(runId, nextStep.type, errorMsg);
    abortControllers.delete(runId); // C23: 清理
    onProgress?.({
      runId,
      stepType: nextStep.type,
      status: 'failed',
      error: errorMsg,
    });
    return getWorkflowRunById(runId)!;
  }

  // A1: 递归前再次检查是否被取消（用户可能在步骤执行期间点了取消）
  const afterRun = getWorkflowRunById(runId);
  if (afterRun?.status === 'cancelled') {
    return afterRun;
  }

  // 递归执行下一步
  return executeNextStep(runId, onProgress);
}

/**
 * 执行单个步骤
 *
 * A1 修复：
 * - 入口先检查是否已被取消（用户可能在 await 期间点了取消）
 * - 每个 case 内部统一用 latestRun（重新从 localStorage 读取），避免旧快照导致状态不一致
 * - 被 cancel 时抛 AbortError，让上层 executeNextStep 走取消分支而非 failed 分支
 *
 * D14 说明：run 参数实际作为 fallback 使用（getWorkflowRunById 返回 undefined 时兜底），
 * 因此不加 `_` 前缀。删除 run 参数需要改 executeNextStep 的调用方，收益小风险高，保留。
 */
async function executeStep(
  runId: string,
  stepType: WorkflowStepType,
  run: WorkflowRun,
  onProgress?: ProgressCallback,
): Promise<void> {
  // A1: 入口检查取消状态（递归进来时可能已被 cancel）
  // D14: 重新读取 latestRun，不依赖传入的 run 快照
  const latestRunEntry = getWorkflowRunById(runId);
  if (latestRunEntry?.status === 'cancelled') {
    throw new DOMException('工作流已取消', 'AbortError');
  }

  // 标记步骤开始
  updateWorkflowStep(runId, stepType, {
    status: 'running',
    startedAt: new Date().toISOString(),
  });
  updateWorkflowRun(runId, { currentStep: stepType });
  onProgress?.({ runId, stepType, status: 'running' });

  // 辅助：每个 case 内部调用，检查是否被取消
  // 用于在长步骤（如流式生成）的 await 点之后再次确认
  const ensureNotCancelled = () => {
    const latest = getWorkflowRunById(runId);
    if (latest?.status === 'cancelled') {
      throw new DOMException('工作流已取消', 'AbortError');
    }
  };

  const aiConfig =
    (typeof window !== 'undefined'
      ? getAIConfigFromStorage()
      : { apiKey: '' });

  switch (stepType) {
    case 'generate_topic': {
      // A1: 重新读取最新 run，避免用旧快照
      const latestRunT = getWorkflowRunById(runId) ?? run;
      // 已有选题（从选题规划模块启动）则跳过此步
      if (latestRunT.topicId) {
        updateWorkflowStep(runId, stepType, {
          status: 'completed',
          result: { topicId: latestRunT.topicId, skipped: true },
          completedAt: new Date().toISOString(),
        });
        onProgress?.({ runId, stepType, status: 'completed', result: { topicId: latestRunT.topicId } });
        break;
      }
      if (!latestRunT.hotTopicId) throw new Error('缺少 hotTopicId 或 topicId');
      const result = await stepGenerateTopic(latestRunT.hotTopicId, aiConfig);
      ensureNotCancelled(); // A1: await 后检查取消
      updateWorkflowRun(runId, { topicId: result.topicId });
      updateWorkflowStep(runId, stepType, {
        status: 'completed',
        result,
        completedAt: new Date().toISOString(),
      });
      onProgress?.({ runId, stepType, status: 'completed', result });
      break;
    }

    case 'generate_content': {
      const latestRunC = getWorkflowRunById(runId) ?? run;
      if (!latestRunC.topicId) throw new Error('缺少 topicId');
      const content = await stepGenerateContent(
        latestRunC.topicId,
        aiConfig,
        (chunk, fullText) => {
          onProgress?.({ runId, stepType, status: 'running', chunk, fullText });
        },
        getAbortController(runId).signal, // C23: abort 时 fetch 立即终止
      );
      ensureNotCancelled(); // A1: await 后检查取消
      updateWorkflowStep(runId, stepType, {
        status: 'completed',
        result: { contentLength: content.length },
        completedAt: new Date().toISOString(),
      });
      onProgress?.({
        runId,
        stepType,
        status: 'completed',
        fullText: content,
      });
      break;
    }

    case 'generate_images': {
      const latestRunI = getWorkflowRunById(runId) ?? run;
      if (!latestRunI.topicId) throw new Error('缺少 topicId');
      try {
        const result = await stepGenerateImages(latestRunI.topicId, aiConfig);
        ensureNotCancelled(); // A1: await 后检查取消
        // A6 修复：把 base64 图片迁移到 IndexedDB，避免 step.result 撑爆 localStorage。
        // storeImage 把 data:image/xxx 转成 idb://img_xxx 引用，save_draft 用 resolveImageUrl 还原。
        const { migrateDraftImages } = await import('@/lib/utils/image-storage');
        const migrated = await migrateDraftImages({
          coverImage: result.coverImage,
          images: result.images,
        });
        updateWorkflowStep(runId, stepType, {
          status: 'completed',
          result: {
            images: migrated.images,
            coverImage: migrated.coverImage,
            imageCount: result.images.length,
            errors: result.errors,
          },
          completedAt: new Date().toISOString(),
        });
        onProgress?.({ runId, stepType, status: 'completed', result: {
          ...result,
          images: migrated.images,
          coverImage: migrated.coverImage,
        } });
      } catch (err) {
        // A1: 被 cancel 中断时不标 skipped，直接抛出让上层处理
        const isAbort =
          err instanceof Error &&
          (err.name === 'AbortError' ||
            /aborted|cancelled/i.test(err.message));
        const latestForCancel = getWorkflowRunById(runId);
        if (isAbort || latestForCancel?.status === 'cancelled') {
          throw err;
        }
        // 生图失败不阻塞工作流：标记为 skipped，继续往下走
        // 常见原因：用户用的是 DeepSeek 等没有图片生成能力的国内模型
        const msg = err instanceof Error ? err.message : String(err);
        updateWorkflowStep(runId, stepType, {
          status: 'skipped',
          result: {
            images: [],
            coverImage: undefined,
            imageCount: 0,
            errors: [msg],
          },
          completedAt: new Date().toISOString(),
          error: msg,
        });
        onProgress?.({
          runId,
          stepType,
          status: 'completed',
          error: msg,
        });
      }
      break;
    }

    case 'de_ai': {
      const latestRunD = getWorkflowRunById(runId) ?? run;
      if (!latestRunD.topicId) throw new Error('缺少 topicId');
      const content = await stepDeAI(
        latestRunD.topicId,
        aiConfig,
        (chunk, fullText) => {
          onProgress?.({ runId, stepType, status: 'running', chunk, fullText });
        },
        getAbortController(runId).signal, // C23: abort 时 fetch 立即终止
      );
      ensureNotCancelled(); // A1: await 后检查取消
      updateWorkflowStep(runId, stepType, {
        status: 'completed',
        result: { contentLength: content.length },
        completedAt: new Date().toISOString(),
      });
      onProgress?.({
        runId,
        stepType,
        status: 'completed',
        fullText: content,
      });
      break;
    }

    case 'save_draft': {
      // 重新从 localStorage 读取最新 run，避免传入的 run 快照里
      // generate_images 的 result 尚未写入或被覆盖
      const latestRun = getWorkflowRunById(runId);
      if (!latestRun?.topicId) throw new Error('缺少 topicId');

      const imagesStep = latestRun.steps.find(
        (s) => s.type === 'generate_images',
      );
      const imagesResult = imagesStep?.result as
        | {
            images?: import('@/lib/types/workflow').DraftImage[];
            coverImage?: string;
          }
        | undefined;
      const images = imagesResult?.images || [];
      const coverImage = imagesResult?.coverImage;

      // A6 修复：step.result 里存的是 idb:// 引用，传给 stepSaveDraft 前需要还原成 base64
      // （草稿系统内部会再次调用 migrateDraftImages 把 base64 迁回 IndexedDB）
      const { resolveImageUrl } = await import('@/lib/utils/image-storage');
      const resolvedImages = await Promise.all(
        images.map(async (img) => ({
          ...img,
          url: await resolveImageUrl(img.url),
        })),
      );
      const resolvedCoverImage = coverImage ? await resolveImageUrl(coverImage) : undefined;

      // 诊断：图片为空时记录原因，方便排查"草稿箱没图"问题
      if (images.length === 0) {
        if (imagesStep?.status === 'skipped') {
          console.warn(
            '[workflow] generate_images 步骤被跳过，草稿将不含配图。原因:',
            imagesStep.error,
          );
        } else if (!imagesStep) {
          console.warn(
            '[workflow] 未找到 generate_images 步骤（可能被关闭），草稿将不含配图',
          );
        } else {
          console.warn(
            '[workflow] generate_images 步骤未产出图片，草稿将不含配图。step status:',
            imagesStep.status,
          );
        }
      }

      const result = await stepSaveDraft(
        latestRun.topicId,
        runId,
        resolvedImages,
        resolvedCoverImage,
      );
      // B13 修复：先把 draftId 落到工作流记录，再做取消检查
      // 原顺序：ensureNotCancelled 抛错 → updateWorkflowRun 不执行 → 草稿已落库但工作流看不到
      // 新顺序：先登记 → 再检查取消；若被取消，由 executeNextStep 走 cancel 分支
      updateWorkflowRun(runId, { draftId: result.draftId });
      updateWorkflowStep(runId, stepType, {
        status: 'completed',
        result,
        completedAt: new Date().toISOString(),
      });
      ensureNotCancelled(); // A1: await 后检查取消（即使取消，draftId 已登记）
      onProgress?.({ runId, stepType, status: 'completed', result });
      break;
    }

    case 'create_schedule': {
      const latestRunS = getWorkflowRunById(runId) ?? run;
      if (!latestRunS.draftId) throw new Error('缺少 draftId');
      if (!latestRunS.scheduleDate || !latestRunS.scheduleTime) {
        throw new Error('缺少排期日期或时间');
      }
      const result = await stepCreateSchedule(
        latestRunS.draftId,
        latestRunS.scheduleDate,
        latestRunS.scheduleTime,
      );
      // B13 修复（同 save_draft）：先登记 scheduleId，再检查取消
      updateWorkflowRun(runId, { scheduleId: result.scheduleId });
      updateWorkflowStep(runId, stepType, {
        status: 'completed',
        result,
        completedAt: new Date().toISOString(),
      });
      ensureNotCancelled();
      onProgress?.({ runId, stepType, status: 'completed', result });
      break;
    }

    case 'notify_publish': {
      const latestRunN = getWorkflowRunById(runId) ?? run;
      if (!latestRunN.scheduleId) throw new Error('缺少 scheduleId');
      const result = stepSetupPublishReminder(latestRunN.scheduleId);
      updateWorkflowStep(runId, stepType, {
        status: 'completed',
        result,
        completedAt: new Date().toISOString(),
      });
      onProgress?.({ runId, stepType, status: 'completed', result });
      break;
    }
  }
}

/**
 * 重试单个失败步骤
 *
 * 把该步骤状态重置为 pending，然后调用 executeNextStep 推进。
 * 适用于 failed 或 skipped 状态的步骤。
 *
 * A1 修复：重试时清空该步骤产出的依赖字段，避免下游读到旧产出。
 * 例如重试 save_draft 时清空 draftId，重试 create_schedule 时清空 scheduleId。
 *
 * B14 修复：原实现只重置当前步骤，后续 completed 步骤的 result 失效但状态保留。
 * 重跑后留下孤儿数据（新 draftId + 旧 scheduleId）。
 * 现在和 retryFromStep 一样，把当前及之后所有 completed 步骤都重置为 pending，
 * 并清空对应产出字段，让下游用最新数据重新执行。
 */
export async function retryStep(
  runId: string,
  stepType: WorkflowStepType,
  onProgress?: ProgressCallback,
): Promise<WorkflowRun> {
  const run = getWorkflowRunById(runId);
  if (!run) {
    throw new Error(`工作流 ${runId} 不存在`);
  }

  // B14：找到指定步骤的索引，重置当前及之后所有步骤
  const startIdx = run.steps.findIndex((s) => s.type === stepType);
  if (startIdx === -1) {
    throw new Error(`步骤 ${stepType} 不存在`);
  }

  // 收集后续步骤类型，用于清空对应产出字段
  const stepTypes = run.steps.slice(startIdx).map((s) => s.type);
  const resetUpdates: Record<string, undefined> = {};
  if (stepTypes.includes('save_draft')) resetUpdates.draftId = undefined;
  if (stepTypes.includes('create_schedule')) resetUpdates.scheduleId = undefined;
  // 从热点启动时，重试包含 generate_topic 必须清空 topicId
  if (stepTypes.includes('generate_topic') && run.hotTopicId) {
    resetUpdates.topicId = undefined;
  }

  for (let i = startIdx; i < run.steps.length; i++) {
    const step = run.steps[i];
    updateWorkflowStep(runId, step.type, {
      status: 'pending',
      error: undefined,
      startedAt: undefined,
      completedAt: undefined,
      result: undefined,
    });
  }

  updateWorkflowRun(runId, {
    status: 'pending',
    error: undefined,
    ...resetUpdates,
  });

  return executeNextStep(runId, onProgress);
}

/**
 * 从指定步骤开始重试（重置该步及之后所有步骤，无论状态）
 *
 * A3 修复：原实现只重置非 completed 的步骤，导致重试生图后
 * save_draft（completed）不会重跑，草稿仍然没图。
 * 现在改为：指定步骤及之后所有步骤都重置为 pending，并清空对应产出字段，
 * 保证下游步骤用最新数据重新执行。
 *
 * 适用于：某一步失败/跳过后，想从中间某步重新跑完整后续流程。
 */
export async function retryFromStep(
  runId: string,
  stepType: WorkflowStepType,
  onProgress?: ProgressCallback,
): Promise<WorkflowRun> {
  const run = getWorkflowRunById(runId);
  if (!run) {
    throw new Error(`工作流 ${runId} 不存在`);
  }

  // 找到指定步骤的索引
  const startIdx = run.steps.findIndex((s) => s.type === stepType);
  if (startIdx === -1) {
    throw new Error(`步骤 ${stepType} 不存在`);
  }

  // A9 修复：重置该步及之后所有步骤（无论状态），保证下游重新执行
  const resetUpdates: Record<string, undefined> = {};
  // 根据重试起点清空对应的产出字段，避免下游读到旧产出
  // 顺序：generate_topic(topicId) → generate_content → generate_images → de_ai
  //       → save_draft(draftId) → create_schedule(scheduleId) → notify_publish
  const stepTypes = run.steps.slice(startIdx).map((s) => s.type);
  if (stepTypes.includes('save_draft')) resetUpdates.draftId = undefined;
  if (stepTypes.includes('create_schedule')) resetUpdates.scheduleId = undefined;
  // A9 修复：原条件 `&& !run.topicId` 完全反了，导致从热点启动重试 generate_topic 时
  // topicId 不会被清空，generate_topic 直接跳过，热点不会被重新生成新选题。
  // 正确逻辑：
  //   - 从热点启动（hotTopicId 存在、topicId 由 generate_topic 产出）→ 重试 generate_topic 必须清空 topicId
  //   - 从选题启动（topicId 是输入参数）→ 不应重试 generate_topic，即使重试也保留 topicId
  if (stepTypes.includes('generate_topic') && run.hotTopicId) {
    resetUpdates.topicId = undefined;
  }

  for (let i = startIdx; i < run.steps.length; i++) {
    const step = run.steps[i];
    updateWorkflowStep(runId, step.type, {
      status: 'pending',
      error: undefined,
      startedAt: undefined,
      completedAt: undefined,
      result: undefined,
    });
  }

  updateWorkflowRun(runId, {
    status: 'pending',
    error: undefined,
    ...resetUpdates,
  });

  return executeNextStep(runId, onProgress);
}

/**
 * 全流程重试
 *
 * 重置所有步骤为 pending，从头开始重新执行整个工作流。
 * 适用于：工作流失败后想完全重来，或完成后想重新生成。
 *
 * A2 修复：原实现把 topicId 也清空，导致"从选题启动"的工作流
 * （topicId 是输入参数）全流程重试后 generate_content 第一步就抛"缺少 topicId"。
 * 现在保留启动参数（topicId 或 hotTopicId），只清空产出字段。
 *
 * 注意：已保存的草稿/排期不会被删除（可能产生新的草稿）。
 */
export async function retryEntireWorkflow(
  runId: string,
  onProgress?: ProgressCallback,
): Promise<WorkflowRun> {
  const run = getWorkflowRunById(runId);
  if (!run) {
    throw new Error(`工作流 ${runId} 不存在`);
  }

  // 重置所有步骤
  for (const step of run.steps) {
    updateWorkflowStep(runId, step.type, {
      status: 'pending',
      error: undefined,
      startedAt: undefined,
      completedAt: undefined,
      result: undefined,
    });
  }

  // A2: 保留启动参数（topicId 或 hotTopicId），只清空产出字段
  // - 从选题启动：topicId 是输入，必须保留
  // - 从热点启动：hotTopicId 是输入，topicId 是产出，清空让重新生成
  const isFromTopic = !!run.topicId && !run.hotTopicId;
  updateWorkflowRun(runId, {
    status: 'pending',
    error: undefined,
    currentStep: run.steps[0]?.type,
    // 从选题启动时保留 topicId；从热点启动时清空 topicId 让 generate_topic 重新生成
    topicId: isFromTopic ? run.topicId : undefined,
    draftId: undefined,
    scheduleId: undefined,
  });

  return executeNextStep(runId, onProgress);
}

/**
 * 取消工作流
 *
 * B15 修复：原实现只把 run.status 置为 cancelled，
 * 但步骤列表里还可能有 running 状态的步骤，
 * UI 上会显示"已取消的工作流里有一个还在转"的怪状。
 *
 * 现在 cancelWorkflow 同步把所有 running 步骤置为 cancelled，
 * UI 立刻显示终态。executeNextStep 入口的 cancelled 检查仍保留作为兜底。
 */
export function cancelWorkflow(runId: string): WorkflowRun | undefined {
  // C23: abort 进行中的 fetch / stream reader，减少不必要的 token 消耗
  const controller = abortControllers.get(runId);
  if (controller) {
    controller.abort();
    abortControllers.delete(runId);
  }

  const run = getWorkflowRunById(runId);
  if (run) {
    for (const step of run.steps) {
      if (step.status === 'running') {
        updateWorkflowStep(runId, step.type, {
          status: 'cancelled',
          error: '已取消',
          completedAt: new Date().toISOString(),
        });
      }
    }
  }
  const updated = updateWorkflowRun(runId, {
    status: 'cancelled',
    error: '用户取消',
  });

  // 工作流进入终态后清理 controller（防止 Map 无限增长）
  abortControllers.delete(runId);
  return updated;
}

// ─── AI 配置从 localStorage 读取 ────────────────────────────────

/**
 * 从客户端 AI 设置中读取配置
 *
 * 读取当前激活模型的 apiKey / endpoint / modelCode。
 * 如果当前激活的模型没有 apiKey，则尝试找一个有 apiKey 的模型。
 */
function getAIConfigFromStorage(): AIConfig {
  try {
    const raw = localStorage.getItem('cc_ai_settings');
    if (!raw) return { apiKey: '' };

    const settings = JSON.parse(raw);
    const activeModel = settings.models?.find(
      (m: { id: string }) => m.id === settings.activeModelId,
    );

    const model =
      activeModel && activeModel.apiKey
        ? activeModel
        : settings.models?.find(
            (m: { apiKey?: string }) => m.apiKey && m.apiKey.length > 0,
          );

    if (!model) return { apiKey: '' };

    return {
      apiKey: model.apiKey,
      endpoint: model.endpoint,
      model: model.modelCode || model.id,
      // 图片生成专用配置（Pro 升级版新增）
      // 优先用 imageApiKey/imageEndpoint/imageModel
      // 这样工作流配图会用 Agnes 等文生图服务，而不是用文本模型的 key 去调 DALL-E
      imageApiKey: settings.imageApiKey || undefined,
      imageEndpoint: settings.imageEndpoint || undefined,
      imageModel: settings.imageModel || undefined,
    };
  } catch {
    return { apiKey: '' };
  }
}
