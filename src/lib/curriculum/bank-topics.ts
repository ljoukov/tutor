import { adaptiveExercise } from './skills';

// Archive exercises can belong to a topic without participating in the adaptive route.
const archiveTopics: Record<string, string> = {
	'fibonacci-sum': 'integer-rules',
	'tagged-chip-score': 'enumerate',
	'prime-gap-pairs': 'integer-rules',
	'roman-run-counts': 'digits-and-symbols',
	'mirror-split-count': 'digits-and-symbols',
	'stream-fragment': 'scan-input',
	'mirror-change': 'digits-and-symbols',
	'ring-exchange': 'rules-and-ties',
	'rotor-roundtrip': 'repeat-state',
	'one-click-fall': 'grid-rules',
	'fence-relay': 'rules-and-ties',
	'rotating-alphabet': 'ordered-state',
	'chalk-walk': 'rules-and-ties',
	'tree-rotors': 'ordered-state',
	'safe-transfer': 'grid-rules',
	'hex-edge-rounds': 'grid-rules',
	'jump-corridor': 'shortest-routes',
	'bracket-swaps': 'shortest-routes',
	'belt-sort': 'shortest-routes'
};

export function bankTopicId(questionId: string) {
	return adaptiveExercise(questionId)?.skillId ?? archiveTopics[questionId];
}
