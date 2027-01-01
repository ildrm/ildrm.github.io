# Nexus District — playable portfolio

A static multipage Three.js portfolio structured as a third-person exploration game. Walk using WASD and arrow keys, drag to look around, click any highlighted destination to travel and interact, or use the shared navigation for instant travel. The local map is interactive. Touch controls are included.

The game has an original 3D floor plan, modeled avatar, scene-specific destinations, collision-aware movement and object inspection. All links, repository data, professional records, and contact actions remain tied to the relevant exhibits. The complete searchable repository archive, career history, education and publications are available in the room directories.

## Hosting
Deploy the contents of this folder at the GitHub Pages root. Keep the existing custom domain configuration. No package install or build step is required. Serve over HTTP rather than opening a file:// URL directly.

The vendored Three.js modules and their MIT license are located under `vendor/`. WebGL 2 is the primary renderer; when unavailable, a CPU canvas renderer renders the same 3D scene, camera and hit testing at reduced visual fidelity.

## Dynamic Project Foundry
The public GitHub API is paginated on room entry; only public, non-fork repositories owned by `ildrm` are included. Exclusions are adjustable in `project-catalog.js`. The catalogue caches for 15 minutes per browser session; Refresh from GitHub fetches immediately. A verified public snapshot (154 originals on 2026-12-29) is used if GitHub is unreachable. If a previously public repository becomes private, a successful sync removes it; the historic fallback must be updated as well. No credentials are embedded.

Eight color-coded sectors and procedural model templates give every eligible project a physical exhibit, an orbiting name sign, a repository link, and an illuminated proximity inspection. Local geometry is lazy-loaded; the whole-room map and searchable directory cover all projects. Distant visits use fast travel followed by a walking approach. WebGL uses actual ambient/directional dimming and a spotlight; the CPU fallback approximates the effect.

## Expanded edition (December 2026)

Eleven unique playable spaces: Nexus Concourse, Project Foundry, Systems Lab, Operations Deck, Data Refinery, Intelligence Lab, Architecture Studio, Career Archive, Knowledge Vault, Innovation Hangar and Comms Tower. The Concourse connects them through spatial portals and a shared Map menu. All exhibits use smoothly animated proximity lighting. Inspecting a station opens its relevant record and links; technical exhibits also connect to filtered project listings.

- Modes: free exploration, recruiter shortcuts, developer shortcuts and a guided tour; the classic portfolio at `portfolio.html` is a fully readable, accessible HTML alternative with 16 career records, education, publications and live project search.
- Field log: local browser discovery progress, technology inventory, skill tree, achievements and a hidden terminal.
- Project Foundry: nine interactive concept demonstrations (not the actual repository applications), public readme/release inspection and linked related technologies.
- Guide: local retrieval/search over the real portfolio and public repository metadata, not a remote generative AI model. No API key or backend.
- Settings: original generated ambient soundtrack (35-second crossfaded loop), step and selection effects, audio opt-in, volume controls, graphics presets, reduced interface animations and screenshot capture.
- Optional experimental hand controls: pinned MediaPipe Hand Landmarker SDK/model downloads only after opt-in, processing on device. The camera is disabled by default and its tracks stop on exit, tab hiding or Stop camera. Move one palm from its calibrated neutral position; pinch thumb and index to interact. A second hand may select. Camera access and third-party model availability depend on the browser; WASD/touch remain available.
- Shahin's supplied photograph is integrated as a real texture in the Concourse, and shown in the inspector, recruiter and classic views.

## Deployment notes

The ZIP is a root-level static GitHub Pages package; merge its files into the existing website repository rather than deleting unrelated routes such as the existing CV or FAQ. Preserve project history and the domain configuration. The included optional scheduled GitHub Actions workflow updates the public repository snapshot and can deploy it through the GitHub Pages Actions source when enabled. No credentials or private repository data are included. The live catalog is fetched by the visitor's browser; the fallback is historical and may temporarily show a previously public project until refreshed, so keep the snapshot current.

Audio starts only after the visitor enables it, due to browser autoplay policies. The WebGL renderer should be tested again on a hardware-accelerated browser; the cloud verification used the software 3D fallback. Camera controls are experimental and require real-device testing. The project descriptions are live when available; the demonstrations are explicit local concept simulations.

## Two-hand navigation and project dossiers (December 2026)

- Arrow keys or physical WASD: movement. Drag: camera. E: interact. Escape: close a dialog or inspected exhibit, then return to the Concourse from any room. Every room also has a Concourse button.
- Optional Settings → Enable two-hand controls: hold both open palms in a comfortable neutral position. Left controls movement, right controls horizontal and vertical camera orbit; the right hand scrolls an open details panel. Thumb + index selects; thumb + middle goes back. Hold briefly and release before repeating. Recenter or Swap hands if needed. No microphone or camera upload is used. Physical camera tracking requires HTTPS and the external MediaPipe runtime and model. This feature is experimental; deterministic gesture tests are in tests/gestures.mjs.
- All 154 saved public original GitHub repositories have project dossiers, joined by repository ID. 147 are matched to the HEXA public portfolio source (pinned commit and dated assessment in hexa-project-details.json); seven use their own public GitHub README. The GitHub list continues to refresh dynamically, and unassessed new items display repository facts and can load a README. Readiness is an estimate, not completed feature percentage, and business-model proposals are not operating business or revenue claims.

