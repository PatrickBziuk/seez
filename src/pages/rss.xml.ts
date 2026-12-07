import { getRssString } from '@astrojs/rss';
import { buildRssItems, getRssChannelMeta } from '~/utils/rss';

// The feed without a language in its address is the German one (main language of the site).
export const GET = async () => {
  const { items, lastBuildDate } = await buildRssItems({ language: 'de' });
  const meta = getRssChannelMeta('de');

  const rss = await getRssString({
    title: meta.title,
    description: meta.description,
    site: import.meta.env.SITE || meta.siteUrl,
    items,
    trailingSlash: false,
    customData: `<language>${meta.language}</language><lastBuildDate>${lastBuildDate.toUTCString()}</lastBuildDate>`,
  });

  return new Response(rss, {
    headers: { 'Content-Type': 'application/xml' },
  });
};
