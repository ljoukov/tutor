import type { LlmUsageTokens } from '@ljoukov/llm';
import { queueCloudLog } from './cloud-logging.js';

type Stage = 'admission' | 'workflow-start' | 'stream-open' | 'stream-read' | 'claim' | 'paper-status'
	| 'model' | 'guided-format' | 'guided-rewrite' | 'concept-reference' | 'save-reply' | 'publish-reply';
type AskEvent = {
	stage: Stage;
	outcome: 'answered' | 'fallback' | 'failed' | 'recovered' | 'superseded';
	elapsedMs?: number;
	turnId?: string;
	runId?: string;
	model?: string;
	requestedSpeed?: string;
	effectiveSpeed?: string;
	firstAnswerMs?: number;
	toolCalls?: number;
	toolFailures?: number;
	tokens?: ReturnType<typeof askUsage>['tokens'];
};

// The subscription can serve a different tier from the one we requested.
// Never copy arbitrary provider fields, the answer, or the prompt to logs.
export function askSpeed(reply: { requestedSpeed: string; effectiveSpeed?: string }) {
	const tier = (value?: string) => value === 'standard' || value === 'fast' || value === 'ultrafast' ? value : undefined;
	return { requestedSpeed: tier(reply.requestedSpeed), effectiveSpeed: tier(reply.effectiveSpeed) };
}

export function askUsage() {
	const tokens = { calls: 0, missingUsage: 0, input: 0, cached: 0, uncached: 0, output: 0, reasoning: 0 };
	function count(value?: number) {
		return value !== undefined && Number.isSafeInteger(value) && value >= 0 ? value : undefined;
	}
	function add(usage?: LlmUsageTokens) {
		tokens.calls++;
		const input = count(usage?.promptTokens);
		const response = count(usage?.responseTokens);
		if (input === undefined || response === undefined) tokens.missingUsage++;
		// The SDK includes cached tokens in promptTokens and excludes thinking from responseTokens.
		const cached = Math.min(count(usage?.cachedTokens) ?? 0, input ?? 0);
		const reasoning = count(usage?.thinkingTokens) ?? 0;
		tokens.input += input ?? 0;
		tokens.cached += cached;
		tokens.uncached += (input ?? 0) - cached;
		tokens.output += (response ?? 0) + reasoning;
		tokens.reasoning += reasoning;
	}
	return { add, tokens };
}

function errorDetails(error: unknown) {
	if (!(error instanceof Error)) return {};
	const { name, message } = error;
	const fields = error as Error & { code?: unknown; status?: unknown; response?: { status?: unknown } };
	const status = fields.status ?? fields.response?.status
		?? /\b(?:HTTP|status(?: code)?)[: ]+([45][0-9]{2})\b/i.exec(message)?.[1];
	const number = Number(typeof status === 'number' || typeof status === 'string' ? status : NaN);
	const category = name === 'TimeoutError' || /\b(?:timed out|timeout)\b/i.test(message) ? 'timeout'
		: name === 'AbortError' ? 'aborted'
		: error instanceof SyntaxError ? 'parse'
		: name === 'WorkflowStartError' ? 'workflow-start'
		: /\bfetch failed\b/i.test(message) ? 'transport' : 'error';
	return {
		errorCategory: category,
		...(Number.isInteger(number) && number >= 400 && number <= 599 && { status: number }),
		...(typeof fields.code === 'number' && Number.isSafeInteger(fields.code) && { errorCode: fields.code })
	};
}

export function logAsk(event: AskEvent, error?: unknown) {
	// Only emit operational metadata. Provider errors can contain student text or model output.
	const warning = event.outcome !== 'answered' && event.outcome !== 'superseded';
	const payload = {
		message: 'BIO Ask',
		...event,
		...errorDetails(error),
		region: process.env.VERCEL_REGION,
		revision: process.env.VERCEL_GIT_COMMIT_SHA
	};
	(warning ? console.warn : console.info)(JSON.stringify(payload));
	queueCloudLog('bio-ask', warning ? 'WARNING' : 'INFO', payload, (cause) => {
		console.warn('BIO Ask Cloud Logging write failed.', errorDetails(cause));
	});
}
