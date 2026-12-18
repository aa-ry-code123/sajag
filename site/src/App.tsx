import { HugeiconsIcon } from '@hugeicons/react'
import {
  ArrowUpRight01Icon,
  Cancel01Icon,
  Download04Icon,
  GameController03Icon,
  Moon02Icon,
  MoreHorizontalIcon,
  PlayIcon,
  Settings02Icon,
  Shield02Icon,
  SparklesIcon,
  Sun03Icon,
} from '@hugeicons/core-free-icons'
import { useEffect, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'

import { GlassButton } from '@/components/liquid-glass/glass-button'
import { sweepFrom, sweepPage } from '@/components/liquid-glass/glass-sweep'

import { GlassActionButton } from '@/components/liquid-glass/glass-action-button'
import {
  GlassAccordion,
  GlassAccordionClose,
  GlassAccordionContent,
  GlassAccordionItem,
  GlassAccordionList,
  GlassAccordionNext,
  GlassAccordionPrevious,
  GlassAccordionTrigger,
} from '@/components/liquid-glass/glass-accordion'
import {
  GlassDropdownMenu,
  GlassDropdownMenuContent,
  GlassDropdownMenuItem,
  GlassDropdownMenuSeparator,
  GlassDropdownMenuTrigger,
} from '@/components/liquid-glass/glass-dropdown-menu'
import { Switch } from '@/components/liquid-glass/controls/Switch'
import { setGlassTempo } from '@/components/liquid-glass/engine'

import { SAJAG_URL, faqs, sajag } from './content'
import { SourceLink, StoryPage } from './pages'
import { Chapters, Companion, DataCenter, ForParents, Helplines, HowItStarts, Languages, Numbers, People, TryIt, World } from './details'
import { navigate, usePath } from './router'

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// The wave in SAJAG's own colours, from the back of the wake to its front.
const SAJAG_WAVE = ['#0e3b43', '#14b8a6', '#f5b301', '#fff3c4']

// The theme ring's colours, deep → vivid → light → pale.
const TO_DARK = ['#9d174d', '#ff3d7f', '#ff9a3d', '#ffe27a']
const TO_LIGHT = ['#0e5e6f', '#14b8c4', '#5ee7df', '#dcfff9']

/**
 * The theme ring: round and soft, with no hard line at its front, and very wavy. Numbers of the
 * kit's wave model (glass-wave-model.ts) over its ring's own defaults.
 */
const WAVY_RING = {
  // A deep, wide swell that bends the page a long way as it passes: the waves.
  amplitude: 64,
  lensWidth: 210,
  swell: 42,
  aberration: 0.5,
  // Soft: a wide blur ahead of and behind the front, and colour that fades in and out slowly.
  blur: 26,
  blurAhead: 140,
  blurBehind: 300,
  lead: 160,
  tail: 360,
  // No straight hairline at the front.
  hairlineOpacity: 0,
  // The colour left on the screen's edges: round corners, wobbly and breathing, never a straight band.
  cornerRadius: 140,
  rimSoftness: 420,
  rimUnevenness: 2.6,
  rimPulse: 1.6,
  rimWidth: 22,
}

// ── Settings, kept between visits ──────────────────────────────────────────

type Settings = { dark: boolean; quick: boolean; grid: boolean }
const DEFAULTS: Settings = { dark: false, quick: false, grid: true }

function loadSettings(): Settings {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem('sajag-site-settings') ?? '{}') }
  } catch {
    return DEFAULTS
  }
}

/** Puts the page in light or dark at once: the class Tailwind and the glass read, and `data-theme` the sweep reads. */
function paintTheme(dark: boolean) {
  const root = document.documentElement
  root.classList.toggle('dark', dark)
  root.setAttribute('data-theme', dark ? 'dark' : 'light')
}

