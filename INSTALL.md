# Installing the expanded Nexus District
1. Back up the existing ildrm.github.io repository. Merge the contents of this archive into its existing default branch; do not remove unrelated existing content (CV, FAQ, public downloads, domain records).
2. For ordinary branch-based GitHub Pages hosting, leave the existing Pages source unchanged and omit the optional .github/workflows/refresh-catalog.yml. The project room dynamically loads the public GitHub repository catalog at each first room entry per browser session, and provides manual refresh.
3. For unattended daily fallback updates and deployments, retain the included workflow and select **GitHub Actions** under the repository's Settings > Pages > Build and deployment > Source. Ensure repository Actions permissions allow the supplied workflow to commit the updated catalog. Existing custom domain CNAME must remain ildrm.com. Run the workflow manually once to verify. On failure, existing production stays unchanged.
4. For local testing, serve the folder via python -m http.server 8000, then open http://localhost:8000. A secure HTTPS context (or localhost) is necessary for camera permission. Never expose a GitHub personal access token to client JavaScript.

The workflow only uses the public GitHub API without credentials for repository retrieval; repository actions credentials are supplied exclusively by GitHub Actions to push the public snapshot and deploy. The archived snapshot represents the last successful public sync, not a guarantee that a previously public repository remained public during an outage.

## New controls and dossiers
Use arrow keys or WASD, E to inspect, Escape to close an exhibit or exit a room. Enable two-hand camera controls through Settings. Left hand moves; right hand looks or scrolls. Thumb+index selects, thumb+middle backs out. Recenter or swap roles in the camera HUD. A local camera check on the deployment browser is recommended.

The bundled hexa-project-details.json is the dated portfolio research snapshot. It matches repositories by name and ID and never creates exhibits itself. GitHub catalog updates continue automatically; new repositories get repository metadata and on-demand README content when HEXA information is unavailable. The HEXA code-readiness estimates are not project completion percentages, and the business canvases are proposed models, not proven commercial results.

## Local Chat
The Chat page is static: deploy chat.html, chat.css, chat.js, chat-core.mjs, chat-worker.js, and chat-weather.mjs with the existing files. Use HTTPS (or localhost). Qwen3.5 0.8B ONNX-OPT is loaded only with permission: Q4F16 (WebGPU) text weights about 584 MB, Q4 (CPU) text weights about 647 MB, with additional tokenizer/runtime files. Cache reuse depends on storage. No server, API key or build step is needed. Weather searches are optional direct requests to Open-Meteo after the visitor chooses a city; chat messages are not transmitted. Run node tests/chat-state.mjs and node tests/chat-weather.mjs.

## Chat Markdown formatting
Deploy chat-format.mjs, vendor/marked.esm.mjs, and vendor/MARKED-LICENSE.md together with the other Chat files. The locally bundled renderer needs no CDN, build step or API. Run node tests/chat-format.mjs to verify Markdown and safety handling.
 
## Theme, language and upgraded game
Deploy all files in this package, including the static locale modules, shared preferences, UI glossaries and avatar presets. The site supports 20 languages, with Bengali replacing Hebrew. Persian, Arabic and Urdu display right to left; Persian uses Estedad. All translations ship with the site; there is no Google or other external translation API. The currently selected dictionary is imported directly from the site. New repositories continue to appear dynamically; new descriptions without prepared translations link to the original GitHub source. Existing project dossiers have bundled localized text. Technical names, source-code and raw README material are preserved. To update translations, edit the static locale modules or compile locally prepared JSON with the offline script. Run `python scripts/localize.py` and `node tests/localization.mjs`.

Open **Character → Customize** to rotate and edit any of seven models, then select **Apply and select**. Each appearance is saved locally. The résumé link after Chat and the in-game profile both use the active language. Keep all 20 PDF files in the resumes folder.

When updating a deployed GitHub repository, remove the obsolete `locales/*.json` language packs (including `he.json`) and the old translation script, then copy in the new files. Do not delete unrelated user assets or CV/FAQ files.


## TinyASR voice input

No additional server or build step is required. Keep the bundled `vendor/tinyasr/` folder and `chat-voice-*.js/.mjs`, `tinyasr-engine.mjs` and `voice-language.mjs` files. GitHub Pages HTTPS is required for microphone access. The spoken-language model (~34–42 MB including runtime assets) is loaded only after consent. Chat still requires separate Qwen consent. See README for details.
