import { corsHeaders, handleServiceRequest } from '../../worker/index.js';

export function onRequestOptions() {
  return new Response(null, { status: 204, headers: corsHeaders() });
}

export async function onRequestGet(context) {
  return handleServiceRequest(context.request, context.env);
}

export async function onRequestPost(context) {
  return handleServiceRequest(context.request, context.env);
}
