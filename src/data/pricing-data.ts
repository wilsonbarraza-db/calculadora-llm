import type { PricingEntry, ModelMapEntry } from '../types';

export const ANTHROPIC_CATALOG: { id: string; name: string; inputPerM: number; outputPerM: number }[] = [
  { id: 'claude-3.5-sonnet', name: 'Claude 3.5 Sonnet', inputPerM: 3, outputPerM: 15 },
  { id: 'claude-3.5-haiku', name: 'Claude 3.5 Haiku', inputPerM: 0.8, outputPerM: 4 },
  { id: 'claude-3-opus', name: 'Claude 3 Opus', inputPerM: 15, outputPerM: 75 },
  { id: 'claude-3-sonnet', name: 'Claude 3 Sonnet', inputPerM: 3, outputPerM: 15 },
  { id: 'claude-3-haiku', name: 'Claude 3 Haiku', inputPerM: 0.25, outputPerM: 1.25 },
];

export const OPENAI_PRICING: Record<string, PricingEntry> = {
  'gpt-4o': { i: 2.5, o: 10 },
  'gpt-4o-mini': { i: 0.15, o: 0.6 },
  'gpt-4-turbo': { i: 10, o: 30 },
  'gpt-4': { i: 30, o: 60 },
  'gpt-3.5-turbo': { i: 0.5, o: 1.5 },
};

export const GOOGLE_PRICING: Record<string, PricingEntry> = {
  'gemini-2.0-flash': { i: 0.1, o: 0.4 },
  'gemini-1.5-flash': { i: 0.35, o: 1.05 },
  'gemini-1.5-pro': { i: 1.25, o: 5.0 },
  'gemini-1.0-pro': { i: 1.25, o: 5.0 },
};

export const MISTRAL_PRICING: Record<string, PricingEntry> = {
  'mistral-large': { i: 2, o: 6 },
  'mistral-medium': { i: 1.0, o: 3 },
  'mixtral-8x7b': { i: 0.26, o: 0.78 },
  'open-mistral-7b': { i: 0, o: 0 },
};

export const DEEPSEEK_PRICING: Record<string, PricingEntry> = {
  'deepseek-chat': { i: 0.27, o: 1.1 },
  'deepseek-reasoner': { i: 0.55, o: 2.19 },
};

export const MODEL_ID_MAP: ModelMapEntry[] = [
  { remotePattern: 'gpt-4o-mini', localId: 'gpt4o-mini' },
  { remotePattern: 'gpt-4o', localId: 'gpt4o' },
  { remotePattern: 'gpt-4-turbo', localId: 'gpt4-turbo' },
  { remotePattern: 'claude-3.5-sonnet', localId: 'claude-35-sonnet' },
  { remotePattern: 'claude-3-sonnet', localId: 'claude-35-sonnet' },
  { remotePattern: 'claude-3-haiku', localId: 'claude-haiku' },
  { remotePattern: 'claude-3-opus', localId: 'claude-3-opus' },
  { remotePattern: 'gemini-2.0-flash', localId: 'gemini-flash' },
  { remotePattern: 'gemini-1.5-flash', localId: 'gemini-15-flash' },
  { remotePattern: 'gemini-pro', localId: 'gemini-pro' },
  { remotePattern: 'deepseek-v2.5', localId: 'deepseek-v2' },
  { remotePattern: 'deepseek-v2', localId: 'deepseek-v2' },
  { remotePattern: 'llama-3.1-8b', localId: 'llama3-8b' },
  { remotePattern: 'llama-3.1-70b', localId: 'llama3-70b' },
  { remotePattern: 'llama-3-8b', localId: 'llama3-8b' },
  { remotePattern: 'llama-3-70b', localId: 'llama3-70b' },
  { remotePattern: 'mixtral-8x7b', localId: 'mistral-7b' },
  { remotePattern: 'qwen2-7b', localId: 'qwen2-7b' },
  { remotePattern: 'qwen2.5-7b', localId: 'qwen2-7b' },
  { remotePattern: 'phi-3', localId: 'phi3-mini' },
  { remotePattern: 'phi3', localId: 'phi3-mini' },
];
