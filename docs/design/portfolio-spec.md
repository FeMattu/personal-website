# Portfolio di Federico Mattucci — specifica per l'implementazione

> Documento da dare a un agente AI (es. Claude Code) per generare il sito.
> Il design di riferimento è il canvas «Federico Mattucci — Portfolio» (artboard 00–05 sito pubblico, A0–A7 admin).
> Dove questo documento e il design divergono, vale il design. Dove il design non dice nulla, vale questo documento.

---

## 1. Obiettivo

Sito personale di un software engineer / studente MSc AI che:

1. in **una sola pagina** (home) fa capire subito a un cliente o recruiter chi è, cosa sa fare, dove ha lavorato e studiato, cosa ha costruito;
2. permette di **approfondire** cliccando: dettaglio esperienze/formazione (pannello laterale), indice progetti, pagina di dettaglio progetto, galleria fotografica;
3. ha un'**area admin** da cui il proprietario modifica *tutto* il contenuto senza toccare il codice.

Tono: elegante, minimal, poche animazioni (solo hover), alta leggibilità. Tema scuro, colore primario blu.

---

## 2. Stack consigliato

| Ambito | Scelta |
|---|---|
| Framework | **Next.js 15** (App Router, React Server Components, Server Actions), **TypeScript** strict |
| UI | **shadcn/ui** — style `new-york`, base color `zinc`, CSS variables, **solo dark mode** |
| Stili | Tailwind CSS v4 (o v3.4 se shadcn lo richiede nella versione installata) |
| Font | `geist` (Geist Sans + Geist Mono) via `next/font` |
| Icone | `lucide-react` |
| DB / ORM | PostgreSQL + **Prisma** (in locale va bene SQLite) |
| Auth | **Auth.js (NextAuth v5)**: provider GitHub + Credentials; accesso consentito solo all'email del proprietario (`ADMIN_EMAIL` in env) |
| Upload immagini | storage S3-compatibile (Cloudflare R2 / S3 / Vercel Blob), astratto dietro `lib/storage.ts` |
| Elaborazione immagini | `sharp` (resize, WebP/AVIF, lettura EXIF con `exifr`) |
| Screenshot siti | job server-side con **Playwright** (o servizio esterno tipo Microlink) → salvato nello storage |
| Validazione | `zod` + `react-hook-form` (componente `Form` di shadcn) |
| Drag & drop ordine | `@dnd-kit/core` + `@dnd-kit/sortable` |
| i18n contenuti | EN (default) e IT. Campi testuali salvati come `{ en: string, it: string }` (JSON) |
| Deploy | Vercel oppure Docker su VPS |

### Componenti shadcn da installare

```
npx shadcn@latest add button badge card input textarea label select tabs switch checkbox \
  radio-group separator sheet dialog alert-dialog dropdown-menu table form sonner tooltip \
  avatar breadcrumb skeleton scroll-area popover command
```

---

## 3. Design system

### 3.1 Token (`app/globals.css`)

Tema shadcn zinc **dark** con primary blu. Tutti i colori passano da variabili: niente hex nei componenti.

```css
@layer base {
  :root, .dark {
    --background: 240 10% 3.9%;        /* #09090B */
    --foreground: 0 0% 98%;            /* #FAFAFA */
    --card: 240 10% 3.9%;              /* #09090B */
    --card-foreground: 0 0% 98%;
    --popover: 240 10% 3.9%;
    --popover-foreground: 0 0% 98%;
    --primary: 221.2 83.2% 53.3%;      /* #2563EB  blue-600 */
    --primary-foreground: 0 0% 100%;   /* #FFFFFF */
    --secondary: 240 3.7% 15.9%;       /* #27272A */
    --secondary-foreground: 0 0% 98%;
    --muted: 240 3.7% 15.9%;           /* #27272A */
    --muted-foreground: 240 5% 64.9%;  /* #A1A1AA */
    --accent: 240 3.7% 15.9%;          /* #27272A */
    --accent-foreground: 0 0% 98%;
    --destructive: 0 72.2% 50.6%;      /* #DC2626 */
    --destructive-foreground: 0 0% 100%;
    --border: 240 3.7% 15.9%;          /* #27272A */
    --input: 240 3.7% 15.9%;
    --ring: 217.2 91.2% 59.8%;         /* #3B82F6 */
    --radius: 0.625rem;                /* 10px */

    /* estensioni del progetto */
    --surface: 240 5.9% 10%;           /* #18181B  media placeholder, hover righe */
    --border-strong: 240 5.3% 26.1%;   /* #3F3F46  hover card, bordi tratteggiati */
    --brand-text: 213.1 93.9% 67.8%;   /* #60A5FA  testo blu su scuro */
    --brand-subtle-text: 211.7 96.4% 78.4%; /* #93C5FD */
    --success: 142.1 70.6% 45.3%;      /* #22C55E */
    --warning: 37.7 92.1% 50.2%;       /* #F59E0B */
  }
}
```

