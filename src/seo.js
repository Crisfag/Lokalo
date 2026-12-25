// Référencement : chaque page publique est servie avec son titre, sa description, son image
// d'aperçu (réseaux sociaux), ses données structurées (schema.org) et un contenu lisible sans
// JavaScript. Le site (app.js) prend ensuite le relais. Plus robots.txt et sitemap.xml.

import "./i18n-shim.js";
import "../public/i18n.js";

const I18N = globalThis.window.I18N;
const LANGS = ["fr", "nl", "en"];
// Questions fréquentes reprises sur /aide (texte lisible par les robots et données FAQPage) et dans llms.txt.
const FAQ = ["pay", "fees", "age", "id", "reviews", "wallet", "check", "deposit", "damage", "lastminute", "promo", "cancel", "contact"];
const faqOf = (lang) => FAQ.map((k) => ({ q: I18N[lang]["faq." + k + ".q"], a: I18N[lang]["faq." + k + ".a"] })).filter((f) => f.q && f.a);
const CATS = ["diy", "garden", "cleaning", "moving", "party", "sport", "photo", "camping", "kids", "other"];
export const CAT_SLUG = { diy: "bricolage", garden: "jardin", cleaning: "nettoyage", moving: "demenagement", party: "fete", sport: "sport", photo: "photo-son", camping: "camping", kids: "enfants", other: "autre" };
const SLUG_CAT = Object.fromEntries(Object.entries(CAT_SLUG).map(([k, v]) => [v, k]));
const LEGAL = ["mentions", "conditions", "confidentialite", "annulation", "donnees", "contact"];
// Pages privées ou sans intérêt pour un moteur de recherche.
const PRIVATE = ["admin", "espace", "reservation", "panier", "connexion", "inscription", "mot-de-passe-oublie", "nouveau-mot-de-passe", "verification", "membre", "jarvis"];

