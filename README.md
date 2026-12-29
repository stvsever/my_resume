# Résumé site of Stijn Van Severen

Live: https://stvsever.github.io/my_resume/

The page opens with a blind spot test: look at the cross and my portrait disappears, because the brain fills the gap. Below it is a list of projects that ranks itself by watching how long you look at each one. It says so, explains every position and lets you take over or switch the measuring off. All of that happens in the browser tab and nothing is stored or sent.

| File | What |
| --- | --- |
| `index.html` | All text, in the order I chose. Readable without JavaScript |
| `style.css` | Grey is half the luminance of the screen, the usual background in vision experiments. Red means up, blue means down |
| `page.js` | Blind spot, ranking, figures, timeline. No libraries |
| `data.js` | Data behind two figures, taken from my public repositories |
| `files/` | CV as PDF, English and Dutch |

No build step, no requests to other sites. To run it: `python3 -m http.server` in this folder.
