export const pythonRuntimeAssets = [
	'pyodide.mjs',
	'pyodide.asm.mjs',
	'pyodide.asm.wasm',
	'python_stdlib.zip',
	'pyodide-lock.json'
] as const;

export type PythonRuntimeAsset = (typeof pythonRuntimeAssets)[number];