Estendere `tailwind.config` (o `@theme` in v4) con `surface`, `border-strong`, `brand-text`, `brand-subtle-text`, `success`, `warning`.

**Regola di contrasto:** il testo blu su sfondo scuro usa sempre `text-brand-text` (#60A5FA), **mai** `text-primary`: #2563EB sul nero non raggiunge 4.5:1. Il primary serve per gli sfondi dei bottoni, con testo bianco.

Badge di stato (sfondo con trasparenza):

| Variante | Sfondo | Testo |
|---|---|---|
| brand-subtle | `rgba(37,99,235,.14)` + bordo `rgba(59,130,246,.3)` | #93C5FD |
| success («Pubblicato», «Visibile») | `rgba(34,197,94,.15)` | #86EFAC |
| warning («Bozza») | `rgba(245,158,11,.15)` | #FCD34D |
| outline (tag) | trasparente + bordo `border` | #D4D4D8 |
| secondary (skill) | `secondary` | foreground |

### 3.2 Tipografia (Geist)

| Ruolo | Dimensione / peso | Tracking | Note |
|---|---|---|---|
| Display (nome in hero) | `clamp(56px, 8.5vw, 120px)` / 600, line-height .95 | -0.05em | punto finale colorato `text-primary` |
| H1 pagina (Projects, Photography) | `clamp(56px, 8.5vw, 112px)` / 600, lh .92 | -0.05em | |
| H1 progetto | `clamp(64px, 11vw, 160px)` / 600, lh .88 | -0.055em | |
| H2 sezione | 32px / 600 | -0.03em | preceduto da numero mono `01`… in `brand-text` |
| H1 admin | 28px / 600 | -0.025em | |
| Titolo card / sheet | 16–20px / 600 | -0.02em | |
| Lead | 18px / 400, lh 1.65 | — | `muted-foreground` |
| Body | 14px / 400, lh 1.5 | — | |
| Small / meta | 12–13px | — | `muted-foreground` |
| Mono | Geist Mono 12px / 500 | — | date, anni, URL, numeri di sezione |

### 3.3 Raggi, spaziatura, motion

- Raggi: badge 6px · input/bottoni 8px · media/immagini 10px · card 14px · dialog 16px.
- Container pubblico: `max-w-[1200px] px-6`. Sezioni: `pb-24`. Intestazione di sezione → contenuto: 20px.
- Griglie: gap 12–16px. Padding delle card: 20px.
- Admin: sidebar 256px, main `p-7`, larghezza massima 1120px.
- Bordi da 1px `border` ovunque; **nessuna ombra sulle card** (ombre solo su Sheet, Dialog e badge flottante della hero).
- Motion: solo transizioni hover 150–250ms (colore, bordo, `padding-left` nella lista progetti). Nessuna animazione d'ingresso o allo scroll. Rispettare `prefers-reduced-motion`.

### 3.4 Componenti di progetto (in `components/portfolio/`)

| Componente | Descrizione |
|---|---|
| `SectionHeading` | numero mono (`01`) in `brand-text` + H2 + azione opzionale a destra (link «All projects →») |
| `StatCard` | Card: label piccola, valore 30px/600, didascalia |
| `LogoTile` | quadrato 36–52px, raggio 10–12px, sfondo `foreground`, logo (SVG/PNG) oppure iniziali in bold |
| `TimelineRow` | riga cliccabile (`<button>`): LogoTile, titolo, org · luogo, chip, periodo mono, chevron. Hover `bg-surface` |
| `RoleTimeline` | lista verticale dei ruoli: pallino (pieno per il ruolo attuale, vuoto per i precedenti) + linea + titolo, periodo, attività puntate |
| `BrowserFrame` | finestra finta del browser: 3 pallini, barra URL mono, immagine 16:9 (o 4:3). Contenitore esterno `bg-surface` con padding 12px in alto e ai lati |
| `ProjectCard` | BrowserFrame + tag outline + titolo 20px + anno mono + descrizione. Hover bordo `border-strong` |
| `ProjectIndexRow` | numero, nome grande (26–40px), tipo, anno; la riga attiva diventa `foreground` con `padding-left: 20px`, le altre restano `zinc-500` |
| `PhotoTile` | immagine con raggio 10px + titolo + Badge categoria |
| `Lightbox` | Dialog a tutto schermo, overlay nero al 90%, frecce precedente/successivo, contatore, titolo + EXIF |
| `AvailabilityBar` | striscia in cima: pallino `success` + messaggio + luogo |
| `AdminShell` | sidebar + header sticky (breadcrumb, stato salvataggio, «Salva bozza», «Pubblica») |
| `TagInput` | chip rimovibili + input; Invio aggiunge |
| `SortableList` | wrapper dnd-kit con maniglia `GripVertical` |
| `Dropzone` | area tratteggiata (`border-strong`) per caricare file |

---

## 4. Sito pubblico

Lingua di default EN; selettore EN/IT nella navbar (Tabs). Route: `/` (EN) e `/it` (IT), oppure `?lang=` con cookie. Tutte le pagine sono server-rendered e leggono **solo la versione pubblicata** dei contenuti.

### 4.1 `/` — Home (artboard 01)

Ordine delle sezioni:

1. **AvailabilityBar**: messaggio e luogo da `SiteSettings`; si nasconde se `availability.enabled = false`.
2. **Navbar** sticky (`bg-background/85 backdrop-blur`, bordo inferiore):
   - logo «FM» (quadrato primary) + nome
   - link ghost: Work, Experience, Education, Photography, Contact (ancore e `/photography`)
   - Tabs EN/IT
   - bottone outline «Download CV» (scarica il PDF nella lingua corrente, altrimenti quello EN)
3. **Hero** (flex wrap: testo a sinistra, ritratto a destra):
   - badge brand-subtle con l'headline
   - nome in Display
   - lead (bio)
   - CTA: «See my work» (primary lg) e «Get in touch» (outline lg)
   - icone social (bottoni ghost 40px)
   - ritratto 4:5 in una Card, con un piccolo badge flottante «Currently — MSc Computer Science — AI»
   - placeholder del ritratto: sfondo `surface` + icona `User` + «Portrait · 4:5»
4. **Numeri chiave**: griglia di `StatCard` (`auto-fit, minmax(220px,1fr)`).
5. **01 Experience**: Card con `TimelineRow` per ogni esperienza visibile. Click → **Sheet** a destra.
6. **02 Education** + **03 Skills** affiancate (wrap su mobile):
   - Education: stesse righe, più una riga di nota; click → stesso Sheet
   - Skills: Card con gruppi (label muted + Badge secondary), Separator, «Interests»
7. **04 Selected work**: griglia 2 colonne di `ProjectCard` (solo i progetti `featured`, massimo 4, nell'ordine dato); link «All projects →».
8. **05 Through the lens**: sfondo `#0C0C0E` con bordi sopra e sotto; striscia di 5 `PhotoTile` 3:4 (foto con `showOnHome`); bottone «Open gallery».
9. **06 Contact**: Card grande con titolo su due righe (seconda riga `zinc-500`), bottone primary con l'email, LinkedIn, città. Se `contactForm.enabled` mostra un form (nome, email, messaggio) invece del solo link.
10. **Footer**: copyright, link discreto «Admin» (a `/admin`), «Back to top».

**Sheet dettaglio** (artboard 02):
- larghezza 560px (piena su mobile)
- header: LogoTile 52px, nome dell'organizzazione, descrizione breve, bottone X
- due mini-card: Period e Location
- `RoleTimeline`
- Skills (Badge secondary)
- card «Related project» opzionale, che porta al progetto
- footer: «← Previous» e «Next →», che scorrono esperienze e formazione in un'unica lista
- l'URL si aggiorna con `?entry=<slug>` così il dettaglio è condivisibile; Esc chiude e il focus torna alla riga

### 4.2 `/projects` — Indice (artboard 03)

Ispirazione: p5aholic.me/projects.
- header semplice: «← Federico Mattucci» e Badge «N projects»
- H1 «Projects» e Tabs filtro per categoria (`All` + categorie usate)
- colonna sinistra: `ProjectIndexRow` (hover / focus → riga attiva)
- colonna destra sticky: `BrowserFrame` 4:3 con l'anteprima del progetto attivo, descrizione e Badge dello stack
- su mobile l'anteprima va sopra o si nasconde
- solo i progetti `published`

### 4.3 `/projects/[slug]` — Dettaglio (artboard 04)

Ispirazione: itssharl.ee.
- header: «← All projects» e Breadcrumb
- Badge dei tag (il primo in brand-subtle), H1 enorme, lead
- **scheda tecnica**: griglia con bordi interni (Role, Partner/Client, Year, Stack, Links come bottoni outline sm)
- **anteprima**: BrowserFrame 16:9 con link «Open live ↗» se c'è un `liveUrl`
- **sezioni di contenuto**: layout a 2 colonne, a sinistra il titolo mono in `brand-text` (`01 — Context`), a destra il corpo (Markdown, max 760px)
- **galleria**: griglia di immagini con didascalie
- **progetto successivo**: grande link a tutta larghezza con il nome del prossimo progetto (circolare nell'ordine) e un cerchio primary con la freccia
- `generateStaticParams` + ISR (`revalidateTag('projects')` alla pubblicazione)

### 4.4 `/photography` — Galleria (artboard 05)

- header: «← Federico Mattucci» e bottone outline «Instagram»
- H1 e intro; Tabs per categoria
- masonry con CSS `columns` (larghezza colonna circa 270px, gap 12px), immagini con `next/image` e dimensioni reali per evitare spostamenti del layout
- click → **Lightbox**: frecce, tastiera ←/→/Esc, contatore `n / N`, titolo, EXIF (se `showExif`)

### 4.5 SEO e metadati

- `generateMetadata` da `SiteSettings.seo` (titolo, descrizione, immagine OG 1200×630)
- per i progetti: titolo e descrizione del progetto, immagine OG = anteprima
- `sitemap.ts`, `robots.ts`, JSON-LD `Person` in home
- `alternates.languages` per EN/IT

---

## 5. Area admin (`/admin/*`)

Protetta da middleware: se l'utente non è autenticato o non è `ADMIN_EMAIL` → redirect a `/admin/login`. UI in **italiano**.

### 5.1 Modello di pubblicazione

- Ogni entità ha `status: DRAFT | PUBLISHED` (i progetti) oppure una coppia `draft` / `published` (`SiteSettings`).
- Le modifiche si salvano in bozza (autosave con debounce di 1,5 s più «Salva bozza»).
- **«Pubblica modifiche»** copia le bozze in pubblicato e invalida la cache (`revalidateTag`).
- Il sito pubblico legge solo la versione pubblicata. L'admin mostra il numero di «modifiche non pubblicate» e il loro elenco (tabella `ChangeLog`).
- **«Anteprima»** apre il sito in Draft Mode di Next.js.
- Ogni eliminazione chiede conferma con **AlertDialog**; ogni esito mostra un toast (`sonner`).

### 5.2 Layout (`AdminShell`, componente «sidebar admin»)

- **Sidebar** 256px:
  - logo FM + «Portfolio · Area admin»
  - voce Panoramica
  - gruppo CONTENUTI: Profilo e info, Contatti e social, Esperienze e formazione
  - gruppo PORTFOLIO: Progetti (badge con il numero), Fotografia (badge con il numero)
  - in basso: «Vedi il sito ↗», avatar, nome, ruolo, bottone Esci
  - voce attiva: `bg-secondary text-foreground`; le altre `text-muted-foreground`
  - su mobile diventa uno Sheet a sinistra, aperto da un bottone hamburger
- **Header** sticky di 56px: Breadcrumb · spazio · stato («Salvato in bozza · 2 min fa» oppure «N modifiche non pubblicate» con pallino warning) · azioni di pagina.

### 5.3 Pagine

| Route | Artboard | Contenuto e funzioni |
|---|---|---|
| `/admin/login` | A0 | Card centrata: email, password, «Accedi» (primary), separatore «oppure», «Continua con GitHub», «← Torna al sito» |
| `/admin` | A1 | Saluto e spiegazione bozza/pubblicato; 4 StatCard cliccabili (Progetti, Foto, Esperienze, CV); Card con lo Switch della disponibilità; Card «Modifiche non pubblicate» (tipo, cosa, quando, «Apri», «Annulla tutte»); Table «Sezioni del sito» (contenuti, ultima modifica, Visibile/Nascosta, «Modifica»); 3 scorciatoie tratteggiate (Nuovo progetto, Carica foto, Nuova esperienza) |
| `/admin/profile` | A2 | Tabs lingua EN/IT per i campi traducibili. Card **Ritratto** (Dropzone, ritaglio 4:5). Card **Identità**: nome, località, etichetta sopra il nome, bio con contatore (max 280). Card **Barra disponibilità** (Switch + messaggio). Card **Numeri chiave**: SortableList di righe (etichetta, valore, didascalia), aggiungi e rimuovi. Card **CV scaricabile** (un PDF per lingua: sostituisci o aggiungi). Card **Interessi** (TagInput). Card **SEO e condivisione** (titolo, descrizione, immagine OG con anteprima tipo social card) |
| `/admin/contacts` | A3 | Card **Recapiti**: email, telefono, città, ognuno con lo Switch «Visibile/Nascosto» (il telefono è nascosto all'inizio). Card **Profili social**: SortableList (Select piattaforma, URL, Checkbox «In hero», elimina) + «Aggiungi profilo». Card **Sezione Contact**: titolo, seconda riga, Switch «Modulo di contatto» (i messaggi arrivano all'email del proprietario via Resend/SMTP e finiscono in una tabella `Message`) |
| `/admin/resume` | A4 | Tabs **Esperienze / Formazione / Competenze** con contatori. Per Esperienze e Formazione: a sinistra una lista ordinabile (cerca, «Aggiungi», LogoTile, titolo, org · periodo, elimina), a destra la card «Modifica voce» (logo: carica SVG/PNG oppure usa iniziali; organizzazione, luogo, descrizione breve, date inizio/fine + «in corso»; **Ruoli**: lista di card con titolo, periodo, textarea con un'attività per riga, aggiungi e rimuovi ruolo; competenze collegate con TagInput; progetto collegato con Select; Switch Visibile). Competenze: griglia di card gruppo (nome modificabile, TagInput delle skill, elimina gruppo, ordinabili) + «Nuovo gruppo» |
| `/admin/projects` | A5 | Ricerca + Tabs (Tutti / Pubblicati / Bozze) + contatore «N / 4 in evidenza». Table ordinabile: maniglia, miniatura, nome + URL mono, tipo, anno, Badge stato, Switch «In evidenza» (bloccato quando ce ne sono già 4, con tooltip che lo spiega), «Modifica», elimina (AlertDialog). Bottone «Nuovo progetto» nell'header |
| `/admin/projects/[id]` | A6 | Due colonne. **Sinistra**: Informazioni di base (titolo, descrizione breve, Select categoria, anno, TagInput tag); Scheda tecnica (ruolo, cliente/partner, TagInput stack, lista link etichetta + URL); **Anteprima del sito**: RadioGroup a card (Screenshot dal link / Carica immagine / Nessuna): con il link c'è l'input URL live e «Aggiorna screenshot» (job Playwright 1440×900 → ritaglio 16:10 → storage), altrimenti la Dropzone; poi l'anteprima nel BrowserFrame. Contenuto della pagina: sezioni ordinabili (titolo + textarea Markdown, aggiungi e rimuovi). Galleria: immagini con didascalia, aggiungi e ordina. **Destra** sticky: Card «Pubblicazione» (Select stato, Switch in evidenza con i posti usati, slug con prefisso `/projects/`, «Elimina progetto…»); Card «Anteprima card in home» aggiornata in tempo reale |
| `/admin/photos` | A7 | Dropzone grande (caricamento multiplo, EXIF letto in automatico, conversione in WebP + più dimensioni). Tabs per categoria con contatori + «Gestisci categorie» (Dialog: rinomina, aggiungi, elimina, riordina). Contatore «N / 5 in home». Barra delle azioni di gruppo quando ci sono foto selezionate (Sposta in categoria, Elimina, Annulla). Griglia ordinabile di tile quadrate: Checkbox di selezione, bottone stella «In home» (massimo 5), titolo e categoria; la foto attiva ha il bordo `ring`. A destra, sticky, la Card «Dettagli foto»: anteprima, titolo, Select categoria, testo alternativo (obbligatorio per pubblicare), fotocamera, obiettivo, impostazioni, Checkbox «Mostra EXIF», elimina |

---

## 6. Modello dati (Prisma, sintesi)

```prisma
model SiteSettings {           // riga singola, id = 1
  id            Int     @id @default(1)
  draft         Json    // SiteContent
  published     Json    // SiteContent
  updatedAt     DateTime @updatedAt
}
// SiteContent (zod):
// { profile: { name, location, headline:{en,it}, bio:{en,it}, portraitUrl },
//   availability: { enabled, message:{en,it} },
//   stats: [{ label:{en,it}, value, hint:{en,it} }],
//   interests: string[],
//   cv: { en?: fileUrl, it?: fileUrl },
//   contacts: { email:{value,visible}, phone:{value,visible}, city:{value,visible} },
//   socials: [{ platform, url, inHero }],
//   contactSection: { title:{en,it}, subtitle:{en,it}, formEnabled },
//   seo: { title:{en,it}, description:{en,it}, ogImageUrl } }

model Entry {                  // esperienze + formazione
  id         String   @id @default(cuid())
  kind       EntryKind           // EXPERIENCE | EDUCATION
  slug       String   @unique
  org        String
  about      Json                // {en,it}
  place      String
  logoUrl    String?
  initials   String?
  startDate  DateTime?
  endDate    DateTime?           // null = in corso
  periodLabel String?            // es. "5 months" se le date non bastano
  note       Json?               // riga breve per Education {en,it}
  skills     String[]
  projectId  String?
  visible    Boolean  @default(true)
  order      Int
  status     Status   @default(DRAFT)
  roles      Role[]
}
model Role { id String @id @default(cuid()); entryId String; title Json; period String; points Json /* {en:string[],it:string[]} */; order Int }

model SkillGroup { id String @id @default(cuid()); label Json; items String[]; order Int }

model Project {
  id          String  @id @default(cuid())
  slug        String  @unique
  title       String
  summary     Json                // {en,it}
  category    String
  year        Int
  tags        String[]
  role        Json
  client      String?
  stack       String[]
  links       Json                // [{label, url}]
  previewMode PreviewMode         // AUTO | UPLOAD | NONE
  liveUrl     String?
  previewUrl  String?             // immagine finale (screenshot o upload)
  sections    Json                // [{title:{en,it}, body:{en,it} /* markdown */}]
  gallery     Json                // [{url, caption, width, height}]
  featured    Boolean @default(false)
  order       Int
  status      Status  @default(DRAFT)
  updatedAt   DateTime @updatedAt
}

model Photo {
  id         String  @id @default(cuid())
  url        String               // versione grande (WebP)
  variants   Json                 // {sm, md, lg}
  width      Int
  height     Int
  title      String
  alt        Json                 // {en,it}
  categoryId String
  camera     String?
  lens       String?
  settings   String?              // "f/2.8 · 1/200 s · ISO 100"
  showExif   Boolean @default(true)
  showOnHome Boolean @default(false)
  order      Int
  status     Status  @default(PUBLISHED)
}
model PhotoCategory { id String @id @default(cuid()); name Json; order Int }

model ChangeLog { id String @id @default(cuid()); entity String; entityId String; summary String; createdAt DateTime @default(now()); published Boolean @default(false) }
model Message   { id String @id @default(cuid()); name String; email String; body String; createdAt DateTime @default(now()) }

enum Status { DRAFT PUBLISHED }
enum EntryKind { EXPERIENCE EDUCATION }
enum PreviewMode { AUTO UPLOAD NONE }
```

Vincoli lato server: al massimo 4 progetti `featured`, al massimo 5 foto `showOnHome`, slug unici, `alt` EN obbligatorio per pubblicare una foto.

---

## 7. Struttura cartelle

```
app/
  (site)/[locale]/page.tsx              # home
  (site)/[locale]/projects/page.tsx
  (site)/[locale]/projects/[slug]/page.tsx
  (site)/[locale]/photography/page.tsx
  admin/login/page.tsx
  admin/(shell)/layout.tsx              # AdminShell + guard
  admin/(shell)/page.tsx                # panoramica
  admin/(shell)/profile/page.tsx
  admin/(shell)/contacts/page.tsx
  admin/(shell)/resume/page.tsx
  admin/(shell)/projects/page.tsx
  admin/(shell)/projects/[id]/page.tsx
  admin/(shell)/photos/page.tsx
  api/screenshot/route.ts               # job Playwright
  api/upload/route.ts                   # URL firmati
components/ui/*                         # shadcn
components/portfolio/*                  # §3.4
components/admin/*
lib/{db,auth,storage,i18n,publish,validators}.ts
prisma/schema.prisma, prisma/seed.ts
```

---

## 8. Contenuti iniziali (seed, presi dal CV)

**Profilo**
- Nome: Federico Mattucci · Località: Lucca · Pisa, Italy
- Headline EN: «Software Engineer · MSc Artificial Intelligence @ UniPi»
- Bio EN: «Full-stack developer and AI student at the University of Pisa. I build web products end-to-end — from Spring Boot APIs to Angular and React interfaces — and I'm exploring where AI meets blockchain and bionic engineering.»
- Disponibilità: on — «Open to internships & freelance projects — 2027»
- Numeri chiave: `2+ years` (building production web apps) · `3 clients` (Ethibit · EIS Versilia · AGB Design) · `BSc → MSc` (Computer Science, University of Pisa) · `IT · EN` (Native Italian, fluent English — IELTS 6.5)
- Interessi: Blockchain & crypto, Medical robotics & BCI, Cloud, Photography, Tennis, Football, Triathlon, Running
- Contatti: email `mattucci.federico@gmail.com` (visibile), telefono (nascosto), LinkedIn `linkedin.com/in/federico-mattucci`

**Esperienze**
1. **JEVIS Junior Enterprise** — Pisa — Apr 2025 → oggi
   - IT Senior Associate (Feb 2026 → oggi): mentoring dei junior su best practice e metodologie agili; gestione dei clienti e traduzione dei requisiti in specifiche tecniche.
   - IT Deputy Head (Sep 2025 → Feb 2026): guida del dipartimento IT, distribuzione dei task e tempistiche dei progetti.
   - IT Junior Associate (Apr 2025 → Sep 2025): progetti web interni con WordPress e plugin PHP custom.
2. **Freelance** — Web Developer & Consultant — Remote — Jun 2024 → oggi: soluzioni web complete per Ethibit Srl, EIS Versilia, AGB Design; ottimizzazione UI/UX, performance e responsive.
3. **Hastega (Demcode Srl SB)** — Full-Stack Developer — Lucca — Jun 2024 → Nov 2024: applicazioni enterprise con Angular e Spring Boot; ottimizzazione delle query SQL; API REST in un team agile.
4. **TFP Watch** — Social Media Manager, Photographer & Model — Lucca–Firenze — Sep 2023 → Jun 2026: strategia dei contenuti digitali; fotografia di prodotto per campagne di orologi di lusso; modello negli shooting del brand.

**Formazione**
1. MSc Computer Science — Artificial Intelligence, Università di Pisa, Sep 2026 → (previsto Sep 2028)
2. BSc Computer Science, Università di Pisa, Sep 2023 → Oct 2026 — Tesi: *POESIA: Proof Of ESG-Informed Authority for MultiChain* (C++, Python, con Apuana SB per MyLedger)
3. Erasmus+ — Universitat de Barcelona, 5 mesi
4. Diploma IT & Telecomunicazioni, I.T.I. E. Fermi, Lucca, 2018 → 2023

**Competenze**
- Languages: Java, Python, C/C++, JavaScript, TypeScript, SQL, PHP
- Frameworks: Spring Boot, Angular, React, Flutter, Node.js
- DevOps & tools: Git, Docker, Linux, JIRA, WordPress
- Networking: TCP/IP, LAN/WAN, Network security

**Progetti** (in evidenza: i primi 4)
1. POESIA (2026, Blockchain, tesi)
2. Ethibit (2025, Web)
3. EIS Versilia (2025, Web)
4. AGB Design (2024, Web)
5. JEVIS internal tools (2025, Web)
6. Enterprise web apps (2024, Work, NDA, senza anteprima)

**Foto**
- 12 foto segnaposto nelle categorie Product, Travel, Portrait, Street.

I testi segnati `[ADD: …]` nel design restano da completare dal proprietario tramite l'admin.

---

## 9. Accessibilità (requisiti)

- Contrasto: testo ≥ 4.5:1 (anche i grigi da 11–12px: usare `muted-foreground` #A1A1AA, mai più scuro per il testo); il titolo grande non attivo nell'indice progetti (#71717A) è ammesso solo sopra i 24px.
- Tutti gli elementi interattivi sono `<button>` o `<a>` veri; i bottoni con sola icona hanno `aria-label`.
- Sheet, Dialog e Lightbox: focus trap, Esc chiude, il focus torna all'elemento che li ha aperti (lo garantisce Radix).
- Tabs con `role="tablist"`; gli Switch con `role="switch"` e una label.
- Gli `alt` delle foto vengono dall'admin; le immagini decorative hanno `alt=""`.
- Navigazione da tastiera nell'indice progetti: il focus su una riga aggiorna l'anteprima come l'hover.
- Target cliccabili ≥ 40px nel sito pubblico.
- Layout senza scroll orizzontale a 360px di larghezza.

---

## 10. Criteri di accettazione

- [ ] La home mostra hero, numeri chiave, esperienze, formazione, skill, 4 progetti, striscia foto e contatti, tutto modificabile da admin.
- [ ] Cliccando un'esperienza o una formazione si apre lo Sheet con i ruoli; ← / → scorrono le voci; l'URL è condivisibile.
- [ ] Nell'indice progetti l'anteprima cambia con hover e focus; i filtri funzionano.
- [ ] Il dettaglio progetto mostra la scheda tecnica, l'anteprima (screenshot automatico o caricato), le sezioni Markdown, la galleria e il progetto successivo.
- [ ] La galleria foto ha filtri per categoria e una lightbox navigabile da tastiera.
- [ ] Dall'admin si possono creare, modificare, riordinare, nascondere ed eliminare tutte le entità (profilo, numeri, contatti, social, esperienze, ruoli, formazione, gruppi di skill, progetti, sezioni, link, galleria, foto, categorie).
- [ ] Le bozze non compaiono sul sito finché non si pubblicano; l'anteprima in Draft Mode le mostra.
- [ ] I limiti (4 progetti in evidenza, 5 foto in home) sono applicati sia nella UI sia lato server.
- [ ] Solo l'email del proprietario accede a `/admin`.
- [ ] Lighthouse ≥ 95 in Performance, Accessibility, Best Practices e SEO sulla home.
- [ ] Contenuti EN e IT; i campi IT vuoti ricadono su EN.
