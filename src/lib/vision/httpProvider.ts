import sharp from 'sharp';
import type { IdentifyRequest, RosterSummary } from '@/types/pet';
import identifySchema from './identifySchema.json';
import { identificationPrompt, resolveReference, VisionTimeoutError } from './shared';
import { isObject, parseIdentifyResponse } from './validate';

function requiredEnv(key: 'VISION_API_BASE_URL' | 'VISION_API_KEY' | 'VISION_MODEL') {
  const value = process.env[key]?.trim();
  if (!value) throw new Error(`HTTP 视觉服务缺少环境变量 ${key}。`);
  return value;
}

async function referenceImage(entry: RosterSummary) {
  if (entry.referenceImagePath) {
    const path = await resolveReference(entry.referenceImagePath);
    const photo = await sharp(path).rotate().resize(512, 512, { fit: 'inside', withoutEnlargement: true }).jpeg().toBuffer();
    return `data:image/jpeg;base64,${photo.toString('base64')}`;
  }
  if (!entry.inlineThumbnailBase64) throw new Error(`档案 ${entry.id} 缺少参考照片。`);
  return entry.inlineThumbnailBase64;
}

export async function identifyWithHttp(request: IdentifyRequest) {
  const base = requiredEnv('VISION_API_BASE_URL');
  const key = requiredEnv('VISION_API_KEY');
  const model = requiredEnv('VISION_MODEL');
  const endpoint = new URL(`${base.replace(/\/+$/, '')}/chat/completions`);
  if (endpoint.protocol !== 'https:' && endpoint.protocol !== 'http:') {
    throw new Error('VISION_API_BASE_URL 必须使用 HTTP 或 HTTPS。');
  }
  const images = [request.imageBase64, ...await Promise.all(request.rosterSummaries.map(referenceImage))];
  const signal = AbortSignal.timeout(25_000);
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: [
          { type: 'text', text: identificationPrompt(request) },
          ...images.map((url) => ({ type: 'image_url', image_url: { url } })),
        ] }],
        response_format: { type: 'json_schema', json_schema: { name: 'petdex_identify', strict: true, schema: identifySchema } },
      }),
    });
    if (!response.ok) throw new Error(`HTTP 视觉服务请求失败（HTTP ${response.status}）。`);
    const payload: unknown = await response.json();
    const choice: unknown = isObject(payload) && Array.isArray(payload.choices) ? payload.choices[0] : null;
    if (!isObject(choice) || !isObject(choice.message) || typeof choice.message.content !== 'string') {
      throw new Error('HTTP 视觉服务没有返回可用的识别文本。');
    }
    return parseIdentifyResponse(choice.message.content);
  } catch (error) {
    if (signal.aborted) throw new VisionTimeoutError('AI 识别超时（25 秒），请稍后重试。');
    if (error instanceof TypeError) throw new Error('无法连接 HTTP 视觉服务，请检查服务地址和网络。', { cause: error });
    if (error instanceof SyntaxError) throw new Error('HTTP 视觉服务返回了无效 JSON。', { cause: error });
    throw error;
  }
}
