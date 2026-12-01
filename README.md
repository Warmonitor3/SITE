# War Monitor website

The public site for warmonitor3.com. It is a static site. GitHub Pages builds it with Jekyll each time `main` changes, so there is no build step to run by hand.

## Add a coverage item

Coverage items appear on the Coverage page only. The home page does not list individual reports, so it never looks out of date. It points readers to X for new reports.

1. Open `_data/coverage.yml`.
2. Copy an existing block and paste it at the top of the list.
3. Change the values.
4. Commit to `main`. The site updates in a few minutes.

| Field | Required | What it does |
| --- | --- | --- |
| `title` | yes | Short headline. |
| `date` | yes | `YYYY-MM-DD`. |
| `theme` | yes | One `id` from `_data/themes.yml`. Decides the group and the colour. |
| `url` | yes | Link to the post on X. |
| `priority` | no | Priority tag, for example `Breaking`. |
| `source` | no | The source the report cites, for example `Reuters`. Shown as "Cites Reuters". |
| `lat`, `lon` | no | Decimal degrees. Adds a numbered marker to the map on the Coverage page. |
| `place` | no | Short place name shown beside the marker. |
| `label` | no | `left` puts the place name to the left of the marker. Use it when two names collide. |

The map covers 23 to 65 degrees north and 11 degrees west to 58 degrees east. Leave out `lat` and `lon` for anything outside it.

Keep the two-space indentation. YAML is strict about it.

## The home page map

The home page map shows where War Monitor reports: Ukraine, Europe and the Middle East. It does not show individual reports, so it does not date.

The map is drawn by `tools/make-map.mjs`. That file lists which countries count as Europe and as the Middle East, and which cities and seas are named. The map draws no national borders. The source data draws Crimea as part of Russia; the script moves it to Ukraine.

To change the map, edit the lists at the top of that script and run it again. It rewrites `_includes/theatre-map.html` (home page) and `assets/img/map.svg` (Coverage page). It needs the npm packages `d3-geo`, `topojson-client` and `world-atlas`.

## Change figures, sponsors or the contact address

Edit `_data/outlet.yml`. Every page reads from it.

The media kit PDF and the share image are files, not pages. They do not update by themselves. See "Regenerate the images and the PDF" below.

## Open TODOs

Some sections wait for facts only War Monitor can supply. They are marked in the page files with `{% include todo.html text="..." %}`. Search the repository for `todo.html` to list them.

They are hidden on the live site. To see them as amber boxes, set `show_todos: true` in `_config.yml`. Set it back to `false` before publishing. When a TODO is answered, replace its line with the real text.

## Add or rename a theme

Edit `_data/themes.yml`. A theme with no items is hidden. A new theme also needs one colour line in `assets/css/site.css`, next to the other `.th--` rules.

## Where things are

| Path | What |
| --- | --- |
| `index.html`, `coverage/`, `how-we-report/`, `about/`, `partnerships/` | The five pages. |
| `media-kit/` | The web version of the media kit. The PDF is printed from it. |
| `_data/` | Coverage items, themes, outlet facts. |
| `_includes/`, `_layouts/` | Layout code. |
| `assets/` | Stylesheet, font, images, media kit PDF. |
| `tools/` | Scripts that regenerate the map, images and PDF. Not published. |
| `CNAME` | The custom domain. Do not remove it. |

## Preview on your own machine

```
gem install jekyll -v 3.10.0
jekyll serve
```

Then open http://127.0.0.1:4000. Version 3.10.0 is the one GitHub Pages uses.

## Regenerate the images and the PDF

Needs Node, Playwright with Chromium, and Python with `pypdf`.

```
jekyll build
(cd _site && python3 -m http.server 4173) &
node tools/make-assets.cjs http://127.0.0.1:4173
python3 tools/clean-pdf.py assets/war-monitor-media-kit.pdf
```

This rewrites `assets/img/share.png`, `assets/img/apple-touch-icon.png`, `favicon.ico` and `assets/war-monitor-media-kit.pdf`. The second script sets the PDF properties to "War Monitor" and nothing else.

The PDF uses the fixed-weight font files in `tools/fonts/`, not the site font. The site font is a variable font, which PDF viewers can draw with stray lines.

## Rules for this repository

- No names of individuals anywhere: pages, data, comments, commit messages, image or PDF properties.
- Commit as "War Monitor" with the GitHub noreply address.
- The only contact detail is contact@warmonitor3.com.
- No trackers, no third-party scripts, no paid services.

## Third-party material

See `LICENSES.md`.
