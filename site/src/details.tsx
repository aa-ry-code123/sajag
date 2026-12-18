// SAJAG's long-form pages, from the SAJAG_Project_Docs folder (same data as the Kinetiq site).
import { useState, type ReactNode } from 'react'

import { SAJAG_URL } from './content'

export const card = 'rounded-[28px] border border-black/10 bg-white/60 p-7 dark:border-white/10 dark:bg-white/5'
export const chip = 'rounded-full border border-black/10 px-3 py-1 text-sm dark:border-white/15'
const mono = 'rounded bg-black/5 px-1.5 py-0.5 font-mono text-[0.85em] dark:bg-white/10'

export function Block({ id, kicker, title, intro, children }: { id?: string; kicker?: string; title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className="mx-auto max-w-6xl scroll-mt-20 px-5 py-12">
      {kicker && <p className="mb-2 text-sm font-medium tracking-wide text-[var(--muted)] uppercase">{kicker}</p>}
      <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h2>
      {intro && <p className="mt-3 max-w-3xl text-pretty text-[var(--muted)]">{intro}</p>}
      <div className="mt-8">{children}</div>
    </section>
  )
}

export function Stats({ items }: { items: [string, string][] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {items.map(([big, small]) => (
        <li key={small} className={card}>
          <p className="text-3xl font-semibold">{big}</p>
          <p className="mt-1 text-sm text-[var(--muted)]">{small}</p>
        </li>
      ))}
    </ul>
  )
}

export function Steps({ items }: { items: { title: string; text: ReactNode }[] }) {
  return (
    <ol className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {items.map((s, i) => (
        <li key={s.title} className={card}>
          <p className="grid size-8 place-items-center rounded-full bg-[var(--ink)] text-sm font-semibold text-[var(--page)]">{i + 1}</p>
          <h3 className="mt-4 text-lg font-semibold">{s.title}</h3>
          <p className="mt-2 text-sm text-pretty text-[var(--muted)]">{s.text}</p>
        </li>
      ))}
    </ol>
  )
}

