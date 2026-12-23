# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Clienti locali e visitatori ad Avigliana e Val Susa:** persone che desiderano ordinare cucina giapponese espressa per l'asporto o prenotare un tavolo nel locale intimo (pochi posti a sedere) senza telefonare né attendere al banco.
- **Titolare e personale di cucina/banco:** gestiscono la coda ordini unificata e le prenotazioni tramite viste dedicate (`EnomotoAdmin` mobile e `EnomotoAdminTablet`).

## Product Purpose

Consentire ai clienti di verificare subito se la gastronomia è aperta, consultare i piatti del banco, ordinare l'asporto scegliendo uno slot di ritiro ogni 30 minuti o prenotare un tavolo, mantenendo la gestione operativa del personale separata dalla navigazione pubblica.

## Positioning

Gastronomia giapponese casalinga ed espressa in Corso Laghi 14, Avigliana (vicino alla stazione), con stato di apertura live su fuso `Europe/Rome`, ritiro puntuale a fasce orarie da 30 minuti e prenotazione tavolo diretta per piccoli gruppi.

## Operating Context

- **Superfici pubbliche clienti:** landing page (`index.html`), menu asporto e carrello (`screens/enomoto-menu/EnomotoMenu.html`), checkout e selezione slot (`screens/enomoto-checkout/EnomotoCheckout.html`), prenotazione tavolo e orari (`screens/enomoto-prenota/EnomotoPrenota.html`).
- **Superfici operative staff (separate):** `screens/enomoto-admin/EnomotoAdmin.html` e `screens/enomoto-admin-tablet/EnomotoAdminTablet.html`, non linkate dalle pagine pubbliche.
- **Orari reali di esercizio (`Europe/Rome`):**
  - Lunedì: 12:00–14:15 · 18:30–20:30
  - Martedì: 12:00–14:00 · 18:30–20:30
  - Mercoledì – Giovedì: 12:00–14:15 · 18:30–20:30
  - Venerdì – Sabato: 12:00–14:15 · 18:30–21:00
  - Domenica: Chiuso

## Capabilities and Constraints

- Sito web statico (HTML/CSS/JS vanilla, nessun framework o build step).
- Equilibrio tra due flussi primari equivalenti: ordine d'asporto con slot da 30 minuti e prenotazione tavolo al locale.
- Le viste `/admin` devono restare separate e non collegate dalle pagine pubbliche dei clienti.
- Lingua del prodotto: italiano (`lang="it"`).
- Fatti non ancora definiti / da non inventare: numero di telefono pubblico, P.IVA e integrazione pagamenti/backend reale (attualmente flussi client-side).

## Brand Commitments

- **Nome:** Enomoto Gastronomia Giapponese
- **Indirizzo:** Corso Laghi, 14 · 10051 Avigliana (TO)
- **Sigillo / simbolo identitario:** `榎` (Enomoto)

## Evidence on Hand

- Foto reale del banco: `images/locale_enomoto.jpg`
- Foto reali dei piatti in menu: `images/bento.jpg`, `images/onigiri.jpg`, `images/gyoza.jpg`, `images/ramen.jpg`, `images/karaage.jpg`, `images/edamame.jpg`
- Listino confermato in `screens/enomoto-menu/EnomotoMenu.html` (Onigiri Salmone & Sesamo € 6,50; Bento Box Enomoto € 15,00; Gyoza di Maiale 5 pz € 7,00; Shoyu Ramen Espresso € 13,50; Pollo Karaage € 8,50; Edamame al Sale Marino € 4,50).

## Product Principles

1. **Equilibrio asporto e sala:** entrambi i percorsi principali devono essere chiari e accessibili senza competere tra loro.
2. **Stato reale prima dell'azione:** il cliente deve vedere subito se il locale è aperto/chiuso e gli orari effettivi prima di ordinare o prenotare.
3. **Separazione pubblico / staff:** nessun link o gergo operativo `/admin` deve comparire nelle pagine rivolte ai clienti.
4. **Zero contenuti inventati:** usare solo piatti, prezzi, orari e immagini reali disponibili nel progetto.

## Accessibility & Inclusion

- Navigazione da tastiera completa con skip-link e indicatori `:focus-visible` su tutti i controlli.
- Stato apertura leggibile anche senza JavaScript tramite fallback statico sugli orari.