## Local AI Chat

The **Chat** navigation link opens a separate static terminal at `chat.html`. The 3D game is not initialized there, leaving more memory for the model. The first screen asks for explicit download permission; declining or canceling keeps chat disabled. No model or machine-learning library is downloaded before consent.

The local module worker uses Transformers.js 4.3.2 and the pinned `onnx-community/Qwen3.5-0.8B-ONNX-OPT` revision `9a4c21d8f724176b0a7edaaed36303044451886e`. Only the text decoder and embedding sessions are loaded: no vision/audio weights. On WebGPU with shader-f16, the Q4F16 text graphs total about 584 MB; on CPU the Q4 text graphs total about 647 MB. Before consent, the UI estimates a first download of 620–680 MB (WebGPU) or 680–750 MB (CPU), including tokenizer and runtime overhead; actual transfer varies with cache and browser. Automatic mode detects hardware locally. Browser support and memory determine whether the model runs; a real inference smoke test must complete first.

Cache Storage reuses completed model downloads where quota permits. Users can delete the dedicated Qwen and legacy Gemma model caches. CDN runtime assets may still require network access. The model executes locally, with no hosted inference API and no conversation persistence. A short system instruction asks the model to use the requested language and acknowledge uncertainty; a Persian-language instruction is used for predominantly Persian input. Fast mode uses deterministic decoding and a 384-token reply budget; optional Reasoning mode uses up to 768 tokens including reasoning, with only the final answer displayed. New chat, Stop and Unload remain available. Small local models can still make errors; a GPU is recommended for the longer reasoning mode.

Optional Weather is an explicit client-side city lookup: the user enters a city and searches with Open-Meteo's geocoding API, then confirms a matching place to fetch current conditions. It sends no chat messages and does not request device location. Basic English and Persian current-weather questions prompt the visitor to use the Weather tool instead of inventing live weather. API availability depends on the visitor's network. No API key, server or build step is needed; serve via HTTPS for WebGPU, or localhost for development.

Run `node tests/chat-state.mjs`, `node tests/chat-weather.mjs` and `node tests/chat-format.mjs` to test consent gating, the local state machine, multilingual/weather handling, reasoning output filtering, weather payload validation and safe formatting.

Message presentation uses locally vendored Marked 17.0.5 (MIT) only as a lexer. The same safe DOM renderer formats both prompts and replies, including GFM Markdown, inline and fenced code, lists, quotes, and scrollable tables. Incomplete fences are rendered as code through the end of the streamed text; the original message stays unchanged in conversation history. Raw HTML is displayed literally and remote images are not loaded. Only explicit HTTP(S)/mailto links are enabled. Run `node tests/chat-format.mjs` to validate formatting and safe rendering.

## Global appearance and localization

Light/dark appearance and language controls are shared by the 3D world, every room, the classic portfolio and Chat. Preferences are saved locally in the browser; the light palette changes the rendered scene's materials and lighting as well as the interface. The 3D avatar has articulated limbs, armor and a redesigned helmet; room surfaces, architectural features, project plinths and lighting have been upgraded without changing the navigation and interaction geometry.

Twenty languages: English, Persian, Arabic, Bengali, Urdu, Turkish, German, French, Spanish, Italian, Portuguese, Dutch, Russian, Ukrainian, Polish, Simplified Chinese, Japanese, Korean, Hindi and Indonesian. Persian, Arabic and Urdu are right-to-left; Bengali is left-to-right; the controls mirror without changing physical movement directions or map coordinates. Appropriate variable/family fonts are loaded per chosen language, including Estedad for Persian, via Google Fonts with local system fallbacks. Only the active locale's static JavaScript module is loaded. English is embedded in the original content.

The locale packs are bundled static translations with context-reviewed UI, technical terminology and profile-name overrides. Bengali was prepared using local model inference and reviewed UI phrases. Existing prose is machine-assisted; technical identifiers, source code, URLs, contact details and original README files remain in their published form. No external translation calls or translation API keys are used. New public repositories appear automatically; translations for their new descriptions must be prepared offline and shipped in a future locale-pack update (the source remains accessible via GitHub). Run `python scripts/localize.py` to audit the installed static dictionaries and `node tests/localization.mjs` to verify languages, direction, typography, page integration and dictionary coverage.

To switch the game avatar, use **Character** in the game HUD or **Settings → Character → Choose character**. Nexus Scout, Atlas Guardian and Pulse Engineer have distinct 3D silhouettes, equipment and palettes. The selection is saved on the device; navigation, game controls and exhibit interactions are unchanged.

