# William Ma — Portfolio

Open `index.html` in a modern browser or serve this folder on GitHub Pages. No build step, external fonts, or runtime dependencies are required.

The homepage has a grid and a compact list of four projects. The original links still open each project directly at `#verse`, `#hrv`, `#nlp`, and `#monitor`.

- `index.html` contains the overview, case studies, and implementation notes.
- `script.js` handles navigation, layout controls, and the interactive examples.
- `artwork.js` draws the rotatable wireframes and project illustrations.
- `spectrogram.js` visualizes synthetic samples or optional live microphone input.
- `architecture.js` defines the interactive system diagrams.
- `style.css` sets layout, typography, and project colors.
- `fonts/` contains the locally hosted Inter and Caveat typefaces and their licenses.

Microphone analysis requires browser permission and a secure context, such as HTTPS or localhost. It runs locally, stops after 30 seconds or when the demo leaves view, and never records or uploads audio.
