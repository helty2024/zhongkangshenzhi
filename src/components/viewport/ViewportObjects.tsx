import { useDesignerStore } from '../../store/designerStore';
import { ViewportMultiTransformControls } from './ViewportMultiTransformControls';
import { ViewportObject } from './ViewportObject';

export function ViewportObjects() {
  const objects = useDesignerStore((state) => state.objects);
  const selectedObjectId = useDesignerStore((state) => state.selectedObjectId);
  const selectedObjectIds = useDesignerStore((state) => state.selectedObjectIds);
  const transformMode = useDesignerStore((state) => state.transformMode);
  const advancedToolsOpen = useDesignerStore((state) => state.advancedToolsOpen);
  const selectObject = useDesignerStore((state) => state.selectObject);
  const visibleObjects = objects.filter((object) => object.visible);
  const selectedObjects = visibleObjects.filter((object) => selectedObjectIds.includes(object.id));
  const hasMultiSelection = selectedObjects.length > 1;
  const showTransformControls = advancedToolsOpen;
  const primaryVisibleSelectedId =
    selectedObjects.find((object) => object.id === selectedObjectId)?.id ??
    selectedObjects[0]?.id ??
    null;

  return (
    <>
      {visibleObjects.map((object) => (
        <ViewportObject
          key={object.id}
          object={object}
          selected={advancedToolsOpen && selectedObjectIds.includes(object.id)}
          primarySelected={
            showTransformControls && !hasMultiSelection && object.id === primaryVisibleSelectedId
          }
          transformMode={transformMode}
          onSelect={selectObject}
        />
      ))}
      {showTransformControls && hasMultiSelection && (
        <ViewportMultiTransformControls
          objects={selectedObjects}
          transformMode={transformMode}
        />
      )}
    </>
  );
}
