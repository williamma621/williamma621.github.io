const wave = document.querySelector('#wave');
let phase = 0;
function drawSignal() {
  let lines = '';
  for (let i = 0; i < 56; i++) {
    const t = i / 55;
    let path = '';
    for (let x = 0; x <= 520; x += 2) {
      const u = x / 520;
      const envelope = Math.sin(Math.PI * u) ** 1.6;
      const y = 165 + (t - .5) * 30 + envelope * (
        127 * Math.sin(9 * u - 3.4 * t + phase) +
        32 * Math.sin(17 * u + 4 * t + phase));
      path += (x ? 'L' : 'M') + x + ' ' + y.toFixed(2);
    }
    lines += '<path d="' + path + '"/>';
  }
  wave.innerHTML = '<g fill="none" stroke="currentColor" stroke-width="1.1">' + lines + '</g>';
}
drawSignal();
document.querySelector('figure button').onclick = () => {
  phase += 1.8;
  document.querySelector("#iteration").textContent = String(Math.round(phase / 1.8) + 1).padStart(2, "0");
  drawSignal();
};

const index = document.querySelector('.jump select');
index.onchange = () => {
  if (index.value) location.hash = index.value;
  index.selectedIndex = 0;
};

function switchExample(id, render) {
  const buttons = document.querySelectorAll(id + ' .switch button');
  buttons.forEach((button, i) => {
    button.onclick = () => {
      buttons.forEach(other => other.setAttribute('aria-pressed', other === button));
      render(i);
    };
  });
  render(0);
}

// The recording app uses a seven-interval window and requires three valid pairs by default.
const intervals = [810, 845, 820, 1100, 860, 815, 840];
const limit = document.querySelector('#limit');
limit.oninput = () => {
  const cap = limit.valueAsNumber;
  const squares = [];
  let segments = '', points = '';
  const x = i => 30 + i * 83;
  const y = ms => 106 - (ms - 810) * .26;
  intervals.forEach((ms, i) => {
    const diff = ms - intervals[i-1];
    if (i > 0) {
      const valid = Math.abs(diff) <= cap;
      if (valid) squares.push(diff * diff);
      segments += `<line x1="${x(i-1)}" y1="${y(intervals[i-1])}" x2="${x(i)}" y2="${y(ms)}"
        stroke="currentColor" stroke-width="3" ${valid ? '' : 'stroke-dasharray="6 6" opacity=".5"'}/>`;
    }
    points += `<circle cx="${x(i)}" cy="${y(ms)}" r="5" fill="currentColor"/>
      <text x="${x(i)}" y="${y(ms)-14}" text-anchor="middle" fill="currentColor">${ms}</text>`;
  });
  document.querySelector('.beats').innerHTML = segments + points;
  document.querySelector('#limit-value').textContent = cap + ' ms';
  document.querySelector('.pairs').textContent = squares.length + ' of 6 pairs used';
  document.querySelector('#hrv output').textContent = squares.length < 3 ? 'Need 3 valid pairs' :
    'RMSSD ' + Math.sqrt(squares.reduce((a,b) => a + b, 0) / squares.length).toFixed(1) + ' ms';
};
limit.oninput();

const calls = [
  ['Can I move my appointment to Friday?', 'I’ve requested Friday. We’ll call back to confirm.',
    'Reschedule', 'Confirmed', 'Pending'],
  ['I need to cancel my subscription.', 'It’s canceled. You’ll keep access until the end of the month.',
    'Cancel', 'Canceled', 'Canceled']
];
switchExample('#nlp', i => {
  const [caller, agent, intent, prediction, reviewed] = calls[i];
  document.querySelector('.comparison').innerHTML = `
    <p><b>Caller</b> “${caller}”</p><p><b>Agent</b> “${agent}”</p>
    <table><thead><tr><th>Field</th><th>Gemini</th><th>Human</th></tr></thead>
    <tbody><tr><th>Intent</th><td>${intent}</td><td>${intent}</td></tr>
    <tr><th>Outcome</th><td>${prediction}</td><td>${reviewed}</td></tr></tbody></table>
    <output>${prediction === reviewed ? 'Both labels agree.' : 'Outcome differs. The agent hasn’t confirmed the new date.'}</output>`;
});

const popular = document.querySelector('#popular');
const change = document.querySelector('#change');
function showDecision() {
  const increase = change.valueAsNumber;
  document.querySelector('#increase').textContent = '+' + increase;
  const reason = popular.checked ? 'A negative comment reached the top group.' :
    increase >= 3 ? 'The increase reached the three-comment threshold.' :
    'The top group is unchanged and the increase is below three.';
  document.querySelector('#monitor output').innerHTML =
    '<strong>' + (popular.checked || increase >= 3 ? 'Send an alert' : 'No alert') + '</strong> ' + reason;
}
popular.onchange = change.oninput = showDecision;
showDecision();