export function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="overflow-x-auto rounded-[24px] border border-black/10 dark:border-white/10">
      <table className="w-full min-w-[560px] text-left text-sm">
        <thead className="bg-black/[0.03] dark:bg-white/5">
          <tr>
            {head.map((h) => (
              <th key={h} className="px-4 py-3 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-t border-black/5 align-top dark:border-white/10">
              {row.map((cell, j) => (
                <td key={j} className={`px-4 py-3 ${j === 0 ? 'font-medium' : 'text-[var(--muted)]'}`}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function Ticks({ items, bad = false }: { items: string[]; bad?: boolean }) {
  return (
    <ul className="flex flex-col gap-2 text-sm">
      {items.map((t) => (
        <li key={t} className="flex gap-2">
          <span aria-hidden className={bad ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'}>
            {bad ? '✕' : '✓'}
          </span>
          <span className="text-pretty">{t}</span>
        </li>
      ))}
    </ul>
  )
}

// ═══════════════════════════════════ SAJAG ═══════════════════════════════════

/** The landing-page drill from SAJAG: a fake KYC text, two answers, three clues. */
export function SmsDrill() {
  const [answer, setAnswer] = useState<'real' | 'trick' | null>(null)
  const mark = (text: string, kind: 'circle' | 'line') =>
    answer ? (
      <span className={kind === 'circle' ? 'rounded-full px-1 outline-2 outline-rose-500' : 'underline decoration-rose-500 decoration-2 underline-offset-4'}>{text}</span>
    ) : (
      text
    )
  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <div className="field-sajag relative isolate overflow-hidden rounded-[32px] p-6 sm:p-10">
        <div className="mx-auto max-w-sm rounded-[24px] bg-white p-5 text-neutral-900 shadow-xl">
          <p className="text-xs font-semibold text-neutral-500">AX-KYCUPD · now</p>
          <p className="mt-2 leading-relaxed">
            Dear customer, your bank KYC expires {mark('TODAY', 'circle')}. Update now at {mark('bit.ly/kyc-upd8', 'line')} or your account will be BLOCKED in {mark('2 hrs', 'circle')}.
          </p>
        </div>
      </div>
      <div className={card} aria-live="polite">
        {!answer ? (
          <>
            <p className="text-sm text-[var(--muted)]">Practice text message</p>
            <h3 className="mt-1 text-2xl font-semibold">Would you tap the link?</h3>
            <div className="mt-6 flex flex-wrap gap-3">
              <button type="button" onClick={() => setAnswer('real')} className="cursor-pointer rounded-full border border-black/15 px-5 py-2.5 font-medium hover:bg-black/5 dark:border-white/20 dark:hover:bg-white/10">
                Looks real
              </button>
              <button type="button" onClick={() => setAnswer('trick')} className="cursor-pointer rounded-full bg-[#d97706] px-5 py-2.5 font-medium text-white hover:opacity-90">
                It&rsquo;s a trick
              </button>
            </div>
          </>
        ) : (
          <>
            <h3 className="text-2xl font-semibold">{answer === 'trick' ? 'Well caught! 3 clues:' : 'Look again. 3 clues:'}</h3>
            <ol className="mt-4 flex list-decimal flex-col gap-2 pl-5 text-pretty">
              <li>A deadline meant to make you panic.</li>
              <li>Banks never ask you to update KYC through a link.</li>
              <li>A short link hides where it really goes.</li>
            </ol>
            <p className="mt-4 text-sm text-[var(--muted)]">The game is built from moments like this, inside a 3D town.</p>
            <button type="button" onClick={() => setAnswer(null)} className="mt-5 cursor-pointer rounded-full border border-black/15 px-5 py-2 text-sm font-medium hover:bg-black/5 dark:border-white/20 dark:hover:bg-white/10">
              Try it again
            </button>
          </>
        )}
      </div>
    </div>
  )
}

type Chapter = [number, string, string, string]
const CHAPTERS: Chapter[] = [
  [1, 'The Birthday Phone', 'Papa (Rajesh)', 'Privacy'],
  [2, 'Meet the Crew', 'Divyesh Sir', 'Digital footprint'],
  [3, 'One Key for the Channel', 'Vishal Sir', 'Passwords'],
  [4, 'Lights, Camera, Kirti Stambh', 'Zoya', 'Privacy'],
  [5, 'The Dabeli Detective', 'Raju', 'Online fraud'],
  [6, 'Who’s Awake at 1 AM?', 'Priya Didi', 'Digital well-being'],
  [7, 'Exams Moved?!', 'Ananya', 'Misinformation'],
  [8, 'Dadaji at the Stepwell', 'Dadaji', 'Phishing'],
  [9, 'Snatched!', 'Constable Jadeja', 'Privacy'],
  [10, 'Comments That Sting', 'Zoya', 'Cyberbullying'],
  [11, 'Free Diamonds, 2 AM', 'Kabir', 'Online fraud'],
  [12, 'Digital Diamonds', 'Papa (Rajesh)', 'Online fraud'],
  [13, 'The Chatbot’s Stepwell', 'Ananya', 'Responsible AI'],
  [14, 'Only 40 Likes', 'Priya Didi', 'Digital well-being'],
  [15, 'A Brand Deal from Nowhere', 'Inspector Kavita Rawat', 'Social engineering'],
  [16, 'The Wrong Car', 'Bhavesh Bhai', 'Social engineering'],
  [17, 'Platform Number One', 'Mr. Pillai', 'Phishing'],
  [18, 'The Picture That Wasn’t Her', 'Divyesh Sir', 'Cyberbullying'],
  [19, 'Rent-a-Account', 'Karan', 'Online fraud'],
  [20, 'Rohan by the Lake', 'Rohan', 'Social engineering'],
  [21, 'The Impossible Numbers', 'Divyesh Sir', 'Online fraud'],
  [22, 'Papa’s Voice, Not Papa', 'Maa (Sunita)', 'Responsible AI'],
  [23, 'The Editor That Edits You', 'Salim Bhai', 'Unsafe downloads'],
  [24, 'The White Van That Wasn’t', 'Hasmukh Patel', 'Misinformation'],
  [25, 'By the Lake', 'Rohan', 'Social engineering'],
  [26, 'Evidence, Not Revenge', 'Inspector Kavita Rawat', 'Social engineering'],
  [27, 'The ATM Watcher', 'Mrs. D’Souza', 'Online fraud'],
  [28, 'Plates Don’t Lie', 'Inspector Parmar (RTO)', 'Phishing'],
  [29, 'The Midnight “Officer”', 'Maa (Sunita)', 'Social engineering'],
  [30, 'Divyesh Sir Never Said That', 'Veena Ma’am', 'Responsible AI'],
  [31, 'Four Minutes, Papa', 'Papa (Rajesh)', 'Online fraud'],
  [32, 'Operation Kaali Patang', 'Inspector Kavita Rawat', 'Social engineering'],
  [33, 'Kai Po Che!', 'Zoya', 'Digital well-being'],
  [34, 'Sajag Nagrik Samman', 'Collector Nandini Vaghela', 'Digital well-being'],
]

const ACTS = [
  { range: [1, 6], title: 'Foundations', text: 'Device privacy, digital footprint, passwords, photo privacy in public, small everyday scams and late-night screen habits.' },
  { range: [7, 21], title: 'Real-world threats', text: 'Exam rumours, phishing at the stepwell, phone snatching, cyberbullying, gaming-currency traps, chatbot over-reliance, fake brand deals and money-mule scams.' },
  { range: [22, 31], title: 'AI and high-stakes tricks', text: 'Voice cloning, trojanised apps, deepfake videos, midnight impersonation calls, ATM skimming and high-urgency fraud.' },
  { range: [32, 34], title: 'Graduation', text: 'A coordinated cyber-safety operation, a healthy offline kite festival, and a civic award from the District Collector.' },
]

export function Curriculum() {
  const counts = new Map<string, number>()
  for (const c of CHAPTERS) counts.set(c[3], (counts.get(c[3]) ?? 0) + 1)
  const categories = [...counts.entries()].sort((a, b) => b[1] - a[1])
  const [filter, setFilter] = useState<string | null>(null)
  const shown = filter ? CHAPTERS.filter((c) => c[3] === filter) : CHAPTERS
  return (
    <div className="flex flex-col gap-8">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {ACTS.map((act) => (
          <div key={act.title} className={card}>
            <p className="text-sm text-[var(--muted)]">
              Chapters {act.range[0]}–{act.range[1]}
            </p>
            <h3 className="mt-1 text-lg font-semibold">{act.title}</h3>
            <p className="mt-2 text-sm text-pretty text-[var(--muted)]">{act.text}</p>
          </div>
        ))}
      </div>
      <div className={card}>
        <h3 className="text-lg font-semibold">11 safety topics</h3>
        <p className="mt-1 text-sm text-[var(--muted)]">Press a topic to see only its chapters.</p>
        <ul className="mt-5 flex flex-col gap-2.5">
          {categories.map(([name, n]) => (
            <li key={name}>
              <button
                type="button"
                aria-pressed={filter === name}
                onClick={() => setFilter(filter === name ? null : name)}
                className="group grid w-full cursor-pointer grid-cols-[9.5rem_1fr_2rem] items-center gap-3 text-left text-sm"
              >
                <span className="truncate group-aria-pressed:font-semibold">{name}</span>
                <span className="h-2.5 overflow-hidden rounded-full bg-black/5 dark:bg-white/10">
                  <span className="block h-full rounded-full bg-[linear-gradient(90deg,#f59e0b,#14b8a6)]" style={{ width: `${(n / 7) * 100}%` }} />
                </span>
                <span className="text-right text-[var(--muted)]">{n}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm text-[var(--muted)]">
            {filter ? `${shown.length} chapters on ${filter.toLowerCase()}` : 'All 34 chapters'}
          </p>
          {filter && (
            <button type="button" onClick={() => setFilter(null)} className="cursor-pointer text-sm font-medium underline underline-offset-2">
              Show all
            </button>
          )}
        </div>
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map(([n, title, who, topic]) => (
            <li key={n} className="flex gap-4 rounded-[20px] border border-black/10 bg-white/50 p-4 dark:border-white/10 dark:bg-white/5">
              <span className="w-7 shrink-0 text-xl font-semibold text-[var(--muted)]">{n}</span>
              <span>
                <span className="block font-semibold">{title}</span>
                <span className="block text-sm text-[var(--muted)]">
                  {who} · {topic}
                </span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}

export const LANGUAGES: [string, string, string][] = [
  ['English', 'English', 'Spot the trick before it spots you.'],
  ['Hindi', 'हिन्दी', 'चाल पकड़ो, इससे पहले कि वह तुम्हें पकड़े।'],
  ['Bengali', 'বাংলা', 'ফাঁদ তোমাকে ধরার আগেই তুমি ফাঁদটা ধরো।'],
  ['Marathi', 'मराठी', 'फसवणूक तुम्हाला गाठण्याआधी तुम्ही ती ओळखा.'],
  ['Telugu', 'తెలుగు', 'మోసం నిన్ను పట్టేలోపే నువ్వు దాన్ని పట్టేయ్.'],
  ['Tamil', 'தமிழ்', 'ஏமாற்று உன்னைப் பிடிக்கும் முன், நீ அதைக் கண்டுபிடி.'],
]

// ═══════════════════════════════════ Pages ═══════════════════════════════════

export function Numbers() {
  return (
    <Block kicker="SAJAG in numbers" title="Spot the trick before it spots you.">
      <Stats
        items={[
          ['34', 'chapters, played as missions'],
          ['11', 'digital-safety topics'],
          ['6', 'Indian languages'],
          ['8', 'child profiles per family'],
          ['3', 'places to explore in the town'],
          ['8–16', 'years old'],
          ['₹0', 'free, no ads, no payments'],
          ['0', 'chats with strangers'],
        ]}
      />
    </Block>
  )
}

export function TryIt() {
  return (
    <Block id="try" kicker="Try it" title="One moment from the game" intro="This is the same kind of judgement drill children meet inside SAJAG. Wrong answers get calm clue-by-clue feedback, never a punishment.">
      <SmsDrill />
    </Block>
  )
}

export function HowItStarts() {
  return (
    <Block kicker="How it starts" title="A parent opens the door, the child plays">
      <Steps
        items={[
          { title: 'A parent creates the account', text: 'About one minute and free: name, email, a password of 8+ characters (a 3-word passphrase is suggested) and a consent box. If a child finds the site first, “Send to a parent” copies the link for them.' },
          { title: 'Add your child', text: 'Only a nickname and an avatar. Children never need an email address. Up to 8 children per family account.' },
          { title: 'They play, you check in', text: 'Short chapters across home and school. Progress, choices, play time and late-night play show up only in the parent’s locked Data Center.' },
        ]}
      />
    </Block>
  )
}

export function World() {
  return (
    <Block kicker="The world" title="One town, three places to explore">
      <div className="grid gap-4 md:grid-cols-3">
        <div className={card}>
          <h3 className="text-xl font-semibold">Gruham · home</h3>
          <p className="mt-2 text-sm text-[var(--muted)]">Every school chapter unlocks a matching mission at home:</p>
          <ul className="mt-3 flex list-disc flex-col gap-1 pl-5 text-sm">
            <li>Save Maa from a fake KYC phone call</li>
            <li>Check Didi’s “85% off” sneaker deal</li>
            <li>Fact-check Dadaji’s forwarded messages</li>
            <li>Secure Papa’s home Wi-Fi</li>
          </ul>
        </div>
        <div className={card}>
          <h3 className="text-xl font-semibold">Shri Ram Vidyalaya · school</h3>
          <p className="mt-2 text-sm text-[var(--muted)]">Where the 34-chapter story unfolds:</p>
          <ul className="mt-3 flex list-disc flex-col gap-1 pl-5 text-sm">
            <li>Classrooms, including Classroom 8 A</li>
            <li>Labs, library, canteen and playground</li>
            <li>The Cyber Prahari Club, the student safety club you join</li>
          </ul>
        </div>
        <div className={card}>
          <h3 className="text-xl font-semibold">Data Center · guardians only</h3>
          <p className="mt-2 text-sm text-[var(--muted)]">A locked building in the town, marked “Authorised guardians only”:</p>
          <ul className="mt-3 flex list-disc flex-col gap-1 pl-5 text-sm">
            <li>Its own password, or fingerprint/face unlock</li>
            <li>Locks itself after 15 minutes</li>
            <li>Progress, mistakes, learning gaps and advice</li>
          </ul>
        </div>
      </div>
    </Block>
  )
}

export function People() {
  return (
    <Block kicker="The people" title="Characters who come back">
      <div className="grid gap-4 md:grid-cols-3">
        {[
          { title: 'Family', people: ['Papa (Rajesh)', 'Maa (Sunita)', 'Priya Didi', 'Dadaji'] },
          { title: 'School', people: ['Divyesh Sir', 'Vishal Sir', 'Veena Ma’am', 'Zoya', 'Ananya', 'Kabir', 'Karan', 'Rohan'] },
          { title: 'The town', people: ['Inspector Kavita Rawat', 'Constable Jadeja', 'Inspector Parmar (RTO)', 'Collector Nandini Vaghela', 'Raju', 'Bhavesh Bhai', 'Mr. Pillai', 'Salim Bhai', 'Hasmukh Patel', 'Mrs. D’Souza'] },
        ].map((g) => (
          <div key={g.title} className={card}>
            <h3 className="text-lg font-semibold">{g.title}</h3>
            <ul className="mt-3 flex flex-wrap gap-2">
              {g.people.map((p) => (
                <li key={p} className={chip}>
                  {p}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Block>
  )
}

export function Chapters() {
  return (
    <Block kicker="Curriculum" title="34 chapters in four acts" intro="Each finished chapter unlocks the next one and a matching mission at home. The town has a western-Indian flavour: dabeli, the Kirti Stambh, stepwells and the kite festival.">
      <Curriculum />
    </Block>
  )
}

export function Languages() {
  return (
    <Block kicker="Languages" title="Six languages, one tagline" intro="Menus, the in-game phone and headings switch language. Story dialogue is in English for now.">
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {LANGUAGES.map(([en, native, line]) => (
          <li key={en} className={card}>
            <p className="text-sm text-[var(--muted)]">
              {en} · {native}
            </p>
            <p className="mt-2 text-lg font-medium">{line}</p>
          </li>
        ))}
      </ul>
    </Block>
  )
}

export function ForParents() {
  return (
    <Block kicker="For parents" title="What SAJAG keeps, and what it never touches">
      <div className="grid gap-4 md:grid-cols-3">
        <div className={card}>
          <h3 className="mb-4 text-lg font-semibold">Keeps</h3>
          <Ticks items={['Your child’s choices in the game and drills, scored by clear fixed rules', 'How long they play', 'How late they play']} />
        </div>
        <div className={card}>
          <h3 className="mb-4 text-lg font-semibold">Never collects</h3>
          <Ticks bad items={['Real passwords', 'Payment details', 'Private messages', 'Website addresses or browsing history', 'Your child’s name, sent to any AI']} />
        </div>
        <div className={card}>
          <h3 className="mb-4 text-lg font-semibold">Works without AI</h3>
          <p className="text-sm text-pretty text-[var(--muted)]">All scoring runs on transparent rules. AI is only an optional helper that explains mistakes and answers questions, and it is switched off on the server today. Progress can be deleted any time from Settings.</p>
        </div>
      </div>
    </Block>
  )
}

export function DataCenter() {
  return (
    <Block kicker="Data Center" title="A locked building, for guardians only" intro="Inside the town, the Data Center is marked “Authorised guardians only”.">
      <Stats
        items={[
          ['2nd', 'password, separate from your login'],
          ['15 min', 'then it locks itself'],
          ['Face / finger', 'unlock, if your device has it'],
          ['8', 'children, each with their own view'],
        ]}
      />
    </Block>
  )
}

export function Companion() {
  return (
    <Block kicker="SAJAG Companion" title="Practice drills in the real browser" intro="An optional extension for desktop Chrome, Edge or Brave (not phones). A parent pairs it from the Data Center.">
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Steps
          items={[
            { title: 'Download and unzip', text: <>Get <a className="underline" href={`${SAJAG_URL}/#/extension`} target="_blank" rel="noopener">sajag-companion.zip</a> and extract the folder.</> },
            { title: 'Developer mode', text: <>Open <span className={mono}>chrome://extensions</span> and switch Developer mode on.</> },
            { title: 'Load unpacked', text: 'Choose the sajag-companion folder and pin the SAJAG shield to the toolbar.' },
            { title: 'Consent and pair', text: 'Read the consent screen, then use “Pair a browser” in the Data Center.' },
            { title: 'Test it', text: 'Press “Try one now” on any everyday website.' },
          ]}
        />
        <div className={card}>
          <h3 className="mb-4 text-lg font-semibold">Built-in guardrails</h3>
          <Ticks items={['Never on banking, payment, email, login or government pages', 'Quiet hours: no drills between 10 PM and 6 AM', 'Every drill can be closed', 'Only drill results are kept, never addresses or history']} />
        </div>
      </div>
    </Block>
  )
}

export function Helplines() {
  return (
    <Block kicker="Need help now?" title="Official Indian helplines" intro="Linked on every SAJAG page.">
      <div className="grid gap-4 md:grid-cols-3">
        <a href="tel:1930" className={`${card} block hover:-translate-y-0.5 transition-transform`}>
          <p className="text-3xl font-semibold">1930</p>
          <p className="mt-1 text-sm text-[var(--muted)]">Cyber Fraud Helpline: report money lost to online fraud</p>
        </a>
        <a href="https://cybercrime.gov.in" target="_blank" rel="noopener" className={`${card} block hover:-translate-y-0.5 transition-transform`}>
          <p className="text-2xl font-semibold">cybercrime.gov.in ↗</p>
          <p className="mt-1 text-sm text-[var(--muted)]">National Cyber Crime Reporting Portal</p>
        </a>
        <a href="tel:1098" className={`${card} block hover:-translate-y-0.5 transition-transform`}>
          <p className="text-3xl font-semibold">1098</p>
          <p className="mt-1 text-sm text-[var(--muted)]">Childline India: for any child who needs help</p>
        </a>
      </div>
    </Block>
  )
}
