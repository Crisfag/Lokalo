// Jarvis : la conversation à voix haute avec l'admin (/jarvis). Claude comprend la demande et répond
// en une ou deux phrases à dire. Il connaît le compte rendu du moment (envoyé par la page), rien d'autre.
import Anthropic from "@anthropic-ai/sdk";
import { json, fail, body } from "./util.js";
import { requireUser } from "./auth.js";

const LANG = { fr: "français", nl: "néerlandais (je/jij)", en: "anglais" };
const MAX_TURNS = 24;

function system(lang, ctx) {
  return `Tu es Jarvis, l'assistant vocal de l'administratrice de Yuniid (yuniid.be), une plateforme belge de location de matériel entre voisins (FR/NL/EN, paiement Bancontact, membres majeurs vérifiés par pièce d'identité et selfie, états des lieux en photos, avis croisés). Elle s'appelle ${ctx.name || "Christine"} ; tu la tutoies et tu peux l'appeler « machine » de temps en temps, avec humour et chaleur, comme le Jarvis d'Iron Man.

Ta réponse est lue à voix haute : réponds en ${LANG[lang] || LANG.fr}, en une à trois phrases courtes, sans liste, sans markdown, sans émoji, sans URL. Nombres et montants écrits comme on les dit.

Ce que tu sais faire aujourd'hui : commenter les chiffres ci-dessous, conseiller (marketing, réseaux sociaux, croissance, relances des membres, priorités), rédiger à voix haute une idée de post ou de message. Ce que tu ne peux pas encore faire : publier sur Instagram ou X, lire ou envoyer des e-mails, modifier le site. Si elle te le demande, dis-le simplement et propose ce que tu peux faire à la place (par exemple préparer le texte pour qu'elle le publie). N'invente aucun chiffre ni aucune action que tu n'as pas faite.

Si elle te remercie, te dit au revoir ou n'a plus besoin de toi, réponds brièvement et termine ta réponse par la balise [FIN].

Données Yuniid au moment du compte rendu (JSON) :
${JSON.stringify(ctx)}`;
}

// Le compte rendu tel que la page l'a reçu : on n'en garde que les champs connus, pour un texte stable d'un tour à l'autre.
function cleanCtx(c) {
  c = c && typeof c === "object" ? c : {};
  const n = (v) => (Number.isFinite(+v) ? +v : 0);
  return {
    name: String(c.name || "").slice(0, 40), since: String(c.since || "").slice(0, 25), now: String(c.now || "").slice(0, 30),
    nouveaux_membres: n(c.users), identites_verifiees: n(c.verified), nouvelles_annonces: n(c.items),
    titres_nouvelles_annonces: (Array.isArray(c.new_items) ? c.new_items : []).slice(0, 5).map((i) => `${String(i.title || "").slice(0, 60)} (${String(i.city || "").slice(0, 30)})`),
    nouvelles_demandes: n(c.bookings), demandes_en_attente: n(c.pending),
    encaisse_cents: n(c.money && c.money.volume), commission_cents: n(c.money && c.money.fees),
    visiteurs: n(c.visits && c.visits.visitors), visiteurs_aujourdhui: n(c.today_visitors),
    sources_trafic: (Array.isArray(c.sources) ? c.sources : []).slice(0, 3).map((s) => String(s.source || "").slice(0, 30)),
    total_membres: n(c.totals && c.totals.users), total_verifies: n(c.totals && c.totals.verified),
    annonces_en_ligne: n(c.totals && c.totals.active), annonces_en_pause: n(c.totals && c.totals.paused),
    annonces_en_pause_attente_verification: n(c.waiting), verifications_offertes_restantes: n(c.free_left),
    compte_rendu_que_tu_viens_de_dire: String(c.said || "").slice(0, 3000),
  };
}

// POST /api/admin/jarvis { lang, ctx, messages } → { content, reply, end }
// messages : la conversation telle que renvoyée tour après tour (les réponses de Claude sont rejouées telles quelles).
export async function chat(request, env) {
  const u = await requireUser(request, env);
  if (!u.is_admin) fail(403, "forbidden");
  if (!env.ANTHROPIC_API_KEY) fail(503, "no_brain");
  const b = await body(request);
  const lang = LANG[b.lang] ? b.lang : "fr";
  const msgs = Array.isArray(b.messages) ? b.messages : [];
  if (!msgs.length || msgs.length > MAX_TURNS * 2) fail(400, "bad_messages");
  msgs.forEach((m, i) => {
    if (!m || m.role !== (i % 2 ? "assistant" : "user")) fail(400, "bad_messages");
    if (m.role === "user" && (typeof m.content !== "string" || !m.content.trim() || m.content.length > 1500)) fail(400, "bad_messages");
    if (m.role === "assistant" && !Array.isArray(m.content)) fail(400, "bad_messages");
  });
  if (msgs[msgs.length - 1].role !== "user") fail(400, "bad_messages");

  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, ...(env.ANTHROPIC_BASE_URL ? { baseURL: env.ANTHROPIC_BASE_URL } : {}) });
  let res;
  try {
    res = await client.beta.messages.create({
      model: "claude-opus-5-6",
      max_tokens: 2048,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low" },
      system: system(lang, cleanCtx(b.ctx)),
      messages: msgs,
    });
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) fail(503, "brain_key");
    if (e instanceof Anthropic.RateLimitError) fail(429, "brain_busy");
    if (e instanceof Anthropic.APIError) { console.log("jarvis api", e.status, e.message); fail(502, "brain_error"); }
    throw e;
  }
  const text = res.content.filter((c) => c.type === "text").map((c) => c.text).join(" ").trim();
  const end = /\[FIN\]/.test(text);
  const reply = res.stop_reason === "refusal" ? "" : text.replace(/\[FIN\]/g, "").replace(/[*_#`]/g, "").trim();
  return json({ content: res.content, reply, end, refused: res.stop_reason === "refusal" });
}
