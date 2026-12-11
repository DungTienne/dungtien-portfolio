// On-demand Worker endpoint; every other page stays prerendered (ADR-005).
import { env } from 'cloudflare:workers';
import type { APIRoute } from 'astro';
import { Resend } from 'resend';
import { handleContact, readContactEnv } from '../../lib/contactHandler';

export const prerender = false;

// `ALL` also covers GET/PUT/..., which the handler answers with 405 + `Allow: POST`.
export const ALL: APIRoute = ({ request }) =>
  handleContact(request, readContactEnv(env), {
    // Wrapped: workerd throws "Illegal invocation" when fetch is called as a method of another object.
    fetch: (input, init) => fetch(input, init),
    createEmailClient: (apiKey) => new Resend(apiKey),
  });
