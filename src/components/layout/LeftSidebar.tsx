import type { MouseEvent } from 'react';
import { useDesignerStore } from '../../store/designerStore';

export function LeftSidebar() {
  const objects = useDesignerStore((state) => state.objects);
  const selectedObjectIds = useDesignerStore((state) => state.selectedObjectIds);
  const selectObject = useDesignerStore((state) => state.selectObject);
  const deleteObjects = useDesignerStore((state) => state.deleteObjects);
  const toggleObjectVisibility = useDesignerStore((state) => state.toggleObjectVisibility);

  const handleSelect = (objectId: string, event: MouseEvent<HTMLButtonElement>) => {
    selectObject(objectId, event.ctrlKey || event.metaKey || event.shiftKey);
  };

  return (
    <aside className="side-panel left-panel" aria-label="对象列表">
      <div className="panel-header">
        <h2>对象列表</h2>
        <span>{objects.length}</span>
      </div>

      <div className="object-list">
        {objects.map((object) => (
          <div
            key={object.id}
            className={[
              'object-row',
              selectedObjectIds.includes(object.id) ? 'selected' : '',
              object.visible ? '' : 'hidden',
            ].filter(Boolean).join(' ')}
          >
            <button
              type="button"
              className="object-row-main"
              onClick={(event) => handleSelect(object.id, event)}
            >
              <span className={`object-dot ${object.type}`} />
              <span>
                <strong>{object.name}</strong>
                <small>{object.visible ? object.type : `${object.type} · 已隐藏`}</small>
              </span>
            </button>
            <div className="object-row-actions">
              <button type="button" onClick={() => toggleObjectVisibility(object.id)}>
                {object.visible ? '隐藏' : '显示'}
              </button>
              <button type="button" className="danger" onClick={() => deleteObjects([object.id])}>
                删除
              </button>
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
}
