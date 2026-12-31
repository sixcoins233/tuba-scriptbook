import type { AppSettings, RuntimeState, SceneBinding, ScriptDoc } from '../types';

export interface BootstrapPayload {
  scripts: ScriptDoc[];
  bindings: SceneBinding[];
  runtime: RuntimeState;
  settings: AppSettings;
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `请求失败 (${res.status})`);
  }
  return data as T;
}

export const localApi = {
  bootstrap(): Promise<BootstrapPayload> {
    return requestJson<BootstrapPayload>('/api/bootstrap');
  },

  createScript(script: ScriptDoc): Promise<{ script: ScriptDoc }> {
    return requestJson<{ script: ScriptDoc }>('/api/scripts', {
      method: 'POST',
      body: JSON.stringify(script),
    });
  },

  saveScript(script: ScriptDoc): Promise<{ script: ScriptDoc }> {
    return requestJson<{ script: ScriptDoc }>(`/api/scripts/${encodeURIComponent(script.id)}`, {
      method: 'PUT',
      body: JSON.stringify(script),
    });
  },

  deleteScript(scriptId: string): Promise<{ ok: boolean; bindings: SceneBinding[] }> {
    return requestJson<{ ok: boolean; bindings: SceneBinding[] }>(
      `/api/scripts/${encodeURIComponent(scriptId)}`,
      { method: 'DELETE' },
    );
  },

  saveBindings(bindings: SceneBinding[]): Promise<{ bindings: SceneBinding[] }> {
    return requestJson<{ bindings: SceneBinding[] }>('/api/bindings', {
      method: 'PUT',
      body: JSON.stringify({ bindings }),
    });
  },

  saveRuntime(runtime: RuntimeState): Promise<{ runtime: RuntimeState }> {
    return requestJson<{ runtime: RuntimeState }>('/api/runtime', {
      method: 'PUT',
      body: JSON.stringify(runtime),
    });
  },

  saveSettings(patch: Partial<AppSettings>): Promise<{ settings: AppSettings }> {
    return requestJson<{ settings: AppSettings }>('/api/settings', {
      method: 'PUT',
      body: JSON.stringify(patch),
    });
  },

  importBackup(bundle: unknown): Promise<{
    ok: boolean;
    importedCount: number;
    scripts: ScriptDoc[];
    bindings: SceneBinding[];
  }> {
    return requestJson('/api/backup/import', {
      method: 'POST',
      body: JSON.stringify(bundle),
    });
  },
};
