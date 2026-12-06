import type { IdentifyRequest, IdentifyResponse, RosterSummary } from '@/types/pet';
import identifySchema from './identifySchema.json';

type JsonObject = Record<string, unknown>;
type Schema = {
  type: string | string[];
  properties?: Record<string, Schema>;
  required?: string[];
  additionalProperties?: boolean;
  items?: Schema;
  minItems?: number;
  maxItems?: number;
  minimum?: number;
  maximum?: number;
  enum?: string[];
  pattern?: string;
};

export function isObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function checkSchema(value: unknown, schema: Schema, path: string): void {
  const fail = (reason: string): never => {
    throw new Error(`AI 返回格式有误：${path} ${reason}`);
  };
  const type = value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value;
  const allowed = typeof schema.type === 'string' ? [schema.type] : schema.type;
  if (!allowed.includes(type)) fail(`应为 ${allowed.join(' 或 ')}`);

  if (isObject(value) && schema.properties) {
    for (const key of schema.required ?? []) {
      if (!Object.hasOwn(value, key)) fail(`缺少字段 ${key}`);
    }
    for (const [key, entry] of Object.entries(value)) {
      if (!Object.hasOwn(schema.properties, key)) {
        if (schema.additionalProperties === false) fail(`含有未知字段 ${key}`);
        continue;
      }
      checkSchema(entry, schema.properties[key], `${path}.${key}`);
    }
  }
  if (Array.isArray(value) && schema.items) {
    if (value.length < (schema.minItems ?? 0) || value.length > (schema.maxItems ?? Infinity)) {
      fail('数组长度不符合契约');
    }
    const item = schema.items;
    value.forEach((entry, index) => checkSchema(entry, item, `${path}[${index}]`));
  }
  if (typeof value === 'string'
    && (!value.trim() || (schema.enum && !schema.enum.includes(value))
      || (schema.pattern && !new RegExp(schema.pattern, 'u').test(value)))) {
    fail('文本内容不符合契约');
  }
  if (typeof value === 'number'
    && (!Number.isFinite(value) || value < (schema.minimum ?? -Infinity) || value > (schema.maximum ?? Infinity))) {
    fail('数值超出范围');
  }
}

export function validateIdentifyResponse(value: unknown): IdentifyResponse {
  checkSchema(value, identifySchema, 'response');
  const result = value as IdentifyResponse;
  if (!result.isPet && (result.rejectReason === null || result.candidatePetId !== null)) {
    throw new Error('AI 返回格式有误：拒绝识别时须说明原因，且不能返回候选档案。');
  }
  if (result.isPet && result.rejectReason !== null) {
    throw new Error('AI 返回格式有误：照片通过识别时，rejectReason 应为 null。');
  }
  return result;
}

export function parseIdentifyResponse(raw: string): IdentifyResponse {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error('AI 返回的内容不是有效 JSON。');
  }
  return validateIdentifyResponse(data);
}

const ROSTER_PATH = /^\/pets\/roster\/00[1-8]\.jpg$/;
const JPEG_PREFIX = 'data:image/jpeg;base64,';

export function isRosterPath(path: string) {
  return ROSTER_PATH.test(path);
}

function isJpegDataUrl(value: unknown): value is string {
  if (typeof value !== 'string' || !value.startsWith(JPEG_PREFIX)) return false;
  const encoded = value.slice(JPEG_PREFIX.length);
  if (!encoded.startsWith('/9j/') || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded) || encoded.length % 4 !== 0) {
    return false;
  }
  const image = jpegBytes(value);
  return image.length >= 4 && image.at(-2) === 0xff && image.at(-1) === 0xd9;
}

export function jpegBytes(dataUrl: string) {
  return Buffer.from(dataUrl.slice(JPEG_PREFIX.length), 'base64');
}

function requiredText(object: JsonObject, key: string, path: string, maxLength: number) {
  const value = object[key];
  if (typeof value !== 'string' || !value.trim() || value.length > maxLength) {
    throw new Error(`${path}.${key} 必须是 1–${maxLength} 字符的文本。`);
  }
  return value;
}

function checkKeys(object: JsonObject, keys: string[], path: string) {
  const extra = Object.keys(object).find((key) => !keys.includes(key));
  if (extra) throw new Error(`${path} 包含未知字段 ${extra}。`);
}

export function validateIdentifyRequest(value: unknown): IdentifyRequest {
  if (!isObject(value)) throw new Error('请求必须是 JSON 对象。');
  checkKeys(value, ['imageBase64', 'targetHintId', 'rosterSummaries'], '请求');
  if (!isJpegDataUrl(value.imageBase64)) throw new Error('imageBase64 必须是有效的 JPEG data URL。');
  if (!Array.isArray(value.rosterSummaries)) throw new Error('rosterSummaries 必须是档案数组。');

  const ids = new Set<string>();
  const rosterSummaries = value.rosterSummaries.map((entry: unknown, index: number): RosterSummary => {
    const field = `rosterSummaries[${index}]`;
    if (!isObject(entry)) throw new Error(`${field} 必须是档案对象。`);
    checkKeys(entry, ['id', 'name', 'breed', 'coatFeatures', 'referenceImagePath', 'inlineThumbnailBase64'], field);
    const id = requiredText(entry, 'id', field, 64);
    if (!/^[a-zA-Z0-9_-]+$/.test(id) || ids.has(id)) throw new Error(`${field}.id 无效或重复。`);
    ids.add(id);
    const summary = {
      id,
      name: requiredText(entry, 'name', field, 64),
      breed: requiredText(entry, 'breed', field, 300),
      coatFeatures: requiredText(entry, 'coatFeatures', field, 500),
    };
    const { referenceImagePath, inlineThumbnailBase64 } = entry;
    if (referenceImagePath !== undefined && inlineThumbnailBase64 === undefined
      && typeof referenceImagePath === 'string' && isRosterPath(referenceImagePath)) {
      return { ...summary, referenceImagePath };
    }
    if (referenceImagePath === undefined && isJpegDataUrl(inlineThumbnailBase64)) {
      return { ...summary, inlineThumbnailBase64 };
    }
    throw new Error(`${field} 必须提供一张有效的预置档案照或 JPEG 缩略图。`);
  });
  const { targetHintId } = value;
  if (targetHintId !== undefined && (typeof targetHintId !== 'string' || !ids.has(targetHintId))) {
    throw new Error('targetHintId 必须指向请求中的档案。');
  }
  return { imageBase64: value.imageBase64, rosterSummaries, targetHintId };
}
