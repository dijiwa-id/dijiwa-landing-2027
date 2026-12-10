// What the admin can edit. `content` = landing-page copy; `settings` = platform configuration. Defaults live in data/site.ts + data/services.ts.
import type { Field } from './schema'

const T = (label: string, o: Partial<Extract<Field, { type: 'text' }>> = {}): Field => ({ type: 'text', label, ...o })
const A = (label: string, o: Partial<Extract<Field, { type: 'textarea' }>> = {}): Field => ({ type: 'textarea', label, ...o })
const pair = (a: string, b: string): Field => ({ type: 'object', label: 'Item', fields: { t: T(a, { max: 90, required: true }), d: A(b, { max: 400, rows: 2 }) } })

export interface ContentSection { key: string; label: string; page: string; description: string; field: Field }

export const CONTENT_SECTIONS: ContentSection[] = [
  { key: 'site', label: 'Company & contact', page: 'Global', description: 'Name, tagline, contact details and founder. Used in the footer, schema.org data and the contact blocks.',
    field: { type: 'object', label: 'Company', fields: {
      name: T('Brand name', { max: 60, required: true }), tagline: T('Tagline', { max: 120 }), founded: { type: 'number', label: 'Founded (year)', min: 1990, max: 2100 },
      city: T('City', { max: 80 }), coords: T('Coordinates', { max: 60 }), email: T('Public email', { max: 120, required: true, pattern: '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$', patternHint: 'Enter a valid email.' }),
      phone: T('Phone (display)', { max: 40 }), phoneHref: T('Phone link (tel:…)', { max: 40, pattern: '^tel:\\+?[0-9]+$', patternHint: 'Use the format tel:+6281234567890' }),
      url: T('Website URL', { max: 120, url: true }),
      founder: { type: 'object', label: 'Founder', fields: { name: T('Name', { max: 80 }), role: T('Role', { max: 80 }) } } } } },
  { key: 'hero', label: 'Hero headline', page: 'Home', description: 'The big headline at the top of the home page. One entry per line (2–4 lines look best).',
    field: { type: 'object', label: 'Hero', fields: { lines: { type: 'strings', label: 'Headline lines', max: 4, itemMax: 40, help: 'Keep each line short so it fits on mobile.' } } } },
  { key: 'niches', label: 'Rotating niches', page: 'Home', description: 'The words that rotate under the hero headline.', field: { type: 'strings', label: 'Niches', max: 10, itemMax: 40 } },
  { key: 'metrics', label: 'Stats strip', page: 'Home', description: 'The four big numbers below the hero.',
    field: { type: 'list', label: 'Stats', max: 4, titleKey: 'num', item: { type: 'object', label: 'Stat', fields: { num: T('Number', { max: 12, required: true }), label: T('Description', { max: 120, required: true }) } } } },
  { key: 'services', label: 'Services overview', page: 'Home · Header · Services', description: 'Service cards on the home page and in the header menu. Keep slugs in sync with the service pages.',
    field: { type: 'list', label: 'Services', max: 6, titleKey: 'title', item: { type: 'object', label: 'Service', fields: {
      n: T('Number', { max: 4 }), slug: T('Page slug', { max: 60, required: true, pattern: '^[a-z0-9-]+$', patternHint: 'Lowercase letters, numbers and dashes.' }), title: T('Title', { max: 80, required: true }),
      tag: T('Tag', { max: 30 }), stack: T('Stack line', { max: 60 }), copy: A('Description', { max: 500, rows: 3 }) } } } },
  { key: 'values', label: 'Why Dijiwa (values)', page: 'Home', description: 'Value propositions in the about block.', field: { type: 'list', label: 'Values', max: 8, titleKey: 't', item: pair('Title', 'Description') } },
  { key: 'vision', label: 'Vision statement', page: 'Home', description: 'One paragraph, shown in the about section.', field: A('Vision', { max: 600, rows: 4, required: true }) },
  { key: 'missions', label: 'Missions', page: 'Home', description: 'Mission cards in the about section.',
    field: { type: 'list', label: 'Missions', max: 6, titleKey: 't', item: { type: 'object', label: 'Mission', fields: { n: T('Label', { max: 8 }), t: T('Title', { max: 80, required: true }), d: A('Description', { max: 400, rows: 2 }) } } } },
  { key: 'quotes', label: 'Testimonials', page: 'Home', description: 'Client quotes. Replace placeholders with client-approved text before launch.',
    field: { type: 'list', label: 'Testimonials', max: 8, titleKey: 'author', item: { type: 'object', label: 'Testimonial', fields: { quote: A('Quote', { max: 500, rows: 3, required: true }), author: T('Author', { max: 80, required: true }), role: T('Role / company', { max: 120 }) } } } },
  { key: 'news', label: 'News links', page: 'Home', description: 'Headline links to case studies.',
    field: { type: 'list', label: 'News', max: 8, titleKey: 'title', item: { type: 'object', label: 'News item', fields: { tag: T('Tag', { max: 40 }), title: T('Headline', { max: 160, required: true }), slug: T('Project slug', { max: 80, required: true, pattern: '^[a-z0-9-]+$', patternHint: 'Must match a project slug.' }) } } } },
  { key: 'footer', label: 'Footer & call to action', page: 'Home', description: 'Closing section of the home page.',
    field: { type: 'object', label: 'Footer', fields: { eyebrow: T('Small line above', { max: 120 }), headline: T('Big headline', { max: 40 }), blurb: A('Paragraph', { max: 400, rows: 3 }), cta: T('Button label', { max: 40 }), profileLabel: T('Company profile button label', { max: 40 }), profileUrl: T('Company profile file / link', { max: 300, pattern: '^(/files/[\\w.\\-]+|https?://[^\\s]+)$', patternHint: 'Use /files/<name>.pdf or a full https:// link.', help: 'The built-in file is /files/Dijiwa-Company-Profile-2026.pdf. Leave the label empty to hide the button.' }), copyright: T('Copyright line', { max: 120 }) } } },
  { key: 'servicePages', label: 'Service pages', page: 'Services', description: 'Full content of every service page: headline, capabilities, process, FAQ and SEO description.',
    field: { type: 'list', label: 'Service pages', max: 6, titleKey: 'title', item: { type: 'object', label: 'Service page', fields: {
      slug: T('Slug (URL)', { max: 60, required: true, pattern: '^[a-z0-9-]+$', patternHint: 'Lowercase letters, numbers and dashes.', help: 'Changing a slug changes the page URL.' }),
      n: T('Number', { max: 4 }), preset: T('Inquiry preset', { max: 60, help: 'Service pre-selected in the contact form.' }), title: T('Title', { max: 80, required: true }),
      short: T('Short line', { max: 140 }), headline: T('Headline', { max: 140, required: true }), intro: A('Intro', { max: 800, rows: 4 }),
      stack: { type: 'strings', label: 'Stack chips', max: 10, itemMax: 40 },
      capabilities: { type: 'list', label: 'Capabilities', max: 8, titleKey: 't', item: pair('Title', 'Description') },
      process: { type: 'list', label: 'Process steps', max: 8, titleKey: 't', item: pair('Step', 'Description') },
      work: { type: 'strings', label: 'Featured project slugs', max: 8, itemMax: 80 }, workTitle: T('Work section title', { max: 80 }),
      faq: { type: 'list', label: 'FAQ', max: 10, titleKey: 'q', item: { type: 'object', label: 'Question', fields: { q: T('Question', { max: 160, required: true }), a: A('Answer', { max: 600, rows: 3, required: true }) } } },
      seoDescription: A('SEO description', { max: 300, rows: 2 }) } } } }
]

