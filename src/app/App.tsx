import { useState } from 'react';
import { AppShell } from '../components/layout/AppShell';
import { ModelLabPage } from '../components/modelLab/ModelLabPage';
import {
  WorkspaceSwitcher,
  type WorkspaceId,
} from '../components/workspace/WorkspaceSwitcher';

export function App() {
  const [activeWorkspace, setActiveWorkspace] = useState<WorkspaceId>('visualEditor');

  return (
    <div className="application-frame">
      <WorkspaceSwitcher
        activeWorkspace={activeWorkspace}
        onWorkspaceChange={setActiveWorkspace}
      />
      <div className="application-workspace">
        {activeWorkspace === 'visualEditor' ? <AppShell /> : <ModelLabPage />}
      </div>
    </div>
  );
}
