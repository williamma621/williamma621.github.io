// Positions use a 3 × 3 grid. Each connection joins the centers of two tiles
// and stops at the edge of the destination. The list order is the reading order.
const systems = {
  verse: {
    nodes: [
      ['Mic input', 1, 1.5, 'mic', 'The microphone feeds a Web Audio gain node. I split that signal so contributors can see a live preview while the browser records the same audio.'],
      ['Spectrogram', 2, 1, 'wave', 'An AnalyserNode runs a 1,024-point FFT. I turn its 512 frequency bins into one column of pixels per frame, building a scrolling image of the signal.'],
      ['Recorder', 2, 2, 'record', 'MediaRecorder collects audio chunks. Stopping the take combines them into a WebM file for playback before upload.'],
      ['Prompt timer', 1, 3, 'clock', 'The prompt sequence repeats until the contributor stops or the two-minute limit is reached. At each transition I read the actual elapsed time.'],
      ['Timed labels', 2, 3, 'tag', 'Each new cue closes the previous label at the same timestamp. Stopping mid-prompt closes the final label early, so it ends with the take.'],
      ['File storage', 3, 2, 'cloud', 'After review the browser uploads the WebM file to Supabase Storage. Its URL connects the audio to the prompt timeline.'],
      ['PostgreSQL', 3, 3, 'db', 'The audio_meta_data table stores the file URL, the list of timed labels, and the recording mode. The audio bytes live in object storage.'],
      ['ZIP export', 3, 1, 'file', 'The browser lists the available recordings, fetches the files, and packages the audio into one ZIP for researchers.']
    ],
    edges: [[0,1],[0,2],[2,5],[3,4],[4,6],[5,6],[5,7]]
  },
  hrv: {
    nodes: [
      ['Polar H10', 1, 1, 'heart', 'The chest strap can send multiple beat intervals in a single Bluetooth notification. I process every interval so the timing of individual beats survives.'],
      ['Bluetooth', 2, 1, 'bluetooth', 'I queue the start and stop operations. A rapid pause and resume then changes the Bluetooth subscription in order.'],
      ['RR intervals', 3, 1, 'wave', 'I read each two-byte interval in little-endian order, divide by 1,024, and multiply by 1,000. For example, 896 ticks becomes 875 milliseconds.'],
      ['Pair filter', 3, 2, 'filter', 'I compare adjacent intervals in the moving window. A jump over the cap is left out of the calculation but its raw measurement stays in the session.'],
      ['RMSSD', 2, 2, 'chart', 'For the remaining pairs, I square each difference, average the squares, and take the square root. The result stays blank until enough pairs qualify.'],
      ['Live chart', 1, 2, 'chart', 'The interface plots heart rate, beat intervals, and variability against session time. Each series can be shown or hidden independently.'],
      ['Markers', 1, 3, 'tag', 'Researchers can mark an interval by name and time range. The chart shades the corresponding section for comparison.'],
      ['CSV session', 2, 3, 'file', 'The CSV combines raw intervals, heart rate, calculated values, and a header for session markers. Opening it again rebuilds the plots and annotations.']
    ],
    edges: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[4,7]]
  },
  nlp: {
    nodes: [
      ['Call batches', 1, 1, 'wave', 'I grouped over 6,000 customer service recordings into batches for transcription. This diagram follows the two kinds of output from that stage.'],
      ['Speech API', 2, 1, 'mic', 'Google Cloud Speech-to-Text turns speech into transcripts. The next stage works on text, so checking a label doesn’t require playing every call.'],
      ['Transcript', 3, 1, 'file', 'The transcript is the input to the labeling stage. Keeping the transcription separate means the same text can be inspected alongside its predictions.'],
      ['JSON + TXT', 2, 2, 'file', 'JSON preserves a structured result for downstream software. Plain text gives reviewers a readable copy for investigating disagreements.'],
      ['Gemini', 3, 2, 'spark', 'The batch labeling step extracts the caller’s intent, the outcome, and a confidence value from the transcript.'],
      ['Human labels', 1, 3, 'user', 'Human reviewers provided an independent reference for more than 200 examples. That reference is separate from the model’s confidence.'],
      ['Python check', 2, 3, 'check', 'My validation tool compares model predictions with the reviewed labels. A call can have the right intent and still have the wrong outcome.']
    ],
    edges: [[0,1],[1,2],[2,3],[2,4],[4,6],[5,6]]
  },
  monitor: {
    nodes: [
      ['Dashboard', 1, 1, 'chart', 'Staff enter a post URL and a monitoring schedule in React. Electron passes requests from the interface to services in the main process.'],
      ['Scheduler', 2, 1, 'clock', 'Each scheduled run loads the saved record and fetches comments by recency and popularity. Those views answer different questions about the same post.'],
      ['Lookup', 2, 2, 'filter', 'I build a lookup from saved comment keys and text. Matches keep their prior labels. Unmatched comments go to the model.'],
      ['Local data', 1, 2, 'db', 'The repository reads the previous snapshot from disk. It also saves the updated comments, summary, and top group after comparison.'],
      ['DeepSeek', 3, 2, 'spark', 'Only unseen comments need new sentiment labels and a keyword summary. If there are none, the app keeps the previous summary.'],
      ['Merge', 2, 3, 'layers', 'I merge the reused and new labels into the current list, then look up those labels for the most popular comments.'],
      ['Alert rules', 1, 3, 'check', 'Before saving, the service compares the two snapshots. It checks changes in the top group separately from the change in negative and mixed comments elsewhere.']
    ],
    edges: [[0,1],[1,2],[3,2],[2,4],[2,5],[4,5],[5,6],[6,3]]
  }
};

