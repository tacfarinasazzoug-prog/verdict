// Fonction Netlify : GET /api/search?q=...&min=...&max=...&gl=fr&hl=fr
// 1) Google Shopping (via SerpApi) → liste de produits ; 2) choix du meilleur par note pondérée ;
// 3) fiche détaillée (vendeurs, prix, avis) ; 4) analyse des avis sans IA.
import { rankCandidates, analyzeReviews, ratingSplit, parseQuery } from '../lib/analyze.mjs';
import { DEMO_SHOPPING, DEMO_PRODUCT } from '../lib/demo.mjs';

const MARKETS = { fr: 'EUR', es: 'EUR', be: 'EUR', ch: 'CHF', ca: 'CAD', us: 'USD', gb: 'GBP', ma: 'MAD' };
const LANGS = ['fr', 'en', 'es'];

const json = (body, status = 200, cache = false) => new Response(JSON.stringify(body), {
  status,
  headers: {
    'content-type': 'application/json; charset=utf-8',
    // Un même produit cherché deux fois dans la journée ne consomme pas de crédit API.
    ...(cache ? { 'Netlify-CDN-Cache-Control': 'public, durable, max-age=86400, stale-while-revalidate=3600', 'Cache-Control': 'public, max-age=600' } : { 'Cache-Control': 'no-store' })
  }
});

async function serp(params, key) {
  const url = 'https://serpapi.com/search.json?' + new URLSearchParams({ ...params, api_key: key });
  const r = await fetch(url, { signal: AbortSignal.timeout(20000) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.error) throw Object.assign(new Error(d.error || 'HTTP ' + r.status), { status: r.status });
  return d;
}

const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) && n >= 0 ? n : null; };

export default async (req) => {
  const u = new URL(req.url);
  const q = (u.searchParams.get('q') || '').trim().slice(0, 120);
  const parsed = parseQuery(q);
  // Budget : les champs de prix priment ; sinon on reprend celui écrit dans la recherche (« moins de 300 € »).
  let min = num(u.searchParams.get('min')), max = num(u.searchParams.get('max'));
  if (min == null && parsed.min != null) min = parsed.min;
  if (max == null && parsed.max != null) max = parsed.max;
  const gl = MARKETS[u.searchParams.get('gl')] ? u.searchParams.get('gl') : 'fr';
  const hl = LANGS.includes(u.searchParams.get('hl')) ? u.searchParams.get('hl') : 'fr';
  if (!q) return json({ error: 'empty_query' }, 400);
  if (min != null && max != null && min > max) return json({ error: 'bad_range' }, 400);

  const key = process.env.SERPAPI_KEY;
  const demo = !key;
  try {
    // 1. Recherche des produits
    let items;
    if (demo) items = DEMO_SHOPPING;
    else {
      const p = { engine: 'google_shopping', q: parsed.clean || q, gl, hl };
      if (min != null) p.min_price = String(min);
      if (max != null) p.max_price = String(max);
      const d = await serp(p, key);
      // Google range parfois les produits par catégories (ex. « iPhone ») : on les récupère toutes.
      if (u.searchParams.get('debug') === '1') return json({ keys: Object.keys(d), sent: p.q,
        titles: Object.fromEntries(Object.entries(d).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, v.slice(0, 8).map(x => x && (x.title || (x.shopping_results ? '[' + x.shopping_results.length + ' items] ' + (x.title || '') : '')))])) });
      items = [...(d.shopping_results || []), ...(d.inline_shopping_results || []), ...(d.featured_shopping_results || []),
        ...(d.categorized_shopping_results || []).flatMap(c => c.shopping_results || c.products || [])];
    }

    // 2. Classement (note bayésienne) en respectant la fourchette de prix
    const ranked = rankCandidates(items, min, max, parsed.words);
    if (!ranked.length) return json({ error: 'no_result', demo }, 404);
    const best = ranked[0];

    // 3. Fiche détaillée : vendeurs, prix, avis
    let prod = {};
    if (demo) prod = best.immersive_product_page_token === 'demo-1' ? DEMO_PRODUCT : {
      ...DEMO_PRODUCT, title: best.title, brand: '', rating: best.rating, reviews: best.reviews,
      stores: DEMO_PRODUCT.stores.map(s => ({ ...s, link: s.link.replace(/roborock(\+|%20)?q7(\+|%20)?max/i, encodeURIComponent(best.title)), extracted_price: Math.round(best.extracted_price * s.extracted_price / 249 * 100) / 100 }))
    };
    else if (best.immersive_product_page_token) {
      const d = await serp({ engine: 'google_immersive_product', page_token: best.immersive_product_page_token, more_stores: 'true', gl, hl }, key);
      prod = d.product_results || {};
    }

    const stores = (prod.stores || [])
      .map(s => ({ name: s.name || s.title || '', price: num(s.extracted_price ?? s.extracted_total), link: /^https:\/\//.test(s.link || '') ? s.link : '' }))
      .filter(s => s.name && s.price != null)
      .sort((a, b) => a.price - b.price);
    if (!stores.length && best.extracted_price != null) stores.push({ name: best.source || '', price: best.extracted_price, link: /^https:\/\//.test(best.product_link || '') ? best.product_link : '' });

    // 4. Analyse des avis
    const analysis = analyzeReviews(prod.user_reviews || []);
    const insights = (Array.isArray(prod.top_insights) ? prod.top_insights : []).map(i => i.title).filter(Boolean).slice(0, 4);

    return json({
      demo, query: q, keywords: parsed.words, currency: MARKETS[gl], gl, priceFilter: min != null || max != null ? { min, max } : null,
      product: {
        title: prod.title || best.title, brand: prod.brand || '', rating: +(prod.rating ?? best.rating) || null,
        reviews: +(prod.reviews ?? best.reviews) || 0, thumbnail: /^https:\/\//.test(best.thumbnail || '') ? best.thumbnail : '',
        score: Math.round(best.score * 100) / 100, match: Math.round(best.rel * 100)
      },
      exact: best.rel >= (parsed.words.length <= 2 ? 1 : 0.66),
      runnerUp: ranked[1] ? { title: ranked[1].title, score: Math.round(ranked[1].score * 100) / 100 } : null,
      candidates: ranked.length,
      split: ratingSplit(prod.ratings),
      analysis, insights,
      stores,
      low: stores[0] || null, high: stores[stores.length - 1] || null,
      alternatives: ranked.slice(1, 4).map(a => ({ title: a.title, price: a.extracted_price ?? null, rating: a.rating ?? null, reviews: a.reviews ?? 0 }))
    }, 200, !demo);
  } catch (e) {
    console.error('search failed', e.message);
    return json({ error: e.status === 429 || /run out|limit/i.test(e.message) ? 'quota' : 'upstream', demo }, 502);
  }
};

export const config = { path: '/api/search' };
