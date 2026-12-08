import { Link, useParams } from 'react-router-dom';
import { Seo } from '../components/Seo';

type Doc = 'terms' | 'privacy' | 'dmca';

interface Section {
  heading: string;
  body: string[];
}

const DOCS: Record<Doc, { title: string; intro: string; sections: Section[] }> = {
  terms: {
    title: 'Terms of Service',
    intro:
      'These terms describe the rules for using Watchy. By using the service you agree to them. This is placeholder copy for a demo deployment and is not legal advice.',
    sections: [
      {
        heading: '1. What Watchy is',
        body: [
          'Watchy is a discovery interface for movies and TV shows. It indexes publicly available metadata and links to media hosted by third parties. Watchy does not host, upload or store any video files.',
          'You are responsible for making sure your use of linked content is lawful where you live.',
        ],
      },
      {
        heading: '2. Accounts',
        body: [
          'You must provide a valid email address and keep your credentials secure. You are responsible for activity under your account.',
          'We may suspend accounts that abuse the service, attempt to bypass rate limits or scrape the metadata proxy.',
        ],
      },
      {
        heading: '3. Acceptable use',
        body: [
          'Do not use Watchy to distribute malware, harass other people, or attempt to gain unauthorised access to the service or its infrastructure.',
          'Automated access to the Watchy API is limited to normal browsing. Bulk extraction is not permitted without written permission.',
        ],
      },
      {
        heading: '4. Availability and changes',
        body: [
          'The service is provided as-is, without warranties. Metadata can be incomplete or delayed, and third-party players can be unavailable.',
          'We may change, pause or discontinue parts of Watchy at any time.',
        ],
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    intro:
      'This policy explains the small amount of data Watchy keeps to make accounts and personal libraries work. This is placeholder copy for a demo deployment and is not legal advice.',
    sections: [
      {
        heading: '1. Data we store',
        body: [
          'Account data: email, username, a hashed password and the date the account was created. Passwords are hashed with bcrypt and are never stored in plain text.',
          'Library data: the titles you save or open, their TMDB identifiers, season and episode positions, and timestamps. Viewing history keeps the last 100 player opens per account.',
        ],
      },
      {
        heading: '2. Cookies',
        body: [
          'Watchy uses two httpOnly cookies to keep you signed in: a short-lived access token and a longer-lived refresh token. They are not used for advertising or cross-site tracking.',
          'Recent searches are stored in your browser’s local storage and can be cleared from the search page.',
        ],
      },
      {
        heading: '3. Third parties',
        body: [
          'Metadata and images come from TMDB. Playback is embedded from a third-party player, which may set its own cookies and receive your IP address when you open it.',
          'When you open a trailer, YouTube may collect data according to its own privacy policy.',
        ],
      },
      {
        heading: '4. Your choices',
        body: [
          'You can remove titles from your library at any time and ask us to delete your account and associated data.',
          'Bookmarking is local; if you clear site data you will also lose your saved recent searches and per-episode check marks.',
        ],
      },
    ],
  },
  dmca: {
    title: 'DMCA & takedowns',
    intro:
      'Watchy does not host any media. If you believe a link indexed by Watchy points to infringing material, this page explains how to reach us. This is placeholder copy for a demo deployment and is not legal advice.',
    sections: [
      {
        heading: '1. No hosted media',
        body: [
          'All playback happens on third-party platforms. Watchy has no ability to remove media from those platforms and does not store copies of it.',
          'We can remove links and metadata entries from Watchy itself when a request is valid.',
        ],
      },
      {
        heading: '2. What to include',
        body: [
          'Identify the material and the exact Watchy URL where the link appears. Include your name, organisation, email and a statement that you are authorised to act for the rights holder.',
          'Describe the copyrighted work, explain the infringement, and confirm that the information in your notice is accurate.',
        ],
      },
      {
        heading: '3. Where to send it',
        body: [
          'Email notices to dmca@watchy.app with the subject “DMCA notice”. We aim to review valid notices within a reasonable period.',
          'Counter-notices can use the same address. Repeated or fraudulent notices may be reported.',
        ],
      },
    ],
  },
};

const VALID: Doc[] = ['terms', 'privacy', 'dmca'];

export function LegalPage() {
  const { doc } = useParams();
  const key = (VALID.includes(doc as Doc) ? doc : 'terms') as Doc;
  const content = DOCS[key];

  return (
    <>
      <Seo
        title={content.title}
        description={content.intro.slice(0, 160)}
        path={`/legal/${key}`}
        noindex
      />

      <div className="container-px pt-24 sm:pt-28">
        <div className="max-w-3xl">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-accent">Legal</p>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-white sm:text-4xl">{content.title}</h1>
          <p className="mt-2 text-xs text-zinc-500">Last updated: December 2026</p>
          <p className="mt-4 text-sm leading-relaxed text-zinc-400">{content.intro}</p>

          <div className="mt-8 flex flex-wrap gap-2">
            {VALID.map((entry) => (
              <Link
                key={entry}
                to={`/legal/${entry}`}
                className={
                  entry === key
                    ? 'rounded-full border border-white bg-white px-3.5 py-1.5 text-xs font-bold text-ink'
                    : 'rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-semibold text-zinc-400 hover:border-white/25 hover:text-white'
                }
              >
                {DOCS[entry].title}
              </Link>
            ))}
          </div>

          <div className="mt-10 space-y-8 pb-6">
            {content.sections.map((section) => (
              <section key={section.heading}>
                <h2 className="text-base font-semibold text-white">{section.heading}</h2>
                <div className="mt-2 space-y-3">
                  {section.body.map((paragraph) => (
                    <p key={paragraph.slice(0, 32)} className="text-sm leading-relaxed text-zinc-400">
                      {paragraph}
                    </p>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
