// Service pages content — sourced from the 2026 company profile (service lists) + approved mockup copy.
export interface ServicePage {
  slug: string; n: string; preset: string; title: string; short: string; headline: string; intro: string
  stack: string[]; capabilities: { t: string; d: string }[]; process: { t: string; d: string }[]
  work: string[]; workTitle: string; faq: { q: string; a: string }[]; seoDescription: string
}

const faqCommon = (area: string) => [
  { q: 'How long does a project take?', a: `It depends on scope. After a quick chat we share a clear ${area} timeline in your proposal, so there are no surprises later.` },
  { q: 'Can you work with our existing team or product?', a: 'Absolutely. We happily plug into your in-house team, your current stack or your brand guidelines, or we take the whole thing end to end.' },
  { q: 'What does it cost?', a: 'Every project is tailored, so we scope before we price. Share a few details in the form and we will come back with a transparent, itemized proposal.' }
]

export const servicePages: ServicePage[] = [
  {
    slug: 'it-development', n: '01', preset: 'IT Development', title: 'IT Development',
    short: 'Software that works as hard as you do.',
    headline: 'Software that works as hard as you do.',
    intro: 'High-performance digital products built around great user experience, solid architecture and real business results. We combine IT development with creative strategy, so what we ship is fast, secure and genuinely enjoyable to use.',
    stack: ['Next / Nuxt', 'AI agents', 'Computer Vision', 'IoT', 'WebGL & WebGPU'],
    capabilities: [
      { t: 'Fullstack Web & Enterprise Systems', d: 'Websites, platforms and internal systems that are quick to load, easy to maintain and ready to scale.' },
      { t: 'AI Agent & Computer Vision Integration', d: 'Put intelligent automation and vision models to work inside the products you already run.' },
      { t: 'Digital Twin & IoT Command Dashboards', d: 'Live data from physical assets, turned into one clear screen your team can act on.' },
      { t: 'Interactive WebGL & 3D Platforms', d: 'Immersive, GPU-powered experiences that make a brand feel alive in the browser. Yes, like this site.' }
    ],
    process: [
      { t: 'Listen', d: 'We learn your goals, users and constraints before writing a single line.' },
      { t: 'Shape', d: 'Architecture, flows and a clear, measurable plan.' },
      { t: 'Build', d: 'AI-assisted engineering with regular demos you can actually click.' },
      { t: 'Support', d: 'Launch, monitoring and after-sales care. We stick around.' }
    ],
    work: ['panon-ai', 'digital-twin-command', 'lemberg-wine', 'afrasean'], workTitle: 'Built and shipped.',
    faq: faqCommon('engineering'),
    seoDescription: 'Fullstack web, AI & Computer Vision integration, Digital Twin dashboards and WebGL/3D platforms from Dijiwa, an AI-orchestrated digital agency in Bandung.'
  },
  {
    slug: 'creative-branding', n: '02', preset: 'Creative & Branding', title: 'Creative & Branding',
    short: 'Identities people remember, interfaces people love.',
    headline: 'Identities people remember. Interfaces people love.',
    intro: 'We build iconic visual identities and intuitive product interfaces that pair a futuristic look with the kind of polish customers trust. Strategy-led, detail-obsessed, and a little bit bold.',
    stack: ['Brand identity', 'UI/UX', 'Packaging', 'Motion', 'Social'],
    capabilities: [
      { t: 'Branding & Visual Identity', d: 'Logos, systems and guidelines that keep your brand consistent everywhere it shows up.' },
      { t: 'UI/UX Design', d: 'Web and mobile interfaces that are beautiful, accessible and tailored to their ecosystem.' },
      { t: 'Social Media Content Creation', d: 'Scroll-stopping content that sounds like you and looks the part.' },
      { t: 'Video Production & Motion Graphics', d: 'Story-driven video and motion that moves people (and brands).' },
      { t: 'Digital Advertising Campaigns', d: 'Creative concepts built to turn attention into action across digital channels.' }
    ],
    process: [
      { t: 'Listen', d: 'Audience, market and what makes you different.' },
      { t: 'Explore', d: 'Moodboards, concepts and honest creative debate.' },
      { t: 'Craft', d: 'Refined identity, interface or content, ready to use.' },
      { t: 'Roll out', d: 'Guidelines and assets so your team can run with it.' }
    ],
    work: ['almeera-beauty', 'clairis', 'marlir', 'malaysian-healthcare'], workTitle: 'Brands we helped shine.',
    faq: faqCommon('creative'),
    seoDescription: 'Branding, visual identity, UI/UX, packaging, video and motion graphics from Dijiwa, a strategy-led creative studio in Bandung.'
  },
  {
    slug: 'digital-marketing', n: '03', preset: 'Digital Marketing & Growth', title: 'Digital Marketing & Growth',
    short: 'Growth you can measure, not just admire.',
    headline: 'Growth you can measure, not just admire.',
    intro: 'Measurable growth through smart content, performance ads and data-driven conversion work. We care about KPIs and real results, not just pretty dashboards. (Okay, we like pretty dashboards too.)',
    stack: ['SEO', 'Content', 'Paid ads', 'Automation', 'Analytics'],
    capabilities: [
      { t: 'SEO & Content Marketing', d: 'Be found by the right people, with content that earns its place on the page.' },
      { t: 'Social Media Management', d: 'Consistent, on-brand presence and community care, handled for you.' },
      { t: 'Performance Ads', d: 'Google, Meta and TikTok campaigns built around your goals and your budget.' },
      { t: 'Email & Automation Marketing', d: 'Smart journeys that nurture leads and bring customers back.' },
      { t: 'Data Analytics & Conversion Optimization', d: 'Learn what works, fix what does not, and keep improving.' }
    ],
    process: [
      { t: 'Audit', d: 'Where you are today and where the opportunities hide.' },
      { t: 'Plan', d: 'Clear goals, channels and the KPIs that matter.' },
      { t: 'Launch', d: 'Campaigns and content go live, tracked from day one.' },
      { t: 'Optimize', d: 'Regular reporting and steady improvements.' }
    ],
    work: ['lemberg-wine', 'afrasean', 'earshtours'], workTitle: 'Platforms built to convert.',
    faq: faqCommon('marketing'),
    seoDescription: 'SEO, content, social media, performance ads (Google, Meta, TikTok), email automation and conversion optimization from Dijiwa.'
  }
]
