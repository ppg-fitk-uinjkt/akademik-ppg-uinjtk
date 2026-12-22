import { corsHeaders, handleGasRequest } from '../../worker/index.js';

export function onRequestOptions() {
  return new Response(null, { status: 204, headers: corsHeaders() });
}

export async function onRequestPost(context) {
  return handleGasRequest(context.request, context.env);
}
