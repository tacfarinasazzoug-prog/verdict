// Analyse des avis sans IA : classement des produits, regroupement des avis par thème,
// comptage, extraction des suggestions et synthèse rédigée à partir de modèles de phrases.

const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

// Thèmes : mots-clés sans accents (FR + EN, car Google agrège des avis multilingues).
export const THEMES = [
  { id: 'qualite', label: 'Qualité et durabilité', pos: 'la qualité de fabrication',
    kw: ['fragile', 'casse', 'cassé', 'plastique', 'qualite', 'defectu', 'panne', 'lache', 'durab', 'solide', 'robuste', 'finition', 'broke', 'broken', 'cheap', 'flimsy', 'stopped working', 'defect', 'build quality', 'sturdy', 'durable'] },
  { id: 'perf', label: 'Efficacité et performances', pos: "l'efficacité",
    kw: ['efficac', 'puissan', 'performan', 'lent', 'rapide', 'fonctionne mal', 'ne fonctionne', 'marche pas', 'ne marche', 'decevant', 'detect', 'coince', 'bloque', 'emmele', 'performance', 'stuck', 'tangle', 'powerful', 'weak', 'slow', 'fast', "doesn't work", 'does not work', 'works great'] },
  { id: 'fonctions', label: 'Fonctions et accessoires', pos: 'les fonctions',
    kw: ['serpill', 'accessoire', 'fonction', 'reservoir', 'option', 'mode ', 'mop', 'feature', 'accessor', 'tank'] },
  { id: 'batterie', label: 'Batterie et autonomie', pos: "l'autonomie",
    kw: ['batterie', 'autonomie', 'recharge', 'charge', 'battery', 'charging', 'battery life'] },
  { id: 'bruit', label: 'Bruit', pos: 'la discrétion',
    kw: ['bruit', 'bruyant', 'silencieu', 'siffle', 'vibr', 'noisy', 'noise', 'loud', 'quiet', 'silent'] },
  { id: 'prix', label: 'Prix et rapport qualité/prix', pos: 'le rapport qualité/prix',
    kw: ['cher ', 'trop cher', 'prix', 'rapport qualite', 'tarif', 'overpriced', 'expensive', 'price', 'value for money', 'worth'] },
  { id: 'confort', label: 'Taille, poids et confort', pos: 'le confort',
    kw: ['taille', 'lourd', 'leger', 'encombrant', 'confort', 'ergonom', 'poids', 'trop petit', 'trop grand', 'size', 'heavy', 'light', 'bulky', 'comfortable', 'uncomfortable'] },
  { id: 'appli', label: 'Application et connectivité', pos: "l'application",
    kw: ['appli', 'application', 'bluetooth', 'wifi', 'wi-fi', 'connexion', 'connecte', 'mise a jour', 'logiciel', 'firmware', 'app ', 'connect', 'pairing', 'update', 'software'] },
  { id: 'ecran', label: 'Écran et affichage', pos: "l'écran",
    kw: ['ecran', 'affichage', 'luminosite', 'display', 'screen', 'brightness'] },
  { id: 'son', label: 'Son et audio', pos: 'le son',
    kw: ['son ', 'audio', 'basses', 'micro', 'haut-parleur', 'sound', 'bass', 'microphone', 'speaker'] },
  { id: 'entretien', label: 'Entretien et nettoyage', pos: "la facilité d'entretien",
    kw: ['entretien', 'nettoy', 'filtre', 'odeur', 'cleaning', 'clean', 'filter', 'smell'] },
  { id: 'install', label: 'Notice et installation', pos: 'la prise en main',
    kw: ['notice', 'install', 'montage', "mode d'emploi", 'prise en main', 'configur', 'instructions', 'setup', 'set up', 'manual', 'easy to use', 'facile'] },
  { id: 'livraison', label: 'Livraison et emballage', pos: 'la livraison',
    kw: ['livr', 'colis', 'emballage', 'carton', 'abime', 'delivery', 'shipping', 'arrived', 'package', 'packaging'] },
  { id: 'sav', label: 'Service client et garantie', pos: 'le service client',
    kw: ['sav ', 'service client', 'service apres', 'garantie', 'rembours', 'retour', 'customer service', 'warranty', 'refund', 'support', 'return'] }
];

