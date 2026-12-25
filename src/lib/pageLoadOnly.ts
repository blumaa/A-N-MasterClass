// Hand-off routes mint a one-time token and redirect to another host. After a server action
// redirects to one, Next fetches it itself first (RSC header) and follows the redirects: that uses
// up the token and renders the other host's page under this address. A non-RSC answer makes the
// browser load the address itself instead.
export const pageLoadOnly = (req: Request): Response | null => (req.headers.has('rsc') ? new Response(null, { status: 204 }) : null);
