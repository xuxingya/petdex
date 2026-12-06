import { NextResponse } from 'next/server';
import { identify } from '@/lib/vision';
import { VisionTimeoutError } from '@/lib/vision/shared';
import { validateIdentifyRequest } from '@/lib/vision/validate';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: '请求不是有效 JSON。' }, { status: 400 });
  }
  let input;
  try {
    input = validateIdentifyRequest(body);
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }
  try {
    return NextResponse.json(await identify(input));
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'AI 识别请求失败。' },
      { status: error instanceof VisionTimeoutError ? 504 : 502 },
    );
  }
}
