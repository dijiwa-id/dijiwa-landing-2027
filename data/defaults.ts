// Built-in content: what the site shows until an admin overrides a section in the dashboard.
import { site, hero, niches, metrics, services, values, vision, missions, quotes, newsLinks, footer } from './site'
import { servicePages } from './services'
export const CONTENT_DEFAULTS: Record<string, any> = { site, hero, niches, metrics, services, values, vision, missions, quotes, news: newsLinks, footer, servicePages }
