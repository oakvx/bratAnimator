# Video 3D reattivi e menu a quattro passi

Data: 2026-12-22 · Stato: approvato da Gabri ("ok, va bene") con una correzione sui
tipi di video: devono essere **reattivi, 3D, animati, vivi** e non testo che scorre.
La lista proposta all'inizio (karaoke, chat, player, finestre piatte) è quindi
sostituita da quella qui sotto.

## Perché

Passare da una canzone a un video pronto per TikTok o Reels in pochi minuti, con un
risultato che sembra vivo. Oggi "Nuovo progetto" apre un quadrato verde, i modelli
sono nascosti nella scheda Stile senza anteprima e ogni scheda mostra circa 40 comandi.

## Obiettivi

- **Sei nuovi tipi di video 3D**, tutti a tempo con la musica:
  - *Cromo*: parole gonfie di metallo liquido che rimbalzano e si schiacciano sul colpo.
  - *Tunnel*: volo in un tunnel di luce; le parole arrivano dal fondo e ti passano accanto.
  - *Particelle*: migliaia di punti che formano ogni parola ed esplodono verso la successiva.
  - *Ferrofluido*: una massa liquida che fa le punte con i bassi, con le parole davanti.
  - *Città*: grattacieli-equalizzatore visti da una camera in volo.
  - *Finestre 3D*: finestre Windows 7 che si aprono nello spazio come in Flip 3D.
- La scena reagisce a bassi, medi, alti, colpi e inizio di ogni parola. Senza audio
  reagisce alle parole, così resta viva.
- Stessa immagine in anteprima e in esportazione (PNG, MP4, WebM).
- Comandi essenziali per i tipi 3D: reazione alla musica, movimento camera, bagliore,
  parole singole o frase intera, colori.
- **Galleria dei tipi** con anteprima animata, vecchi e nuovi insieme, in home e nel
  primo passo dell'editor.
- **Quattro passi** nel pannello: 1 Tipo → 2 Testo e musica → 3 Stile → 4 Esporta.
  Ogni passo mostra l'essenziale; il resto sta sotto "Altre opzioni". Stile mostra
  solo le opzioni del tipo scelto.
- Le opzioni di una clip compaiono quando la clip viene selezionata.
- Un comando, un posto. Testi italiani completi nelle parti toccate.

## Non obiettivi

- Nessun cambio a Supabase, TikTok, BRATCODE, formato progetto (resta v5, con campi in più).
- Nessun rifacimento dei cinque modi di testo esistenti.
- Nessun modello 3D importabile dall'utente.

## Anti-obiettivi

- Testo che scorre, o una scena ferma con un effetto sopra.
- Anteprima ed esportazione che danno fotogrammi diversi.
- Perdere funzioni: ogni comando di oggi resta raggiungibile.
- Progetti salvati che si aprono in modo diverso da prima.

## Approcci considerati

1. **Motore WebGL2 scritto per l'app (scelto).** Un solo file, niente librerie, tutto
   funzione pura del tempo. Più codice da scrivere, ma leggero e offline.
2. **three.js incluso nel progetto.** Più comodo per luci e riflessi, ma aggiunge circa
   700 KB alla cache offline e porta un secondo ciclo di animazione da tenere a bada.
3. **Finto 3D con Canvas 2D.** Funziona ovunque ma resta piatto: è quello che Gabri
   non vuole.

## Regole per chi costruisce

- `scene3d.js` riceve tempo, parole, audio, colori e opzioni e disegna; non tiene stato
  di animazione. Il movimento accumulato (es. velocità del tunnel) viene da integrali
  calcolati una volta sull'audio.
- `reactive.js` analizza l'audio una volta sola e risponde "com'è la musica al secondo t".
- Le lettere sono geometria vera (contorno del carattere estruso): vale per ogni alfabeto.
- Se WebGL2 manca, il tipo 3D mostra il testo in 2D e lo dice; l'esportazione non si rompe.
- Restano l'aspetto Windows 7 (7.css), gli `id` esistenti, i nomi storici di
  `data-open-tab` e `editor-layout.js` come unico modulo che raggruppa i controlli.
- Si sostituiscono le quattro schede di novembre (Testo, Timeline, Stile, Esporta).

## Verifica

- Test unitari per analisi audio, scelta delle parole, determinismo, passi e galleria.
- Test nel browser: ogni tipo 3D disegna, cambia nel tempo, reagisce all'audio e dà lo
  stesso fotogramma a parità di tempo.
- Schermate di ogni tipo e di ogni passo, su PC e telefono, guardate a occhio.
- Tutti i test esistenti passano; quelli sul layout seguono la nuova struttura.

## Aggiornamento · 2026-12-23

Durante il lavoro Gabri ha allargato la richiesta: generi musicali diversi e più
morbidi, modelli 3D professionali, il laghetto del proprio sito, Cinematic identico ad
Apple Music, Kinetic Collage una strofa per schermata (due se corte), menu rifatto.
Sono quindi arrivate altre sette scene, per un totale di venti tipi, e i modi esistenti
sono stati rimessi in ordine. Lo stato finale è in
[phase-19](../../phase-19-video-types-and-steps.md).
