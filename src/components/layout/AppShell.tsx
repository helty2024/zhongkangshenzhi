import { DesignerViewport } from '../viewport/DesignerViewport';
import { LeftSidebar } from './LeftSidebar';
import { RightInspector } from './RightInspector';
import { TopToolbar } from './TopToolbar';

export function AppShell() {
  return (
    <div className="app-shell">
      <TopToolbar />
      <div className="workspace">
        <LeftSidebar />
        <main className="viewport-panel" aria-label="3D 视图区">
          <DesignerViewport />
        </main>
        <RightInspector />
      </div>
    </div>
  );
}