## Owner name localization
The canonical name mapping is maintained in `person-name.mjs` (or `person-name.mjs` in the GitHub Pages package). Persian and Arabic display the owner's exact spelling, شاهین ایلدرمی; other scripts use proposed phonetic transliterations. Latin-script locales retain Shahin Ilderemi, except Turkish (Şahin İlderemi). The homepage, navigation titles, loading screen, profile copy and 3D labels use the same mapping. The logo, English identity, URLs, repository names and visitor chat text are unchanged. Run `node tests/person-name.mjs` to validate the mapping.

## Local voice dictation (TinyASR)

The Chat page has an independent microphone control. On opening it, the visitor selects
one spoken language (all 20 site languages are supported) and sees an estimated
first-download size. Only after clicking **Download voice model** does a worker fetch
the pinned TinyASR v10 runtime, Silero voice activity detector and selected INT4 language
pack (approximately 34–42 MB in total). No speech model is downloaded on initial page
load. Successfully initialized compressed weights may be cached locally; the dialog
can clear that cache. Changing to a different pack requires explicit confirmation.

After the model initializes, **Start recording** separately requests microphone
permission. **Stop and transcribe** (or the 60-second recording limit) releases the
microphone, resamples captured mono audio to 16 kHz, and transcribes locally in a
dedicated Web Worker using TinyASR's full-context file decoder with beam size 4.
Only the editable transcript is appended to the existing draft, never auto-sent.
The existing Qwen download consent still controls whether that draft can be sent.
Closing the dialog cancels active work; recording data is not persisted or uploaded.
This requires a secure origin (HTTPS or localhost), WebAssembly, AudioWorklet and
a modern browser. Speech language is explicitly selected rather than detected
automatically. Recognition accuracy and speed depend on language, audio and device.

Sources: [TinyASR runtime](https://github.com/dkaraush/tinyasr),
[Persian Lab](https://github.com/ildrm/TinyASR-Persian-Lab), and
[Telegram TinyASR model card](https://huggingface.co/TelegramMessenger/TinyASR).
See `vendor/tinyasr/NOTICE.md` in the static assets for pinned revisions and licenses.
Offline UI translations are bundled; no online speech or translation API is invoked.
Run `node tests/chat-voice.mjs` to verify the voice mappings, translations, audio utilities,
and bundled WASM. An optional `TINYASR_TEST_DIR` with the pinned compressed model files
and 16 kHz float32 test speech runs actual local inference as well.

### Resume downloads and avatar workshop

All 20 supported locales have standalone PDF downloads in `resumes/`. The English CV is unchanged. The Persian edition uses embedded Estedad, separate technical text runs and right-to-left page order. Arabic and Urdu also use right-to-left reading order. The localized editions cover all 16 roles, education, technical skills, projects, writing, separate forks and charts. They condense some descriptions and retain original publication titles alongside translations. Counts reflect the January 1, 2027 CV snapshot of 158 original public repositories and 66 forks. No translation service is required.

Open **Character → Customize** to preview any character. Drag the preview or focus it and press the left and right arrow keys to rotate. **Apply and select** saves the settings on this device. The seven choices use the actual game meshes in their cards and previews. Reduced motion disables the workshop's automatic rotation and demonstration.

### Character structure and movement

- `characters.mjs` validates appearance settings. `game-world.js` builds the Scout. `avatar-models.mjs` assembles the Guardian, drone, humans and vehicle components. The coordinate system uses positive Y for height and negative Z for forward travel.
- `rig-motion.mjs` defines each model's rest dimensions and speeds. The pelvis supports two hip → knee → ankle chains. Each walking cycle advances by distance divided by scaled stride. Stance occupies 60% of a walking cycle and 38% of a running cycle. During stance, the ankle moves backward relative to the pelvis at the speed of travel. The leg solver maintains the target ankle height, selects forward knee flexion and counter-rotates the foot. Arms alternate with the opposite leg. Footstep events follow stance changes.
- `coachwork.mjs` builds original game-scale interpretations of a Kawasaki Ninja ZX-10R and Bugatti Chiron with occupants. The shell, glass, suspension, front steering pivots and spinning wheels are separate. Wheel rotation uses the rolling radius and signed distance. Steering, reverse, banking and braking are assisted for the narrow rooms. This is an arcade driving system with low-speed steering assistance.
- `avatar-preview.js` shares one secondary graphics context across the chooser and editor. On devices without WebGL, `rig-raster.mjs` uses a depth buffer for the visible character rectangle to resolve intersecting parts.
- Run `node tests/rig-motion.mjs` using Node.js 24 to check both gaits, all seven rigs and direct waypoint approaches at multiple frame rates. The waypoint test uses open space. Run `node tests/avatar-resume.mjs` to check the customization fields and download routes.

All 13 static HTML pages have canonical metadata, structured data, Open Graph, Twitter metadata and sitemap entries for the GitHub Pages domain. Static PDFs are not loaded until requested.
