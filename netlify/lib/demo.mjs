// Données d'exemple (fictives) utilisées tant qu'aucune clé SERPAPI_KEY n'est configurée.
export const DEMO_SHOPPING = [
  { title: 'Roborock Q7 Max Aspirateur robot laveur', extracted_price: 249, rating: 4.5, reviews: 8200, source: 'Amazon.fr', immersive_product_page_token: 'demo-1' },
  { title: 'Dreame D10s Aspirateur robot', extracted_price: 229, rating: 4.4, reviews: 3100, source: 'Darty', immersive_product_page_token: 'demo-2' },
  { title: 'Ecovacs Deebot T30 Omni', extracted_price: 549, rating: 4.6, reviews: 150, source: 'Boulanger', immersive_product_page_token: 'demo-3' },
  { title: 'iRobot Roomba Combo i5', extracted_price: 299, rating: 4.1, reviews: 2400, source: 'Fnac', immersive_product_page_token: 'demo-4' },
  { title: 'Xiaomi Robot Vacuum X20+', extracted_price: 399, rating: 4.9, reviews: 14, source: 'Cdiscount', immersive_product_page_token: 'demo-5' }
];

export const DEMO_PRODUCT = {
  title: 'Roborock Q7 Max', brand: 'Roborock', rating: 4.5, reviews: 8200,
  ratings: [{ stars: 5, amount: 5300 }, { stars: 4, amount: 1600 }, { stars: 3, amount: 520 }, { stars: 2, amount: 300 }, { stars: 1, amount: 480 }],
  stores: [
    { name: 'Amazon.fr', extracted_price: 249, link: 'https://www.amazon.fr/s?k=Roborock+Q7+Max' },
    { name: 'Cdiscount', extracted_price: 259.99, link: 'https://www.cdiscount.com/search/10/roborock+q7+max.html' },
    { name: 'Boulanger', extracted_price: 279, link: 'https://www.boulanger.com/resultats?tr=roborock+q7+max' },
    { name: 'Darty', extracted_price: 299, link: 'https://www.darty.com/nav/recherche?text=roborock+q7+max' },
    { name: 'Fnac', extracted_price: 289.99, link: 'https://www.fnac.com/SearchResult/ResultList.aspx?Search=roborock+q7+max' }
  ],
  user_reviews: [
    { rating: 5, source: 'Amazon.fr', text: "Aspiration très puissante, même sur les tapis épais. L'application est claire et la cartographie précise." },
    { rating: 5, source: 'Darty', text: 'Autonomie largement suffisante pour 90 m². Très efficace sur les poils de chat.' },
    { rating: 4, source: 'Fnac', text: "Bon rapport qualité prix, l'application est simple. Un peu bruyant en mode max." },
    { rating: 5, source: 'Boulanger', text: 'Installation en 5 minutes, la prise en main est facile. Efficace.' },
    { rating: 2, source: 'Amazon.fr', text: "La serpillière est décevante : elle humidifie plus qu'elle ne lave. Il faudrait une pression ou une rotation du mop pour que ce soit vraiment efficace." },
    { rating: 1, source: 'Cdiscount', text: "Tombé en panne après 4 mois, la brosse ne tourne plus. Le service client met trois semaines à répondre, la garantie est un parcours du combattant." },
    { rating: 2, source: 'Amazon.fr', text: "S'emmêle sans arrêt dans les câbles et les franges du tapis. Dommage qu'il ne détecte pas mieux les petits obstacles, la caméra des modèles plus chers manque vraiment." },
    { rating: 2, source: 'Darty', text: "Trop bruyant pour le lancer pendant le télétravail. Un vrai mode silencieux serait bien, même au prix d'une aspiration plus faible." },
    { rating: 1, source: 'Fnac', text: "L'application perd la connexion wifi toutes les semaines et la carte est effacée après chaque mise à jour. Très frustrant." },
    { rating: 3, source: 'Boulanger', text: "Décevant sur la serpillière, le réservoir est petit et il faut le remplir à chaque passage. Le bac à poussière devrait être plus grand." },
    { rating: 2, source: 'Cdiscount', text: 'Le bac et le filtre sont pénibles à nettoyer, les cheveux s\'enroulent autour de la brosse. Il faudrait une brosse anti-enchevêtrement.' },
    { rating: 1, source: 'Amazon.fr', text: 'Colis arrivé abîmé, la station de charge était fissurée.' }
  ]
};
