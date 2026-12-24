/** Calendar file download; null = 404. */
export const icsResponse = (ics: string | null, name: string): Response =>
  ics
    ? new Response(ics, {
        headers: {
          'content-type': 'text/calendar; charset=utf-8',
          'content-disposition': `attachment; filename="${name}.ics"`,
          'cache-control': 'no-store',
        },
      })
    : new Response(null, { status: 404 });