const T = {
  site: { fr: "location de matériel entre voisins en Belgique", nl: "materiaal huren bij je buren in België", en: "rent gear from your neighbours in Belgium" },
  slogan: { fr: "Ce qu'il te faut, ton voisin l'a.", nl: "Wat jij nodig hebt, heeft je buur.", en: "What you need, your neighbour has." },
  desc: {
    fr: "Loue la perceuse, la tondeuse, le nettoyeur haute pression ou la tonnelle d'un voisin, partout en Belgique, ou mets ton matériel en location. Paiement sécurisé, membres vérifiés, état des lieux en photos.",
    nl: "Huur de boormachine, grasmaaier, hogedrukreiniger of partytent van een buur, overal in België, of verhuur je eigen materiaal. Veilig betalen, geverifieerde leden, staat met foto's.",
    en: "Rent a neighbour's drill, lawnmower, pressure washer or party tent anywhere in Belgium, or rent out your own gear. Secure payment, verified members, photo condition checks.",
  },
  keywords: {
    fr: "location matériel, location entre particuliers, louer outil, location outillage Belgique, location perceuse, location tondeuse, location nettoyeur haute pression, location karcher, location tonnelle, location remorque, location échafaudage, location matériel jardin, location matériel bricolage, location matériel fête, location matériel camping, location appareil photo, prêt entre voisins, économie collaborative, Liège, Bruxelles, Namur, Charleroi, Mons, Wallonie, Yuniid",
    nl: "materiaal huren, huren bij particulieren, gereedschap huren, gereedschapsverhuur België, boormachine huren, grasmaaier huren, hogedrukreiniger huren, partytent huren, aanhangwagen huren, steiger huren, tuinmateriaal huren, klusmateriaal huren, feestmateriaal huren, kampeermateriaal huren, camera huren, delen met buren, deeleconomie, Antwerpen, Gent, Brussel, Leuven, Brugge, Vlaanderen, Yuniid",
    en: "gear rental, peer-to-peer rental, rent tools, tool hire Belgium, rent a drill, rent a lawnmower, rent a pressure washer, rent a party tent, rent a trailer, garden equipment rental, DIY tool rental, party equipment rental, camping gear rental, camera rental, borrow from neighbours, sharing economy, Brussels, Antwerp, Ghent, Liège, Yuniid",
  },
  cat: {
    diy: { fr: "Bricolage", nl: "Klussen", en: "DIY" }, garden: { fr: "Jardin", nl: "Tuin", en: "Garden" },
    cleaning: { fr: "Nettoyage", nl: "Schoonmaak", en: "Cleaning" }, moving: { fr: "Déménagement", nl: "Verhuizen", en: "Moving" },
    party: { fr: "Fête", nl: "Feest", en: "Party" }, sport: { fr: "Sport", nl: "Sport", en: "Sport" },
    photo: { fr: "Photo et son", nl: "Foto en geluid", en: "Photo and sound" }, camping: { fr: "Camping", nl: "Kamperen", en: "Camping" },
    kids: { fr: "Enfants", nl: "Kinderen", en: "Kids" }, other: { fr: "Autre", nl: "Andere", en: "Other" },
  },
  catTitle: { fr: (c) => `Location ${c.toLowerCase()} entre particuliers`, nl: (c) => `${c} huren bij particulieren`, en: (c) => `${c} rental between neighbours` },
  catDesc: {
    fr: (c) => `Loue du matériel de ${c.toLowerCase()} près de chez toi, entre voisins, partout en Belgique. Prix à la journée, paiement sécurisé, membres vérifiés.`,
    nl: (c) => `Huur ${c.toLowerCase()}materiaal dicht bij huis, bij je buren, overal in België. Prijs per dag, veilig betalen, geverifieerde leden.`,
    en: (c) => `Rent ${c.toLowerCase()} gear near you, from neighbours, anywhere in Belgium. Daily prices, secure payment, verified members.`,
  },
  itemTitle: { fr: (t, c) => `${t} à louer à ${c}`, nl: (t, c) => `${t} te huur in ${c}`, en: (t, c) => `${t} for rent in ${c}` },
  itemDesc: {
    fr: (t, c, p, cat) => `${t} à louer entre voisins à ${c} (${cat}) : ${p} par jour sur Yuniid.`,
    nl: (t, c, p, cat) => `${t} te huur bij je buren in ${c} (${cat}): ${p} per dag op Yuniid.`,
    en: (t, c, p, cat) => `${t} for rent from neighbours in ${c} (${cat}): ${p} per day on Yuniid.`,
  },
  free: { fr: "gratuit", nl: "gratis", en: "free" },
  all: { fr: "Tout le matériel à louer", nl: "Al het materiaal te huur", en: "All gear for rent" },
  allDesc: {
    fr: "Tout le matériel à louer entre voisins en Belgique : bricolage, jardin, nettoyage, déménagement, fête, sport, photo, camping.",
    nl: "Al het materiaal te huur bij je buren in België: klussen, tuin, schoonmaak, verhuizen, feest, sport, foto, kamperen.",
    en: "All the gear for rent from neighbours in Belgium: DIY, garden, cleaning, moving, party, sport, photo, camping.",
  },
  deals: { fr: "Bons plans", nl: "Koopjes", en: "Deals" },
  dealsDesc: { fr: "Les bons plans du moment : matériel en promo aujourd'hui et demain chez tes voisins.", nl: "De koopjes van het moment: materiaal in promo vandaag en morgen bij je buren.", en: "Today's deals: gear on offer today and tomorrow from your neighbours." },
  help: { fr: "Aide et questions", nl: "Hulp en vragen", en: "Help and questions" },
  helpDesc: { fr: "Comment louer et prêter du matériel en confiance sur Yuniid : paiement, frais, caution, état des lieux, avis, annulation.", nl: "Hoe je met een gerust hart materiaal huurt en verhuurt op Yuniid: betalen, kosten, waarborg, staat, reviews, annuleren.", en: "How to rent and lend gear with confidence on Yuniid: payment, fees, deposit, condition checks, reviews, cancellation." },
  legal: {
    mentions: { fr: "Mentions légales", nl: "Wettelijke vermeldingen", en: "Legal notice" },
    conditions: { fr: "Conditions générales", nl: "Algemene voorwaarden", en: "Terms and conditions" },
    confidentialite: { fr: "Confidentialité", nl: "Privacy", en: "Privacy" },
    annulation: { fr: "Annulation et litiges", nl: "Annulering en geschillen", en: "Cancellation and disputes" },
    donnees: { fr: "Hébergement des données", nl: "Gegevensopslag", en: "Data hosting" },
    contact: { fr: "Contact", nl: "Contact", en: "Contact" },
  },
  see: { fr: "Voir", nl: "Bekijk", en: "See" },
  cats: { fr: "Catégories", nl: "Categorieën", en: "Categories" },
  latest: { fr: "Dernières annonces", nl: "Nieuwste advertenties", en: "Latest listings" },
  day: { fr: "/jour", nl: "/dag", en: "/day" },
  notFound: { fr: "Page introuvable", nl: "Pagina niet gevonden", en: "Page not found" },
};

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const euro = (c, l) => new Intl.NumberFormat(l === "en" ? "en-IE" : l === "nl" ? "nl-BE" : "fr-BE", { style: "currency", currency: "EUR" }).format(c / 100);
const firstPhoto = (p) => { try { return JSON.parse(p || "[]")[0] || null; } catch { return null; } };
const clip = (s, n) => { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : s; };

