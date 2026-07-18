import { useEffect, useRef, type ChangeEvent } from 'react';

type ImageUploadPanelProps = {
  previewImage: string | null;
  fileName: string;
  error: string | null;
  disabled: boolean;
  onImageChange: (file: File, dataUrl: string) => void;
  onClear: () => void;
  onError: (message: string) => void;
};

const supportedImageTypes = new Set(['image/png', 'image/jpeg', 'image/webp']);

const readImage = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('无法读取图片文件'));
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('无法读取图片文件'));
        return;
      }

      const image = new Image();
      image.onerror = () => reject(new Error('图片已损坏或格式不受支持'));
      image.onload = () => resolve(reader.result as string);
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

export function ImageUploadPanel({
  previewImage,
  fileName,
  error,
  disabled,
  onImageChange,
  onClear,
  onError,
}: ImageUploadPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const readRequestRef = useRef(0);

  useEffect(
    () => () => {
      readRequestRef.current += 1;
    },
    [],
  );

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;

    if (!supportedImageTypes.has(file.type)) {
      onError('请选择 PNG、JPG 或 WebP 产品渲染图');
      return;
    }

    const requestId = readRequestRef.current + 1;
    readRequestRef.current = requestId;

    try {
      const dataUrl = await readImage(file);
      if (readRequestRef.current === requestId) {
        onImageChange(file, dataUrl);
      }
    } catch (readError) {
      if (readRequestRef.current === requestId) {
        onError(readError instanceof Error ? readError.message : '图片读取失败');
      }
    }
  };

  return (
    <section className="model-lab-section image-upload-panel">
      <div className="model-lab-section-heading">
        <div>
          <span>01</span>
          <h2>产品渲染图</h2>
        </div>
        <small>PNG / JPG / WebP</small>
      </div>

      <input
        ref={inputRef}
        className="visually-hidden"
        type="file"
        accept="image/png,image/jpeg,image/webp"
        disabled={disabled}
        onChange={handleFileChange}
      />

      {previewImage ? (
        <div className="model-source-preview">
          <img src={previewImage} alt="待生成产品渲染图" />
          <div>
            <strong title={fileName}>{fileName}</strong>
            <span>图片已就绪</span>
          </div>
          <div className="model-source-actions">
            <button type="button" disabled={disabled} onClick={() => inputRef.current?.click()}>
              替换
            </button>
            <button type="button" disabled={disabled} onClick={onClear}>
              移除
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          className="model-upload-dropzone"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
        >
          <span className="model-upload-symbol" aria-hidden="true">+</span>
          <strong>上传产品 AI 渲染图</strong>
          <small>使用轮廓清晰、主体完整的单品图片</small>
        </button>
      )}

      {error && <p className="model-lab-error" role="alert">{error}</p>}
    </section>
  );
}
