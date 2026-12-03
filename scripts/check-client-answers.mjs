import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import ts from 'typescript';
import { createServer } from 'vite';

// Check the actual production output, including string escapes applied by the minifier.
const directory = process.argv[2] ?? '.svelte-kit/output/client';
const files = (await readdir(directory, {recursive:true})).filter((name) => name.endsWith('.js'));
assert.ok(files.length, 'Build the site before checking its browser bundles.');
const vite = await createServer({mode:'test', logLevel:'error', server:{middlewareMode:true, ws:false}});
try {
  const { curriculumText } = await vite.ssrLoadModule('/src/lib/curriculum/text-index.ts');
  const { paperCoverage } = await vite.ssrLoadModule('/src/lib/curriculum/coverage/index.ts');
  const { findWrittenSubject } = await vite.ssrLoadModule('/src/lib/curriculum/written.ts');
  const practice = curriculumText(null, {activePaper:null, paperStatusUnavailable:false}).textRows;
  const official = paperCoverage.flatMap(({year,track,parts}) => parts.filter((part) => part.kind === 'written')
    .map(({part}) => ({id:`paper-${year}-q${track}${part}`})));
  const subjects = [...practice,...official].map(({id}) => findWrittenSubject(id));
  for (const name of files) {
    const source = ts.createSourceFile(name, await readFile(join(directory,name),'utf8'), ts.ScriptTarget.Latest);
    const literals = new Set();
    function visit(node) {
      if (ts.isStringLiteralLike(node)) literals.add(node.text);
      ts.forEachChild(node, visit);
    }
    visit(source);
    for (const {id,answer,prompt} of subjects) {
      // A short answer like "25." can occur elsewhere; the accompanying question identifies it.
      if (answer.length >= 24 || literals.has(prompt)) {
        assert.ok(!literals.has(answer), `Private marking answer for ${id} found in ${name}`);
      }
    }
  }
  console.log(`Checked ${subjects.length} written answers across ${files.length} browser bundles.`);
} finally {
  await vite.close();
}
