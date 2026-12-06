import type { IdentifyRequest } from '@/types/pet';
import { identifyWithCodex } from './codexProvider';
import { identifyWithHttp } from './httpProvider';

export async function identify(request: IdentifyRequest) {
  const provider = process.env.VISION_PROVIDER || 'codex';
  if (provider === 'codex') return identifyWithCodex(request);
  if (provider === 'http') return identifyWithHttp(request);
  throw new Error(`不支持的 VISION_PROVIDER：${provider}。`);
}
