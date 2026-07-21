import type { Model } from '../types';

export const LOCAL_MODELS: Model[] = [
  { id: 'gpt4o-mini', name: 'GPT-4o mini', provider: 'OpenAI', type: 'paid', inputPerM: 0.15, outputPerM: 0.6 },
  { id: 'claude-haiku', name: 'Claude 3 Haiku', provider: 'Anthropic', type: 'paid', inputPerM: 0.25, outputPerM: 1.25 },
  { id: 'gemini-flash', name: 'Gemini Flash', provider: 'Google', type: 'free', inputPerM: 0.35, outputPerM: 1.05 },
  { id: 'llama3-8b', name: 'Llama 3 8B', provider: 'Meta', type: 'free', inputPerM: 0, outputPerM: 0 },
  { id: 'mistral-7b', name: 'Mistral 7B', provider: 'Mistral AI', type: 'free', inputPerM: 0, outputPerM: 0 },
  { id: 'gemini-15-flash', name: 'Gemini 1.5 Flash', provider: 'Google', type: 'free', inputPerM: 0.35, outputPerM: 1.05 },
  { id: 'gpt4o', name: 'GPT-4o', provider: 'OpenAI', type: 'paid', inputPerM: 2.5, outputPerM: 10 },
  { id: 'gpt4-turbo', name: 'GPT-4 Turbo', provider: 'OpenAI', type: 'paid', inputPerM: 10, outputPerM: 30 },
  { id: 'claude-35-sonnet', name: 'Claude 3.5 Sonnet', provider: 'Anthropic', type: 'paid', inputPerM: 3, outputPerM: 15 },
  { id: 'claude-3-opus', name: 'Claude 3 Opus', provider: 'Anthropic', type: 'paid', inputPerM: 15, outputPerM: 75 },
  { id: 'gemini-pro', name: 'Gemini Pro', provider: 'Google', type: 'paid', inputPerM: 1.25, outputPerM: 5 },
  { id: 'deepseek-v2', name: 'DeepSeek V2', provider: 'DeepSeek', type: 'paid', inputPerM: 0.55, outputPerM: 2.19 },
  { id: 'llama3-70b', name: 'Llama 3 70B', provider: 'Meta', type: 'paid', inputPerM: 0.8, outputPerM: 2.4 },
  { id: 'qwen2-7b', name: 'Qwen2 7B', provider: 'Alibaba', type: 'free', inputPerM: 0, outputPerM: 0 },
  { id: 'phi3-mini', name: 'Phi-3 Mini', provider: 'Microsoft', type: 'free', inputPerM: 0, outputPerM: 0 },
];
