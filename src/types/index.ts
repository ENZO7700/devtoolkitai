export type ProviderType = 'mistral-cloud' | 'local-ollama' | 'custom';

export interface AppSettings {
  provider: ProviderType;
  mistralApiKey: string;
  localEndpoint: string; // e.g. http://localhost:11434
  model: string;
  temperature: number;
  maxTokens: number;
  systemPrompt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  model?: string;
  isStreaming?: boolean;
}

export interface RefactorAction {
  id: string;
  label: string;
  description: string;
  prompt: (code: string, language: string) => string;
}

export type ActiveTab = 'chat' | 'refactor' | 'git' | 'regex' | 'terminal' | 'settings';

export interface ModelOption {
  id: string;
  name: string;
  description: string;
  category: 'cloud' | 'local' | 'both';
  recommendedFor?: string;
}
