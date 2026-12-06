# Verdict

Plateforme web qui trouve **le meilleur produit selon les avis clients**, résume ce qu'en disent les acheteurs, regroupe et compte les avis négatifs constructifs, et affiche le prix le plus bas et le plus haut chez les différents vendeurs.

- Fonctionne sur téléphone et ordinateur.
- 4 langues : français, anglais, espagnol, tamazight (tifinagh).
- Aucune IA : l'analyse des avis est faite par le code (`netlify/lib/analyze.mjs`).
- Les données (produits, avis, vendeurs, prix) viennent de Google Shopping via **SerpApi**.

## Mise en ligne sur Netlify (environ 10 minutes)

### 1. Créer une clé SerpApi
1. Créez un compte gratuit sur <https://serpapi.com>.
2. Copiez votre **API key** (page *Dashboard*).
   Le plan gratuit donne 250 recherches/mois. **Une recherche sur le site consomme 2 crédits**, soit environ 125 recherches par mois. Les recherches identiques sont mises en cache 24 h par Netlify et ne consomment rien.

### 2. Déployer
Les sites Netlify qui contiennent des *fonctions* (le petit serveur `/api/search`) ne peuvent pas être publiés par simple glisser-déposer. Il faut passer par GitHub (recommandé) ou par l'outil en ligne de commande.

**Option A : GitHub (recommandé)**
1. Créez un dépôt sur GitHub et déposez-y tout le contenu de ce dossier.
2. Sur <https://app.netlify.com> : *Add new site* → *Import an existing project* → GitHub → choisissez le dépôt.
3. Laissez les réglages proposés (ils viennent de `netlify.toml`) et cliquez *Deploy*.

**Option B : ligne de commande**
```bash
npm install -g netlify-cli
netlify login
netlify deploy --prod
```

### 3. Ajouter la clé
Sur Netlify : *Site configuration* → *Environment variables* → *Add a variable*
- Nom : `SERPAPI_KEY`
- Valeur : votre clé SerpApi

Puis *Deploys* → *Trigger deploy* → *Deploy site*.
Sans clé, le site fonctionne en **mode démonstration** avec des données d'exemple (bandeau jaune).

## Tester sur votre ordinateur
```bash
npm install -g netlify-cli
cp .env.example .env      # puis collez votre clé dans .env
netlify dev               # ouvre http://localhost:8888
```

## Comment ça marche
1. **Recherche** : Google Shopping (pays et langue choisis), filtré par la fourchette de prix si elle est remplie.
2. **Choix du meilleur produit** : note pondérée par le nombre d'avis (note bayésienne). Un 4,9 sur 14 avis ne bat pas un 4,5 sur 8 000.
3. **Fiche détaillée** : vendeurs, prix et avis clients du produit retenu.
4. **Analyse des avis** :
   - avis négatifs = 1 ou 2 étoiles, ou 3 étoiles avec des mots négatifs ;
   - regroupement en 14 thèmes (qualité, bruit, batterie, SAV…) par mots-clés en français et en anglais ;
   - un avis est **constructif** s'il est détaillé ou s'il contient une suggestion (« il faudrait », « dommage que », « should »…) ;
   - la phrase de suggestion la plus parlante est affichée dans « Ce qu'ils demandent ».
5. **Synthèse** : rédigée dans la langue choisie à partir des chiffres (répartition des notes, thèmes appréciés, reproches les plus fréquents).

À savoir : Google Shopping fournit un **échantillon** des avis les plus récents ou pertinents (pas les milliers d'avis complets). Les comptes par thème portent sur cet échantillon. La répartition des étoiles, elle, porte sur l'ensemble des notes.

## Personnaliser
| Quoi | Où |
|---|---|
| Textes et traductions | `public/i18n.js` |
| Thèmes et mots-clés des avis | `netlify/lib/analyze.mjs` (`THEMES`) |
| Pays proposés | `MARKETS` dans `public/index.html` et `netlify/functions/search.mjs` |
| Couleurs pastel | variables en haut de `public/index.html` |
| Signature « By Tac » | classe `.sig` dans `public/index.html` |

La traduction en tamazight (tifinagh) est à faire relire par un locuteur natif avant la mise en ligne.

## Structure
```
public/index.html            page (interface, design pastel futuriste)
public/i18n.js               traductions FR / EN / ES / ⵜⴰⵎⴰⵣⵉⵖⵜ
netlify/functions/search.mjs API /api/search (appelle SerpApi)
netlify/lib/analyze.mjs      classement et analyse des avis
netlify/lib/demo.mjs         données d'exemple (mode démo)
netlify.toml                 configuration Netlify
```