// Marqueurs d'un avis « constructif » : il explique ce qui manque ou propose une amélioration.
const SUGGEST = ['il faudrait', 'il manque', 'manque de', 'dommage que', 'dommage qu', 'aurait du', 'aurait pu', "j'aurais aime", 'serait bien', 'serait mieux', 'devrait', 'si seulement', 'a ameliorer', 'amelior', 'should', 'would be nice', 'wish', 'could be better', 'needs to', 'lacks', 'missing'];
const NEG_WORDS = ['decu', 'deception', 'mauvais', 'nul', 'probleme', 'panne', 'eviter', 'disappoint', 'bad', 'problem', 'issue', 'poor', 'terrible', 'waste'];

// Correspondance en début de mot : « lent » ne doit pas trouver « excellent ».
const words = t => ' ' + norm(t).replace(/[^a-z0-9']+/g, ' ') + ' ';
const themesOf = t => { const n = words(t); return THEMES.filter(th => th.kw.some(k => n.includes(' ' + norm(k)))).map(th => th.id); };
const sentences = t => String(t || '').split(/(?<=[.!?])\s+|\n+/).map(s => s.trim()).filter(s => s.length > 15);
const clip = (s, n = 220) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n).replace(/\s\S*$/, '') + '…' : s; };

// Note bayésienne : un 4,8 sur 12 avis ne doit pas battre un 4,6 sur 8 000 avis.
export function bayes(rating, reviews, m = 60, prior = 4.0) {
  const r = +rating || 0, n = +reviews || 0;
  return (r * n + prior * m) / (n + m);
}

export function inRange(price, min, max) {
  if (min == null && max == null) return true;
  if (!Number.isFinite(+price)) return false;
  return (min == null || price >= min) && (max == null || price <= max);
}

// ——— Pertinence par rapport à la recherche ———
// Mots vides FR / EN / ES : ignorés pour juger si un produit correspond à la recherche.
const STOP = new Set(('le la les un une des de du d l au aux a et ou en sur dans par pour avec qui que quoi ce cet cette ces mon ma mes je j cherche recherche veux voudrais aimerais besoin bon bonne bons bonnes meilleur meilleure meilleurs top produit modele marque pas cher prix bon marche abordable ' +
  'the an of to in on for with and or my i need want looking best good cheap product price affordable ' +
  'el los las una unos unas del para con y o mi busco quiero necesito mejor bueno buena barato precio').split(' '));
// Mots qui signalent un accessoire ou une pièce détachée plutôt que le produit lui-même.
const ACCESSORY = ['compatible', 'remplacement', 'rechange', 'accessoire', 'coque', 'housse', 'etui', 'protection ecran', 'film protecteur', 'verre trempe', 'support ', 'cable', 'chargeur', 'adaptateur', 'piece', 'kit de', 'lot de', 'filtre', 'brosse', 'sac ', 'sacs ', 'recharge', 'cartouche', 'replacement', 'spare', 'case', 'cover', 'screen protector', 'charger', 'adapter', 'repuesto', 'funda', 'cargador'];
const UNIT = '(?![\\s]*(?:w|kw|g|kg|ml|cl|l|mah|go|gb|to|tb|cm|mm|m|km|h|hz|pouces?|"|v)\\b)';
const NUMS = '(\\d+(?:[.,]\\d+)?)';
const CUR = '\\s*(?:€|euros?|eur|\\$|dollars?|£|chf|dh|mad)?';

const stem = w => (w.length > 4 ? w.replace(/(euses|euse|eux)$/, 'eu').replace(/(ives|ive|ifs|if)$/, 'if').replace(/(es|s|x|e)$/, '') : w);
// Quelques équivalents courants : un mot de la recherche est trouvé si l'un de ses équivalents est dans la fiche.
const SYN = { cafetiere: ['machine a cafe', 'expresso', 'espresso', 'coffee'], grain: ['broyeur', 'grains', 'bean'], tele: ['tv', 'television', 'televiseur'], tv: ['television', 'televiseur', 'tele'],
  televiseur: ['tv', 'television'], frigo: ['refrigerateur', 'frigidaire'], refrigerateur: ['frigo'], ordi: ['ordinateur', 'pc', 'laptop'], pc: ['ordinateur', 'laptop'], laptop: ['ordinateur portable', 'pc portable'],
  ecouteur: ['earbuds', 'intra', 'oreillette'], casque: ['headphones', 'headset'], telephone: ['smartphone', 'mobile'], smartphone: ['telephone', 'mobile'], velo: ['bike', 'vtt', 'vae'],
  silencieu: ['silence', 'quiet', 'faible bruit', 'db'], 'sans': ['wireless'], fil: ['wireless', 'bluetooth'], enfant: ['kids', 'junior', 'enfants'], chien: ['dog', 'canin'], chat: ['cat', 'felin'] };
