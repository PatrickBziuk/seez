# RSS Feeds

The feeds list the song pages of the site, nothing else. They are built in `src/utils/rss.ts`.

## Endpoints

- `/rss.xml`: the German feed (main language of the site)
- `/de/rss.xml`, `/en/rss.xml`: one feed per language

There are no feeds per collection.

## What is in the feed

- Exactly the song pages the build creates: the same rule as `src/pages/de/musik/[slug].astro` and
  `src/pages/en/music/[slug].astro` (`getSongRecords()` + `isSong`). Entries pass the publication gate.
- Every link is the real address from `sectionUrl(lang, 'music', slug)`, never a redirect.
- Not in the feed: collections without pages (projects, books, lab, life) and the overview texts
  "Musik"/"Music".

## Released and work in progress

Only the EP GENERIERUNG LÄUFT is released (`EP_TRACKS` in `src/data/songs.ts`).

- EP tracks: title as on Spotify, date `EP.released`, description starts with "Track n der EP …".
- Every other song: title ends with "(in Arbeit)" / "(work in progress)", description starts with
  "Song in Arbeit, nicht auf der EP." The date is the last change of the page, never the EP release.

## Language

Channel title, channel description and item descriptions are in the language of the feed. An entry's
own description is used only when it is written in that language; otherwise the note from `songs.ts`.

## Configuration (`src/config/seez.config.ts`)

```ts
rss: {
  enabled: boolean; // false: empty feeds
  limit: number; // max items per feed
  collections: ['music']; // only collections whose entries have pages
}
```

## Check

After `pnpm build`, every `<link>` in the three feeds must answer 200 on `astro preview` without a
redirect. A feed entry needs a page: add a collection to the feed only together with its address rule
in `src/utils/rss.ts`.

## Related files

- `src/pages/rss.xml.ts`, `src/pages/[lang]/rss.xml.ts`: the endpoints
- `src/utils/rss.ts`: items and channel texts
- `src/utils/music.ts`, `src/utils/routes.ts`: which song pages exist and their addresses
- `src/components/core/meta/Metadata.astro`: autodiscovery link (`/rss.xml`)