const icons = {
  mic: 'M9 5a3 3 0 0 1 6 0v6a3 3 0 1 1-6 0ZM5 10a7 7 0 0 0 14 0M12 17v5m-4 0h8',
  wave: 'M2 10v4m4-8v12m4-16v20m4-15v10m4-13v16m4-10v4',
  record: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
  tag: 'M3 3h9l10 10-9 9L3 12ZM8 8h.5',
  cloud: 'M7 19a5 5 0 0 1-1-10 7 7 0 0 1 13 1 4.5 4.5 0 0 1-1 9ZM12 16V9m-3 3 3-3 3 3',
  db: 'M3 6a9 4 0 1 0 18 0 9 4 0 1 0-18 0v12a9 4 0 0 0 18 0V6M3 12a9 4 0 0 0 18 0',
  file: 'M5 2h9l5 5v15H5ZM14 2v6h5M9 13h6m-6 4h6',
  heart: 'M12 21 3 12C-3 4 7 0 12 6 17 0 27 4 21 12ZM5 12h4l2-3 2 6 2-3h4',
  bluetooth: 'M5 6l14 11-7 5V2l7 5L5 18',
  filter: 'M2 4h20l-8 9v6l-4 2v-8Z',
  chart: 'M3 3v18h18M6 15l5-6 4 3 6-7',
  spark: 'M10 4Q10 13 2 13 10 13 10 22 10 13 18 13 10 13 10 4M19 2v6m-3-3h6',
  user: 'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0Z',
  check: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M7 12l3 3 7-7',
  layers: 'M2 7l10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5'
};

// Tile dimensions are 144 × 64 on a 600 × 300 coordinate plane.
function connection(from, to) {
  const [, a, b] = from, [, c, d] = to;
  const x = a * 200 - 100, y = b * 100 - 50;
  const endX = c * 200 - 100, endY = d * 100 - 50;
  if (a === c) return `M${x} ${y}V${endY - Math.sign(d-b)*34}`;
  const sign = Math.sign(c-a);
  return `M${x} ${y}H${x+sign*100}V${endY}H${endX-sign*74}`;
}

for (const [id, {nodes, edges}] of Object.entries(systems)) {
  const panel = document.querySelector('#' + id + ' .architecture');
  panel.innerHTML = `
    <div class="map-heading"><strong>System architecture</strong> <small>Select a component</small></div>
    <div class="map">
      <svg viewBox="0 0 600 300" preserveAspectRatio="none" aria-hidden="true">
        <defs><marker id="arrow-${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto">
          <path fill="currentColor" d="M0 0L10 5 0 10Z"/>
        </marker></defs>
        ${edges.map(([a,b]) => `<path class="edge" marker-end="url(#arrow-${id})" d="${connection(nodes[a],nodes[b])}"/>`).join('')}
      </svg>
      ${nodes.map(([name,x,y,icon]) => `
        <button style="left:${(x-.5)*100/3}%;top:${(y-.5)*100/3}%">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[icon]}"/></svg>
          ${name}
        </button>`).join('')}
    </div>
    <div class="inspector">
      <div aria-live="polite"></div>
      <div class="steps">
        <button aria-label="Previous component">←</button>
        <button aria-label="Next component">→</button>
      </div>
    </div>`;
  const buttons = panel.querySelectorAll('.map button');
  const paths = panel.querySelectorAll('.edge');
  const [back, next] = panel.querySelectorAll('.steps button');
  let selected = 0;
  function inspect(i) {
    selected = i;
    buttons.forEach((button, j) => button.setAttribute('aria-pressed', i === j));
    paths.forEach((path, j) => path.classList.toggle('active', edges[j].includes(i)));
    const [name,,,,description] = nodes[i];
    panel.querySelector('.inspector div').innerHTML =
      `<strong>${i+1} / ${nodes.length} &nbsp; ${name}</strong><p>${description}</p>`;
  }
  buttons.forEach((button, i) => button.onclick = () => inspect(i));
  back.onclick = () => inspect((selected + nodes.length - 1) % nodes.length);
  next.onclick = () => inspect((selected + 1) % nodes.length);
  inspect(id === 'verse' ? 1 : 0);
}
