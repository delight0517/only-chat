'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { findProjectSources, sourceContext } = require('../src/core/ProjectSourceHandoff.js');
function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'atlas-handoff-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, '.atlas/handoffs'), { recursive: true });
  fs.writeFileSync(path.join(root, 'game.js'), 'export {};');
  const manifest = { schema:'atlas-project-handoff-v1', id:'coast-play',
    aliases:['coast play'], publicUrls:['https://example.test/play/'],
    editablePaths:['game.js'], entrypoint:'game.js', sourceReadme:'game.js' };
  const save = m => fs.writeFileSync(path.join(root,'.atlas/handoffs/game.json'), JSON.stringify(m));
  return { root, manifest, save };
}
test('finds editable source by URL and alias', t => {
  const {root,manifest,save}=fixture(t); save(manifest);
  assert.equal(findProjectSources(root,'fix https://example.test/play/?v=1')[0].entrypoint,'game.js');
  assert.equal(findProjectSources(root,'COAST PLAY')[0].id,'coast-play');
  assert.match(sourceContext(root,'coast play'),/game.js/);
});
test('ignores unrelated, malformed and missing paths', t => {
  const {root,manifest,save}=fixture(t);
  save({...manifest,editablePaths:['../outside','missing.js']});
  assert.deepEqual(findProjectSources(root,'coast play'),[]);
  save(manifest); assert.equal(sourceContext(root,'https://other.test/play/'),'');
});
test('rejects paths outside the workspace through symlinks', t => {
  const {root,manifest,save}=fixture(t);
  try { fs.symlinkSync(os.tmpdir(),path.join(root,'outside'),'dir'); } catch { return t.skip('symlink unavailable'); }
  save({...manifest,editablePaths:['outside']});
  assert.deepEqual(findProjectSources(root,'coast play'),[]);
});
test('registered workspaces provide locations without reading source contents', t => {
  const {root,manifest,save}=fixture(t); save(manifest);
  const other=fs.mkdtempSync(path.join(os.tmpdir(),'atlas-other-'));
  t.after(()=>fs.rmSync(other,{recursive:true,force:true}));
  const context=sourceContext(other,'https://example.test/play/',{roots:[root]});
  assert.match(context,/workspaceRoot/); assert.match(context,/game.js/);
  const {register}=require('../bin/atlas-handoff.js');
  const config=path.join(other,'config','workspaces.json');
  register(root,config); register(root,config);
  assert.deepEqual(JSON.parse(fs.readFileSync(config,'utf8')),[fs.realpathSync(root)]);
});
