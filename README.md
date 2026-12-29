# Resume site of Stijn Van Severen

Live at https://stvsever.github.io/my_resume/ (GitHub Pages, branch `main`). Plain HTML, CSS and JavaScript, no build step.

| File | What it does |
| --- | --- |
| `index.html` | All text, plus the data for search engines (JSON-LD, Open Graph) |
| `styles.css` | Layout and the two colour sets, dark (default) and light |
| `brain.js` | The brain in the background: a real cortical surface with seven functional networks, drawn by the graphics card |
| `script.js` | Theme, navigation, manuscripts and contact window. The radar is built from the list in `index.html` |
| `llms.txt` | The same content as plain text, for AI assistants |
| `sitemap.xml`, `afdda95c3b81327420fd54411cc9b4e8.txt` | Page list and key for Bing (IndexNow) |
| `files/` | Resume as PDF, English and Dutch |
| `assets/` | Portrait, share card, title pages (`papers/`), logos (`org/`), fonts and the brain surface (`brain.bin`) |

After a change: update the text in `index.html` and `llms.txt`, the date in `sitemap.xml` and `dateModified`, and raise the number after `?v=` for changed files. Give a replaced picture a new file name, because browsers keep the old one.

## Sources

The brain surface is fsaverage5 from FreeSurfer, simplified to 18,000 triangles; the parcels are Schaefer 2018 (100 parcels, 7 networks). Fonts: Inter, Space Grotesk and IBM Plex Mono, SIL Open Font License. Logos belong to the organisations and only show where the work was done.
