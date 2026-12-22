import { handleHealthRequest } from '../../worker/index.js';

export function onRequestGet(context) {
  return handleHealthRequest(context.env);
}
