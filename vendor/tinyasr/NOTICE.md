# TinyASR voice input third-party components

- TinyASR v10 WebAssembly runtime: [dkaraush/tinyasr](https://github.com/dkaraush/tinyasr), revision `c2e03f26442ab2e4b9e14c3919a85eede2f86d84`. The unmodified upstream WASM binary has SHA-256 `feaf674f85b66ff80243397f3c10f103d5eef92ffae277490601ea45af2eb0e7`. Licensed under Apache-2.0 (see TinyASR-LICENSE.txt).
- Model weights and voice activity detector: [TelegramMessenger/TinyASR](https://huggingface.co/TelegramMessenger/TinyASR), revision `0b8ad96c026b90e3d47e20fa2b3d7b0c87a68239`. The selected compressed weights are downloaded on demand, not bundled with the site. Refer to the model card for training-data details and licensing.
- Silero VAD: [snakers4/silero-vad](https://github.com/snakers4/silero-vad). MIT license (see Silero-VAD-LICENSE.txt). The compressed VAD is the unmodified dependency distributed with TinyASR.
- The browser code for local microphone capture, the C ABI adapter, worker, consent, and UI was developed for this website. The [TinyASR-Persian-Lab](https://github.com/ildrm/TinyASR-Persian-Lab) was reviewed for its Persian 16 kHz recognition workflow; its desktop/server service is not required or included.