function useSettings() {
  const [settings, setSettings] = useState<Settings>(loadSettings)
  useEffect(() => {
    paintTheme(settings.dark)
    setGlassTempo(settings.quick ? 'quick' : 'default')
    localStorage.setItem('sajag-site-settings', JSON.stringify(settings))
  }, [settings])
  const set = (key: keyof Settings) => (value: boolean) => setSettings((s) => ({ ...s, [key]: value }))

  /**
   * The theme switch: the page leans in for a moment, then a soft, wavy ring of colour opens out
   * of the button with the other theme behind it (the kit's Sweep, as a ring). Warm colours going
   * dark, cool ones going light, as on the Liquid Glass docs. Where no sweep can play (reduced
   * motion, no WebGL2, no view transitions) the theme just changes.
   */
  const switchTheme = (dark: boolean, control?: Element | null) => {
    const apply = () => {
      paintTheme(dark)
      flushSync(() => setSettings((s) => ({ ...s, dark })))
    }
    const origin = control
      ? sweepFrom(control, 'center')
      : { at: { x: innerWidth / 2, y: innerHeight / 2 }, from: 'center' as const }
    const played = sweepPage({
      ...origin,
      // The button is glass: the ring runs over it instead of leaving a hole around it.
      under: null,
      colors: dark ? TO_DARK : TO_LIGHT,
      tune: { look: 'wave', gather: 450, wave: WAVY_RING },
      work: Promise.resolve(),
      change: apply,
    })
    if (!played) apply()
  }
  return [settings, set, switchTheme] as const
}

function ThemeButton({ dark, onSwitch }: { dark: boolean; onSwitch: (dark: boolean, control: Element) => void }) {
  return (
    <GlassButton
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      className="size-10 px-0"
      onClick={(e) => onSwitch(!dark, e.currentTarget)}
    >
      <HugeiconsIcon icon={dark ? Sun03Icon : Moon02Icon} />
    </GlassButton>
  )
}

const PAGES = [
  { path: '/', label: 'Home', icon: SparklesIcon },
  { path: '/game', label: 'The game', icon: GameController03Icon },
  { path: '/chapters', label: 'Chapters', icon: PlayIcon },
  { path: '/parents', label: 'Parents', icon: Shield02Icon },
  { path: '/companion', label: 'Companion', icon: Download04Icon },
  { path: '/story', label: 'Our story', icon: SparklesIcon },
  { path: '/questions', label: 'Questions', icon: ArrowUpRight01Icon },
]

// ── The fine grid behind the glass, as in the kit's demos ──────────────────

const COLS = 17
const ROWS = 13
const fade = (col: number, row: number) => {
  const distance = Math.hypot((col - (COLS - 1) / 2) / (COLS / 2), (row - (ROWS - 1) / 2) / (ROWS / 2))
  return Math.min(1, Math.max(0, (1 - distance) / 0.45))
}

function Grid() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute top-1/2 left-1/2 -z-10 grid -translate-x-1/2 -translate-y-1/2 grid-cols-[repeat(17,48px)]"
    >
      {Array.from({ length: COLS * ROWS }, (_, i) => (
        <span key={i} className="relative size-12" style={{ opacity: fade(i % COLS, Math.floor(i / COLS)) }}>
          <span className="absolute inset-x-0 top-0 h-px bg-black/10 dark:bg-white/10" />
          <span className="absolute inset-y-0 left-0 w-px bg-black/10 dark:bg-white/10" />
        </span>
      ))}
    </div>
  )
}

// ── Header with the three-dot menu ─────────────────────────────────────────

function Logo() {
  return (
    <a href="/" className="flex items-center gap-2.5 text-lg font-semibold tracking-tight">
      <img src="/favicon.svg" alt="" aria-hidden className="size-8" />
      <span>
        SAJAG <span className="font-normal text-[var(--muted)]">सजग</span>
      </span>
    </a>
  )
}

