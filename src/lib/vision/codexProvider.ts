import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { IdentifyRequest } from '@/types/pet';
import identifySchema from './identifySchema.json';
import { identificationPrompt, resolveReference, VisionTimeoutError } from './shared';
import { jpegBytes, parseIdentifyResponse } from './validate';

function runCodex(args: string[]) {
  return new Promise<void>((resolve, reject) => {
    const child = spawn('codex', args, { stdio: 'ignore' });
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGKILL');
    }, 60_000);
    child.once('error', (error) => {
      clearTimeout(timer);
      reject(new Error('无法启动 Codex CLI，请检查 codex 是否已安装并位于 PATH。', { cause: error }));
    });
    child.once('close', (code, signal) => {
      clearTimeout(timer);
      if (timedOut) reject(new VisionTimeoutError('AI 识别超时（60 秒），请稍后重试。'));
      else if (code !== 0) reject(new Error(`Codex CLI 识别失败（${signal ?? `退出码 ${code}`}），请检查本机 Codex 登录、模型配置和网络。`));
      else resolve();
    });
  });
}

export async function identifyWithCodex(request: IdentifyRequest) {
  const directory = await mkdtemp(join(tmpdir(), 'petdex-'));
  try {
    const schemaPath = join(directory, 'identifySchema.json');
    const outPath = join(directory, 'result.json');
    const queryPath = join(directory, 'query.jpg');
    await writeFile(schemaPath, JSON.stringify(identifySchema));
    await writeFile(queryPath, jpegBytes(request.imageBase64));
    const references = [];
    for (const [index, entry] of request.rosterSummaries.entries()) {
      if (entry.referenceImagePath) {
        references.push(await resolveReference(entry.referenceImagePath));
      } else {
        if (!entry.inlineThumbnailBase64) throw new Error(`档案 ${entry.id} 缺少参考照片。`);
        const path = join(directory, `reference-${index + 2}.jpg`);
        await writeFile(path, jpegBytes(entry.inlineThumbnailBase64));
        references.push(path);
      }
    }
    const effort = process.env.CODEX_REASONING_EFFORT || 'low';
    const model = process.env.CODEX_VISION_MODEL;
    await runCodex([
      'exec', '-c', `model_reasoning_effort=${JSON.stringify(effort)}`, '-s', 'read-only',
      '--skip-git-repo-check', '--ephemeral', '--output-schema', schemaPath, '-o', outPath,
      ...(model ? ['-m', model] : []), '-i', queryPath, ...references, '--', identificationPrompt(request),
    ]);
    const raw = await readFile(outPath, 'utf8').catch((error: unknown) => {
      throw new Error('Codex CLI 没有生成识别结果文件。', { cause: error });
    });
    return parseIdentifyResponse(raw);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}