// « I-Phone », « i phone », « Wi-Fi » : les mots coupés par un tiret ou une lettre isolée sont recollés (« iphone », « wifi »).
const toks = t => norm(t).replace(/([a-z0-9])[-‐–]+(?=[a-z0-9])/g, '$1').replace(/\b([bcf-km-np-xz])\s+(?=[a-z]{3,})/g, '$1').replace(/[^a-z0-9]+/g, ' ').split(' ').filter(Boolean);

// Lit la recherche comme une petite description : mots importants + budget éventuel (« moins de 300 € », « entre 100 et 200 »).
export function parseQuery(q) {
  let text = ' ' + norm(q) + ' ', min = null, max = null;
  const take = (re, fn) => { text = text.replace(re, (...m) => { fn(m); return ' '; }); };
  const n = v => parseFloat(String(v).replace(',', '.'));
  take(new RegExp('(?:entre|between|de|from)\\s+' + NUMS + CUR + '\\s*(?:et|and|a|-|to|y)\\s*' + NUMS + CUR + UNIT, 'g'), m => { min = n(m[1]); max = n(m[2]); });
  take(new RegExp("(?:moins de|max(?:imum)?|jusqu'?a|pas plus de|budget(?: de)?(?: max(?:imum)?)?|under|below|less than|up to|menos de|hasta|<)\\s*" + NUMS + CUR + UNIT, 'g'), m => { max = n(m[1]); });
  take(new RegExp("(?:plus de|min(?:imum)?|a partir de|au moins|over|above|more than|from|mas de|desde|>)\\s*" + NUMS + CUR + UNIT, 'g'), m => { min = n(m[1]); });
  take(new RegExp(NUMS + '\\s*(?:€|euros?|eur|\\$|£)(?:\\s*max(?:imum)?)?', 'g'), m => { if (max == null) max = n(m[1]); });
  const words = toks(text).filter(w => !STOP.has(w) && (w.length > 1 || /\d/.test(w)));
  return { words: [...new Set(words)], min, max, clean: words.join(' ') };
}

// Part des mots de la recherche retrouvés dans le titre, l'extrait et les caractéristiques du produit.
export function relevance(item, words) {
  if (!words.length) return 1;
  const hay = toks([item.title, item.snippet, item.product_description, ...(Array.isArray(item.extensions) ? item.extensions : [])].filter(Boolean).join(' '));
  const set = new Set(hay), joined = ' ' + hay.join(' ') + ' ', glued = hay.join('');
  let got = 0, total = 0;
  for (const w of words) {
    const weight = /\d/.test(w) ? 2 : 1; total += weight;
    let ok;
    if (/\d/.test(w)) ok = set.has(w) || glued.includes(w);          // référence ou chiffre : correspondance exacte (« s23 », « 128go »)
    else {
      const s = stem(w);
      ok = hay.some(h => h.startsWith(s) || stem(h) === s) || joined.includes(' ' + w + ' ')
        || (SYN[s] || SYN[w] || []).some(x => joined.includes(' ' + x) || hay.some(h => stem(h) === stem(x)));
    }
    if (ok) got += weight;
  }
  return got / total;
}

const isAccessory = (item, words) => {
  const t = ' ' + toks(item.title).join(' ') + ' ';
  return ACCESSORY.some(a => t.includes(' ' + a) && !words.some(w => a.trim().startsWith(stem(w))));
};

