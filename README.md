# War Monitor website

The public site for warmonitor3.com. It is a static site. GitHub Pages builds it with Jekyll each time `main` changes, so there is no build step to run by hand.

The site does not list individual posts. It points readers to X for reports.

## The home page map

The home page map shows where War Monitor reports: Ukraine, Europe and the Middle East. It does not show individual reports, so it does not date.

The map is drawn by `tools/make-map.mjs`. That file lists which countries count as Europe and as the Middle East. The only names on the map are Ukraine, Europe and Middle East. The map draws no national borders. The source data draws Crimea as part of Russia; the script moves it to Ukraine.

To change the map, edit the lists at the top of that script and run it again. It rewrites `_includes/theatre-map.html` (home page) and `assets/img/map.svg` (used by the share image). It needs the npm packages `d3-geo`, `topojson-client` and `world-atlas`.

## Examples of our work (home page)

The three example reports are listed in `_data/examples.yml`: title, date, summary, view count, link and the name of the map beside it. View counts do not update by themselves; refresh them with `figures_date`.

Each example has a small locator map, drawn by `tools/make-locators.mjs` into `_includes/locator-<name>.svg`. To add one, add an entry to the list at the top of that script, run it as `node tools/make-locators.mjs <folder-that-holds-node_modules>`, and give its name as `map` in `_data/examples.yml`. It needs the same npm packages as the home page map.

## Look and branding

Headlines and reading text use Newsreader (a serif). Labels, buttons and navigation use Archivo. Colours are set once at the top of `assets/css/site.css`. The logo is a navy square holding a white 3 by 3 map grid with one square marked in gold, beside WAR MONITOR in spaced capitals. The mark is in `_includes/mark.svg`, `assets/img/logo.svg` and `assets/img/favicon.svg`.

## The X profile picture on the About page

`assets/img/x-profile.webp` is a screenshot of the War Monitor profile on X. To refresh it, take a new screenshot of the profile while logged out, crop it to the profile, and save it over that file. Check that it shows no account menu, name or notification of whoever took it.

## Change figures, sponsors or the contact address

Edit `_data/outlet.yml`. Every page reads from it.

The media kit PDF and the share image are files, not pages. They do not update by themselves. See "Regenerate the images and the PDF" below.

## Open TODOs

Some sections wait for facts only War Monitor can supply. They are marked in the page files with `{% include todo.html text="..." %}`. Search the repository for `todo.html` to list them.

They are hidden on the live site. To see them as amber boxes, set `show_todos: true` in `_config.yml`. Set it back to `false` before publishing. When a TODO is answered, replace its line with the real text.

## Where things are

| Path | What |
| --- | --- |
| `index.html`, `how-we-report/`, `about/`, `partnerships/` | The four pages. |
| `media-kit/` | The web version of the media kit. The PDF is printed from it. |
| `_data/` | Outlet facts: figures, sponsors, contact address. |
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
node tools/make-assets.cjs http://127.0.0.1:4173   # CHROME=/path/to/chrome to use an installed Chrome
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
