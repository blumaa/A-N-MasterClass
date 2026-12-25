// Any scheduled call: checks the cron secret, runs the job, answers with its result.
import { isCronCall } from '@/config/cron';

export async function runCron<T>(authorization: string | null, secret: string | null, job: () => Promise<T>): Promise<Response> {
  if (!isCronCall(authorization, secret)) return new Response(null, { status: 401 });
  return Response.json(await job(), { headers: { 'cache-control': 'no-store' } });
}
