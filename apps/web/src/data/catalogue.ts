// Données issues de legacy/js/data.js (catalogue officiel, prix en USD). Seront remplacées par la base de données.
export interface Product { id:number; createdAt:string; name:string; price:number; originalPrice?:number|null; discount?:number|null; department:string; category:string; image:string; images?:string[]; rating:number; reviews:number; inStock:boolean; sku:string; colors:string[]; sizes:string[]; tags:string[]; description:string; certified?:boolean; shopName?:string; shopSlug?:string; countryCode?:string|null; countryName?:string|null; city?:string|null; citySlug?:string|null; delivery?:{ zones:string|null; daysMin:number|null; daysMax:number|null; feeUsd:number|null; note:string|null }|null; [k:string]:unknown }
export const products: Product[] = [
  {
    "id": 1,
    "createdAt": "2026-02-10",
    "name": "Vinova SmartPhone Pro 12",
    "price": 650,
    "originalPrice": 950,
    "discount": 31,
    "department": "electronique",
    "category": "Smartphone",
    "image": "1511707171634-5f897ff02aa9",
    "images": [
      "1583291023438-41cef6453b1f",
      "1573920011462-eb3003086611"
    ],
    "rating": 4.5,
    "reviews": 128,
    "inStock": true,
    "sku": "E-00001",
    "colors": [
      "Noir",
      "Argent",
      "Or"
    ],
    "sizes": [
      "64Go",
      "128Go",
      "256Go"
    ],
    "tags": [
      "bestseller"
    ],
    "description": "108MP de clarté. Vitesse 5G. Batterie toute la journée. Le seul téléphone dont vous avez besoin."
  },
  {
    "id": 2,
    "createdAt": "2026-02-18",
    "name": "Audio Master Pro XR",
    "price": 256,
    "originalPrice": 320,
    "discount": 20,
    "department": "electronique",
    "category": "Audio",
    "image": "1505740420928-5e560c06d30e",
    "rating": 4.8,
    "reviews": 89,
    "inStock": true,
    "sku": "E-00127",
    "colors": [
      "Noir",
      "Blanc"
    ],
    "sizes": [],
    "tags": [
      "wireless",
      "noise-cancelling"
    ],
    "description": "40 heures d'autonomie, réduction active du bruit, un son de qualité studio pour votre quotidien."
  },
  {
    "id": 3,
    "createdAt": "2026-03-02",
    "name": "ProTab Ultra 12\"",
    "price": 489,
    "originalPrice": 599,
    "discount": 18,
    "department": "electronique",
    "category": "Tablette",
    "image": "1544244015-0df4702c2e98",
    "rating": 4.3,
    "reviews": 67,
    "inStock": true,
    "sku": "E-00203",
    "colors": [
      "Gris",
      "Argent"
    ],
    "sizes": [
      "128Go",
      "256Go"
    ],
    "tags": [
      "tablet",
      "productivity"
    ],
    "description": "Un magnifique écran de 12 pouces avec des performances puissantes, pour le travail comme pour les loisirs."
  },
  {
    "id": 4,
    "createdAt": "2026-03-14",
    "name": "StreamWatch Series 5",
    "price": 199,
    "originalPrice": 299,
    "discount": 33,
    "department": "electronique",
    "category": "Montre connectée",
    "image": "1523275335684-37898b6baf30",
    "rating": 4.6,
    "reviews": 203,
    "inStock": true,
    "sku": "E-00089",
    "colors": [
      "Noir",
      "Bleu",
      "Rouge"
    ],
    "sizes": [],
    "tags": [
      "smartwatch",
      "fitness"
    ],
    "description": "Suivez votre forme physique, restez connecté et gérez votre journée en toute simplicité."
  },
  {
    "id": 5,
    "createdAt": "2026-03-28",
    "name": "ProBook 15 Ultra",
    "price": 1249,
    "originalPrice": 1499,
    "discount": 17,
    "department": "electronique",
    "category": "Ordinateur",
    "image": "1496181133206-80ce9b88a853",
    "rating": 4.7,
    "reviews": 156,
    "inStock": true,
    "sku": "E-00089",
    "colors": [
      "Argent",
      "Gris"
    ],
    "sizes": [
      "512Go",
      "1To"
    ],
    "tags": [
      "laptop",
      "gaming"
    ],
    "description": "Intel Core i9 · RTX 4070 · 32 Go de RAM. Conçu pour les créateurs qui ne font aucun compromis."
  },
  {
    "id": 6,
    "createdAt": "2026-04-10",
    "name": "CineSound BT Speaker",
    "price": 89,
    "originalPrice": 149,
    "discount": 40,
    "department": "electronique",
    "category": "Audio",
    "image": "1608043152269-423dbba4e7e1",
    "rating": 4.2,
    "reviews": 44,
    "inStock": false,
    "sku": "E-00412",
    "colors": [
      "Noir",
      "Bleu"
    ],
    "sizes": [],
    "tags": [
      "speaker",
      "portable"
    ],
    "description": "Enceinte portable sans fil avec une qualité sonore haut de gamme."
  },
  {
    "id": 7,
    "createdAt": "2026-04-22",
    "name": "VisionCam Pro 4K",
    "price": 799,
    "originalPrice": 999,
    "discount": 20,
    "department": "electronique",
    "category": "Appareil photo",
    "image": "1516035069371-29a1b244cc32",
    "rating": 4.9,
    "reviews": 78,
    "inStock": true,
    "sku": "E-00567",
    "colors": [
      "Noir"
    ],
    "sizes": [],
    "tags": [
      "camera",
      "4k"
    ],
    "description": "Caméra vidéo 4K professionnelle pour créateurs de contenu."
  },
  {
    "id": 8,
    "createdAt": "2026-05-05",
    "name": "CinemaView 55\" OLED",
    "price": 1899,
    "originalPrice": 2399,
    "discount": 21,
    "department": "electronique",
    "category": "Télévision",
    "image": "1593359677879-a4bb92f4834b",
    "images": [
      "1738168259543-d0c58e2b91ed"
    ],
    "rating": 4.4,
    "reviews": 112,
    "inStock": true,
    "sku": "E-00634",
    "colors": [
      "Noir"
    ],
    "sizes": [
      "55\"",
      "65\""
    ],
    "tags": [
      "tv",
      "oled"
    ],
    "description": "Un superbe écran OLED de 55 pouces avec des noirs profonds et réalistes."
  },
  {
    "id": 9,
    "createdAt": "2026-07-04",
    "name": "Ciment Portland CEM I 42.5R",
    "price": 14,
    "originalPrice": 17,
    "discount": 18,
    "department": "construction",
    "category": "Ciment",
    "image": "1560435650-7ec2e17ba926",
    "rating": 4.6,
    "reviews": 52,
    "inStock": true,
    "sku": "C-00001",
    "colors": [],
    "sizes": [
      "Sac 50kg"
    ],
    "tags": [],
    "description": "Ciment gris haute résistance, idéal pour fondations, dalles et maçonnerie générale. Sac de 50 kg."
  },
  {
    "id": 10,
    "createdAt": "2026-07-05",
    "name": "Fer à béton strié 12mm",
    "price": 9,
    "originalPrice": null,
    "discount": 0,
    "department": "construction",
    "category": "Fer à béton",
    "image": "1763771420303-0f11ccf613d1",
    "rating": 4.5,
    "reviews": 31,
    "inStock": true,
    "sku": "C-00045",
    "colors": [],
    "sizes": [
      "Barre 6m",
      "Barre 12m"
    ],
    "tags": [
      "bestseller"
    ],
    "description": "Barre d'armature striée en acier, pour le renforcement des structures en béton armé."
  },
  {
    "id": 11,
    "createdAt": "2026-07-06",
    "name": "Peinture façade extérieure",
    "price": 52,
    "originalPrice": 65,
    "discount": 20,
    "department": "construction",
    "category": "Peinture",
    "image": "1561924018-4f213bdc7364",
    "rating": 4.4,
    "reviews": 28,
    "inStock": true,
    "sku": "C-00112",
    "colors": [
      "Blanc",
      "Beige",
      "Gris clair"
    ],
    "sizes": [
      "Pot 20L"
    ],
    "tags": [],
    "description": "Peinture façade résistante aux intempéries, forte couvrance, séchage rapide. Pot de 20 litres."
  },
  {
    "id": 12,
    "createdAt": "2026-07-07",
    "name": "Carrelage sol 60x60 poli",
    "price": 22,
    "originalPrice": 28,
    "discount": 21,
    "department": "construction",
    "category": "Carrelage",
    "image": "1523350165414-082d792c4bcc",
    "rating": 4.7,
    "reviews": 39,
    "inStock": true,
    "sku": "C-00178",
    "colors": [
      "Gris",
      "Beige",
      "Blanc"
    ],
    "sizes": [
      "Carton (1.44m²)"
    ],
    "tags": [
      "bestseller"
    ],
    "description": "Carrelage grès cérame poli 60x60, pour sols intérieurs résidentiels et commerciaux. Vendu au carton."
  },
  {
    "id": 13,
    "createdAt": "2026-07-06",
    "name": "Chemise coton popeline",
    "price": 24,
    "originalPrice": 32,
    "discount": 25,
    "department": "vetements",
    "category": "Chemises",
    "image": "1602810316693-3667c854239a",
    "rating": 4.5,
    "reviews": 58,
    "inStock": true,
    "sku": "V-00001",
    "colors": [
      "Bleu",
      "Blanc",
      "Noir"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL"
    ],
    "tags": [
      "bestseller"
    ],
    "description": "Chemise homme en coton popeline, coupe classique, idéale au bureau comme en soirée."
  },
  {
    "id": 14,
    "createdAt": "2026-07-07",
    "name": "Robe fluide sans manches",
    "price": 29,
    "originalPrice": null,
    "discount": 0,
    "department": "vetements",
    "category": "Robes",
    "image": "1585052201332-b8c0ce30972f",
    "rating": 4.7,
    "reviews": 46,
    "inStock": true,
    "sku": "V-00042",
    "colors": [
      "Vert",
      "Bordeaux",
      "Noir"
    ],
    "sizes": [
      "S",
      "M",
      "L"
    ],
    "tags": [],
    "description": "Robe légère sans manches, tissu fluide et confortable, parfaite pour toute la journée."
  },
  {
    "id": 15,
    "createdAt": "2026-07-08",
    "name": "Pantalon jean coupe droite",
    "price": 32,
    "originalPrice": 40,
    "discount": 20,
    "department": "vetements",
    "category": "Pantalons",
    "image": "1645380672072-43f44d5ee29d",
    "rating": 4.4,
    "reviews": 71,
    "inStock": true,
    "sku": "V-00088",
    "colors": [
      "Bleu délavé",
      "Noir"
    ],
    "sizes": [
      "38",
      "40",
      "42",
      "44"
    ],
    "tags": [
      "bestseller"
    ],
    "description": "Jean coupe droite en denim résistant, un incontournable pour toutes les occasions."
  },
  {
    "id": 16,
    "createdAt": "2026-07-09",
    "name": "Baskets urbaines confort",
    "price": 45,
    "originalPrice": 58,
    "discount": 22,
    "department": "vetements",
    "category": "Chaussures",
    "image": "1656335362192-2bc9051b1824",
    "rating": 4.6,
    "reviews": 93,
    "inStock": true,
    "sku": "V-00120",
    "colors": [
      "Blanc",
      "Gris"
    ],
    "sizes": [
      "39",
      "40",
      "41",
      "42",
      "43",
      "44"
    ],
    "tags": [],
    "description": "Baskets légères et respirantes, semelle confort pour un usage quotidien."
  },
  {
    "id": 17,
    "createdAt": "2026-07-08",
    "name": "Imprimante Laser Monochrome Pro",
    "price": 145,
    "originalPrice": 179,
    "discount": 19,
    "department": "imprimantes",
    "category": "Imprimante Laser",
    "image": "1587307307189-0354b351e9e1",
    "rating": 4.5,
    "reviews": 34,
    "inStock": true,
    "sku": "P-00001",
    "colors": [],
    "sizes": [],
    "tags": [
      "bestseller"
    ],
    "description": "Imprimante laser monochrome rapide et économique, idéale pour un usage bureautique intensif."
  },
  {
    "id": 18,
    "createdAt": "2026-07-09",
    "name": "Imprimante Jet d'encre Couleur",
    "price": 89,
    "originalPrice": 109,
    "discount": 18,
    "department": "imprimantes",
    "category": "Imprimante Jet d'encre",
    "image": "1650094980833-7373de26feb6",
    "rating": 4.3,
    "reviews": 27,
    "inStock": true,
    "sku": "P-00023",
    "colors": [],
    "sizes": [],
    "tags": [],
    "description": "Imprimante jet d'encre couleur, parfaite pour les documents et photos à la maison."
  },
  {
    "id": 19,
    "createdAt": "2026-07-10",
    "name": "Multifonction Imprimante-Scanner-Copieur",
    "price": 168,
    "originalPrice": 199,
    "discount": 16,
    "department": "imprimantes",
    "category": "Multifonction",
    "image": "1612815154858-60aa4c59eaa6",
    "rating": 4.6,
    "reviews": 51,
    "inStock": true,
    "sku": "P-00045",
    "colors": [],
    "sizes": [],
    "tags": [
      "bestseller"
    ],
    "description": "Imprime, scanne et photocopie en un seul appareil compact, avec connexion Wi-Fi."
  }
];
export const faqs: { q:string; a:string }[] = [
  {
    "q": "Comment fonctionne Mwinda Market ?",
    "a": "Mwinda Market est une place de marché panafricaine : des boutiques indépendantes y publient leurs produits et vous commandez directement auprès d'eux, avec le suivi de la plateforme."
  },
  {
    "q": "Comment passer une commande ?",
    "a": "Parcourez les produits, cliquez sur « Ajouter au panier » puis validez votre commande depuis votre compte. Vous suivez ensuite son état dans Mon compte : en attente, confirmée, expédiée, livrée."
  },
  {
    "q": "Puis-je poser une question à la boutique avant d'acheter ?",
    "a": "Oui. Sur la fiche produit, cliquez sur « Acheter » pour ouvrir une discussion avec la boutique, ou sur « Poser une question » depuis votre panier. Vous retrouvez vos échanges dans Mon compte > Mes messages."
  },
  {
    "q": "Dans quelle monnaie sont les prix ?",
    "a": "Tous les prix sont en dollars américains. L'équivalent dans la monnaie du pays choisi en haut de page est affiché à côté, à titre indicatif, d'après un taux de change actualisé régulièrement."
  },
  {
    "q": "Où livrez-vous et en combien de temps ?",
    "a": "Mwinda Market s'ouvre progressivement aux pays africains. La boutique prépare puis expédie votre commande ; les délais et les frais dépendent de la boutique et de la distance. Posez-lui la question avant de commander."
  },
  {
    "q": "Puis-je annuler ou retourner une commande ?",
    "a": "Vous pouvez annuler une commande tant que la boutique ne l'a pas confirmée. En cas d'article défectueux ou non conforme, contactez la boutique puis notre assistance dans les 7 jours suivant la réception. Voir la page Remboursement."
  },
  {
    "q": "Comment ouvrir une boutique ?",
    "a": "Rendez-vous sur « Boutique », renseignez votre boutique (pays, ville), choisissez une formule puis créez votre compte. L'équipe Mwinda Market examine chaque demande et vous prévient par e-mail de l'acceptation ou du refus."
  },
  {
    "q": "Combien coûte la vente sur Mwinda Market ?",
    "a": "Quatre formules : Gratuit (0 $, 10 produits, commission de 5 %), Essentiel (15 $ par trimestre, 50 produits, 4 %), Pro (30 $ par trimestre, 200 produits, 3 %) et Premium (45 $ par trimestre, produits illimités, 2 %, badge « Boutique certifiée »)."
  },
  {
    "q": "Pourquoi n'arrive-je pas à me connecter à mon compte ?",
    "a": "Essayez d'abord de réinitialiser votre mot de passe via le lien « Mot de passe oublié ». Si le problème persiste, videz le cache de votre navigateur et réessayez, ou écrivez-nous à contact@mwindamarket.com."
  }
];
