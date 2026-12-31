# Project source handoffs

Only Chat reads `.atlas/handoffs/*.json` in the current workspace when a new
turn starts. A manifest with schema `atlas-project-handoff-v1` associates
project aliases and public URLs with existing editable files in that workspace.
The matching locations are included as context for the agent, including dispatched
workers using the same engine. The agent should read the files and follow the
workspace's instructions and existing tool permissions.

To find a different local checkout, register it once from the Only Chat repo.

```sh
node bin/atlas-handoff.js register /absolute/path/to/project
```

On Windows use the full checkout path. Registration stores paths in
`~/.only-chat/project-workspaces.json`. A matching external workspace is reported
with its root; the user must open that workspace through the normal access flow.
Registration does not clone repositories, grant access, publish code or sync devices.

## Manifest example

```json
{
  "schema": "atlas-project-handoff-v1",
  "id": "example-play",
  "aliases": ["Example Play"],
  "publicUrls": ["https://example.org/play/"],
  "entrypoint": "src/game.js",
  "sourceReadme": "README.md",
  "editablePaths": ["src/game.js", "src/game.css", "README.md"]
}
```

Use repository-relative paths and keep credentials, private tokens and invitation
codes out of manifests. URL matching ignores query strings and fragments.
Manifest data never executes commands. Missing files, malformed manifests and
paths escaping the checkout are ignored. Each agent needs access to the checkout
and its own registration on each device.

## Tests

```sh
node --test tests/projectSourceHandoff.test.js
node --check src/core/AgentEngine.js
```
