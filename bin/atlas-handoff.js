#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { registeredRoots } = require('../src/core/ProjectSourceHandoff.js');

function register(root, configFile = path.join(os.homedir(), '.only-chat', 'project-workspaces.json')) {
  const real = fs.realpathSync(root);
  const dir = fs.realpathSync(path.join(real, '.atlas', 'handoffs'));
  const relative = path.relative(real, dir);
  if (relative.startsWith('..') || path.isAbsolute(relative) || !fs.statSync(dir).isDirectory()) {
    throw new Error('Workspace handoff directory is unsafe.');
  }
  const roots = [...new Set([...registeredRoots(configFile), real])];
  if (roots.length > 30) throw new Error('Workspace registration limit reached.');
  const parent = path.dirname(configFile);
  fs.mkdirSync(parent, { recursive: true, mode: 0o700 });
  if (fs.lstatSync(parent).isSymbolicLink()) throw new Error('Config directory must not be a symlink.');
  const temp = configFile + '.' + require('node:crypto').randomBytes(8).toString('hex') + '.tmp';
  try {
    fs.writeFileSync(temp, JSON.stringify(roots, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
    fs.renameSync(temp, configFile);
  } finally { try { fs.unlinkSync(temp); } catch {} }
  return real;
}
if (require.main === module) {
  if (process.argv[2] !== 'register' || !process.argv[3]) {
    console.error('Usage: node bin/atlas-handoff.js register /absolute/path/to/workspace');
    process.exitCode = 2;
  } else {
    try { console.log('Registered workspace:', register(process.argv[3])); }
    catch (error) { console.error(error.message); process.exitCode = 1; }
  }
}
module.exports = { register };
