import { useEffect } from 'react';
import { useDesignerStore } from '../../store/designerStore';

export function ColorPickerPopover() {
  const colorPicker = useDesignerStore((state) => state.colorPicker);
  const objects = useDesignerStore((state) => state.objects);
  const selectedObjectIds = useDesignerStore((state) => state.selectedObjectIds);
  const updateObjectsMaterial = useDesignerStore((state) => state.updateObjectsMaterial);
  const closeColorPicker = useDesignerStore((state) => state.closeColorPicker);

  const object = colorPicker
    ? objects.find((sceneObject) => sceneObject.id === colorPicker.objectId)
    : null;
  const targetIds =
    colorPicker && selectedObjectIds.includes(colorPicker.objectId)
      ? selectedObjectIds
      : colorPicker
        ? [colorPicker.objectId]
        : [];

  useEffect(() => {
    if (!colorPicker) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeColorPicker();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [closeColorPicker, colorPicker]);

  if (!colorPicker || !object) {
    return null;
  }

  const handleColorChange = (color: string) => {
    updateObjectsMaterial(targetIds, { color });
  };

  return (
    <div
      className="color-popover"
      style={{ left: colorPicker.x, top: colorPicker.y }}
      onMouseDown={(event) => event.stopPropagation()}
    >
      <div className="color-popover-header">
        <strong>{targetIds.length > 1 ? `${targetIds.length} 个对象` : object.name}</strong>
        <button type="button" onClick={closeColorPicker} aria-label="关闭颜色选择">
          ×
        </button>
      </div>
      <label>
        <span>颜色</span>
        <input
          type="color"
          value={object.material.color}
          onInput={(event) => handleColorChange(event.currentTarget.value)}
          onChange={(event) => handleColorChange(event.currentTarget.value)}
        />
      </label>
      <code>{object.material.color}</code>
    </div>
  );
}
