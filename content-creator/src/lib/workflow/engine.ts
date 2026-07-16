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
        updateWorkflowRun(runId, { status: 'cancelled' });
      }
      onProgress?.({
        runId,
        stepType: nextStep.type,
        status: 'failed',
        error: '已取消',
      });
      return getWorkflowRunById(runId)!;
    }

    const errorMsg = error instanceof Error ? error.message : String(error);
    updateWorkflowStep(runId, nextStep.type, {
      status: 'failed',
      error: errorMsg,
      completedAt: new Date().toISOString(),
    });
    updateWorkflowRun(runId, {
      status: 'failed',
      error: `步骤 ${nextStep.type} 失败: ${errorMsg}`,
    });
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
 */
async function executeStep(
  runId: string,
  stepType: WorkflowStepType,
  run: WorkflowRun,
  onProgress?: ProgressCallback,
): Promise<void> {
  // A1: 入口检查取消状态（递归进来时可能已被 cancel）
  if (run.status === 'cancelled') {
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
        updateWorkflowStep(runId, stepType, {
          status: 'completed',
          result: {
            images: result.images,
            coverImage: result.coverImage,
            imageCount: result.images.length,
            errors: result.errors,
          },
          completedAt: new Date().toISOString(),
        });
        onProgress?.({ runId, stepType, status: 'completed', result });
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
        images,
        coverImage,
      );
      ensureNotCancelled(); // A1: await 后检查取消
      updateWorkflowRun(runId, { draftId: result.draftId });
      updateWorkflowStep(runId, stepType, {
        status: 'completed',
        result,
        completedAt: new Date().toISOString(),
      });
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
      ensureNotCancelled();
      updateWorkflowRun(runId, { scheduleId: result.scheduleId });
      updateWorkflowStep(runId, stepType, {
        status: 'completed',
        result,
        completedAt: new Date().toISOString(),
      });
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

  // 重置步骤状态
  updateWorkflowStep(runId, stepType, {
    status: 'pending',
    error: undefined,
    startedAt: undefined,
    completedAt: undefined,
    result: undefined,
  });

  // 清空该步骤产出的依赖字段，避免下游读到旧产出导致状态不一致
  const resetUpdates: Record<string, undefined> = {};
  if (stepType === 'save_draft') resetUpdates.draftId = undefined;
  if (stepType === 'create_schedule') resetUpdates.scheduleId = undefined;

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

  // A3: 重置该步及之后所有步骤（无论状态），保证下游重新执行
  const resetUpdates: Record<string, undefined> = {};
  // 根据重试起点清空对应的产出字段，避免下游读到旧产出
  // 顺序：generate_topic(topicId) → generate_content → generate_images → de_ai
  //       → save_draft(draftId) → create_schedule(scheduleId) → notify_publish
  const stepTypes = run.steps.slice(startIdx).map((s) => s.type);
  if (stepTypes.includes('save_draft')) resetUpdates.draftId = undefined;
  if (stepTypes.includes('create_schedule')) resetUpdates.scheduleId = undefined;
  // 注意：topicId 是启动参数（从选题启动时），不能清空
  // generate_topic 产出的 topicId 在从热点启动时需要重新生成，所以重试 generate_topic 时清空
  if (stepTypes.includes('generate_topic') && !run.topicId) {
    // 从热点启动且重试包含 generate_topic，清空让重新生成
    // 但如果 run.topicId 存在且 run.hotTopicId 不存在（从选题启动），保留 topicId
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
 */
export function cancelWorkflow(runId: string): WorkflowRun | undefined {
  return updateWorkflowRun(runId, {
    status: 'cancelled',
    error: '用户取消',
  });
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
