# Website of Stijn Van Severen

Live at https://stvsever.github.io/my_resume/

Plain HTML, CSS and JavaScript, without a build step or library.

| File | What it does |
| --- | --- |
| `index.html` | All text, plus the structured data for search engines |
| `style.css` | Layout and colours |
| `field.js` | The brain behind the page (WebGL). Regions follow the Schaefer 2018 atlas and the seven networks of Yeo 2011 |
| `page.js` | Tabs, project map and navigation |
| `figures.js`, `data.js` | One interactive figure per project, and its data |
| `llms.txt`, `sitemap.xml` | The same content as plain text for AI assistants, and the list of pages for search engines |
| `files/` | Resume in English and Dutch |

When a project or job changes, edit `index.html` and `llms.txt`, and the date in both `index.html` (`dateModified`) and `sitemap.xml`.
