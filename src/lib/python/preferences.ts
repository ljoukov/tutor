export type PythonRuntime = 'daytona' | 'browser';

export interface PythonPreferences {
	runtime: PythonRuntime;
	daytonaAvailable: boolean;
}

export const pythonAccountHeader = 'x-bio-python-account';

export function isPythonRuntime(value: unknown): value is PythonRuntime {
	return value === 'daytona' || value === 'browser';
}