function Header({
  path,
  onOpenSettings,
  dark,
  onSwitchTheme,
}: {
  path: string
  onOpenSettings: () => void
  dark: boolean
  onSwitchTheme: (dark: boolean, control: Element) => void
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-black/5 bg-[var(--page)]/80 backdrop-blur-xl dark:border-white/10">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <Logo />
        <nav className="hidden items-center gap-6 text-sm text-[var(--muted)] lg:flex">
          {PAGES.slice(1).map((page) => (
            <a
              key={page.path}
              href={page.path}
              aria-current={path === page.path ? 'page' : undefined}
              className="hover:text-[var(--ink)] aria-[current=page]:font-semibold aria-[current=page]:text-[var(--ink)]"
            >
              {page.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
        <ThemeButton dark={dark} onSwitch={onSwitchTheme} />
        <GlassDropdownMenu>
          <GlassDropdownMenuTrigger aria-label="Menu" className="size-10 px-0">
            <HugeiconsIcon icon={MoreHorizontalIcon} />
          </GlassDropdownMenuTrigger>
          <GlassDropdownMenuContent align="end">
            {PAGES.map((page) => (
              <GlassDropdownMenuItem key={page.path} onSelect={() => navigate(page.path)}>
                <HugeiconsIcon icon={page.icon} />
                {page.label}
              </GlassDropdownMenuItem>
            ))}
            <GlassDropdownMenuSeparator />
            <GlassDropdownMenuItem onSelect={onOpenSettings}>
              <HugeiconsIcon icon={Settings02Icon} />
              Settings
            </GlassDropdownMenuItem>
          </GlassDropdownMenuContent>
        </GlassDropdownMenu>
        </div>
      </div>
    </header>
  )
}

// ── Settings panel with glass switches ─────────────────────────────────────

function SettingsPanel({
  open,
  onClose,
  settings,
  set,
  onSwitchTheme,
}: {
  open: boolean
  onClose: () => void
  settings: Settings
  set: (key: keyof Settings) => (value: boolean) => void
  onSwitchTheme: (dark: boolean) => void
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-end p-4 sm:p-6" onClick={onClose}>
      <div className="absolute inset-0 bg-black/20 dark:bg-black/50" aria-hidden />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        onClick={(e) => e.stopPropagation()}
        className="relative mt-14 w-full max-w-sm rounded-[28px] border border-black/10 bg-white/85 p-6 shadow-2xl backdrop-blur-2xl dark:border-white/10 dark:bg-neutral-900/85"
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 id="settings-title" className="text-lg font-semibold">Settings</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="grid size-8 cursor-pointer place-items-center rounded-full text-[var(--muted)] hover:bg-black/5 hover:text-[var(--ink)] dark:hover:bg-white/10"
          >
            <HugeiconsIcon icon={Cancel01Icon} className="size-4" />
          </button>
        </div>
        <div className="flex flex-col gap-5">
          <Switch label="Dark mode" description="A darker page for the evening" checked={settings.dark} onChange={(dark) => onSwitchTheme(dark)} color="#0e3b43" />
          <Switch label="Quick animations" description="The same motion, played faster" checked={settings.quick} onChange={set('quick')} color="#d97706" />
          <Switch label="Background grid" description="The fine lines behind the glass" checked={settings.grid} onChange={set('grid')} color="#14b8a6" />
        </div>
        <p className="mt-6 text-xs text-[var(--muted)]">Saved on this device only.</p>
      </section>
    </div>
  )
}

// ── Hero ───────────────────────────────────────────────────────────────────

function Hero({ grid }: { grid: boolean }) {
  return (
    <section id="top" className="relative isolate overflow-hidden">
      <div aria-hidden className="field-hero absolute inset-0 -z-20 opacity-40 [mask-image:linear-gradient(to_bottom,#000_70%,transparent)] dark:opacity-30" />
      {grid && <Grid />}
      <div className="mx-auto flex min-h-[82vh] max-w-4xl flex-col items-center justify-center px-5 py-24 text-center">
        <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-black/10 bg-white/50 px-3.5 py-1.5 text-xs font-medium text-[var(--muted)] backdrop-blur dark:border-white/10 dark:bg-white/5">
          <HugeiconsIcon icon={SparklesIcon} className="size-3.5" />
          सजग · alert, watchful, wide awake
        </p>
        <h1 className="text-5xl leading-[1.02] font-semibold tracking-tight text-balance sm:text-7xl">
          Spot the trick <span className="bg-[linear-gradient(100deg,#0e7c7b,#14b8a6_40%,#f5b301)] bg-clip-text text-transparent">before it spots you</span>.
        </h1>
        <p className="mt-6 max-w-2xl text-lg text-pretty text-[var(--muted)]">
          A free 3D story game where children aged 8–16 live through the internet in a small Indian town: fake prizes, mean comments, deepfake calls. They choose, and the story remembers.
        </p>
        <div className="mt-10 flex flex-col items-center gap-3">
          <GlassActionButton
            size="lg"
            material="tinted"
            className="bg-[#d97706] text-white"
            pendingLabel="Opening SAJAG"
            successLabel="Have fun"
            resetAfter={3200}
            onAction={() => {
              // Opened on the press itself, so the browser treats it as the user's own click.
              window.open(SAJAG_URL, '_blank', 'noopener')
              return wait(600)
            }}
            sweep={{ from: 'center', colors: SAJAG_WAVE }}
          >
            Play SAJAG free
          </GlassActionButton>
          <SajagFallback className="text-center" />
        </div>
      </div>
    </section>
  )
}

// ── A product, with its features in a glass accordion ──────────────────────

/** A plain link under each SAJAG button, for when the browser blocks the new tab. */
function SajagFallback({ className = '' }: { className?: string }) {
  return (
    <p className={`text-xs text-[var(--muted)] ${className}`}>
      Opens in a new tab. If it doesn&rsquo;t open,{' '}
      <a
        href={SAJAG_URL}
        target="_blank"
        rel="noopener"
        className="inline-flex items-center gap-0.5 font-medium text-[var(--ink)] underline underline-offset-2 hover:opacity-70"
      >
        tap this link: sajag-game.vercel.app
        <HugeiconsIcon icon={ArrowUpRight01Icon} className="size-3" />
      </a>
    </p>
  )
}

function PlayAction() {
  return (
    <div className="flex flex-col items-start gap-3">
      <GlassActionButton
        size="lg"
        material="tinted"
        className="bg-[#0e3b43] text-white dark:bg-[#f5b301] dark:text-[#0e3b43]"
        pendingLabel="Opening"
        successLabel="Opened in a new tab"
        resetAfter={2600}
        onAction={() => {
          window.open(SAJAG_URL, '_blank', 'noopener')
          return wait(500)
        }}
      >
        Play in your browser
      </GlassActionButton>
      <SajagFallback />
      <SourceLink />
    </div>
  )
}

function Features() {
  return (
    <div className="field-sajag relative isolate overflow-hidden rounded-[32px]">
      <GlassAccordion className="relative flex h-[42rem] items-center sm:h-[34rem] gap-4 px-4 sm:gap-6 sm:px-8">
        <div className="flex flex-col gap-5">
          <GlassAccordionPrevious aria-label="Previous SAJAG feature" />
          <GlassAccordionNext aria-label="Next SAJAG feature" />
        </div>
        <GlassAccordionList aria-label="SAJAG features">
          {sajag.features.map((f) => (
            <GlassAccordionItem key={f.value} value={f.value}>
              <GlassAccordionTrigger>{f.title}</GlassAccordionTrigger>
              <GlassAccordionContent>
                <p>
                  <span className="font-medium">{f.title}.</span> {f.text}
                </p>
              </GlassAccordionContent>
            </GlassAccordionItem>
          ))}
        </GlassAccordionList>
        <GlassAccordionClose aria-label="Close" className="absolute end-4 top-4" />
      </GlassAccordion>
    </div>
  )
}

function GameSection() {
  return (
    <section id="game" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-20">
      <div className="grid items-center gap-10 lg:grid-cols-2">
        <div>
          <p className="mb-4 inline-flex items-center gap-2 text-sm font-medium">
            <span className="size-2 rounded-full bg-emerald-500" aria-hidden />
            {sajag.statusLabel}
          </p>
          <h2 className="text-4xl font-semibold tracking-tight sm:text-5xl">
            {sajag.name}
            <span className="ml-3 font-normal text-[var(--muted)]">{sajag.native}</span>
          </h2>
          <p className="mt-4 text-xl text-pretty">{sajag.tagline}</p>
          <p className="mt-4 text-pretty text-[var(--muted)]">{sajag.summary}</p>
          <ul className="mt-6 flex flex-wrap gap-2">
            {sajag.facts.map((fact) => (
              <li key={fact} className="rounded-full border border-black/10 px-3 py-1 text-sm dark:border-white/15">
                {fact}
              </li>
            ))}
          </ul>
          <div className="mt-8">
            <PlayAction />
          </div>
          <p className="mt-4 text-xs text-[var(--muted)]">Press a feature to read more about it.</p>
        </div>
        <Features />
      </div>
    </section>
  )
}

/** The deep teal band, like the game's own home page. */
function Banner() {
  return (
    <section className="mx-auto max-w-6xl scroll-mt-20 px-5 py-20">
      <div className="field-teal relative isolate overflow-hidden rounded-[36px] px-8 py-20 text-center text-white sm:px-16">
        <p className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-white/80">
          <span className="size-2 rounded-full bg-[#f5b301]" aria-hidden />
          Free · no ads · no chat with strangers
        </p>
        <h2 className="text-4xl font-semibold tracking-tight sm:text-6xl">Stay alert, play smart.</h2>
        <p className="mx-auto mt-5 max-w-2xl text-xl text-pretty text-white/90">One town, 34 chapters, six languages, and a parent who can check in.</p>
        <ul className="mt-8 flex flex-wrap justify-center gap-2">
          {sajag.facts.map((fact) => (
            <li key={fact} className="rounded-full border border-white/25 px-3 py-1 text-sm">
              {fact}
            </li>
          ))}
        </ul>
        <a href="/game" className="mt-8 inline-block font-medium underline underline-offset-4">
          See the game
        </a>
      </div>
    </section>
  )
}

function Faq() {
  return (
    <section id="faq" className="mx-auto max-w-3xl scroll-mt-20 px-5 py-20">
      <h2 className="mb-8 text-center text-3xl font-semibold tracking-tight sm:text-4xl">Questions</h2>
      <div className="field-hero relative isolate flex justify-center overflow-hidden rounded-[32px] px-4 py-12 sm:px-10">
        <GlassAccordion variant="tiles" defaultValue={['what']} className="w-full max-w-xl">
          {faqs.map((item) => (
            <GlassAccordionItem key={item.value} value={item.value}>
              <GlassAccordionTrigger>{item.question}</GlassAccordionTrigger>
              <GlassAccordionContent>{item.answer}</GlassAccordionContent>
            </GlassAccordionItem>
          ))}
        </GlassAccordion>
      </div>
    </section>
  )
}

const YEAR = new Date().getFullYear()

function Footer() {
  return (
    <footer className="border-t border-black/5 dark:border-white/10">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 py-10 text-sm text-[var(--muted)] sm:flex-row">
        <Logo />
        <a href={SAJAG_URL} target="_blank" rel="noopener" className="inline-flex items-center gap-1 hover:text-[var(--ink)]">
          sajag-game.vercel.app <HugeiconsIcon icon={ArrowUpRight01Icon} className="size-3.5" />
        </a>
        <p className="text-center">
          Need help? Cyber fraud <a href="tel:1930" className="underline">1930</a> · Childline <a href="tel:1098" className="underline">1098</a>
        </p>
        <p>&copy; {YEAR} SAJAG</p>
      </div>
    </footer>
  )
}

function HomeLinks() {
  const items = [
    { href: '/game', title: 'The game', text: 'A 3D town, a whole cast and choices that come back. Free in your browser.' },
    { href: '/chapters', title: '34 chapters', text: 'Privacy, scams, bullying, deepfakes and well-being, in four acts.' },
    { href: '/parents', title: 'For parents', text: 'A locked Data Center, labels and counts only, never your child’s words.' },
    { href: '/companion', title: 'Companion', text: 'Short practice drills in the real browser, with strong guardrails.' },
  ]
  return (
    <section className="mx-auto grid max-w-6xl gap-5 px-5 py-16 md:grid-cols-2 lg:grid-cols-4">
      {items.map((item) => (
        <a
          key={item.href}
          href={item.href}
          className="rounded-[28px] border border-black/10 bg-white/60 p-7 transition-transform hover:-translate-y-1 motion-reduce:transition-none dark:border-white/10 dark:bg-white/5"
        >
          <h2 className="text-2xl font-semibold">{item.title}</h2>
          <p className="mt-2 text-pretty text-[var(--muted)]">{item.text}</p>
        </a>
      ))}
    </section>
  )
}

const HOME_TITLE = 'SAJAG · Stay alert, play smart'

export default function App() {
  const [settings, set, switchTheme] = useSettings()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const path = usePath()
  useEffect(() => {
    const page = PAGES.find((p) => p.path === path)
    document.title = page && page.path !== '/' ? `${page.label} · SAJAG` : HOME_TITLE
  }, [path])

  const pages: Record<string, ReactNode> = {
    '/game': (
      <>
        <GameSection />
        <Numbers />
        <TryIt />
        <World />
        <People />
      </>
    ),
    '/chapters': (
      <>
        <Chapters />
        <Languages />
      </>
    ),
    '/parents': (
      <>
        <HowItStarts />
        <ForParents />
        <DataCenter />
        <Helplines />
      </>
    ),
    '/companion': <Companion />,
    '/story': (
      <>
        <StoryPage />
        <Banner />
      </>
    ),
    '/questions': <Faq />,
  }
  return (
    <>
      {/* Wait for the menu to fold back into its button before the panel opens. */}
      <Header
        path={path}
        onOpenSettings={() => setTimeout(() => setSettingsOpen(true), 380)}
        dark={settings.dark}
        onSwitchTheme={switchTheme}
      />
      <main className="min-h-[70vh]">
        {pages[path] ?? (
          <>
            <Hero grid={settings.grid} />
            <HomeLinks />
            <TryIt />
            <Banner />
          </>
        )}
      </main>
      <Footer />
      <SettingsPanel open={settingsOpen} onClose={() => setSettingsOpen(false)} settings={settings} set={set} onSwitchTheme={switchTheme} />
    </>
  )
}
