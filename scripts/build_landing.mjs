/* Writes the four language pages (it/, en/, ru/, zh/) from the texts below and
 * the list of types, so that they always say the same things.
 * usage: node scripts/build_landing.mjs          writes the pages
 *        node scripts/build_landing.mjs --check  only says whether they are up to date
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url))), require = createRequire(import.meta.url);
const Types = require("../assets/js/video-types.js"), Link = require("../assets/js/start-link.js"), { LOOKS } = require("../assets/js/landing.js");
const BASE = "https://oakvx.github.io/bratAnimator/", CREDIT = "https://creativecommons.org/licenses/by/4.0/";
const TONGUES = { en: ["en", "English"], it: ["it", "Italiano"], ru: ["ru", "Русский"], zh: ["zh-CN", "中文"] };

const TEXTS = {
    it: {
        title: "Brat Animator — Studio Video Brat Online", h1: "Brat Animator — Studio Video Brat", locale: "it_IT",
        description: "Crea video in stile Brat con un editor video gratuito nel browser. Monta clip, immagini, testi e audio su più tracce ed esporta MP4 o WebM.",
        lines: ["le tue parole", "a tempo di musica", "diventano un video", "scrivile qui sotto"],
        ask: "Scrivi una frase della tua canzone", sample: "le luci si accendono piano", make: "Fanne un video",
        intro: "Brat Animator è un editor di lyric video che si apre nel browser. Metti la canzone e il testo, scegli come si muovono le parole, esporta in MP4.",
        listen: "Ascolta", stop: "Ferma", hold: "Metti in pausa il video", go: "Fai partire il video", keys: "Tipo di video", languages: "Lingue", more: "Altre pagine",
        wall: "{n} tipi di video", wallNote: "Scegline uno e l'editor si apre già pronto: mancano solo la canzone e le parole.",
        blank: "Comincia da zero", blankNote: "Apre l'editor su un video vuoto.",
        studio: "Quattro passi in una finestra di Windows 7", picture: "L'editor di Brat Animator: a sinistra i passi, a destra l'anteprima del video.",
        steps: [["Tipo", "Scegli come si muovono le parole. Puoi cambiare idea quando vuoi: testo e musica restano."],
            ["Testo e musica", "Carica la canzone, incolla il testo (anche LRC) o cercalo per artista e titolo. A metterlo a tempo pensa l'editor, oppure lo batti tu."],
            ["Stile", "Cambia colori, carattere e sfondo. Se vuoi, aggiungi foto, clip e altri suoni sulla timeline multitraccia."],
            ["Esporta", "MP4, WebM o un'immagine PNG, nel formato che ti serve. Il video nasce sul tuo dispositivo."]],
        answers: "Prima di cominciare",
        asked: [["Devo installare qualcosa?", "No. Brat Animator si apre nel browser, e per montare non serve registrarsi."],
            ["I miei file finiscono su un server?", "No. Canzoni, video e foto restano nel browser mentre monti e mentre esporti. L'account e la ricerca dei testi sono servizi separati, e li usi solo se vuoi."],
            ["Posso fare un video senza testo?", "Sì. Puoi montare clip, foto, titoli e audio su più tracce anche senza una riga di testo."],
            ["In che formati posso esportare?", "MP4, WebM o immagini PNG. Quali sono disponibili dipende dai codec del tuo browser e del tuo dispositivo."],
            ["Posso usare un link di YouTube?", "Solo come anteprima da seguire mentre lavori: il video non viene scaricato e l'audio non viene estratto."],
            ["Posso usarlo per lavoro?", "Sì. Pubblica i tuoi video, ospita l'editor o modificalo, anche in lavori a pagamento. L'unica condizione è citare il progetto: {credit}. I dettagli sono nelle {terms}."]],
        terms: "condizioni di utilizzo", foot: ["Condizioni di utilizzo", "Privacy", "Mappa del sito"], open: "Apri Brat Animator",
        // Asked by those who search, not said on the page.
        searched: [["Brat Animator è un editor video gratis?", "Sì. Brat Animator si può utilizzare gratuitamente dal browser, senza abbonamento. Puoi pubblicare i tuoi video, anche per lavoro: basta citare il progetto."]]
    },
    en: {
        title: "Brat Animator — Brat Video Editor Online", h1: "Brat Animator — Brat Video Editor Online", locale: "en_US",
        description: "Brat Animator is a free online video editor for Brat-style lyric videos. Arrange clips, images and audio on a multitrack timeline, then export MP4 or WebM online.",
        social: "Create Brat-style videos for free in your browser using synced lyrics, video overlays and audio tracks. Export MP4 or WebM.",
        lines: ["your words", "in time with music", "become a video", "type them below"],
        ask: "Type a line from your song", sample: "the lights are coming on so slow", make: "Make it a video",
        intro: "Brat Animator is a lyric video editor that opens in your browser. Add the song and the words, choose how they move, export an MP4.",
        listen: "Listen", stop: "Stop", hold: "Pause the video", go: "Play the video", keys: "Kind of video", languages: "Languages", more: "Other pages",
        wall: "{n} kinds of video", wallNote: "Pick one and the editor opens ready to go. All it needs is your song and your words.",
        blank: "Start from scratch", blankNote: "Opens the editor on an empty video.",
        studio: "Four steps in a Windows 7 window", picture: "The Brat Animator editor: the steps on the left, the video preview on the right.",
        steps: [["Type", "Choose how the words move. Change your mind whenever you like: words and music stay."],
            ["Words & music", "Load the song, paste the lyrics (LRC too) or search by artist and title. The editor puts them in time, or you tap along."],
            ["Style", "Change colours, typeface and background. Add photos, clips and other sounds on the multitrack timeline."],
            ["Export", "MP4, WebM or a PNG picture, in the shape you need. The video is made on your device."]],
        answers: "Before you start",
        asked: [["Do I need to install anything?", "No. Brat Animator runs in your browser, with no download or sign-up needed to edit."],
            ["Do my videos get uploaded to a server?", "No. Imported video, image and audio files stay in your browser while you edit and export. Accounts and lyrics search are separate services, used only if you want them."],
            ["Can I make a video without lyrics?", "Yes. You can arrange clips, photos, titles and audio on several tracks without a single line of lyrics."],
            ["Which formats can I export?", "MP4 or WebM, plus PNG images, depending on the codecs your browser and device support."],
            ["Can I use a YouTube link?", "Only as a preview to follow while you work: the video is not downloaded and its audio is not extracted."],
            ["Can I use it for work?", "Yes. Publish your videos, host the editor or change it, for paid work too. The only condition is to credit the project: {credit}. The details are in the {terms}."]],
        terms: "terms of service", foot: ["Terms of service", "Privacy", "Sitemap"], open: "Open Brat Animator",
        schemaName: "Brat Animator – Free Brat Video Editor Online",
        schemaDescription: "Free online Brat video editor. Create lyric videos, arrange video clips, images and audio on a multitrack timeline, and export MP4 or WebM in your browser."
    },
    ru: {
        title: "Brat Animator — Brat видео редактор онлайн", h1: "Brat Animator — Brat видео редактор онлайн", locale: "ru_RU",
        description: "Создавайте Brat-видео бесплатно в браузере. Монтаж видео, изображений, текста и звука на многодорожечной шкале, экспорт MP4 или WebM.",
        lines: ["ваши слова", "в ритме музыки", "станут видео", "напишите их ниже"],
        ask: "Напишите строчку из своей песни", sample: "огни зажгутся не спеша", make: "Сделать видео",
        intro: "Brat Animator — редактор lyric-видео, который открывается в браузере. Добавьте песню и текст, выберите, как движутся слова, и сохраните MP4.",
        listen: "Послушать", stop: "Стоп", hold: "Остановить видео", go: "Запустить видео", keys: "Тип видео", languages: "Языки", more: "Другие страницы",
        wall: "Типов видео: {n}", wallNote: "Выберите любой, и редактор откроется готовым. Останется добавить песню и слова.",
        blank: "Начать с нуля", blankNote: "Открывает редактор с пустым видео.",
        studio: "Четыре шага в окне Windows 7", picture: "Редактор Brat Animator: слева шаги, справа предпросмотр видео.",
        steps: [["Тип", "Выберите, как движутся слова. Передумать можно в любой момент: текст и музыка останутся."],
            ["Текст и музыка", "Загрузите песню, вставьте текст (можно LRC) или найдите его по исполнителю и названию. Редактор сам расставит строки в такт, или отстучите ритм вручную."],
            ["Стиль", "Меняйте цвета, шрифт и фон. Добавляйте фото, клипы и другие звуки на многодорожечную шкалу."],
            ["Экспорт", "MP4, WebM или картинка PNG в нужном формате. Видео создаётся на вашем устройстве."]],
        answers: "Прежде чем начать",
        asked: [["Нужно ли что-то устанавливать?", "Нет. Brat Animator работает в браузере, для монтажа не нужны загрузка или регистрация."],
            ["Мои видео загружаются на сервер?", "Нет. Импортированные видео, изображения и аудио остаются в вашем браузере при монтаже и экспорте. Аккаунт и поиск текстов — отдельные сервисы, ими можно не пользоваться."],
            ["Можно ли сделать видео без текста песни?", "Да. Клипы, фото, титры и звук можно собрать на нескольких дорожках и без единой строчки текста."],
            ["В каких форматах можно экспортировать?", "MP4 или WebM, а также PNG — в зависимости от кодеков, которые поддерживают ваш браузер и устройство."],
            ["Можно ли вставить ссылку на YouTube?", "Только как предпросмотр во время работы: видео не скачивается, звук из него не извлекается."],
            ["Можно ли использовать его в работе?", "Да. Публикуйте видео, размещайте редактор у себя, меняйте его, в том числе в коммерческих проектах. Единственное условие — указать проект: {credit}. Подробности — в {terms}."]],
        terms: "условиях использования", foot: ["Условия использования", "Конфиденциальность", "Карта сайта"], open: "Открыть Brat Animator"
    },
    zh: {
        title: "Brat Animator — Brat 视频编辑器", h1: "Brat Animator — Brat 视频编辑器", locale: "zh_CN",
        description: "免费在浏览器中制作 Brat 风格视频，使用多轨时间线编辑视频、图片、歌词和音频，并导出 MP4 或 WebM。",
        lines: ["你的 歌词", "跟着 音乐", "变成 视频", "写在 下面"],
        ask: "写一句你的歌词", sample: "灯光慢慢亮起", make: "做成视频",
        intro: "Brat Animator 是在浏览器里打开的歌词视频编辑器。放入歌曲和歌词，选择文字怎么动，再导出 MP4。",
        listen: "试听", stop: "停止", hold: "暂停视频", go: "播放视频", keys: "视频类型", languages: "语言", more: "其他页面",
        wall: "{n} 种视频", wallNote: "选一种，编辑器打开时就已准备好，只差你的歌曲和歌词。",
        blank: "从零开始", blankNote: "在编辑器中打开一个空白视频。",
        studio: "一个 Windows 7 窗口，四个步骤", picture: "Brat Animator 编辑器：左边是步骤，右边是视频预览。",
        steps: [["类型", "选择文字怎么动。随时可以更换，歌词和音乐都会保留。"],
            ["歌词与音乐", "加载歌曲，粘贴歌词（支持 LRC），或按歌手和歌名搜索。编辑器会自动对好时间，你也可以跟着节拍点。"],
            ["样式", "更换颜色、字体和背景。还可以在多轨时间线上加入照片、视频片段和其他声音。"],
            ["导出", "MP4、WebM 或 PNG 图片，画幅任选。视频在你的设备上生成。"]],
        answers: "开始之前",
        asked: [["需要安装软件吗？", "不需要。Brat Animator 在浏览器中运行，编辑无需下载或注册。"],
            ["我的视频会上传到服务器吗？", "不会。导入的视频、图片和音频在编辑和导出时都保留在你的浏览器中。账号和歌词搜索是独立的服务，需要时才用。"],
            ["没有歌词也能做视频吗？", "可以。视频片段、照片、标题和音频都能在多条轨道上编排，一句歌词都不需要。"],
            ["可以导出哪些格式？", "可导出 MP4 或 WebM 以及 PNG 图片，具体取决于浏览器和设备支持的编码器。"],
            ["可以使用 YouTube 链接吗？", "只能作为制作时的预览参考：不会下载视频，也不会提取音频。"],
            ["可以用于商业项目吗？", "可以。你可以发布视频、自行部署或修改编辑器，商业用途也可以。唯一的条件是注明项目：{credit}。详情见{terms}。"]],
        terms: "使用条款", foot: ["使用条款", "隐私", "站点地图"], open: "打开 Brat Animator"
    }
};

const safe = text => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const json = value => JSON.stringify(value).replace(/</g, "\\u003c");

export function pageOf(code) {
    const t = TEXTS[code], [tongue] = TONGUES[code], url = BASE + code + "/", app = "../?lang=" + code;
    const nameOf = id => Types.get(id).text[code], order = Types.MOODS.flatMap(mood => mood.types), first = LOOKS[0];
    const credit = "Brat Animator by oakvx (CC BY 4.0)", plain = text => text.replace("{credit}", credit).replace("{terms}", t.terms);
    const rich = text => safe(text).replace("{credit}", `<strong>Brat Animator by oakvx</strong> (<a href="${CREDIT}" rel="license">CC BY 4.0</a>)`).replace("{terms}", `<a href="../terms.html">${safe(t.terms)}</a>`);
    const social = t.social || t.description;
    const graph = { "@context": "https://schema.org", "@graph": [
        { "@type": "WebPage", "@id": url + "#webpage", url, name: t.schemaName || t.title, description: t.schemaDescription || t.description, inLanguage: tongue,
            isPartOf: { "@id": BASE + "#website" }, about: { "@id": BASE + "#app" }, potentialAction: { "@type": "ViewAction", target: BASE + "?lang=" + code } },
        { "@type": "FAQPage", "@id": url + "#faq", inLanguage: tongue, mainEntity: [...t.asked, ...(t.searched || [])].map(([name, text]) =>
            ({ "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text: plain(text) } })) }] };
    const others = Object.entries(TONGUES).map(([key, [lang, name]]) => `<a href="../${key}/" hreflang="${lang}" lang="${lang}"${key === code ? ' aria-current="page"' : ""}>${name}</a>`).join("\n        ");
    const tile = (href, [name, note], picture, kind, style = "") => `        <a class="tile${kind ? "" : " tile-blank"}" href="${safe(href)}"${kind ? ` data-type="${kind}"` : ""}><span class="tile-picture"${style}>${picture}</span><strong class="tile-name">${safe(name)}</strong><span class="unseen">${safe(note)}</span></a>`;

    return `<!doctype html>
<html lang="${tongue}">
<!-- Written by scripts/build_landing.mjs: change the texts there, not here. -->
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>${safe(t.title)}</title>
  <meta name="description" content="${safe(t.description)}" />
  <meta name="robots" content="index,follow,max-snippet:-1,max-image-preview:large" />
  <meta name="theme-color" content="${first.bar}" />
  <meta name="application-name" content="Brat Animator" />
  <link rel="canonical" href="${url}" />
${Object.entries(TONGUES).map(([key, [lang]]) => `  <link rel="alternate" hreflang="${lang}" href="${BASE}${key}/" />`).join("\n")}
  <link rel="alternate" hreflang="x-default" href="${BASE}" />
  <script>
    document.documentElement.classList.add("has-script");
    if (/^https?:$/.test(window.location.protocol)) {
      const manifestLink = document.createElement("link");
      manifestLink.rel = "manifest";
      manifestLink.href = "../site.webmanifest";
      document.head.appendChild(manifestLink);
    }
  </script>
  <link rel="icon" href="../favicon.svg" type="image/svg+xml" />
  <link rel="apple-touch-icon" href="../icon-192.png" />
  <link rel="preload" href="../assets/fonts/poster/RobotoCondensed-Regular.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="stylesheet" href="../assets/css/landing.css" />
  <meta property="og:locale" content="${t.locale}" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${safe(t.title)}" />
  <meta property="og:description" content="${safe(social)}" />
  <meta property="og:url" content="${url}" />
  <meta property="og:site_name" content="Brat Animator" />
  <meta property="og:image" content="${BASE}social-preview.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="Brat Animator preview showing a green brat-style lyric video canvas." />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${safe(t.title)}" />
  <meta name="twitter:description" content="${safe(social)}" />
  <meta name="twitter:image" content="${BASE}social-preview.png" />
  <meta name="twitter:image:alt" content="Brat Animator preview showing a green brat-style lyric video canvas." />
  <script type="application/ld+json">${json(graph)}</script>
${["core", "timing", "demo-song", "video-types", "reactive", "scene3d", "scene3d-scenes", "scene3d-stages", "scene3d-view", "start-link", "landing"].map(name => `  <script src="../assets/js/${name}.js" defer></script>`).join("\n")}
</head>
<body>
  <main id="landing" data-lines="${safe(t.lines.join("|"))}">
    <section class="show">
      <header class="top">
        <h1>${safe(t.h1)}</h1>
        <nav class="tongues" aria-label="${safe(t.languages)}">
        ${others}
        </nav>
      </header>
      <div class="stage is-flat">
        <canvas aria-hidden="true"></canvas>
        <div class="stage-type"><p aria-hidden="true">${safe(t.lines.slice(0, 3).join(" "))}</p></div>
      </div>
      <div class="keys" role="group" aria-label="${safe(t.keys)}">
${LOOKS.map((look, index) => `        <button type="button" data-face="${look.face}" style="--g:${look.key || look.ground};--i:${look.text}" aria-pressed="${index === 0}">${safe(nameOf(look.id)[0])}</button>`).join("\n")}
      </div>
      <div class="deck">
        <form action="../" method="get">
          <input type="hidden" name="lang" value="${code}" />
          <label for="words">${safe(t.ask)}</label>
          <div class="deck-line">
            <input id="words" type="text" maxlength="90" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" placeholder="${safe(t.sample)}" />
            <button class="slab" type="submit">${safe(t.make)}</button>
          </div>
        </form>
        <div class="deck-side">
          <div class="deck-play">
            <button class="deck-listen" type="button" aria-pressed="false" data-play="${safe(t.listen)}" data-stop="${safe(t.stop)}"><span class="bars" aria-hidden="true"><i></i><i></i><i></i></span><span>${safe(t.listen)}</span></button>
            <button class="deck-hold" type="button" data-hold="${safe(t.hold)}" data-go="${safe(t.go)}" aria-label="${safe(t.hold)}"></button>
          </div>
          <p>${safe(t.intro)}</p>
        </div>
      </div>
    </section>

    <section class="wall" aria-labelledby="wallTitle">
      <div class="wall-head">
        <h2 id="wallTitle">${safe(t.wall.replace("{n}", order.length))}</h2>
        <p>${safe(t.wallNote)}</p>
      </div>
      <div class="tiles">
${order.map(id => tile(app + Link.make(id), nameOf(id), `<img src="../assets/types/${id}.webp" alt="" width="288" height="360" loading="lazy" decoding="async">`, id, ` style="--g:${Types.get(id).style.bgColor}"`)).join("\n")}
${tile(app + Link.make(), [t.blank, t.blankNote], "", null)}
      </div>
    </section>

    <section class="studio" aria-labelledby="studioTitle">
      <h2 id="studioTitle">${safe(t.studio)}</h2>
      <div class="studio-body">
        <ol class="steps">
${t.steps.map(([name, note]) => `          <li><h3>${safe(name)}</h3><p>${safe(note)}</p></li>`).join("\n")}
        </ol>
        <picture class="studio-picture">
          <source media="(max-width:820px)" srcset="../assets/landing/studio-${code}-small.webp" width="1024" height="724" />
          <img src="../assets/landing/studio-${code}.webp" alt="${safe(t.picture)}" width="1994" height="1182" loading="lazy" decoding="async" />
        </picture>
      </div>
    </section>

    <section class="answers" aria-labelledby="answersTitle">
      <h2 id="answersTitle">${safe(t.answers)}</h2>
      <div class="asked">
${t.asked.map(([name, note]) => `        <div><h3>${safe(name)}</h3><p>${rich(note)}</p></div>`).join("\n")}
      </div>
      <a class="open" href="${app}"><span>${safe(t.open)}</span></a>
      <footer class="foot">
        <nav aria-label="${safe(t.languages)}">
        ${others}
        </nav>
        <nav aria-label="${safe(t.more)}">
        <a href="../terms.html">${safe(t.foot[0])}</a>
        <a href="../privacy.html">${safe(t.foot[1])}</a>
        <a href="../sitemap.xml">${safe(t.foot[2])}</a>
        </nav>
      </footer>
    </section>
  </main>
</body>
</html>
`;
}
export const CODES = Object.keys(TEXTS);

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const check = process.argv.includes("--check");
    let old = 0;
    for (const code of CODES) {
        const file = path.join(root, code, "index.html"), page = pageOf(code), same = fs.existsSync(file) && fs.readFileSync(file, "utf8") === page;
        if (!same) { old++; if (!check) fs.writeFileSync(file, page); }
        console.log(code + "/index.html", same ? "up to date" : check ? "OUT OF DATE" : "written");
    }
    if (check && old) process.exitCode = 1;
}
