/**
 * RSS items for /rss.xml and /<lang>/rss.xml.
 *
 * The feed lists exactly the song pages the build creates (same rule as
 * src/pages/de/musik/[slug].astro and src/pages/en/music/[slug].astro) and links them
 * with the address they really have (routes.ts). Collections without pages
 * (projects, books, lab, life) and the overview texts "Musik"/"Music" are not in it.
 *
 * Only the EP is released: every other song is marked as work in progress and is
 * dated by the last change of its page, never by the EP release.
 */
import { getSiteInfo, getRssConfig } from '~/config/seez.config';
import { EP, SONG_EXTRAS, epTrack } from '~/data/songs';
import { getSongRecords, isSong, pickEntry, type SongRecord } from '~/utils/music';
import { sectionUrl, type Lang } from '~/utils/routes';

const TEXT = {
  de: {
    title: 'seez: Songs',
    description: `Die Songs von Seez: die EP ${EP.title} und Songs, die noch in Arbeit sind.`,
    wip: 'in Arbeit',
    wipNote: 'Song in Arbeit, nicht auf der EP.',
    epNote: (no: number) => `Track ${no} der EP ${EP.title}.`,
  },
  en: {
    title: 'seez: songs',
    description: `The songs by Seez: the EP ${EP.title} and songs that are still work in progress.`,
    wip: 'work in progress',
    wipNote: 'Work in progress, not on the EP.',
    epNote: (no: number) => `Track ${no} of the EP ${EP.title}.`,
  },
} as const;

function toDate(value?: string | Date): Date | undefined {
  if (!value) return undefined;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export interface FeedItem {
  link: string;
  title: string;
  description: string;
  pubDate?: Date;
}

export interface BuildRssOptions {
  /** Language of the feed and of the pages it links to (default: German, the main language). */
  language?: Lang;
}

/** A song page exists in `lang` when the song has an entry in that language or in the other one. */
function hasSongPage(record: SongRecord, lang: Lang): boolean {
  const other = record[lang === 'de' ? 'en' : 'de'];
  const entry = record[lang] || other;
  return Boolean(entry) && isSong(entry!);
}

function toItem(record: SongRecord, lang: Lang): FeedItem & { order: number } {
  const t = TEXT[lang];
  const entry = pickEntry(record, lang);
  const track = epTrack(record.slug);
  // The entry's own words only where they are written in the language of the page
  const inPageLanguage = (entry.data.language || 'de') === lang;
  const own = inPageLanguage ? entry.data.subtitle || entry.data.description : undefined;
  const about = own || track?.note?.[lang] || SONG_EXTRAS[record.slug]?.note?.[lang];
  const status = track ? t.epNote(track.no) : t.wipNote;

  return {
    link: sectionUrl(lang, 'music', record.slug),
    // EP titles as on Spotify (EP_TRACKS); everything else says that it is not released
    title: track ? track.title : `${entry.data.title} (${t.wip})`,
    description: [status, about].filter(Boolean).join(' '),
    pubDate: track
      ? toDate(EP.released)
      : toDate(entry.data.lastChangeDate || entry.data.updatedAt || entry.data.firstPublishedAt),
    order: track?.no ?? 99,
  };
}

export async function buildRssItems({ language = 'de' }: BuildRssOptions = {}): Promise<{
  items: FeedItem[];
  lastBuildDate: Date;
}> {
  const rssConfig = getRssConfig();
  const records = rssConfig.enabled && rssConfig.collections.includes('music') ? await getSongRecords() : [];

  const items: FeedItem[] = records
    .filter((record) => hasSongPage(record, language))
    .map((record) => toItem(record, language))
    .sort(
      (a, b) =>
        (b.pubDate?.getTime() ?? 0) - (a.pubDate?.getTime() ?? 0) ||
        a.order - b.order ||
        a.title.localeCompare(b.title, language)
    )
    .slice(0, rssConfig.limit)
    .map(({ link, title, description, pubDate }) => ({ link, title, description, pubDate }));

  const lastBuildDate = items.find((item) => item.pubDate)?.pubDate || new Date();

  return { items, lastBuildDate };
}

export function getRssChannelMeta(language: Lang = 'de') {
  return {
    title: TEXT[language].title,
    description: TEXT[language].description,
    siteUrl: getSiteInfo().url,
    language,
  };
}