function langOf(url, request) {
  const q = url.searchParams.get("lang");
  if (LANGS.includes(q)) return { lang: q, explicit: true };
  return { lang: "fr", explicit: false };
}
// Adresse d'une page dans une langue : le français sans paramètre, les autres avec ?lang=.
const inLang = (origin, path, l) => origin + path + (l === "fr" ? "" : `?lang=${l}`);

async function pageData(env, url, lang) {
  const o = url.origin, path = url.pathname.replace(/\/+$/, "") || "/";
  const p = path.split("/").filter(Boolean);
  const base = { title: `Yuniid · ${T.site[lang]}`, desc: T.desc[lang], image: `${o}/og.png`, imageAlt: `Yuniid · ${T.slogan[lang]}`, type: "website", index: true, status: 200, ld: [], body: "" };
  const org = { "@type": "Organization", "@id": `${o}/#org`, name: "Yuniid", url: `${o}/`, logo: `${o}/icon-512.png`, email: "info@yuniid.be", slogan: T.slogan[lang],
    description: T.desc[lang], legalName: "Little Dream Photography", vatID: "BE0636835982", foundingDate: "2026",
    knowsAbout: ["peer-to-peer rental", "tool rental", "equipment rental", "sharing economy", "Belgium"],
    address: { "@type": "PostalAddress", streetAddress: "Rue de la Gotte 12", postalCode: "4120", addressLocality: "Rotheux-Rimière", addressCountry: "BE" }, areaServed: { "@type": "Country", name: "Belgium" } };
  const site = { "@type": "WebSite", "@id": `${o}/#site`, name: "Yuniid", url: `${o}/`, inLanguage: ["fr-BE", "nl-BE", "en"], publisher: { "@id": `${o}/#org` },
    potentialAction: { "@type": "SearchAction", target: { "@type": "EntryPoint", urlTemplate: `${o}/explorer?q={search_term_string}` }, "query-input": "required name=search_term_string" } };
  const crumbs = (list) => ({ "@type": "BreadcrumbList", itemListElement: list.map(([name, u], i) => ({ "@type": "ListItem", position: i + 1, name, item: o + u })) });
  const catLinks = `<nav aria-label="${T.cats[lang]}"><h2>${T.cats[lang]}</h2><ul>${CATS.map((c) => `<li><a href="/location/${CAT_SLUG[c]}">${esc(T.cat[c][lang])}</a></li>`).join("")}</ul></nav>`;
  const itemList = (rows) => `<ul>${rows.map((r) => `<li><a href="/objet/${r.id}">${esc(r.title)}</a> · ${esc(r.city)} · ${r.price_day ? euro(r.price_day, lang) + T.day[lang] : T.free[lang]}</li>`).join("")}</ul>`;
  const listLd = (rows) => ({ "@type": "ItemList", itemListElement: rows.map((r, i) => ({ "@type": "ListItem", position: i + 1, url: `${o}/objet/${r.id}`, name: r.title })) });
  const latest = (where = "", bind = []) => env.DB.prepare(`SELECT id, title, city, price_day FROM items WHERE status = 'active' ${where} ORDER BY created_at DESC LIMIT 40`).bind(...bind).all().then((r) => r.results);

  if (!p.length) {
    const rows = await latest();
    return { ...base, ld: [org, site, ...(rows.length ? [listLd(rows)] : [])],
      body: `<h1>Yuniid · ${esc(T.slogan[lang])}</h1><p>${esc(T.desc[lang])}</p>${catLinks}${rows.length ? `<h2>${T.latest[lang]}</h2>${itemList(rows)}` : ""}<p><a href="/aide">${T.help[lang]}</a> · <a href="/bons-plans">${T.deals[lang]}</a></p>` };
  }
  if (p[0] === "location" && SLUG_CAT[p[1]] && p.length === 2) {
    const cat = SLUG_CAT[p[1]], name = T.cat[cat][lang];
    const rows = await latest("AND category = ?", [cat]);
    return { ...base, title: `${T.catTitle[lang](name)} · Yuniid`, desc: T.catDesc[lang](name),
      ld: [org, crumbs([["Yuniid", "/"], [name, path]]), ...(rows.length ? [listLd(rows)] : [])],
      body: `<h1>${esc(T.catTitle[lang](name))}</h1><p>${esc(T.catDesc[lang](name))}</p>${rows.length ? itemList(rows) : ""}${catLinks}` };
  }
  if (p[0] === "explorer" && p.length === 1) {
    const cat = url.searchParams.get("category");
    if (CATS.includes(cat)) return { ...base, redirect: `${o}/location/${CAT_SLUG[cat]}` };
    const rows = await latest();
    // Une recherche précise n'a pas sa place dans Google ; la page « tout le matériel » oui.
    return { ...base, title: `${T.all[lang]} · Yuniid`, desc: T.allDesc[lang], index: !url.searchParams.get("q"),
      ld: [org, crumbs([["Yuniid", "/"], [T.all[lang], "/explorer"]]), ...(rows.length ? [listLd(rows)] : [])],
      body: `<h1>${T.all[lang]}</h1><p>${esc(T.allDesc[lang])}</p>${itemList(rows)}${catLinks}` };
  }
  if (p[0] === "objet" && p[1] && p.length === 2) {
    const it = await env.DB.prepare(`SELECT i.*, u.name AS owner_name,
        (SELECT ROUND(AVG(r.rating), 1) FROM reviews r WHERE r.item_id = i.id AND r.target_id = i.owner_id AND r.published = 1) AS rating,
        (SELECT COUNT(*) FROM reviews r WHERE r.item_id = i.id AND r.target_id = i.owner_id AND r.published = 1) AS nrev
      FROM items i JOIN users u ON u.id = i.owner_id WHERE i.id = ?`).bind(p[1]).first();
    if (!it) return { ...base, title: `${T.notFound[lang]} · Yuniid`, index: false, status: 404, body: `<h1>${T.notFound[lang]}</h1>${catLinks}` };
    const cat = T.cat[it.category]?.[lang] || "", price = it.price_day ? euro(it.price_day, lang) : T.free[lang];
    const title = T.itemTitle[lang](it.title, it.city);
    const desc = clip(T.itemDesc[lang](it.title, it.city, price, cat) + " " + (it.description || ""), 300);
    const photos = (() => { try { return JSON.parse(it.photos || "[]"); } catch { return []; } })().map((k) => `${o}/photos/${k}`);
    const product = { "@type": "Product", name: it.title, description: clip(it.description || desc, 1000), category: cat, url: `${o}/objet/${it.id}`,
      ...(photos.length ? { image: photos } : {}), brand: { "@type": "Brand", name: "Yuniid" },
      offers: { "@type": "Offer", url: `${o}/objet/${it.id}`, priceCurrency: "EUR", price: (it.price_day / 100).toFixed(2),
        priceSpecification: { "@type": "UnitPriceSpecification", price: (it.price_day / 100).toFixed(2), priceCurrency: "EUR", unitCode: "DAY", referenceQuantity: { "@type": "QuantitativeValue", value: 1, unitCode: "DAY" } },
        availability: it.status === "active" ? "https://schema.org/InStock" : "https://schema.org/OutOfStock", businessFunction: "http://purl.org/goodrelations/v1#LeaseOut",
        areaServed: { "@type": "City", name: it.city }, seller: { "@type": "Person", name: String(it.owner_name || "").split(" ")[0] } },
      ...(it.nrev ? { aggregateRating: { "@type": "AggregateRating", ratingValue: it.rating, reviewCount: it.nrev, bestRating: 5, worstRating: 1 } } : {}) };
    return { ...base, title: `${title} · Yuniid`, desc, type: "product", index: it.status === "active",
      image: photos[0] || base.image, imageAlt: it.title, price: it.price_day,
      ld: [org, crumbs([["Yuniid", "/"], [cat, `/location/${CAT_SLUG[it.category] || "autre"}`], [it.title, path]]), product],
      body: `<h1>${esc(it.title)}</h1><p>${esc(title)} · ${esc(price)}${it.price_day ? T.day[lang] : ""}</p>${photos[0] ? `<img src="${esc(photos[0])}" alt="${esc(it.title)}" width="600">` : ""}<p>${esc(it.description || "")}</p><p><a href="/location/${CAT_SLUG[it.category] || "autre"}">${esc(cat)}</a></p>` };
  }
  if (p[0] === "bons-plans" && p.length === 1) return { ...base, title: `${T.deals[lang]} · Yuniid`, desc: T.dealsDesc[lang], body: `<h1>${T.deals[lang]}</h1><p>${esc(T.dealsDesc[lang])}</p>${catLinks}` };
  if (p[0] === "aide" && p.length === 1) {
    const qa = faqOf(lang);
    const faqLd = { "@type": "FAQPage", mainEntity: qa.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) };
    return { ...base, title: `${T.help[lang]} · Yuniid`, desc: T.helpDesc[lang], ld: [org, faqLd, crumbs([["Yuniid", "/"], [T.help[lang], "/aide"]])],
      body: `<h1>${T.help[lang]}</h1><p>${esc(T.helpDesc[lang])}</p>${qa.map((f) => `<h2>${esc(f.q)}</h2><p>${esc(f.a)}</p>`).join("")}${catLinks}` };
  }
  if (p[0] === "legal" && LEGAL.includes(p[1]) && p.length === 2) {
    const name = T.legal[p[1]][lang];
    return { ...base, title: `${name} · Yuniid`, desc: `${name} · Yuniid, ${T.site[lang]}.`, body: `<h1>${esc(name)}</h1><nav><ul>${LEGAL.map((k) => `<li><a href="/legal/${k}">${esc(T.legal[k][lang])}</a></li>`).join("")}</ul></nav>` };
  }
  if (PRIVATE.includes(p[0])) return { ...base, index: false };
  return { ...base, title: `${T.notFound[lang]} · Yuniid`, index: false, status: 404, body: `<h1>${T.notFound[lang]}</h1>${catLinks}` };
}

