# Lineup 2027

Prototype events calendar for the action sports industry: Wake, Bike, Snow, Surf, Skate and Kite.
Each industry has its own page with its own calendar. The tabs at the top switch between them.

Live site (once GitHub Pages is on): https://jonsanzone.github.io/wake-calendar/

## Which files belong to which page

Each industry has its own folder. Changing files in one folder only changes that industry's page.

| Folder | Page |
| --- | --- |
| `wake/` | Wake |
| `bike/` | Bike |
| `snow/` | Snow |
| `surf/` | Surf |
| `skate/` | Skate |
| `kite/` | Kite |

Inside each folder:

- `index.html`: the page's wording and layout (headline, intro, sections, footer)
- `page.css`: the page's own look. Anything here overrides the shared look, for this page only
- `page.js`: the page's settings (which sports show in the sport filter)
- `events.js`: the page's events, one per line

## Shared files (change every page at once)

- `shared/base.css`: the common look (black and white, fonts, calendar, event pages)
- `shared/core.js`: the calendar engine (calendar, list, filters, event pages, livestreams, scoring, appearances)
- `shared/industries.js`: the list of tabs at the top
- `shared/hero.jpg`: the default hero picture
- `index.html` (top level): sends visitors to the Wake page

Only edit the shared files when a change should apply to all six industries.
