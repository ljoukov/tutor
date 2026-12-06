export function normalizePythonOutput(output: string) {
	// Permit spacing between values while keeping line breaks and token order meaningful.
	return output.replace(/\r\n/g, '\n').replace(/^[\t ]+|[\t ]+$/gm, '').replace(/[\t ]+/g, ' ').replace(/\n+$/, '');
}