export function rankCandidates(items, min, max, words = []) {
  const pool = items
    .filter(p => p && p.title && inRange(p.extracted_price, min, max))
    .map((p, i) => ({ ...p, rel: relevance(p, words), acc: isAccessory(p, words), pos: Number.isFinite(+p.position) ? +p.position : i + 1 }));
  if (!pool.length) return [];
  // Seuil : tous les mots pour une recherche courte, au moins 2/3 pour une description plus longue.
  const need = words.length <= 2 ? 1 : 0.66;
  let keep = pool.filter(p => p.rel >= need && !p.acc);
  if (!keep.length) keep = pool.filter(p => p.rel >= need);
  if (!keep.length) {
    // Rien ne correspond assez : on garde les plus proches, dans l'ordre de pertinence de Google plutôt que par la seule note.
    const best = Math.max(...pool.map(p => p.rel));
    if (best === 0) return [];                       // aucun mot retrouvé : mieux vaut « aucun résultat » qu'un produit hors sujet
    keep = pool.filter(p => p.rel === best).sort((a, b) => a.pos - b.pos).slice(0, 5);
    return keep.map((p, i) => ({ ...p, score: bayes(p.rating, p.reviews) * (0.75 + 0.25 * p.rel) - i * 0.15 })).sort((a, b) => b.score - a.score)
      .filter((p, i, arr) => arr.findIndex(o => toks(o.title).join(' ') === toks(p.title).join(' ')) === i);
  }
  return keep
    .map(p => ({ ...p, score: bayes(p.rating, p.reviews) * (0.75 + 0.25 * p.rel) - Math.min(p.pos, 40) * 0.002 }))
    .sort((a, b) => b.score - a.score)
    // Un même produit proposé par plusieurs vendeurs n'apparaît qu'une fois.
    .filter((p, i, arr) => arr.findIndex(o => toks(o.title).join(' ') === toks(p.title).join(' ')) === i);
}

export function analyzeReviews(reviews) {
  const list = (reviews || []).filter(r => r && (r.text || r.title));
  const neg = [], pos = [];
  for (const r of list) {
    const text = [r.title, r.text].filter(Boolean).join('. ');
    const n = norm(text);
    const rating = +r.rating;
    const isNeg = rating ? rating <= 2 || (rating === 3 && NEG_WORDS.some(w => n.includes(w))) : NEG_WORDS.some(w => n.includes(w));
    const item = { text, rating: rating || null, source: r.source || '', date: r.date || '', themes: themesOf(text),
      constructive: n.length >= 80 || SUGGEST.some(w => n.includes(w)) };
    (isNeg ? neg : rating >= 4 ? pos : []).push(item);
  }

  const group = (arr) => {
    const map = new Map();
    for (const r of arr) for (const id of (r.themes.length ? r.themes : ['autre'])) {
      if (!map.has(id)) map.set(id, []);
      map.get(id).push(r);
    }
    return map;
  };

  const negMap = group(neg);
  const used = new Set(), shown = new Set();
  const negatives = [...negMap.entries()].map(([id, rs]) => ({ id, rs, count: rs.length,
      constructive: rs.filter(r => r.constructive).sort((a, b) => b.text.length - a.text.length) }))
    .sort((a, b) => (a.id === 'autre') - (b.id === 'autre') || b.count - a.count || b.constructive.length - a.constructive.length)
    .map(({ id, rs, count, constructive }) => {
      // Une suggestion n'est montrée qu'une fois, sous le premier thème où elle apparaît.
      let suggestion = '';
      for (const r of constructive) {
        const s = sentences(r.text).find(x => SUGGEST.some(w => norm(x).includes(w)) && !used.has(x));
        if (s) { used.add(s); suggestion = clip(s, 180); break; }
      }
      // Un même avis n'est cité qu'une fois, sous le premier thème qui le concerne.
      const fresh = (constructive.length ? constructive : rs).filter(r => !shown.has(r));
      const ex = (fresh.length ? fresh : rs).slice(0, 2); ex.forEach(r => shown.add(r));
      return { id, count, constructive: constructive.length, suggestion,
        examples: ex.map(r => ({ text: clip(r.text), rating: r.rating, source: r.source })) };
    });

  const posMap = group(pos);
  const positives = [...posMap.entries()].filter(([id]) => id !== 'autre')
    .map(([id, rs]) => ({ id, count: rs.length }))
    .sort((a, b) => b.count - a.count);

  return { analysed: list.length, negCount: neg.length, posCount: pos.length,
    constructiveCount: neg.filter(r => r.constructive).length, negatives, positives };
}

// Répartition des notes (1 à 5 étoiles) en pourcentages.
export function ratingSplit(ratings) {
  const tot = (ratings || []).reduce((s, r) => s + (+r.amount || 0), 0);
  if (!tot) return null;
  const sum = f => ratings.filter(f).reduce((s, r) => s + (+r.amount || 0), 0);
  return { total: tot, good: Math.round(sum(r => r.stars >= 4) / tot * 100), bad: Math.round(sum(r => r.stars <= 2) / tot * 100),
    bars: [5, 4, 3, 2, 1].map(st => { const r = ratings.find(x => +x.stars === st); return { stars: st, pct: r ? Math.round(r.amount / tot * 100) : 0 }; }) };
}
