// Uploads and files on sample data (DATA_SOURCE=fake, never production). Same request as a signed Storage URL (putFile).
import { devAuthAllowed } from '@/config/dataSource';
import { devFileResponse, keepDevFile } from '@/lib/storage/devFiles';

type Context = RouteContext<'/api/dev-files/[...path]'>;

const keyOf = async (ctx: Context) => (await ctx.params).path.map(decodeURIComponent).join('/');
const missing = () => new Response(null, { status: 404 });

export async function GET(req: Request, ctx: Context) {
  if (!devAuthAllowed(process.env)) return missing();
  return devFileResponse(await keyOf(ctx), new URL(req.url).searchParams.get('download'));
}

export async function PUT(req: Request, ctx: Context) {
  if (!devAuthAllowed(process.env)) return missing();
  const file = (await req.formData()).get('');
  if (!(file instanceof Blob)) return new Response(null, { status: 400 });
  keepDevFile(await keyOf(ctx), file);
  return Response.json({});
}
