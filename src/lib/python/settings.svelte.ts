import { resolve } from '$app/paths';
import { createContext } from 'svelte';
import { isPythonRuntime, pythonAccountHeader, type PythonPreferences, type PythonRuntime } from './preferences.js';

type Account = { id: string; abort: AbortController; read?: Promise<void> };
const endpoint = () => resolve('/api/settings');

function signal(account: Account) {
	return AbortSignal.any([account.abort.signal, AbortSignal.timeout(8_000)]);
}

async function readPreferences(response: Response): Promise<PythonPreferences> {
	if (!response.ok) throw new Error('Python settings unavailable.');
	const { runtime, daytonaAvailable } = await response.json();
	if (!isPythonRuntime(runtime) || typeof daytonaAvailable !== 'boolean' || (runtime === 'daytona' && !daytonaAvailable)) {
		throw new Error('Invalid Python settings.');
	}
	return { runtime, daytonaAvailable };
}

class PythonSettings {
	runtime = $state<PythonRuntime>('browser');
	daytonaAvailable = $state(false);
	loading = $state(true);
	saving = $state(false);
	#account = $state.raw<Account | null>(null);

	get accountId() { return this.#account?.id ?? null; }

	bind(id: string) {
		const account = { id, abort: new AbortController() };
		this.#account = account;
		this.#apply({ runtime: 'browser', daytonaAvailable: false });
		this.loading = true;
		this.saving = false;
		const refresh = () => { if (!document.hidden) void this.#refresh(account); };
		void this.#refresh(account);
		window.addEventListener('focus', refresh);
		window.addEventListener('online', refresh);
		return () => {
			account.abort.abort();
			window.removeEventListener('focus', refresh);
			window.removeEventListener('online', refresh);
		};
	}

	async resolveRuntime(signal?: AbortSignal): Promise<PythonRuntime> {
		const account = this.#account;
		signal?.throwIfAborted();
		await account?.read;
		signal?.throwIfAborted();
		return account === this.#account && !account?.abort.signal.aborted ? this.runtime : 'browser';
	}

	async save(runtime: PythonRuntime) {
		const account = this.#account;
		if (!account || this.loading || this.saving || (runtime === 'daytona' && !this.daytonaAvailable)) return false;
		this.saving = true;
		try {
			await account.read;
			const response = await fetch(endpoint(), {
				method: 'PUT', signal: signal(account),
				headers: { [pythonAccountHeader]: account.id, 'content-type': 'application/json' },
				body: JSON.stringify({ runtime })
			});
			const preferences = await readPreferences(response);
			if (account.abort.signal.aborted) return false;
			this.#apply(preferences);
			return true;
		} catch { return false; }
		finally { if (!account.abort.signal.aborted) this.saving = false; }
	}

	#refresh(account: Account) {
		if (account.read || this.saving) return account.read;
		const load = async () => {
			try {
				const response = await fetch(endpoint(), { cache: 'no-store', signal: signal(account), headers: { [pythonAccountHeader]: account.id } });
				const preferences = await readPreferences(response);
				if (!account.abort.signal.aborted) this.#apply(preferences);
			} catch {
				// Keep the current account's last confirmed choice. Before the first
				// successful read it starts in the browser.
			} finally {
				account.read = undefined;
				if (!account.abort.signal.aborted) this.loading = false;
			}
		};
		account.read = load();
		return account.read;
	}

	#apply({ runtime, daytonaAvailable }: PythonPreferences) {
		this.runtime = runtime;
		this.daytonaAvailable = daytonaAvailable;
	}
}

const [getPythonSettings, setPythonSettings] = createContext<PythonSettings>();
export { getPythonSettings };
export const providePythonSettings = () => setPythonSettings(new PythonSettings());
