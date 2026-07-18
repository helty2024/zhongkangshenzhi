import type {
  GeneratedModelResult,
  ModelGenerationRequest,
} from '../types/modelAsset';
import { mockGenerateModelFromImage } from './mockGenerateModelFromImage';

export type ImageTo3DProviderId = 'mock' | 'meshy' | 'tripo' | 'customBackend';

export type ImageTo3DTaskState =
  | 'queued'
  | 'processing'
  | 'completed'
  | 'failed';

export type ImageTo3DTaskStatus = {
  taskId: string;
  status: ImageTo3DTaskState;
  progress: number;
  message: string;
  error?: string;
};

export type ImageTo3DProvider = {
  createTask(input: ModelGenerationRequest): Promise<ImageTo3DTaskStatus>;
  getTaskStatus(taskId: string): Promise<ImageTo3DTaskStatus>;
  getResult(taskId: string): Promise<GeneratedModelResult>;
};

type MockTaskRecord = ImageTo3DTaskStatus & {
  result?: GeneratedModelResult;
};

const mockTasks = new Map<string, MockTaskRecord>();
const mockTaskCleanupTimers = new Map<string, ReturnType<typeof setTimeout>>();
const mockTaskRetentionMs = 60_000;

const getMockTask = (taskId: string) => {
  const task = mockTasks.get(taskId);

  if (!task) {
    throw new Error(`未找到模型生成任务：${taskId}`);
  }

  return task;
};

const createTaskId = () =>
  globalThis.crypto?.randomUUID?.() ??
  `image-to-3d-${Date.now()}-${Math.random().toString(36).slice(2)}`;

const deleteMockTask = (taskId: string) => {
  const cleanupTimer = mockTaskCleanupTimers.get(taskId);
  if (cleanupTimer) globalThis.clearTimeout(cleanupTimer);
  mockTaskCleanupTimers.delete(taskId);
  mockTasks.delete(taskId);
};

const scheduleMockTaskCleanup = (taskId: string) => {
  const cleanupTimer = globalThis.setTimeout(
    () => deleteMockTask(taskId),
    mockTaskRetentionMs,
  );
  mockTaskCleanupTimers.set(taskId, cleanupTimer);
};

const runMockTask = async (
  taskId: string,
  input: ModelGenerationRequest,
) => {
  try {
    const result = await mockGenerateModelFromImage(input, (nextProgress) => {
      const currentTask = getMockTask(taskId);
      mockTasks.set(taskId, {
        ...currentTask,
        status: 'processing',
        progress: nextProgress.progress,
        message: nextProgress.message,
      });
    });

    const currentTask = getMockTask(taskId);
    mockTasks.set(taskId, {
      ...currentTask,
      status: 'completed',
      progress: 100,
      message: '模型生成完成',
      result,
    });
    scheduleMockTaskCleanup(taskId);
  } catch (error) {
    const currentTask = getMockTask(taskId);
    const message = error instanceof Error ? error.message : '模型生成失败';
    mockTasks.set(taskId, {
      ...currentTask,
      status: 'failed',
      message,
      error: message,
    });
    scheduleMockTaskCleanup(taskId);
  }
};

export const mockImageTo3DProvider: ImageTo3DProvider = {
  async createTask(input) {
    const taskId = createTaskId();
    const task: MockTaskRecord = {
      taskId,
      status: 'queued',
      progress: 4,
      message: '正在创建生成任务',
    };

    mockTasks.set(taskId, task);
    void runMockTask(taskId, input);

    return { ...task };
  },

  async getTaskStatus(taskId) {
    const { result: _result, ...status } = getMockTask(taskId);
    return { ...status };
  },

  async getResult(taskId) {
    const task = getMockTask(taskId);

    if (task.status === 'failed') {
      throw new Error(task.error ?? '模型生成失败');
    }

    if (task.status !== 'completed' || !task.result) {
      throw new Error('模型生成任务尚未完成');
    }

    const result = task.result;
    deleteMockTask(taskId);
    return result;
  },
};

const createBackendProxyPlaceholder = (
  providerId: Exclude<ImageTo3DProviderId, 'mock'>,
): ImageTo3DProvider => {
  const unavailable = (): never => {
    const backendUrl = import.meta.env.VITE_BACKEND_API_BASE_URL?.trim();
    const backendHint = backendUrl
      ? `已配置后端地址 ${backendUrl}，但 ${providerId} 适配器尚未实现。`
      : '请先配置 VITE_BACKEND_API_BASE_URL 并实现后端代理。';

    throw new Error(
      `${providerId} 服务当前不可用。${backendHint}真实服务密钥只能保存在后端。`,
    );
  };

  return {
    async createTask() {
      return unavailable();
    },
    async getTaskStatus() {
      return unavailable();
    },
    async getResult() {
      return unavailable();
    },
  };
};

const providers: Record<ImageTo3DProviderId, ImageTo3DProvider> = {
  mock: mockImageTo3DProvider,
  meshy: createBackendProxyPlaceholder('meshy'),
  tripo: createBackendProxyPlaceholder('tripo'),
  customBackend: createBackendProxyPlaceholder('customBackend'),
};

const providerIds: ImageTo3DProviderId[] = [
  'mock',
  'meshy',
  'tripo',
  'customBackend',
];

const isProviderId = (value: string): value is ImageTo3DProviderId =>
  providerIds.some((providerId) => providerId === value);

const configuredProvider =
  import.meta.env.VITE_IMAGE_TO_3D_PROVIDER?.trim() || 'mock';

export const activeImageTo3DProviderId: ImageTo3DProviderId = isProviderId(
  configuredProvider,
)
  ? configuredProvider
  : 'mock';

const activeProvider = providers[activeImageTo3DProviderId];

export const createImageTo3DTask = (input: ModelGenerationRequest) =>
  activeProvider.createTask(input);

export const getImageTo3DTaskStatus = (taskId: string) =>
  activeProvider.getTaskStatus(taskId);

export const getImageTo3DResult = (taskId: string) =>
  activeProvider.getResult(taskId);
