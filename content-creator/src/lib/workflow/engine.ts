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
  /** 起始热点 ID */
  hotTopicId: string;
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

  return ALL_STEPS.filter((step) => {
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

  // 标记为运行中
  updateWorkflowRun(runId, { status: 'running' });

  const nextStep = getNextPendingStep(run);
  if (!nextStep) {
    // 所有步骤完成
    const finalRun = updateWorkflowRun(runId, { status: 'completed' });
    return finalRun!;
  }

  try {
    await executeStep(runId, nextStep.type, run, onProgress);
  } catch (error) {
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

  // 递归执行下一步
  return executeNextStep(runId, onProgress);
}

/**
 * 执行单个步骤
 */
async function executeStep(
  runId: string,
  stepType: WorkflowStepType,
  run: WorkflowRun,
  onProgress?: ProgressCallback,
): Promise<void> {
  // 标记步骤开始
  updateWorkflowStep(runId, stepType, {
    status: 'running',
    startedAt: new Date().toISOString(),
  });
  updateWorkflowRun(runId, { currentStep: stepType });
  onProgress?.({ runId, stepType, status: 'running' });

  const aiConfig = (run as WorkflowRun & { aiConfig?: AIConfig }).aiConfig ||
    (typeof window !== 'undefined'
      ? getAIConfigFromStorage()
      : { apiKey: '' });

  switch (stepType) {
    case 'generate_topic': {
      if (!run.hotTopicId) throw new Error('缺少 hotTopicId');
      const result = await stepGenerateTopic(run.hotTopicId, aiConfig);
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
      if (!run.topicId) throw new Error('缺少 topicId');
      const content = await stepGenerateContent(
        run.topicId,
        aiConfig,
        (chunk, fullText) => {
          onProgress?.({ runId, stepType, status: 'running', chunk, fullText });
        },
      );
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
      if (!run.topicId) throw new Error('缺少 topicId');
      try {
        const result = await stepGenerateImages(run.topicId, aiConfig);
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
      if (!run.topicId) throw new Error('缺少 topicId');
      const content = await stepDeAI(
        run.topicId,
        aiConfig,
        (chunk, fullText) => {
          onProgress?.({ runId, stepType, status: 'running', chunk, fullText });
        },
      );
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
      if (!run.topicId) throw new Error('缺少 topicId');
      // 从上一步的结果中取图片
      const imagesStep = run.steps.find((s) => s.type === 'generate_images');
      const imagesResult = imagesStep?.result as
        | {
            images?: import('@/lib/types/workflow').DraftImage[];
            coverImage?: string;
          }
        | undefined;
      const images = imagesResult?.images || [];
      const coverImage = imagesResult?.coverImage;

      const result = stepSaveDraft(run.topicId, runId, images, coverImage);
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
      if (!run.draftId) throw new Error('缺少 draftId');
      if (!run.scheduleDate || !run.scheduleTime) {
        throw new Error('缺少排期日期或时间');
      }
      const result = stepCreateSchedule(
        run.draftId,
        run.scheduleDate,
        run.scheduleTime,
      );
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
      if (!run.scheduleId) throw new Error('缺少 scheduleId');
      const result = stepSetupPublishReminder(run.scheduleId);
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
  });
  updateWorkflowRun(runId, {
    status: 'pending',
    error: undefined,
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
    };
  } catch {
    return { apiKey: '' };
  }
}