export interface SettingsGroup { key: string; label: string; description: string; isPublic: boolean; field: Extract<Field, { type: 'object' }> }
const obj = (fields: Record<string, Field>): Extract<Field, { type: 'object' }> => ({ type: 'object', label: '', fields })

export const SETTINGS_GROUPS: SettingsGroup[] = [
  { key: 'seo', label: 'SEO & sharing', description: 'Default meta tags and search-engine visibility.', isPublic: true, field: obj({
    defaultTitle: T('Default page title', { max: 90 }), defaultDescription: A('Default meta description', { max: 300, rows: 2 }), ogImage: T('Share image URL', { max: 300, help: 'Path (/media/…) or full URL. 1200×630 recommended.' }),
    twitterHandle: T('X / Twitter handle', { max: 40, placeholder: '@dijiwa' }), indexing: { type: 'boolean', label: 'Allow search engines to index the site', help: 'Turn off while the site is still being prepared.' } }) },
  { key: 'social', label: 'Social profiles', description: 'Shown in the footer and in structured data. Leave empty to hide.', isPublic: true, field: obj(
    Object.fromEntries(['instagram', 'linkedin', 'behance', 'dribbble', 'github', 'youtube', 'tiktok', 'x', 'whatsapp'].map((k) => [k, T(k === 'x' ? 'X / Twitter' : k[0].toUpperCase() + k.slice(1), { max: 200, url: true, placeholder: 'https://' })]))) },
  { key: 'analytics', label: 'Analytics & tracking', description: 'Tracking scripts are loaded only after the page is idle. Enter IDs only, never scripts.', isPublic: true, field: obj({
    ga4Id: T('Google Analytics 4 ID', { max: 20, pattern: '^G-[A-Z0-9]{4,12}$', patternHint: 'Format: G-XXXXXXXXXX', placeholder: 'G-XXXXXXXXXX' }),
    gtmId: T('Google Tag Manager ID', { max: 20, pattern: '^GTM-[A-Z0-9]{4,10}$', patternHint: 'Format: GTM-XXXXXXX', placeholder: 'GTM-XXXXXXX' }),
    metaPixelId: T('Meta (Facebook) Pixel ID', { max: 20, pattern: '^[0-9]{8,20}$', patternHint: 'Digits only.' }),
    plausibleDomain: T('Plausible domain', { max: 80, pattern: '^[a-z0-9.-]+\\.[a-z]{2,}$', patternHint: 'e.g. dijiwa.id', placeholder: 'dijiwa.id' }) }) },
  { key: 'notifications', label: 'Inquiries & notifications', description: 'Where new project inquiries are forwarded. Inquiries are always stored in the dashboard too.', isPublic: false, field: obj({
    notifyEmail: T('Notification email', { max: 120, pattern: '^[^@\\s]*@?[^@\\s]*$', help: 'Informational; forwarding to email is done through your webhook (Zapier, Make, n8n…).' }),
    inquiryWebhookUrl: T('Inquiry webhook URL', { max: 400, url: true, secret: true, help: 'POST JSON to Zapier / Make / n8n / your CRM. Overrides the environment variable.' }),
    slackWebhookUrl: T('Slack webhook URL', { max: 400, url: true, secret: true }) }) },
  { key: 'maintenance', label: 'Maintenance mode', description: 'Show a friendly holding page to visitors. Admins can still sign in.', isPublic: false, field: obj({
    enabled: { type: 'boolean', label: 'Enable maintenance mode' }, message: A('Message', { max: 300, rows: 2 }) }) }
]
export const SETTINGS_DEFAULTS: Record<string, Record<string, any>> = {
  seo: { defaultTitle: '', defaultDescription: '', ogImage: '', twitterHandle: '', indexing: true },
  social: {}, analytics: {}, notifications: {}, maintenance: { enabled: false, message: "We're polishing a few things. Back very soon!" }
}
