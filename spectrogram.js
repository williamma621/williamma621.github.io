// The examples generate samples in memory. No audio is played, stored or sent.
(() => {
  const panel = document.querySelector('#verse .example');
  const canvas = panel.querySelector('canvas');
  const {width, height} = canvas;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(width, height);
  const mic = panel.querySelector('#microphone');
  const status = panel.querySelector('#source-note');
  const initialStatus = status.textContent;
  const filter = panel.querySelector('#convolve');
  const sources = panel.querySelectorAll('.switch button');
  const size = 1024;
  const rate = 16000;
  const seconds = 4;
  const maxHz = 2000;
  const tau = 2 * Math.PI;
  const pixels = new Uint8Array(width * height);

  // Each sample uses the same analysis window so the visual comparison is repeatable.
  function signal(breath) {
    const samples = new Float32Array(rate * seconds);
    let phase = 0, seed = 17, noise = 0;
    for (let i = 0; i < samples.length; i++) {
      const t = i / rate;
      const u = (t % 2) / 2;
      const envelope = Math.sin(Math.PI * u) ** 1.5;
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      noise = .87 * noise + .13 * (seed / 2147483648 - 1);
      if (breath) {
        samples[i] = envelope * noise * (t < 2 ? .75 : 1.4);
      } else {
        const pitch = (t < 2 ? 152 : 230) + 22 * Math.sin(Math.PI * u) + 2 * Math.sin(31 * t);
        phase += tau * pitch / rate;
        let hum = 0;
        for (let h = 1; h <= 12; h++) hum += Math.sin(phase * h) / h ** 1.4;
        samples[i] = envelope * (.45 * hum + .009 * noise);
      }
    }
    return samples;
  }

  // Offline radix-2 FFT for the synthetic inputs. The live path uses Web Audio.
  function analyse(samples) {
    const real = new Float64Array(size);
    const imag = new Float64Array(size);
    const window = real.map((_, i) => .42 - .5 * Math.cos(tau*i/size) + .08 * Math.cos(2*tau*i/size));
    const cos = real.map((_, i) => Math.cos(tau*i/size));
    const sin = real.map((_, i) => -Math.sin(tau*i/size));
    const reversed = real.map((_, i) => {
      let result = 0;
      for (let bit = 1; bit < size; bit *= 2) result = result * 2 + Number(Boolean(i & bit));
      return result;
    });
    const result = new Uint8Array(width * height);
    for (let x = 0; x < width; x++) {
      const offset = Math.round(x * samples.length / width) - size / 2;
      imag.fill(0);
      for (let i = 0; i < size; i++) real[reversed[i]] = (samples[offset + i] || 0) * window[i];
      for (let span = 2; span <= size; span *= 2) {
        for (let base = 0; base < size; base += span) {
          for (let i = 0; i < span / 2; i++) {
            const a = base + i, b = a + span / 2, k = i * size / span;
            const r = real[b] * cos[k] - imag[b] * sin[k];
            const im = real[b] * sin[k] + imag[b] * cos[k];
            real[b] = real[a] - r;
            imag[b] = imag[a] - im;
            real[a] += r;
            imag[a] += im;
          }
        }
      }
      for (let bin = 0; bin < height; bin++) {
        const db = 20 * Math.log10(Math.hypot(real[bin], imag[bin]) / size);
        result[(height - bin - 1) * width + x] = Math.max(0, Math.min(255, (db + 90) * 3.6));
      }
    }
    return result;
  }

  const stops = [[9,11,35],[41,33,109],[117,66,211],[236,75,147],[255,151,83],[255,247,171]];
  const palette = Array.from({length:256}, (_, i) => {
    const t = i / 51, a = Math.min(4, Math.floor(t));
    return stops[a].map((v, c) => v + (stops[a+1][c] - v) * (t - a));
  });

  // Horizontal ridge detector: [-1 -1 -1; 2 2 2; -1 -1 -1] followed by ReLU.
  function ridge(i) {
    let sum = 0;
    for (let k = i - 1; k <= i + 1; k++) {
      sum += 2 * pixels[k] - pixels[k-width] - pixels[k+width];
    }
    return Math.max(0, Math.min(255, Math.round(sum / 2)));
  }

  function paint() {
    const filtered = filter.checked;
    for (let i = 0; i < pixels.length; i++) {
      const border = i < width || i >= pixels.length - width || i % width === 0 || i % width === width-1;
      const value = filtered ? (border ? 0 : ridge(i)) : pixels[i];
      const rgb = palette[value];
      image.data[i*4] = rgb[0];
      image.data[i*4+1] = rgb[1];
      image.data[i*4+2] = rgb[2];
      image.data[i*4+3] = 255;
    }
    ctx.putImageData(image, 0, 0);
  }

  let mode = 0, session = null;
  const examples = [];
  function describe() {
    const source = session ? 'Live microphone' : mode ? 'Synthetic breathing' : 'Synthetic humming';
    const view = filter.checked ? 'horizontal filter response' : 'spectrogram';
    canvas.setAttribute('aria-label', source + ' ' + view + ', 0 to 2 kilohertz over four seconds');
    panel.querySelector('.filter-note').textContent = filter.checked
      ? 'This example filter highlights horizontal bands. A CNN learns filters like this one from training data.'
      : 'Each column shows one slice of sound. Apply the filter to see which parts stand out in a single convolution step.';
  }
  filter.onchange = () => { describe(); paint(); };

  function stop() {
    const current = session;
    session = null;
    if (!current) return;
    clearTimeout(current.timer);
    cancelAnimationFrame(current.frame);
    current.stream?.getTracks().forEach(track => track.stop());
    current.context?.close();
  }

  function sample(index, message = initialStatus) {
    stop();
    mode = index;
    examples[index] ??= analyse(signal(index));
    pixels.set(examples[index]);
    sources.forEach((button, i) => button.setAttribute('aria-pressed', i === index));
    mic.setAttribute('aria-pressed', 'false');
    mic.querySelector('span').textContent = 'Use mic';
    status.textContent = message;
    describe();
    paint();
  }

  async function listen() {
    const current = {};
    session = current;
    mic.setAttribute('aria-pressed', 'true');
    mic.querySelector('span').textContent = 'Stop mic';
    sources.forEach(button => button.setAttribute('aria-pressed', 'false'));
    status.textContent = 'Waiting for microphone permission…';
    try {
      const context = current.context = new AudioContext();
      await context.resume();
      if (session !== current) return;
      const stream = await navigator.mediaDevices.getUserMedia({audio:true});
      // The user may have switched samples while the permission prompt was open.
      if (session !== current) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      current.stream = stream;
      const analyser = context.createAnalyser();
      analyser.fftSize = size;
      analyser.smoothingTimeConstant = .45;
      context.createMediaStreamSource(stream).connect(analyser);
      const bins = new Uint8Array(analyser.frequencyBinCount);
      pixels.fill(0);
      const start = context.currentTime;
      let previous = -1;
      function update() {
        if (session !== current) return;
        const column = Math.floor((context.currentTime - start) * width / seconds);
        const step = Math.min(width, column - previous);
        if (step > 0) {
          analyser.getByteFrequencyData(bins);
          pixels.copyWithin(0, step);
          for (let y = 0; y < height; y++) {
            const hz = (height - 1 - y) * maxHz / height;
            const bin = Math.round(hz * size / context.sampleRate);
            const end = (y + 1) * width;
            pixels.fill(bins[bin], end - step, end);
          }
          paint();
          previous = column;
        }
        current.frame = requestAnimationFrame(update);
      }
      const end = () => { if (session === current) sample(mode); };
      stream.getAudioTracks()[0].onended = end;
      current.timer = setTimeout(end, 30000);
      status.textContent = 'Live · Last 4 seconds · Stops after 30 seconds or when you leave this section.';
      describe();
      update();
    } catch {
      if (session === current) sample(mode, 'Mic unavailable. Check browser permissions or try a synthetic sample.');
    }
  }

  mic.onclick = () => session ? sample(mode) : listen();
  sources.forEach((button, i) => button.onclick = () => sample(i));
  const leave = () => { if (session) sample(mode); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); });
  window.addEventListener('pagehide', leave);
  new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) leave(); }).observe(panel);
  sample(0);
})();
