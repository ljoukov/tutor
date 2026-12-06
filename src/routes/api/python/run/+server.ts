import { handlePythonRun } from '#lib/server/python-run-request.js';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = (event) => handlePythonRun(event);
