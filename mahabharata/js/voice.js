/* Natural voices for Listen: the Kokoro speech model (Apache 2.0) run on the reader's own
   graphics chip with WebGPU. Nothing loads until someone asks for it; then the library comes
   from jsDelivr and the model from Hugging Face, and the browser keeps the model for next time.
   Without WebGPU the model is slower than speech, so MB.neural.available() says no. */
(function () {
  const LIB = "https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/dist/kokoro.web.js";
  const MODEL = "onnx-community/Kokoro-82M-v1.0-ONNX";
  const work = `
    let tts;
    self.onmessage = async ({ data }) => {
      const { id, text, voice, dtype } = data;
      try {
        if (dtype) {
          const { KokoroTTS } = await import("${LIB}");
          tts = await KokoroTTS.from_pretrained("${MODEL}", { device: "webgpu", dtype,
            progress_callback: p => { if (p.status === "progress" && /onnx$/.test(p.file || "")) postMessage({ progress: p.progress }); } });
          await tts.generate("Ready.", { voice });      // the first run is slow while the graphics code compiles
          postMessage({ id });
        } else postMessage({ id, blob: (await tts.generate(text, { voice })).toBlob() });
      } catch (e) { postMessage({ id, error: String(e && e.message || e) }); }
    };`;

  let worker = null, loading = null, ready = false, ids = 0, onProgress = () => {};
  const waiting = new Map(), clips = new Map();
  const ask = msg => new Promise((ok, fail) => { const id = ++ids; waiting.set(id, { ok, fail }); worker.postMessage({ id, ...msg }); });
  function fall(message) {
    if (worker) worker.terminate();
    worker = loading = null; ready = false;
    waiting.forEach(w => w.fail(new Error(message))); waiting.clear();
  }

  let adapter;
  const findAdapter = () => adapter = adapter || (navigator.gpu ? navigator.gpu.requestAdapter().catch(() => null) : Promise.resolve(null));

  MB.neural = {
    voices: [["bm_george", "George (British)"], ["bf_emma", "Emma (British)"], ["af_heart", "Heart (American)"], ["am_michael", "Michael (American)"]],
    available: async () => !!await findAdapter(),
    size: "325 MB",                                  // the smaller fp16 model comes out as noise on WebGPU
    get ready() { return ready; },
    load(voice, progress) {
      onProgress = progress;
      return loading = loading || (async () => {
        if (!await findAdapter()) throw new Error("WebGPU is not available");
        const url = URL.createObjectURL(new Blob([work], { type: "text/javascript" }));
        worker = new Worker(url, { type: "module" });
        worker.onmessage = ({ data }) => {
          if (data.progress != null) return onProgress(data.progress);
          const w = waiting.get(data.id);
          waiting.delete(data.id);
          if (w) data.error ? w.fail(new Error(data.error)) : w.ok(data.blob);
        };
        worker.onerror = e => fall(e.message || "The voice could not start");
        await ask({ voice, dtype: "fp32" });
        ready = true;
      })().catch(e => { fall(e.message); throw e; });
    },
    // Resolves to a playable URL. Keeps the last few clips, so asking ahead of time makes the next one instant
    clip(text, voice) {
      const key = voice + "|" + text;
      if (!clips.has(key)) {
        const p = ask({ text, voice }).then(b => URL.createObjectURL(b));
        p.catch(() => clips.delete(key));
        clips.set(key, p);
        if (clips.size > 12) { const [old, q] = clips.entries().next().value; clips.delete(old); q.then(u => URL.revokeObjectURL(u), () => {}); }
      }
      return clips.get(key);
    },
  };
})();
