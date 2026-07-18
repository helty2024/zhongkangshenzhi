import { useDesignerStore } from '../../store/designerStore';

export function ModelLoadErrorNotice() {
  const modelLoadErrors = useDesignerStore((state) => state.modelLoadErrors);
  const clearModelLoadError = useDesignerStore((state) => state.clearModelLoadError);
  const errors = Object.entries(modelLoadErrors);

  if (errors.length === 0) return null;

  return (
    <div className="model-load-errors" role="alert" aria-live="assertive">
      {errors.map(([objectId, message]) => (
        <div key={objectId}>
          <span>{message}</span>
          <button
            type="button"
            aria-label="关闭模型加载错误"
            onClick={() => clearModelLoadError(objectId)}
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
