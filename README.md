# Fantascienza e dintorni

Sito statico del magazine indipendente **Fantascienza e dintorni**, dedicato a libri, cinema, serie TV, videogames, approfondimenti e alla community del progetto. Il collegamento al gruppo Telegram ufficiale è configurato in `site.config.mjs` tramite `telegramHandle`.

Repository canonico: [`fantascienzaedintorni/fantascienzaedintorni.github.io`](https://github.com/fantascienzaedintorni/fantascienzaedintorni.github.io).

Il progetto usa Astro, Content Collections, Markdown e CSS nativo. Non richiede backend, database o JavaScript client-side per la navigazione e la lettura.

## Requisiti

- Node.js `>=24.0.0`;
- npm, incluso con Node.js;
- Git.

## Installazione e sviluppo locale

```sh
npm ci
npm run dev
```

Per impostazione predefinita, il server di sviluppo ascolta solo in locale: <http://localhost:4321/>. Non esporlo alla rete locale o a Internet.

## Controlli e build

```sh
npm run check
npm run build
npm run test:site
npm audit
npm run preview
```

- `npm run check` valida componenti, TypeScript e Content Collections;
- `npm run build` genera il sito statico in `dist/`;
- `npm run test:site` controlla output, metadata, link, asset e base path della build già generata e segnala eventuali PDF e DOCX in `public/` o `dist/`;
- `npm run preview` serve la build su <http://localhost:4321/>.

`dist/` è un output riproducibile e non viene versionato. Tieni documenti privati e credenziali fuori dal repository: `.gitignore` non impedisce ad Astro di copiare in `dist/` i file presenti in `public/`.

Gli override in `package.json` aggiornano solo le dipendenze vulnerabili di SVGO 4.1.0. Rivalutarli quando Astro adotta una versione di SVGO che integra le correzioni.

## Struttura del repository

```text
site.config.mjs       nome, origine e base path pubblici
src/
  components/         componenti riutilizzabili dell'interfaccia
  content/
    blog/              articoli Markdown o MDX
    authors/           profili autore Markdown o MDX
  layouts/             layout di pagina e degli articoli
  pages/               route statiche e dinamiche
  styles/              design system e stili globali
  utils/               URL base-aware, date, tassonomia e filtri
  content.config.ts    schemi validati delle collezioni
public/                favicon, robots e altri asset pubblici
scripts/               verifiche automatiche della build
```

La configurazione GitHub Pages usa:

- `site`: `https://fantascienzaedintorni.github.io`
- `base`: `/` (nessun sottopercorso di pubblicazione)

Link e asset interni devono passare dalle utility base-aware oppure usare percorsi a partire dalla radice.

## Tassonomia editoriale

Le categorie ammesse sono:

- `Libri`
- `Cinema`
- `Serie TV`
- `Videogames`
- `Approfondimenti`
- `Community`

Le quattro aree principali — Libri, Cinema, Serie TV e Videogames — hanno ingressi distinti in homepage. Approfondimenti e Community restano sezioni autonome nell'archivio.

## Aggiungere un autore

Creare un file in `src/content/authors/`, per esempio `nome-autore.md`:

```md
---
name: Nome Autore
slug: nome-autore
bio: Breve descrizione verificata dell'autore.
role: Ruolo editoriale
kind: human
avatar: images/autori/nome-autore.webp
website: https://example.com
email: autore@example.com
---

Biografia estesa facoltativa in Markdown.
```

- `role` è facoltativo e indica il ruolo editoriale mostrato nella scheda e nel profilo.
- `kind` vale `human` per impostazione predefinita. Impostare `kind: ai` per mostrare l'etichetta «Collaboratore IA» nel profilo, nella scheda e nelle firme degli articoli.
- `avatar` è facoltativo: usare un percorso locale relativo a `public/`, ad esempio `images/autori/nome-autore.webp`. In assenza di un avatar, il sito mostra le iniziali.
- `website` ed `email` sono facoltativi e pubblici. Non inventare informazioni biografiche.
- Lo slug deve essere minuscolo, con parole separate da trattini. Mantenerlo invariato per preservare l'URL del profilo.
- L'archivio del profilo elenca automaticamente gli articoli pubblicati attribuiti all'autore.

## Redazione e revisione dei profili

L'indice pubblico **Redazione** e i profili ufficiali mantengono gli URL `/autori/`. Solo i profili in `src/content/authors/` entrano nell'indice e possono essere associati agli articoli.

### Anteprime

- **Tramite URL diretto:** con autorizzazione esplicita, mettere il profilo in `src/content/anteprime/` e l'avatar WebP in `src/assets/anteprime/`. Impostare `avatar` al nome del file. La pagina sotto `/anteprime/` incorpora l'avatar e resta fuori da navigazione, sitemap e RSS. Le direttive `noindex` e `noimageindex` chiedono ai crawler di non indicizzare la pagina o le sue immagini. Non sono un controllo d'accesso: chiunque conosca o scopra l'URL può vedere, salvare o inoltrare il contenuto. Non bloccare la scansione in `robots.txt`: impedirebbe ai crawler di leggere `noindex`.
- **Cifrata:** preparare fuori dal repository un JSON UTF-8 con `name`, `role`, `bio` e `paragraphs` (array di stringhe) e un avatar WebP verificato, privo di metadati identificativi. Eseguire `node scripts/create-editorial-preview.mjs <profilo.json> <avatar.webp> <password.txt>`, passando solo percorsi esterni e un file password non esistente in una directory privata. Il generatore salva testo e avatar insieme in un payload AES-256-GCM in `public/anteprime/riservata/profilo.json`, con una nuova chiave casuale a 256 bit e un nonce casuale a 96 bit. La chiave, codificata come password, è scritta soltanto nel file esterno con permessi `0600`. La pagina generica chiede la password e decifra nel browser (HTTPS o localhost), senza inviarla al server. Non aggiungerla all'URL, al repository o ai log; condividerla separatamente tramite un canale privato.
- Sono previsti un solo payload cifrato per volta e una pagina senza script o risorse di terze parti. Per rigenerarlo, rimuovere o archiviare privatamente il payload precedente e usare un nuovo percorso per la password. Chi possiede sia il payload sia la password può inoltrarli o salvare il contenuto. Rimuovere il payload dal sito non revoca copie già scaricate e non cancella versioni precedenti da cronologia, cache o artefatti.

### Promuovere un'anteprima

1. Ottenere l'approvazione esplicita di testo, ruolo, recapiti pubblici e avatar. Per l'anteprima cifrata usare gli originali approvati conservati fuori dal repository, non mettere in chiaro il payload nel sorgente.
2. Aggiungere la scheda in `src/content/authors/`, conservando lo slug concordato; copiare l'avatar approvato in `public/images/autori/` e aggiornare `avatar` di conseguenza. Non aggiungere identificativi o recapiti non approvati.
3. Rimuovere il Markdown e l'avatar dell'anteprima diretta oppure rimuovere il payload cifrato e la sua pagina se non più in uso. Aggiornare le aspettative in `scripts/check-built-site.mjs` per l'indice ufficiale e per i percorsi rimossi. Non pubblicare né importare la password.
4. Eseguire `npm run check`, `npm run build` e `npm run test:site`. Verificare che il profilo ufficiale sia raggiungibile da **Redazione**, che la vecchia anteprima non sia più nella build e che le altre anteprime restino escluse da navigazione, sitemap e RSS.

## Aggiungere un articolo

Creare un file Markdown o MDX in `src/content/blog/`:

```md
---
title: Titolo dell'articolo
description: Descrizione breve usata nelle card e nei metadata SEO.
pubDate: 2026-10-04
updatedDate: 2026-10-06
author: nome-autore
category: Videogames
tags:
  - Mondi virtuali
  - Game design
featured: false
draft: true
cover: images/nome-cover.webp
coverAlt: Descrizione significativa dell'immagine
---

Testo dell'articolo in Markdown.
```

Regole principali:

- `author` deve riferirsi all'ID di un file presente nella collezione `authors`;
- `category` deve appartenere alla tassonomia editoriale;
- `tags` è un elenco estendibile liberamente;
- se è presente `cover`, `coverAlt` è obbligatorio;
- `cover` indica un percorso relativo al base path, normalmente un file in `public/images/`;
- lo slug pubblico deriva dal percorso del file e non va cambiato dopo la pubblicazione senza pianificare un redirect;
- prima di pubblicare eseguire `npm run check`, `npm run build` e `npm run test:site`.

## Articoli in bozza

Con `draft: true` l'articolo rimane nel repository ma viene escluso da:

- archivio e homepage;
- route articolo generata;
- pagine autore;
- feed RSS.

Il contenuto dimostrativo presente nel repository resta in bozza e non rappresenta un articolo editoriale pubblicato.

## RSS, sitemap e SEO

- sito: <https://fantascienzaedintorni.github.io/>
- feed RSS: `/rss.xml`
- sitemap: `/sitemap-index.xml`
- robots: `/robots.txt`

Ogni pagina usa title, description, canonical e metadata Open Graph. Gli articoli ereditano i metadati dalla Content Collection.

## Deploy su GitHub Pages

Il workflow `.github/workflows/pages.yml` parte per le pull request verso `main`, per i push su `main` o su avvio manuale:

1. installa le dipendenze dal lockfile con Node.js 24 e `npm ci`;
2. esegue check, build e test del sito generato;
3. carica `dist/` come artefatto GitHub Pages solo da `main` e dopo il superamento dei controlli;
4. pubblica l'artefatto solo da `main`, dopo il completamento del job di build.

Le esecuzioni sulle pull request si fermano ai controlli: non caricano artefatti Pages e non fanno deploy.

In **Settings → Pages**, selezionare **GitHub Actions** come sorgente di pubblicazione. Il job di build ha solo `contents: read`; `pages: write` e `id-token: write` sono riservati al job di deploy.
