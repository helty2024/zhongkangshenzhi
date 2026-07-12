import { useDesignerStore } from '../../store/designerStore';

const axes = ['x', 'y', 'z'] as const;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function RenderSettingsPanel() {
  const lights = useDesignerStore((state) => state.lights);
  const renderSettings = useDesignerStore((state) => state.renderSettings);
  const updateAmbientLightIntensity = useDesignerStore(
    (state) => state.updateAmbientLightIntensity,
  );
  const updateDirectionalLight = useDesignerStore((state) => state.updateDirectionalLight);
  const updateRenderSettings = useDesignerStore((state) => state.updateRenderSettings);
  const ambientLight = lights.find((light) => light.type === 'ambient');
  const directionalLight = lights.find((light) => light.type === 'directional');

  const updateAmbientIntensity = (rawValue: string) => {
    const value = Number.parseFloat(rawValue);

    if (!Number.isNaN(value)) {
      updateAmbientLightIntensity(clamp(value, 0, 3));
    }
  };

  const updateDirectionalIntensity = (rawValue: string) => {
    const value = Number.parseFloat(rawValue);

    if (!Number.isNaN(value)) {
      updateDirectionalLight({ intensity: clamp(value, 0, 5) });
    }
  };

  const updateDirectionalPosition = (axisIndex: number, rawValue: string) => {
    if (!directionalLight) {
      return;
    }

    const value = Number.parseFloat(rawValue);

    if (Number.isNaN(value)) {
      return;
    }

    const nextPosition = [...directionalLight.position] as [number, number, number];
    nextPosition[axisIndex] = value;
    updateDirectionalLight({ position: nextPosition });
  };

  return (
    <section>
      <h3>渲染</h3>

      <div className="inspector-field">
        <label htmlFor="background-color">背景颜色</label>
        <div className="color-row">
          <input
            id="background-color"
            type="color"
            value={renderSettings.backgroundColor}
            onInput={(event) =>
              updateRenderSettings({ backgroundColor: event.currentTarget.value })
            }
            onChange={(event) =>
              updateRenderSettings({ backgroundColor: event.currentTarget.value })
            }
          />
          <code>{renderSettings.backgroundColor}</code>
        </div>
      </div>

      <div className="inspector-field">
        <label htmlFor="shadow-toggle">阴影</label>
        <label className="toggle-row" htmlFor="shadow-toggle">
          <input
            id="shadow-toggle"
            type="checkbox"
            checked={renderSettings.shadowsEnabled}
            onChange={(event) =>
              updateRenderSettings({ shadowsEnabled: event.currentTarget.checked })
            }
          />
          <span>{renderSettings.shadowsEnabled ? '已开启' : '已关闭'}</span>
        </label>
      </div>

      {ambientLight && (
        <div className="inspector-field">
          <label htmlFor="ambient-intensity">环境光强度</label>
          <div className="range-row">
            <input
              id="ambient-intensity"
              type="range"
              min="0"
              max="3"
              step="0.01"
              value={ambientLight.intensity}
              onChange={(event) => updateAmbientIntensity(event.currentTarget.value)}
            />
            <input
              type="number"
              min="0"
              max="3"
              step="0.01"
              value={Number(ambientLight.intensity.toFixed(2))}
              onChange={(event) => updateAmbientIntensity(event.currentTarget.value)}
            />
          </div>
        </div>
      )}

      {directionalLight && (
        <>
          <div className="inspector-field">
            <label htmlFor="directional-intensity">方向光强度</label>
            <div className="range-row">
              <input
                id="directional-intensity"
                type="range"
                min="0"
                max="5"
                step="0.01"
                value={directionalLight.intensity}
                onChange={(event) => updateDirectionalIntensity(event.currentTarget.value)}
              />
              <input
                type="number"
                min="0"
                max="5"
                step="0.01"
                value={Number(directionalLight.intensity.toFixed(2))}
                onChange={(event) => updateDirectionalIntensity(event.currentTarget.value)}
              />
            </div>
          </div>

          <div className="inspector-field">
            <label>方向光位置</label>
            <div className="vector-inputs">
              {axes.map((axis, index) => (
                <label key={axis} className="axis-input">
                  <span>{axis.toUpperCase()}</span>
                  <input
                    type="number"
                    step="0.1"
                    value={Number(directionalLight.position[index].toFixed(2))}
                    onChange={(event) =>
                      updateDirectionalPosition(index, event.currentTarget.value)
                    }
                  />
                </label>
              ))}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
