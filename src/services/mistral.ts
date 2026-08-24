import { AppSettings, ChatMessage, ModelOption } from '../types';

export const DEFAULT_MODELS: ModelOption[] = [
  {
    id: 'codestral-latest',
    name: 'Codestral (Latest)',
    description: 'Mistral špecializovaný model pre generovanie a refaktoring kódu (80+ jazykov)',
    category: 'cloud',
    recommendedFor: 'Kód, Refaktoring, Testy',
  },
  {
    id: 'mistral-large-latest',
    name: 'Mistral Large 2',
    description: 'Vlajková loď Mistral AI s hlbokým uvažovaním a komplexným chápaním',
    category: 'cloud',
    recommendedFor: 'Komplexné úlohy, Architektúra',
  },
  {
    id: 'mistral-small-latest',
    name: 'Mistral Small',
    description: 'Rýchly, úsporný a vysoko responzívny model',
    category: 'cloud',
    recommendedFor: 'Rýchle otázky, Git commity',
  },
  {
    id: 'open-mistral-nemo',
    name: 'Mistral Nemo (12B)',
    description: 'Pokročilý multijazyčný model vytvorený v spolupráci s NVIDIA',
    category: 'both',
    recommendedFor: 'Preklady, Dokumentácia',
  },
  {
    id: 'mistral:latest',
    name: 'Ollama: mistral (7B)',
    description: 'Lokálny Mistral model bežiaci cez Ollama',
    category: 'local',
    recommendedFor: 'Offline práca, Lokálny vývoj',
  },
  {
    id: 'codestral:latest',
    name: 'Ollama: codestral (22B)',
    description: 'Lokálna verzia Codestral pre Ollama',
    category: 'local',
    recommendedFor: 'Lokálny kód asistent',
  },
];

const DEFAULT_SETTINGS: AppSettings = {
  provider: 'mistral-cloud',
  mistralApiKey: '',
  localEndpoint: 'http://localhost:11434',
  model: 'codestral-latest',
  temperature: 0.2,
  maxTokens: 4096,
  systemPrompt: 'Si DevToolkitAI, elitný vývojársky asistent poháňaný Mistral AI. Poskytuj presný, čistý kód, vysvetľuj logiku a rešpektuj best practices.',
};

export const SETTINGS_STORAGE_KEY = 'devtoolkitai_settings_v1';

export function getStoredSettings(): AppSettings {
  try {
    const data = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (data) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(data) };
    }
  } catch (e) {
    console.error('Failed to load settings:', e);
  }
  return DEFAULT_SETTINGS;
}

export function saveSettings(settings: AppSettings): void {
  localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
}

export async function testConnection(settings: AppSettings): Promise<{ success: boolean; message: string }> {
  try {
    if (settings.provider === 'mistral-cloud') {
      if (!settings.mistralApiKey.trim()) {
        return { success: false, message: 'Chýba Mistral API kľúč. Zadaj kľúč z console.mistral.ai' };
      }
      const response = await fetch('https://api.mistral.ai/v1/models', {
        headers: {
          'Authorization': `Bearer ${settings.mistralApiKey.trim()}`,
        },
      });
      if (!response.ok) {
        const errorText = await response.text();
        return { success: false, message: `Chyba API (${response.status}): ${errorText}` };
      }
      return { success: true, message: 'Pripojenie k Mistral Cloud API je úspešné!' };
    } else {
      // Local Ollama
      const endpoint = settings.localEndpoint.trim().replace(/\/+$/, '');
      const response = await fetch(`${endpoint}/api/tags`);
      if (!response.ok) {
        return { success: false, message: `Ollama neodpovedá (${response.status}). Over, či beží príkaz 'ollama serve'.` };
      }
      const data = await response.json();
      const models = data.models?.map((m: any) => m.name).join(', ') || 'žiadne modely';
      return { success: true, message: `Úspešne pripojené k Ollama! Nájdené modely: ${models}` };
    }
  } catch (err: any) {
    return { success: false, message: `Chyba spojenia: ${err.message || err}` };
  }
}

export async function streamMistralChat(
  messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>,
  settings: AppSettings,
  onChunk: (chunk: string) => void,
  signal?: AbortSignal
): Promise<string> {
  const isCloud = settings.provider === 'mistral-cloud';
  
  if (isCloud && !settings.mistralApiKey.trim()) {
    throw new Error('Chýba Mistral API kľúč! Otvor Nastavenia a vlož svoj API kľúč z console.mistral.ai.');
  }

  const endpoint = isCloud
    ? 'https://api.mistral.ai/v1/chat/completions'
    : `${settings.localEndpoint.trim().replace(/\/+$/, '')}/v1/chat/completions`;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (isCloud) {
    headers['Authorization'] = `Bearer ${settings.mistralApiKey.trim()}`;
  }

  const payload = {
    model: settings.model,
    messages: [
      { role: 'system', content: settings.systemPrompt },
      ...messages,
    ],
    temperature: settings.temperature,
    max_tokens: settings.maxTokens,
    stream: true,
  };

  const response = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
    signal,
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Mistral API Error (${response.status}): ${errText}`);
  }

  if (!response.body) {
    throw new Error('Žiadne streamované telo odpovede z API.');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let accumulated = '';
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith(':')) continue;
      if (trimmed === 'data: [DONE]') continue;
      if (trimmed.startsWith('data: ')) {
        const jsonStr = trimmed.slice(6);
        try {
          const parsed = JSON.parse(jsonStr);
          const delta = parsed.choices?.[0]?.delta?.content || '';
          if (delta) {
            accumulated += delta;
            onChunk(delta);
          }
        } catch {
          // Ignore incomplete JSON chunks
        }
      }
    }
  }

  return accumulated;
}
