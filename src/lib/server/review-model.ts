// The subscription client strips this prefix for models outside its bundled catalog.
export const reviewModel = {
	provider: 'openai',
	access: 'subscription',
	model: 'experimental-chatgpt-gpt-6.3-astra',
	speed: 'standard',
	thinkingLevel: 'medium',
	thinkingLevelPolicy: 'strict'
} as const;
