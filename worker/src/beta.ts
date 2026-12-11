import { createQafLookup } from './qafLookup';
const lookup = createQafLookup();
export default {
  fetch(request: Request, env: Parameters<typeof lookup>[1]) {
    return new URL(request.url).pathname === '/api/ask/sources'
      ? lookup(request, env)
      : new Response(null, { status: 404 });
  },
};
