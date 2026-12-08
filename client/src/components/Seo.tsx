import { Helmet } from 'react-helmet-async';
import { DEFAULT_DESCRIPTION, SITE_NAME } from '../lib/config';
import { absoluteUrl } from '../lib/utils';

interface SeoProps {
  title: string;
  description?: string;
  path?: string;
  image?: string | null;
  type?: 'website' | 'video.movie' | 'video.tv_show';
  noindex?: boolean;
}

export function Seo({ title, description = DEFAULT_DESCRIPTION, path = '/', image, type = 'website', noindex }: SeoProps) {
  const fullTitle = title.includes(SITE_NAME) ? title : `${title} - ${SITE_NAME}`;
  const url = absoluteUrl(path);
  const imageUrl = image ? absoluteUrl(image) : undefined;

  return (
    <Helmet prioritizeSeoTags defer={false}>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={url} />
      <meta name="robots" content={noindex ? 'noindex,nofollow' : 'index,follow'} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:type" content={type} />
      <meta property="og:url" content={url} />
      {imageUrl ? <meta property="og:image" content={imageUrl} /> : null}
      <meta name="twitter:card" content={imageUrl ? 'summary_large_image' : 'summary'} />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      {imageUrl ? <meta name="twitter:image" content={imageUrl} /> : null}
    </Helmet>
  );
}
