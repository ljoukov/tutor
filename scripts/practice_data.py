"""Load the authored BIO technique exercises for independent Python checks."""

from __future__ import annotations

import json
from pathlib import Path
import subprocess


def practice(track: int | str) -> list[dict]:
    if track not in (1, 2, 3, "steps"):
        raise ValueError("Expected a BIO track from 1 to 3 or 'steps'")
    # Node 24 reads TypeScript directly. Resolve the extensionless relative
    # imports used by the curriculum without starting an application server.
    loader = """
        import { registerHooks } from 'node:module';
        import { extname } from 'node:path';
        registerHooks({
            resolve(name, context, next) {
                return next(name.startsWith('.') && !extname(name) ? name + '.ts' : name, context);
            }
        });
        const track = process.argv[1];
        const name = track === 'steps' ? 'steps' : 'practice' + track;
        const key = track === 'steps' ? 'techniqueSteps' : name;
        const bank = await import('./src/lib/curriculum/techniques/' + name + '.ts');
        process.stdout.write(JSON.stringify(bank[key]));
    """
    return json.loads(subprocess.check_output(
        ["node", "--input-type=module", "-e", loader, str(track)],
        cwd=Path(__file__).resolve().parents[1],
    ))