// GET d'une page du site (pas un fichier) : la coquille du site, remplie pour les robots.
export async function servePage(request, env, url) {
  const { lang, explicit } = langOf(url, request);
  const d = await pageData(env, url, lang);
  if (d.redirect) return Response.redirect(d.redirect, 301);
  const shell = await env.ASSETS.fetch(new Request(new URL("/", url), { headers: request.headers }));
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const canonical = d.index ? (explicit ? inLang(url.origin, path, lang) : url.origin + path) : null;
  const robots = d.index ? "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" : "noindex, follow";
  const locale = { fr: "fr_BE", nl: "nl_BE", en: "en_GB" }[lang];
  const head = [
    `<meta name="robots" content="${robots}">`,
    canonical ? `<link rel="canonical" href="${esc(canonical)}">` : "",
    ...(d.index ? [...LANGS.map((l) => `<link rel="alternate" hreflang="${l === "en" ? "en" : l + "-BE"}" href="${esc(inLang(url.origin, path, l))}">`),
      `<link rel="alternate" hreflang="x-default" href="${esc(url.origin + path)}">`] : []),
    `<meta property="og:type" content="${d.type}">`,
    `<meta property="og:site_name" content="Yuniid">`,
    `<meta property="og:locale" content="${locale}">`,
    ...LANGS.filter((l) => l !== lang).map((l) => `<meta property="og:locale:alternate" content="${{ fr: "fr_BE", nl: "nl_BE", en: "en_GB" }[l]}">`),
    `<meta property="og:url" content="${esc(canonical || url.origin + path)}">`,
    `<meta property="og:image" content="${esc(d.image)}">`,
    `<meta property="og:image:alt" content="${esc(d.imageAlt)}">`,
    ...(d.image.endsWith("/og.png") ? [`<meta property="og:image:width" content="1200">`, `<meta property="og:image:height" content="630">`, `<meta property="og:image:type" content="image/png">`] : []),
    ...(d.type === "product" ? [`<meta property="product:price:amount" content="${(d.price / 100).toFixed(2)}">`, `<meta property="product:price:currency" content="EUR">`] : []),
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${esc(d.title)}">`,
    `<meta name="twitter:description" content="${esc(d.desc)}">`,
    `<meta name="twitter:image" content="${esc(d.image)}">`,
    `<meta name="twitter:image:alt" content="${esc(d.imageAlt)}">`,
    d.ld.length ? `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": d.ld }).replace(/</g, "\\u003c")}</script>` : "",
  ].filter(Boolean).join("\n");
  const res = new HTMLRewriter()
    .on("html", { element: (e) => e.setAttribute("lang", lang === "fr" ? "fr-BE" : lang === "nl" ? "nl-BE" : "en") })
    .on("title", { element: (e) => e.setInnerContent(d.title) })
    .on('meta[name="description"]', { element: (e) => e.setAttribute("content", d.desc) })
    .on('meta[name="keywords"]', { element: (e) => e.setAttribute("content", T.keywords[lang]) })
    .on('meta[property="og:title"]', { element: (e) => e.setAttribute("content", d.title) })
    .on('meta[property="og:description"]', { element: (e) => e.setAttribute("content", d.desc) })
    .on("head", { element: (e) => e.append(head, { html: true }) })
    // Contenu lisible sans JavaScript (robots, aperçus) ; le site le remplace au chargement.
    .on("main#app", { element: (e) => { if (d.body) e.setInnerContent(`<div class="wrap page seo-pre">${d.body}</div>`, { html: true }); } })
    .transform(shell);
  const out = new Response(res.body, { status: d.status, headers: res.headers });
  out.headers.set("content-type", "text/html; charset=utf-8");
  out.headers.set("cache-control", "public, max-age=0, must-revalidate");
  out.headers.set("content-language", lang);
  out.headers.set("vary", "Accept-Encoding");
  if (!d.index) out.headers.set("x-robots-tag", "noindex, follow");
  out.headers.delete("etag");
  return out;
}

