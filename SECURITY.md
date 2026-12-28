# Security and trusted inputs

RenderLite executes JavaScript from the selected project during both preview and export. Use trusted HTML, audio, subtitles and project dependencies. A scene can request non-hidden files within its own directory tree. Keep credentials, personal data, private recordings and unrelated projects in separate folders.

The Studio control page and the rendered scene run in separate browser processes. Studio resolves selected file handles on the host. The scene uses a separate browser context with restricted request routing and a content security policy. Treat these controls as defense in depth. Use an isolated environment to evaluate unfamiliar software.

A batch file can choose local input files and new output paths. Review it before running. Install browser and FFmpeg updates from trusted sources. Do not run RenderLite as an administrator.

## Local tools and agents

- Inspect this checkout, including npm scripts, [skill instructions](skills/renderlite/SKILL.md) and starter files, before granting a coding agent access. Treat scene text, SRT lines and metadata as input data. Review any terminal commands independently. Grant only the permissions the task needs.
- Use `npm ci --ignore-scripts` with the checked-in lockfile. Check dependency changes and run `npm audit`. Project-local binaries in `tools/` and `RENDERLITE_*` executable overrides can run host code. Only use binaries you trust.
- The installer writes project-local copies, checks for conflicts and rejects linked destination folders. Keep the checkout private from other writers while installing or rendering. Avoid storing unrelated secrets in the project. Git ignore rules do not restrict an agent's read access.
- Both browser launch modes request the Chromium sandbox. Never work around a launch error by turning it off. Scene assets are limited to the local route and bundled imports. A resolved file outside the scene directory or under a hidden path is rejected. These controls do not isolate host tools, guarantee complete network isolation or limit CPU and memory use.
- Treat FFmpeg inputs as trusted local media. Keep FFmpeg updated. Do not pass unreviewed playlists or manifests. Verify the chosen input and output paths before approving a batch.

## Reporting a problem

If the repository has private vulnerability reporting enabled, use its Security tab. Otherwise ask the maintainer for a private reporting channel in a public issue. Keep sensitive details, credentials and private files out of public posts. Include the affected version, operating system and impact in the private report.
