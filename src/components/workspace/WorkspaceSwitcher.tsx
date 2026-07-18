export type WorkspaceId = 'visualEditor' | 'modelLab';

type WorkspaceSwitcherProps = {
  activeWorkspace: WorkspaceId;
  onWorkspaceChange: (workspace: WorkspaceId) => void;
};

const workspaces: Array<{ id: WorkspaceId; label: string }> = [
  { id: 'visualEditor', label: '产品视觉编辑器' },
  { id: 'modelLab', label: 'AI 模型生成工作站' },
];

export function WorkspaceSwitcher({
  activeWorkspace,
  onWorkspaceChange,
}: WorkspaceSwitcherProps) {
  return (
    <nav className="workspace-switcher" aria-label="工作区切换">
      <div className="workspace-product-name">
        <span className="workspace-product-mark">AI3D</span>
        <strong>AI3D 产品视觉工作台</strong>
      </div>
      <div className="workspace-switcher-tabs" role="tablist">
        {workspaces.map((workspace) => (
          <button
            key={workspace.id}
            type="button"
            role="tab"
            aria-selected={activeWorkspace === workspace.id}
            className={activeWorkspace === workspace.id ? 'active' : ''}
            onClick={() => onWorkspaceChange(workspace.id)}
          >
            {workspace.label}
          </button>
        ))}
      </div>
      <span className="workspace-mock-badge">本地原型</span>
    </nav>
  );
}
