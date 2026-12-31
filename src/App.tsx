import { useEffect } from 'react';
import { useAppStore } from './store/useAppStore';
import { TopBar } from './components/TopBar';
import { PartyPassiveBar } from './components/PartyPassiveBar';
import { LibraryDrawer } from './components/LibraryDrawer';
import { ScriptWorkspace } from './components/ScriptWorkspace';
import { BindingModal } from './components/BindingModal';
import { ConnectionModal } from './components/ConnectionModal';

export function App() {
  const hydrated = useAppStore((s) => s.hydrated);
  const bootstrap = useAppStore((s) => s.bootstrap);
  const flushPendingSave = useAppStore((s) => s.flushPendingSave);
  const showToast = useAppStore((s) => s.showToast);
  const toast = useAppStore((s) => s.toast);
  const mode = useAppStore((s) => s.mode);
  const setMode = useAppStore((s) => s.setMode);
  const libraryOpen = useAppStore((s) => s.libraryOpen);
  const setLibraryOpen = useAppStore((s) => s.setLibraryOpen);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  // Flush pending edits cleanly before closing tab
  useEffect(() => {
    const onBeforeUnload = () => {
      void flushPendingSave();
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [flushPendingSave]);

  // Helpful keyboard shortcuts for DM writing & reading
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void flushPendingSave().then(() => showToast('已保存台本', 'success'));
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        setMode(mode === 'read' ? 'edit' : 'read');
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setLibraryOpen(!libraryOpen);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [flushPendingSave, showToast, mode, setMode, libraryOpen, setLibraryOpen]);

  if (!hydrated) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-[#0b0d12] text-stone-400 text-sm">
        正在加载 DM 台词本…
      </div>
    );
  }

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#0b0d12] text-stone-100">
      <TopBar />
      <PartyPassiveBar />

      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        <LibraryDrawer />
        <ScriptWorkspace />
      </div>

      <BindingModal />
      <ConnectionModal />

      {/* Subtle Floating Toast */}
      {toast && (
        <div
          className={`fixed bottom-14 right-4 z-50 px-3.5 py-2 rounded-xl border text-xs font-medium shadow-xl backdrop-blur-md transition-all ${
            toast.tone === 'success'
              ? 'bg-emerald-950/90 border-emerald-500/45 text-emerald-100'
              : toast.tone === 'warn'
                ? 'bg-rose-950/90 border-rose-500/45 text-rose-100'
                : 'bg-[#171c2b]/95 border-amber-500/40 text-amber-100'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
