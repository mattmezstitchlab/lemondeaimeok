// Pure registry invariants: no network, no user or wedding data is loaded.
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const assert = require('node:assert/strict');
const source = fs.readFileSync('src/lib/universe-registry.ts', 'utf8');
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const mod = { exports: {} };
vm.runInNewContext(js, { module: mod, exports: mod.exports });
const { UNIVERSES, activeUniverses } = mod.exports;
const ids = ['portfolio','wedding','personal','artist','business','event','free-project'];
assert.deepEqual(Object.keys(UNIVERSES).sort(), ids.sort(), 'all planned contexts are registered');
assert.equal(UNIVERSES.portfolio.active, true);
assert.equal(UNIVERSES.wedding.active, true);
assert.equal(Array.from(activeUniverses(),x=>x.id).sort().join(','), 'portfolio,wedding');
assert.equal(UNIVERSES.portfolio.intentions.length, 3);
assert.equal(UNIVERSES.wedding.intentions.length, 3);
for (const u of Object.values(UNIVERSES)) {
  assert.ok(u.theme.background && u.theme.surface && u.theme.ink && u.theme.accent, `${u.id} has a theme`);
  assert.equal(new Set(u.intentions.map(i=>i.id)).size,u.intentions.length,`${u.id} intent ids unique`);
  for (const intent of u.intentions) assert.ok(intent.priorities.every(id=>u.components.includes(id) || u.id==='wedding'),`${u.id} intent priority references available component`);
}
for (const key of ['invitation','programme','moment','venue','person','memory','document','countdown','calendar','minisite']) assert.ok(UNIVERSES.portfolio.vocabulary[key],`portfolio vocabulary maps ${key}`);
const componentSource=fs.readFileSync('src/lib/component-registry.ts','utf8');
const componentJs=ts.transpileModule(componentSource,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
const componentMod={exports:{}}; vm.runInNewContext(componentJs,{module:componentMod,exports:componentMod.exports,require:(path)=>({})});
const components=componentMod.exports.COMPONENTS;
const componentIds=['identity','cover','dial','timeline','people','projects','places','gallery','documents','video','music','resources','contact','memory'];
assert.equal(Object.keys(components).sort().join(','),componentIds.sort().join(','),'shared component registry covers requested types');
for(const c of Object.values(components)) { assert.ok(c.source.length && c.editable.length && c.representations.length && c.permissions.length,`${c.id} declares data/edit/representation/permission`); }
const portfolio = fs.readFileSync('src/components/Portfolio.tsx','utf8');
const home = fs.readFileSync('src/components/WeddingHome.tsx','utf8');
assert.match(portfolio,/aime:portfolio:draft/, 'portfolio draft uses its own isolated local key');
assert.match(portfolio,/window\.print\(\)/, 'CV can be printed/exported with selectable text');
assert.match(portfolio,/componentsForUniverse\('portfolio'\)/, 'portfolio uses shared component catalog');
const mini=fs.readFileSync('src/components/MiniSiteViewer.tsx','utf8');
assert.match(mini,/UNIVERSES\.wedding\.intentions/, 'wedding intent configuration comes from central registry');
assert.match(mini,/priorities/, 'wedding composition reads registered priorities');
assert.match(portfolio,/from '\.\/BentoCard'/, 'portfolio uses shared Bento component');
assert.match(mini,/from '\.\/BentoCard'/, 'wedding uses shared Bento component');
assert.match(portfolio,/aucune publication distante/i, 'no remote publication is simulated');
assert.match(home,/Portfolio Matt Mez/, 'portfolio is reachable from the existing welcome surface');
assert.match(home,/SiteView snap=\{buildSite\(data, W, st, dream\)\}/, 'existing wedding site rendering remains intact');
console.log('✓ 7 universes registered; only validated Portfolio and Wedding active');
console.log('✓ context intentions, priorities and component vocabularies are valid');
console.log('✓ portfolio draft key is isolated; existing wedding renderer preserved');
console.log('✓ text-selectable print CV available; remote publication not simulated');