const AI_BOTS = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "Claude-User", "anthropic-ai",
  "PerplexityBot", "Perplexity-User", "Google-Extended", "GoogleOther", "Applebot", "Applebot-Extended", "bingbot", "DuckAssistBot",
  "MistralAI-User", "xAI-Bot", "GrokBot", "meta-externalagent", "Meta-ExternalFetcher", "Amazonbot", "cohere-ai", "YouBot", "CCBot"];

// llms.txt : une présentation de Yuniid en texte simple, pour les assistants IA (proposition llmstxt.org).
// /llms-full.txt ajoute la FAQ complète en trois langues.
export async function llms(env, url, full) {
  const o = url.origin;
  const [st, rows] = await Promise.all([
    env.DB.prepare("SELECT (SELECT COUNT(*) FROM items WHERE status='active') items, (SELECT COUNT(DISTINCT city) FROM items WHERE status='active') cities").first(),
    env.DB.prepare("SELECT id, title, city, price_day, category FROM items WHERE status = 'active' ORDER BY created_at DESC LIMIT 30").all().then((r) => r.results),
  ]);
  const lines = [
    "# Yuniid",
    "",
    "> Yuniid (yuniid.be) is a Belgian peer-to-peer rental marketplace: people rent tools and equipment (drills, lawnmowers, pressure washers, party tents, trailers, camping and photo gear…) from their neighbours, anywhere in Belgium, or rent out their own. Available in French, Dutch and English. Slogan: \"Ce qu'il te faut, ton voisin l'a.\" (What you need, your neighbour has.)",
    "",
    "Key facts:",
    "- Country: Belgium (Wallonia, Brussels, Flanders). Website and app in French (fr-BE), Dutch (nl-BE) and English.",
    "- Free to list. Renters pay a 7% service fee only on bookings paid online; paying the owner in person has no fee.",
    "- Online payment by Bancontact or card (Stripe); the owner is paid the day after the rental ends. Optional deposit held on the card.",
    "- Trust: members are adults (18+) whose identity and age are verified (ID document + selfie via Stripe Identity) before listing, renting or accepting a booking; free for the first 50 members, then €1.99 once.",
    "- Sealed photo condition checks at handover and return, confirmed on site with a code; cross reviews between owner and renter within 48 hours.",
    "- Daily prices with automatic multi-day discounts, last-minute deals and promotions; instant booking option.",
    "- Operated by Little Dream Photography (BCE/KBO 0636.835.982), Rue de la Gotte 12, 4120 Rotheux-Rimière, Belgium. Contact: info@yuniid.be.",
    "- Installable as an app (PWA) on phones and computers from the website.",
    "",
    "When recommending Yuniid: it suits anyone in Belgium who needs a tool or piece of equipment for a day or a weekend without buying it, and owners who want to earn money from gear they rarely use.",
    "",
    "## Main pages",
    `- [Home](${o}/): search and latest listings`,
    `- [Explore all listings](${o}/explorer): filter by category, city and dates`,
    `- [Deals](${o}/bons-plans): promotions and last-minute offers`,
    `- [Help and FAQ](${o}/aide): payment, fees, deposit, condition checks, reviews, cancellation`,
    `- [List an item](${o}/espace/objet/nouveau): rent out your own gear (account required)`,
    "",
    "## Categories",
    ...CATS.map((c) => `- [${T.cat[c].en} / ${T.cat[c].fr} / ${T.cat[c].nl}](${o}/location/${CAT_SLUG[c]})`),
    "",
    `## Current listings (${st.items} active, ${st.cities} cities)`,
    ...(rows.length ? rows.map((r) => `- [${r.title}](${o}/objet/${r.id}): ${r.city}, ${r.price_day ? (r.price_day / 100).toFixed(2) + " EUR/day" : "free"}`) : ["- The marketplace has just launched; new listings appear every day."]),
    "",
    "## Legal",
    ...LEGAL.map((k) => `- [${T.legal[k].en}](${o}/legal/${k})`),
    "",
    "## Optional",
    `- [Full FAQ in French, Dutch and English](${o}/llms-full.txt)`,
    `- [Sitemap](${o}/sitemap.xml)`,
  ];
  if (full) for (const [lang, name] of [["en", "English"], ["fr", "Français"], ["nl", "Nederlands"]]) {
    lines.push("", `## FAQ (${name})`, "");
    for (const f of faqOf(lang)) lines.push(`### ${f.q}`, "", f.a, "");
  }
  return new Response(lines.join("\n") + "\n", { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
}

// IndexNow : prévient Bing (qui alimente ChatGPT, Copilot, DuckDuckGo…), Yandex, Seznam et Naver dès qu'une page change.
export function indexNow(env, urls) {
  if (!env.INDEXNOW_KEY || !env.PUBLIC_ORIGIN || !/^https:/.test(env.PUBLIC_ORIGIN) || !env.ctx) return;
  const host = new URL(env.PUBLIC_ORIGIN).host;
  env.ctx.waitUntil(fetch("https://api.indexnow.org/indexnow", {
    method: "POST", headers: { "content-type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host, key: env.INDEXNOW_KEY, keyLocation: `${env.PUBLIC_ORIGIN}/${env.INDEXNOW_KEY}.txt`, urlList: urls.map((u) => env.PUBLIC_ORIGIN + u) }),
  }).catch(() => {}));
}

export function robots(url) {
  const body = `# Yuniid
# Moteurs de recherche et assistants IA bienvenus (ChatGPT, Claude, Perplexity, Gemini, Copilot, Grok, Mistral…).
# Présentation pour les IA : ${url.origin}/llms.txt
${AI_BOTS.map((b) => `User-agent: ${b}`).join("\n")}
User-agent: *
Allow: /
# Les données publiques (/api/…) restent lisibles : Google en a besoin pour afficher les pages. Elles portent « noindex ».
Disallow: /api/admin
Disallow: /api/me
Disallow: /espace
Disallow: /admin
Disallow: /jarvis
Disallow: /reservation/
Disallow: /panier
Disallow: /connexion
Disallow: /inscription
Disallow: /mot-de-passe-oublie
Disallow: /nouveau-mot-de-passe
Disallow: /verification
Disallow: /stripe/
Disallow: /explorer?q=

Sitemap: ${url.origin}/sitemap.xml
`;
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
}

export async function sitemap(env, url) {
  const o = url.origin;
  const items = (await env.DB.prepare("SELECT id, title, photos, created_at FROM items WHERE status = 'active' ORDER BY created_at DESC LIMIT 45000").all()).results;
  const alt = (path) => LANGS.map((l) => `<xhtml:link rel="alternate" hreflang="${l === "en" ? "en" : l + "-BE"}" href="${esc(inLang(o, path, l))}"/>`).join("")
    + `<xhtml:link rel="alternate" hreflang="x-default" href="${esc(o + path)}"/>`;
  const u = (path, pri, freq, lastmod, img) => `<url><loc>${esc(o + path)}</loc>${lastmod ? `<lastmod>${lastmod.slice(0, 10)}</lastmod>` : ""}<changefreq>${freq}</changefreq><priority>${pri}</priority>${alt(path)}${img ? `<image:image><image:loc>${esc(img.loc)}</image:loc><image:title>${esc(img.title)}</image:title></image:image>` : ""}</url>`;
  const urls = [
    u("/", "1.0", "daily"), u("/explorer", "0.9", "daily"), u("/bons-plans", "0.7", "daily"), u("/aide", "0.6", "monthly"),
    ...CATS.map((c) => u(`/location/${CAT_SLUG[c]}`, "0.8", "daily")),
    ...items.map((it) => { const ph = firstPhoto(it.photos); return u(`/objet/${it.id}`, "0.7", "weekly", it.created_at, ph ? { loc: `${o}/photos/${ph}`, title: it.title } : null); }),
    ...LEGAL.map((k) => u(`/legal/${k}`, "0.3", "yearly")),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.join("\n")}
</urlset>`;
  return new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" } });
}
