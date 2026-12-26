/* Abri — fiches « Éléments vitaux » (eau, nourriture, feu, abri & chaleur, hygiène & santé).
   Contrat : Abri.guides.registerCategory(...) puis Abri.guides.registerSheet(...).
   Aucun accès au DOM au chargement. */
(function (root) {
  'use strict';
  const Abri = root.Abri;
  if (!Abri || !Abri.guides) return;

  /* ---------- Catégories ---------- */
  Abri.guides.registerCategory({
    id: 'eau',
    title: 'Eau',
    icon: 'drop',
    blurb: 'Trouver, purifier et stocker l’eau de boisson.',
    order: 10
  });

  Abri.guides.registerCategory({
    id: 'nourriture',
    title: 'Nourriture',
    icon: 'leaf',
    blurb: 'Conserver les aliments et constituer des réserves.',
    order: 20
  });

  Abri.guides.registerCategory({
    id: 'feu',
    title: 'Feu & énergie',
    icon: 'flame',
    blurb: 'Faire du feu en sécurité et économiser l’électricité.',
    order: 30
  });

  Abri.guides.registerCategory({
    id: 'abri',
    title: 'Abri & chaleur',
    icon: 'home',
    blurb: 'Se protéger du froid, de la chaleur et organiser un abri.',
    order: 40
  });

  Abri.guides.registerCategory({
    id: 'hygiene',
    title: 'Hygiène & santé',
    icon: 'heart',
    blurb: 'Garder l’hygiène, préparer une trousse et soutenir le moral.',
    order: 50
  });

  /* Le lien vers la fiche « premiers-gestes » (volet catastrophes & société)
     n’apparaît que lorsque cette fiche est enregistrée : la visionneuse masque
     de toute façon les liens inconnus, et l’on évite ainsi un lien mort. */
  function fiche(sheet) {
    const ids = Array.isArray(sheet.related) ? sheet.related.slice() : [];
    Object.defineProperty(sheet, 'related', {
      enumerable: true,
      configurable: true,
      get: function () {
        const guides = Abri.guides;
        if (!guides || typeof guides.getSheet !== 'function') return ids.slice();
        return ids.filter(function (id) {
          return id !== 'premiers-gestes' || !!guides.getSheet(id);
        });
      }
    });
    return sheet;
  }

  /* ======================================================================
     EAU
     ====================================================================== */

  Abri.guides.registerSheet(fiche({
    id: 'purifier-eau',
    category: 'eau',
    title: 'Purifier l’eau',
    summary: 'Rendre l’eau propre à la boisson par l’ébullition, l’eau de Javel, un filtre, les UV ou la distillation, en connaissant les limites de chaque méthode.',
    level: 'essentiel',
    minutes: 7,
    keywords: ['eau', 'potable', 'bouillir', 'ébullition', 'javel', 'chlore', 'filtre', 'uv', 'distillation', 'désinfection'],
    keyPoints: [
      'Faire bouillir l’eau à gros bouillons au moins 1 minute (3 minutes au-dessus de 2 000 m) est la méthode la plus sûre contre les microbes.',
      'L’eau de Javel ne s’utilise que si l’étiquette indique la concentration en chlore actif, sur une eau claire préalablement filtrée, avec un temps de contact respecté.',
      'Les filtres et les lampes UV n’éliminent pas tout et exigent une eau claire ; aucun traitement ne retire une pollution chimique connue.',
      'En cas de consigne préfectorale ou sanitaire, suivez-la à la lettre et ne buvez jamais une eau non traitée dont la qualité est douteuse.'
    ],
    sections: [
      {
        heading: 'Avant de commencer : clarifier l’eau',
        text: 'Une eau trouble protège les microbes et gêne l’action des désinfectants. Retirez d’abord les particules visibles, sans jamais considérer que cette étape suffit à rendre l’eau potable.',
        bullets: [
          'Laissez reposer l’eau quelques heures dans un récipient propre, puis prélevez l’eau claire du dessus.',
          'Filtrez-la à travers un linge propre, un filtre à café ou un filtre à bougie rincé.',
          'Jetez l’eau qui présente une couleur, une odeur ou des traces anormales (huile, produits chimiques, algues).',
          'Si une pollution chimique ou radiologique est suspectée, ne vous contentez pas de filtrer ou de faire bouillir : suivez les consignes des autorités.'
        ]
      },
      {
        heading: 'Faire bouillir : la méthode de référence',
        text: 'L’ébullition détruit les bactéries, les virus et les parasites responsables des maladies liées à l’eau. C’est la méthode à privilégier dès que vous avez de l’énergie pour chauffer.',
        steps: [
          { title: 'Utiliser un récipient propre', text: 'Prenez une casserole ou une bouilloire réservée à l’eau de boisson.' },
          { title: 'Porter à gros bouillons', text: 'Attendez les grosses bulles qui remontent à la surface, pas seulement les premiers frémissements.' },
          { title: 'Maintenir l’ébullition', text: 'Comptez 1 minute à gros bouillons. Au-dessus de 2 000 m d’altitude, comptez 3 minutes. Si les autorités sanitaires locales recommandent 5 minutes, appliquez leur consigne.' },
          { title: 'Refroidir couvert', text: 'Laissez refroidir dans le récipient propre et couvert, à l’abri des poussières et des insectes.' },
          { title: 'Stocker proprement', text: 'Transvasez dans un récipient alimentaire désinfecté et fermé. Consommez cette eau dans les 48 heures, au frais si possible.' }
        ],
        callout: {
          tone: 'info',
          title: 'Goût et conservation',
          text: 'Verser l’eau refroidie d’un récipient propre à un autre l’aère et améliore son goût. Une eau bouillie ne se garde pas indéfiniment : au-delà de 48 heures, refaites bouillir ou traitez à nouveau.'
        }
      },
      {
        heading: 'Désinfecter à l’eau de Javel',
        text: 'L’eau de Javel est un recours possible lorsque l’ébullition est impossible et que l’eau est claire. La dose dépend de la concentration en chlore actif inscrite sur l’étiquette : ne l’estimez jamais au hasard. Utilisez uniquement une eau de Javel non parfumée, sans additif, destinée à l’eau de boisson, et suivez le calculateur de l’outil Eau (#/eau).',
        steps: [
          { title: 'Lire l’étiquette', text: 'Repérez la concentration en chlore actif (par exemple 2,6 % ou 9,6 %) et vérifiez que le flacon n’est pas périmé.' },
          { title: 'Filtrer l’eau', text: 'L’eau doit être claire. Une eau trouble ou colorée ne doit pas être javellisée sans filtration préalable.' },
          { title: 'Doser avec précision', text: 'Ajoutez la quantité de Javel calculée pour votre volume d’eau et votre concentration, mélangez puis couvrez.' },
          { title: 'Laisser agir au moins 30 minutes', text: 'L’eau doit dégager une légère odeur de chlore. Si ce n’est pas le cas à la fin du temps de contact, ne la buvez pas et préférez un autre traitement.' },
          { title: 'Consommer rapidement', text: 'Stockez dans un récipient propre et fermé, à l’abri de la lumière, et consommez dans les 48 heures.' }
        ],
        callout: {
          tone: 'danger',
          title: 'Javel : précautions absolues',
          text: 'Jamais d’eau de Javel parfumée, contenant un additif ou un désodorisant. Jamais sur une eau trouble non filtrée. Ne mélangez jamais la Javel avec un acide, de l’ammoniaque, de l’eau oxygénée ou un autre produit ménager : des gaz toxiques peuvent se former. La Javel ne détruit pas certains parasites (Cryptosporidium) et le dosage à la goutte reste imprécis.'
        }
      },
      {
        heading: 'Filtres, UV et distillation',
        text: 'Ces méthodes complètent l’ébullition mais ne conviennent pas à toutes les eaux. N’utilisez que du matériel prévu pour rendre l’eau potable et respectez sa notice.',
        table: {
          head: ['Méthode', 'Ce qu’elle élimine', 'Efficacité et limites'],
          rows: [
            ['Ébullition', 'Bactéries, virus, parasites', 'Très élevée ; ne retire ni les sels, ni les métaux, ni les pesticides.'],
            ['Eau de Javel', 'Bactéries, virus', 'Élevée sur eau claire ; moins efficace sur certains parasites, goût, dosage délicat.'],
            ['Filtre céramique ou à bougie', 'Bactéries, parasites, particules', 'Bonne ; n’élimine pas les virus ; entretien régulier, débit lent.'],
            ['Lampe UV', 'Bactéries, virus, parasites', 'Bonne si l’eau est claire et peu trouble ; exige une filtration préalable ; pas d’effet rémanent.'],
            ['Distillation', 'Microbes, sels, métaux lourds', 'Élevée ; consomme beaucoup d’énergie ; certains composés volatils peuvent passer avec la vapeur.']
          ]
        },
        bullets: [
          'Un filtre à charbon actif améliore le goût mais ne désinfecte pas une eau contaminée.',
          'Les pastilles ou produits chlorés du commerce doivent être utilisés selon la notice et le volume indiqué.',
          'Pour vous aider à choisir et calculer une dose, ouvrez l’outil Eau (#/eau).'
        ]
      }
    ],
    warnings: [
      'Ne buvez jamais une eau de surface, une eau de pluie ou une eau de puits non contrôlée sans l’avoir traitée : elle peut contenir des microbes, des pesticides ou des métaux.',
      'L’eau de Javel doit indiquer sa concentration en chlore actif ; ne donnez jamais de dose au hasard et ne l’utilisez jamais sur une eau trouble non filtrée.',
      'L’ébullition et les désinfectants ne débarrassent pas l’eau d’une pollution chimique ou radiologique : suivez les consignes des autorités.',
      'Ces rappels ne remplacent pas les consignes sanitaires locales ni un avis médical. Consultez un professionnel de santé en cas de diarrhée, vomissements ou fièvre après avoir consommé une eau douteuse.'
    ],
    sources: [
      'Santé publique France — Recommandations sanitaires pour les usages de l’eau potable en situation de crise (2024)',
      'Organisation mondiale de la santé — Directives relatives à la qualité de l’eau de boisson (4e édition, 2022)',
      'Agence nationale de sécurité sanitaire de l’alimentation, de l’environnement et du travail (ANSES) — Avis sur les procédés de désinfection de l’eau en situation d’urgence (2015)'
    ],
    related: ['stocker-eau', 'trouver-eau']
  }));

  Abri.guides.registerSheet(fiche({
    id: 'stocker-eau',
    category: 'eau',
    title: 'Stocker l’eau',
    summary: 'Constituer une réserve d’eau potable, choisir les bons récipients et respecter les durées de conservation pour qu’elle reste saine.',
    level: 'essentiel',
    minutes: 5,
    keywords: ['eau', 'stockage', 'réserve', 'bouteille', 'bidon', 'rotation', 'conservation'],
    keyPoints: [
      'Comptez au moins 6 litres d’eau potable par personne pour 72 heures, davantage si vous pouvez.',
      'Stockez l’eau dans des récipients alimentaires propres, fermés, à l’abri de la lumière et de la chaleur.',
      'L’eau du robinet mise en bouteille se conserve 24 à 48 heures au frais ; une eau traitée ou une bouteille ouverte ne se garde pas indéfiniment.',
      'Faites tourner les stocks, notez les dates et vérifiez la réserve deux fois par an.'
    ],
    sections: [
      {
        heading: 'Combien d’eau prévoir',
        text: 'Le kit d’urgence officiel retient 6 litres d’eau potable par personne, en bouteilles, pour les premières 72 heures. Pour une autonomie plus longue, prévoyez au moins 3 litres par personne et par jour (boisson et hygiène de base), et jusqu’à 5 litres pour le confort.',
        bullets: [
          'Pour 72 heures : 6 litres par personne, répartis dans des bouteilles faciles à transporter.',
          'Pour deux semaines : prévoyez plusieurs dizaines de litres, sans oublier l’eau nécessaire à la cuisine et à l’hygiène.',
          'Ajoutez les besoins des nourrissons, des personnes malades et des animaux.',
          'Utilisez le calculateur de l’outil Eau (#/eau) pour ajuster les quantités à votre foyer.'
        ]
      },
      {
        heading: 'Choisir de bons récipients',
        text: 'Un contenant non alimentaire ou mal rincé peut contaminer toute une réserve. Préférez les emballages prévus pour l’eau et les récipients alimentaires à ouverture étroite.',
        bullets: [
          'Bouteilles d’eau du commerce, bidons alimentaires neufs ou jerricans réservés exclusivement à l’eau.',
          'Évitez les bidons ayant contenu des produits ménagers, des pesticides ou du carburant.',
          'Choisissez des contenants opaques ou stockés dans un local sombre : la lumière dégrade la qualité de l’eau et favorise les dépôts.',
          'Avant réutilisation, lavez à l’eau et au savon, rincez abondamment à l’eau claire et laissez sécher complètement à l’air.',
          'Étiquetez chaque récipient avec la date de remplissage ou de traitement.'
        ]
      },
      {
        heading: 'Durées de conservation et rotation',
        text: 'Toutes les eaux ne se gardent pas aussi longtemps. Une eau rendue potable chez soi n’a pas la stabilité d’une bouteille industrielle scellée.',
        bullets: [
          'Eau du robinet mise en bouteille : conservez-la au frais (idéalement au réfrigérateur) dans un récipient propre et fermé, et consommez-la dans les 24 à 48 heures.',
          'Eau traitée à la maison (ébullition ou Javel) : 48 heures au maximum dans un récipient propre, fermé et à l’abri de la chaleur.',
          'Eau en bouteille non ouverte : respectez la date limite indiquée et stockez-la à l’abri du soleil et de la chaleur.',
          'Au-delà du délai, ne consommez pas l’eau telle quelle : refaites bouillir ou traitez-la à nouveau.',
          'Faites tourner la réserve : consommez d’abord les dates les plus proches et remplacez immédiatement ce que vous avez utilisé.'
        ]
      },
      {
        heading: 'Où et comment ranger la réserve',
        callout: {
          tone: 'warn',
          title: 'À ne pas faire',
          text: 'Ne stockez jamais l’eau au sol dans une cave inondable, en plein soleil, près d’un produit chimique ou dans un récipient ouvert. Ne laissez pas une bouteille entamée traîner à température ambiante : buvez-la rapidement ou mettez-la au frais.'
        },
        bullets: [
          'Placez les bouteilles dans un endroit frais, sec, sombre et hors de portée des rongeurs.',
          'Surélever les contenants du sol et ne les rangez pas contre des produits ménagers ou des pesticides.',
          'Rangez les bouteilles les plus anciennes devant et les nouvelles derrière.',
          'Vérifiez deux fois par an l’état des bouteilles, les dates et l’absence de fuite ou d’odeur suspecte.',
          'Jetez toute eau trouble, colorée ou malodorante, ou dont le récipient s’est ouvert.'
        ]
      }
    ],
    warnings: [
      'Une eau stockée trop longtemps ou à la chaleur peut se dégrader même si elle restait potable au départ.',
      'Ne stockez jamais d’eau dans un récipient ayant contenu un produit chimique.',
      'L’eau de pluie, de rivière ou de puits non traitée ne doit jamais être bue, même conservée dans un contenant propre.',
      'Ces repères ne remplacent pas les consignes de votre distributeur d’eau ou des autorités sanitaires.'
    ],
    sources: [
      'Ministère de la Santé — Recommandations sanitaires pour les usages de l’eau potable en situation de crise (2024)',
      'Agence nationale de sécurité sanitaire de l’alimentation, de l’environnement et du travail (ANSES) — Bonnes pratiques pour la consommation d’eau potable (2020)',
      'Sécurité civile — Kit d’urgence 72 h'
    ],
    related: ['purifier-eau', 'trouver-eau', 'reserves-alimentaires']
  }));

  Abri.guides.registerSheet(fiche({
    id: 'trouver-eau',
    category: 'eau',
    title: 'Trouver de l’eau',
    summary: 'Repérer des sources d’eau utilisables, comprendre ce que l’on peut récolter (pluie, rosée, neige) et savoir quelles eaux ne doivent jamais être bues telles quelles.',
    level: 'essentiel',
    minutes: 6,
    keywords: ['eau', 'source', 'pluie', 'rosée', 'neige', 'puits', 'rivière', 'récupération'],
    keyPoints: [
      'Toute eau de source, de pluie, de rivière ou de puits doit être considérée comme non potable avant traitement.',
      'L’eau de pluie récupérée est impropre à la boisson, à la cuisson et à l’hygiène corporelle selon la réglementation française.',
      'La neige et la glace peuvent fournir de l’eau après fonte, mais elles ne dispensent pas d’un traitement.',
      'La rosée et la condensation ne donnent que de petites quantités : elles dépannent mais ne remplacent pas une réserve organisée.'
    ],
    sections: [
      {
        heading: 'Sources d’appoint',
        text: 'En cas de coupure, vous pouvez récolter de l’eau à condition de la stocker dans un récipient propre et de la traiter avant tout usage alimentaire.',
        bullets: [
          'Pluie : récupérez-la dans un récipient propre, idéalement après les premières minutes de pluie. En France, l’eau de pluie récupérée est réservée à certains usages domestiques (arrosage, lavage des sols, chasses d’eau) et ne doit jamais être bue, utilisée pour cuisiner, laver la vaisselle ou faire sa toilette.',
          'Rosée : tôt le matin, posez un linge propre sur l’herbe non traitée, puis essorez-le au-dessus d’un récipient propre. Filtrez et désinfectez ensuite l’eau obtenue.',
          'Neige et glace : récoltez uniquement de la neige ou de la glace propre, loin des routes, des champs traités et des surfaces polluées. Faites-la fondre doucement dans un récipient propre. Ne mangez pas la neige pour vous hydrater : elle refroidit le corps.',
          'Condensation : une bâche propre tendue ou un récipient placé à l’ombre peut recueillir quelques gouttes. Cette quantité reste faible et ne convient pas à un foyer.'
        ]
      },
      {
        heading: 'Repérer une source naturelle',
        text: 'Privilégiez toujours une eau courante en amont des habitations, des élevages et des rejets visibles. Une eau limpide n’est pas pour autant potable.',
        bullets: [
          'Source ou ruisseau : prélevez en amont, dans un récipient propre, sans remuer le fond.',
          'Puits : vérifiez qu’il est couvert, sans cadavre d’animal ni déchet à proximité ; un puits non contrôlé reste une eau non potable.',
          'Mare ou eau stagnante : à éviter absolument pour la boisson, même après filtration, car elle concentre microbes et polluants.',
          'Eau de mer : ne la buvez jamais telle quelle, elle aggrave la déshydratation. Seule une distillation ou un dessalement adapté peut la rendre potable.'
        ]
      },
      {
        heading: 'Traiter avant de boire',
        steps: [
          { title: 'Filtrer', text: 'Retirez les particules visibles avec un linge propre ou un filtre.' },
          { title: 'Désinfecter', text: 'Faites bouillir 1 minute à gros bouillons (3 minutes au-dessus de 2 000 m), ou utilisez une méthode adaptée décrite dans la fiche Purifier l’eau (#/fiches/purifier-eau).' },
          { title: 'Laisser refroidir et stocker', text: 'Transvasez dans un récipient propre et fermé, et consommez dans les 48 heures.' },
          { title: 'Douter encore', text: 'Si une pollution chimique est possible, ne buvez pas cette eau et suivez les consignes des autorités.' }
        ],
        callout: {
          tone: 'danger',
          title: 'Eaux à ne jamais boire telles quelles',
          text: 'Eau de pluie, de rivière, de lac, de mare, de puits non contrôlé, eau de mer, eau stagnante, eau avec algues, odeur ou couleur anormale : aucune ne doit être bue sans traitement adapté. En cas de doute sur une pollution chimique, ne la consommez pas.'
        }
      }
    ],
    warnings: [
      'Ne buvez jamais d’eau de mer ni d’urine : elles aggravent la déshydratation.',
      'L’eau de pluie récupérée ne doit pas être bue, utilisée pour la cuisson, la vaisselle ou l’hygiène corporelle.',
      'Une eau claire peut être contaminée : la filtration ne remplace pas la désinfection.',
      'Ces conseils ne remplacent pas les consignes des autorités locales en cas de crise.'
    ],
    sources: [
      'Ministère de la Santé — Usage domestique des eaux impropres à la consommation humaine (2024)',
      'Santé publique France — Recommandations sanitaires pour les usages de l’eau potable en situation de crise (2024)',
      'Organisation mondiale de la santé — Directives relatives à la qualité de l’eau de boisson (4e édition, 2022)'
    ],
    related: ['purifier-eau', 'stocker-eau']
  }));

  /* ======================================================================
     NOURRITURE
     ====================================================================== */

  Abri.guides.registerSheet(fiche({
    id: 'conserver-aliments',
    category: 'nourriture',
    title: 'Conserver les aliments',
    summary: 'Sans réfrigérateur, savoir ce qui se garde à température ambiante, comprendre le séchage, la salaison, la fermentation et la stérilisation, et reconnaître les aliments dangereux.',
    level: 'essentiel',
    minutes: 7,
    keywords: ['aliments', 'conserver', 'conservation', 'sécher', 'salaison', 'fermentation', 'stérilisation', 'frigo', 'botulisme'],
    keyPoints: [
      'Sans réfrigérateur, ne laissez pas un plat cuisiné plus de 2 heures à température ambiante : cuisez juste ce qui sera mangé.',
      'Le séchage, la salaison et la fermentation demandent des conditions précises ; une préparation mal maîtrisée peut être dangereuse, notamment le botulisme.',
      'La stérilisation des aliments peu acides exige un appareil sous pression et des temps stricts : l’ébullition simple ne suffit pas.',
      'Au moindre doute (boîte bombée, odeur suspecte, couvercle qui ne claque pas), jetez sans goûter.'
    ],
    sections: [
      {
        heading: 'Sans réfrigérateur : les règles de base',
        text: 'Le froid ralentit la multiplication des microbes ; sans lui, les aliments périssables deviennent vite dangereux. Ne préparez que les portions qui seront mangées dans l’heure.',
        bullets: [
          'Un plat cuisiné ne doit pas rester plus de 2 heures à température ambiante, et moins encore par forte chaleur.',
          'Une conserve ou un bocal ouvert se consomme tout de suite : ne comptez pas sur le garde-manger pour les restes.',
          'Séparez le cru du cuit, lavez vos mains, les planches et les couteaux après chaque usage.',
          'Cuisez les viandes et volailles à cœur ; réchauffez les plats jusqu’à ce qu’ils soient bien chauds.',
          'Respectez les dates limites de consommation (DLC) et les dates de durabilité minimale (DDM) indiquées sur les emballages.'
        ]
      },
      {
        heading: 'Sécher, saler, fermenter',
        text: 'Ces techniques permettent de conserver des aliments sans froid, mais elles ne s’improvisent pas. Respectez l’hygiène, les quantités et les temps.',
        steps: [
          { title: 'Sécher', text: 'Coupez en lamelles fines des fruits, des légumes, des herbes ou de la viande maigre. Faites sécher à l’air sec et ventilé, au soleil abrité ou au four très doux, jusqu’à ce que les morceaux soient cassants. Stockez dans un bocal hermétique, à l’abri de la lumière.' },
          { title: 'Saler', text: 'Le sel doit pénétrer au cœur de l’aliment. Utilisez des recettes éprouvées, des récipients propres et un endroit frais. Pour les jambons, poissons salés ou viandes, ne modifiez pas les doses de sel et de nitrites : un défaut de salaison peut favoriser le botulisme.' },
          { title: 'Fermenter', text: 'Pour les légumes lacto-fermentés, utilisez des bocaux propres, des légumes frais et une saumure salée à 2 à 3 % du poids total (légumes + eau). Les légumes doivent rester immergés. Laissez fermenter à température modérée, en dégageant les gaz si besoin. En cas de moisissure épaisse, d’odeur putride ou de bouillonnement anormal, jetez le contenu.' }
        ],
        callout: {
          tone: 'warn',
          title: 'Le botulisme, risque mortel',
          text: 'Les conserves artisanales peu acides (viandes, poissons, légumes non acidifiés) mal stérilisées peuvent contenir la toxine botulique, sans goût ni odeur anormaux. Respectez strictement les recettes validées et les consignes des appareils.'
        }
      },
      {
        heading: 'Stériliser : pas pour tous les aliments',
        text: 'La stérilisation détruit les microbes et leurs spores par une chaleur intense. Pour les aliments peu acides (viandes, poissons, légumes, plats cuisinés), il faut un stérilisateur ou un autocuiseur sous pression portant au-delà de 100 °C, avec les temps prévus par la notice. L’ébullition dans une simple marmite ne stérilise pas ces aliments.',
        bullets: [
          'Pour les confitures et les fruits acides, la stérilisation à l’eau bouillante peut suffire ; suivez la recette et vérifiez que le couvercle se scelle en refroidissant.',
          'Utilisez des bocaux propres et des couvercles en bon état, sans choc ni rouille.',
          'À l’ouverture, le couvercle doit émettre un « pop » net. S’il ne claque pas, jetez le bocal.',
          'Ne goûtez jamais une préparation dont l’aspect, l’odeur ou le couvercle vous paraît suspect.'
        ]
      },
      {
        heading: 'Si le froid s’interrompt',
        text: 'Gardez la porte du réfrigérateur et du congélateur fermée le plus possible : un réfrigérateur fermé conserve le froid quelques heures, un congélateur plein plus longtemps. Sortez ensuite ce qui doit l’être.',
        bullets: [
          'Transférez les aliments sensibles dans une glacière avec des pains de glace ou des bouteilles congelées.',
          'Ne recongelez jamais un aliment décongelé.',
          'Une pièce non chauffée ou un balcon peut servir de garde-manger d’appoint uniquement s’il fait réellement moins de 4 °C, à l’abri du soleil et des animaux.',
          'Vérifiez avec un thermomètre et jetez les viandes, poissons, plats cuisinés et produits laitiers restés trop longtemps au chaud.',
          'Une boîte de conserve bombée, percée ou dégageant une odeur suspecte doit être jetée sans être ouverte ni goûtée.'
        ]
      }
    ],
    warnings: [
      'Le botulisme et les intoxications alimentaires peuvent être mortels : ne consommez jamais une conserve maison dont vous doutez de la stérilisation.',
      'Ne laissez pas un plat cuisiné plus de 2 heures à température ambiante et ne recongelez jamais un aliment décongelé.',
      'Ne donnez pas de miel aux enfants de moins de 12 mois.',
      'Ces conseils ne remplacent pas les recommandations d’un professionnel de santé ni les consignes des autorités sanitaires.',
      'En cas de troubles de la vision, de la déglutition, de paralysie ou de signes digestifs après un repas suspect, appelez immédiatement le 15 ou le 112.'
    ],
    sources: [
      'Agence nationale de sécurité sanitaire de l’alimentation, de l’environnement et du travail (ANSES) — Le botulisme : de quoi s’agit-il et comment s’en prémunir ? (2025)',
      'Agence nationale de sécurité sanitaire de l’alimentation, de l’environnement et du travail (ANSES) — Éviter les toxi-infections alimentaires : les bonnes pratiques (2020)',
      'Ministère de l’Agriculture et de la Souveraineté alimentaire — Cuisine à domicile : les bons gestes d’hygiène'
    ],
    related: ['reserves-alimentaires', 'cuisiner-sans-energie']
  }));

  Abri.guides.registerSheet(fiche({
    id: 'reserves-alimentaires',
    category: 'nourriture',
    title: 'Constituer des réserves alimentaires',
    summary: 'Passer de 72 heures à plusieurs semaines de réserves : quantités repères, aliments adaptés, rangement, rotation et vérification.',
    level: 'essentiel',
    minutes: 6,
    keywords: ['réserves', 'stock', 'nourriture', 'conserves', 'rations', '72h', 'rotation', 'péremption'],
    keyPoints: [
      'Visez d’abord 72 heures de nourriture prête à manger sans cuisson, puis deux semaines, puis plusieurs semaines ou mois.',
      'Faites tourner vos réserves : consommez d’abord les dates proches et rachetez ce que vous avez utilisé.',
      'Stockez au sec, au frais et à l’abri des rongeurs, en séparant l’eau potable.',
      'Prévoyez les besoins particuliers : nourrissons, allergies, traitements et animaux.'
    ],
    sections: [
      {
        heading: 'Trois horizons de réserve',
        text: 'Une réserve utile se construit par étapes. L’objectif des 72 heures est de tenir sans cuisson ni réseau. Les horizons plus longs ajoutent des denrées sèches et une rotation régulière.',
        table: {
          head: ['Horizon', 'Objectif', 'Repères pratiques'],
          rows: [
            ['72 heures', 'Tenir sans électricité ni cuisson', '6 litres d’eau par personne, au moins 3 repas par jour prêts à manger par personne.'],
            ['2 semaines', 'Réduire les déplacements', 'Denrées sèches, conserves, lait UHT, matières grasses, 3 à 5 litres d’eau par personne et par jour.'],
            ['3 mois et plus', 'Autonomie prolongée', 'Réserves diversifiées, rotation régulière, eau stockée à part, inventaire écrit ou outil Réserve (#/stock).']
          ]
        }
      },
      {
        heading: 'Quels aliments choisir',
        text: 'Privilégiez les aliments qui se conservent longtemps à température ambiante, demandent peu ou pas de cuisson et s’adaptent aux habitudes de votre foyer.',
        bullets: [
          'Féculents : riz, pâtes, semoule, pommes de terre déshydratées, biscuits secs, pain grillé.',
          'Légumes secs et conserves : haricots, lentilles, pois chiches, légumes en boîte, soupes.',
          'Protéines : conserves de poisson et de viande, œufs en poudre si vous les utilisez, légumineuses.',
          'Matières grasses, sucres et lait : huile (à l’abri de la lumière), sucre, lait UHT ou en poudre, compotes, fruits secs.',
          'Assaisonnements : sel, épices, bouillons, café, thé.',
          'Besoins spécifiques : lait infantile et petits pots, aliments sans allergènes pour les personnes concernées, nourriture pour animaux.'
        ]
      },
      {
        heading: 'Ranger et faire tourner',
        steps: [
          { title: 'Choisir le local', text: 'Un endroit sec, frais, ventilé, sombre et hors de portée des animaux.' },
          { title: 'Protéger', text: 'Utilisez des boîtes hermétiques ou des emballages fermés, surélevez les stocks du sol et éloignez-les des produits ménagers.' },
          { title: 'Étiqueter', text: 'Notez la date d’achat ou d’ouverture et la date limite sur chaque contenant.' },
          { title: 'Faire tourner', text: 'Placez les nouveaux achats derrière les anciens et consommez d’abord ce qui périme le plus tôt.' },
          { title: 'Vérifier', text: 'Contrôlez le stock deux fois par an, notez-le sur papier ou dans l’outil Réserve (#/stock) et remplacez ce qui est périmé.' }
        ]
      },
      {
        heading: 'Erreurs à éviter',
        callout: {
          tone: 'warn',
          title: 'Ne stockez pas n’importe où',
          text: 'Évitez la cave inondable, le grenier surchauffé, le dessous de l’évier et le garage exposé aux produits chimiques. Ne consommez jamais une conserve bombée, bosselée au niveau des soudures, percée ou malodorante.'
        },
        bullets: [
          'Ne séparez pas l’eau de la nourriture : prévoyez la réserve d’eau selon la fiche Stocker l’eau.',
          'Ne misez pas tout sur un seul aliment : alternez les goûts et les apports.',
          'Ne dépassez pas les quantités que vous êtes prêt à consommer avant péremption.',
          'Pour calculer les besoins de votre foyer, utilisez l’outil Rations (#/rations).'
        ]
      }
    ],
    warnings: [
      'Les quantités sont des repères de préparation, pas une prescription nutritionnelle : adaptez-les à l’âge, aux allergies, aux traitements et aux régimes de chacun.',
      'Ne consommez jamais une conserve bombée, percée ou suspecte et respectez les dates limites.',
      'Le kit d’urgence doit rester accessible sans se trouver dans une zone inondable ou surchauffée.',
      'En cas de doute sur la salubrité d’un aliment, jetez-le.',
      'Ces repères ne remplacent pas les consignes des autorités ni l’avis d’un professionnel de santé pour les besoins particuliers.'
    ],
    sources: [
      'Sécurité civile — Kit d’urgence 72 h',
      'Ministère de la Transition écologique — Préparer son kit d’urgence 72 h',
      'Direction générale de la concurrence, de la consommation et de la répression des fraudes (DGCCRF) — Dates limites de consommation et dates de durabilité minimale'
    ],
    related: ['conserver-aliments', 'stocker-eau', 'cuisiner-sans-energie', 'trousse-de-secours']
  }));

  Abri.guides.registerSheet(fiche({
    id: 'cuisiner-sans-energie',
    category: 'nourriture',
    title: 'Cuisiner sans énergie',
    summary: 'Faire à manger sans électricité ni gaz de ville avec un réchaud ou un feu maîtrisé, en prévenant le risque mortel de monoxyde de carbone et en économisant le combustible.',
    level: 'essentiel',
    minutes: 6,
    keywords: ['cuisiner', 'réchaud', 'monoxyde', 'carbone', 'feu', 'gaz', 'combustible', 'camping'],
    keyPoints: [
      'Cuisinez à l’extérieur avec un réchaud de camping ; à l’intérieur, uniquement un appareil raccordé, entretenu et dans une pièce ventilée, jamais un appareil non prévu pour la cuisson.',
      'Le monoxyde de carbone est invisible et inodore : il tue dans un espace clos, y compris un garage ou une cave.',
      'Préparez des repas qui demandent peu de combustible : trempage, une seule ébullition, plats prêts à manger.',
      'Éloignez flammes, enfants et animaux et gardez toujours un moyen d’extinction à portée de main.'
    ],
    sections: [
      {
        heading: 'Choisir un mode de cuisson',
        text: 'Le réchaud de camping est conçu pour l’extérieur. À l’intérieur, n’utilisez que des appareils raccordés et entretenus selon la notice, dans une pièce ventilée.',
        table: {
          head: ['Mode', 'Où l’utiliser', 'Points de vigilance'],
          rows: [
            ['Réchaud à gaz butane ou propane', 'Extérieur uniquement (jamais dans un logement, même ventilé)', 'Bouteille stable, détendeur adapté, jamais près d’un rideau ni dans une pièce close.'],
            ['Réchaud à alcool', 'Extérieur uniquement', 'Flamme peu visible : laissez refroidir avant de recharger.'],
            ['Poêle ou cuisinière à bois raccordée', 'Logement avec conduit entretenu', 'Vérifiez le tirage et le ramonage ; aérez ; jamais d’appareil détourné.'],
            ['Barbecue ou brasero', 'Extérieur uniquement', 'Jamais dans un logement, un garage, une cave ou une tente.']
          ]
        }
      },
      {
        heading: 'Prévenir le monoxyde de carbone',
        text: 'Tous les appareils à combustion (gaz, bois, charbon, essence, alcool) produisent du monoxyde de carbone, souvent inodore et indétectable. Quelques minutes dans une pièce mal ventilée peuvent suffire à intoxiquer.',
        bullets: [
          'N’utilisez jamais en intérieur un groupe électrogène, un brasero, un barbecue, une cuisinière de camping ou un chauffage d’appoint détourné.',
          'Même à l’extérieur, éloignez les appareils des portes, fenêtres et bouches d’aération.',
          'Respectez la notice et ne faites jamais fonctionner un chauffage d’appoint à combustion en continu.',
          'Aérez la pièce et ne bouchez jamais les grilles de ventilation.',
          'Un détecteur de monoxyde de carbone peut compléter la prévention, mais ne remplace jamais ces précautions.'
        ],
        callout: {
          tone: 'danger',
          title: 'Symptômes à reconnaître',
          text: 'Maux de tête, nausées, vomissements, vertiges, fatigue inhabituelle ou confusion : arrêtez l’appareil, aérez, sortez à l’air libre et appelez le 15, le 18 ou le 112. Ne rallumez rien avant l’avis des secours.'
        }
      },
      {
        heading: 'Économiser le combustible',
        bullets: [
          'Couvrez les casseroles : l’eau bout plus vite et la chaleur se perd moins.',
          'Faites tremper les légumes secs et le riz avant cuisson pour raccourcir le temps de chauffe.',
          'Coupez les aliments en petits morceaux et n’utilisez que l’eau nécessaire.',
          'Après quelques minutes d’ébullition, enveloppez la casserole dans une couverture ou un sac isolant : la cuisson se poursuit hors du feu.',
          'Cuisez plusieurs aliments avec la même flambée et préparez une seule grande quantité plutôt que plusieurs petites.',
          'Un four solaire ou une boîte de cuisson solaire peut chauffer plats et eau par beau temps, sans flamme.'
        ]
      },
      {
        heading: 'Cuisiner proprement sans frigo',
        text: 'Une cuisson sans énergie ne dispense pas d’hygiène. Utilisez de l’eau potable pour cuisiner et laver les ustensiles, et mangez rapidement les plats cuisinés.',
        bullets: [
          'Ne laissez pas un plat cuisiné plus de 2 heures à température ambiante.',
          'Ne faites pas chauffer une boîte de conserve fermée : ouvrez-la et transvasez le contenu.',
          'Ne laissez jamais un réchaud allumé sans surveillance et éteignez-le dès la fin de la cuisson.',
          'Tenez les enfants et les animaux à distance et gardez un extincteur adapté ou une couverture anti-feu si disponible.'
        ]
      }
    ],
    warnings: [
      'Le monoxyde de carbone est mortel : n’utilisez jamais un groupe électrogène, un barbecue, un brasero ou un réchaud de camping dans un espace clos.',
      'Ne versez jamais d’alcool, d’essence ou d’allume-feu directement sur une flamme ou des braises.',
      'En cas de maux de tête, nausées, vertiges ou confusion, sortez immédiatement et appelez le 15, le 18 ou le 112.',
      'Ces conseils ne remplacent pas la notice des appareils ni les recommandations des secours.'
    ],
    sources: [
      'Sécurité civile — Intoxication au monoxyde de carbone',
      'Ministère de la Santé — Intoxications par le monoxyde de carbone : adopter les bons gestes (2026)',
      'Institut national de recherche et de sécurité (INRS) — Monoxyde de carbone, fiche toxicologique n° 47 (2021)'
    ],
    related: ['faire-du-feu', 'conserver-aliments', 'economiser-energie']
  }));

  /* ======================================================================
     FEU & ÉNERGIE
     ====================================================================== */

  Abri.guides.registerSheet(fiche({
    id: 'faire-du-feu',
    category: 'feu',
    title: 'Faire du feu en sécurité',
    summary: 'Préparer, allumer et éteindre un petit feu utile pour cuisiner ou se réchauffer, sans provoquer d’incendie ni respirer de fumées dangereuses.',
    level: 'essentiel',
    minutes: 6,
    keywords: ['feu', 'allumage', 'amadou', 'bois', 'fumée', 'incendie', 'cuisson'],
    keyPoints: [
      'Un feu ne se fait qu’en extérieur ou dans un foyer prévu et entretenu, jamais dans une pièce sans ventilation.',
      'Préparez tout avant d’allumer : amadou, petit bois sec, bois plus gros, eau ou sable pour éteindre.',
      'Un petit feu bien alimenté suffit pour cuisiner ou se réchauffer sans créer de danger.',
      'Éteignez toujours complètement : arrosez, remuez, arrosez encore et vérifiez que c’est froid avant de partir.'
    ],
    sections: [
      {
        heading: 'Avant d’allumer : vérifier les règles',
        bullets: [
          'Renseignez-vous : arrêtés préfectoraux, risque d’incendie ou interdiction locale peuvent prohiber tout feu, même petit.',
          'Choisissez une zone dégagée, à distance des herbes sèches, des arbres, des tentes, des bâtiments et des véhicules.',
          'Dégagez un cercle de terre ou de sable autour du foyer et retirez les feuilles mortes et branches basses.',
          'Renoncez par vent fort ou en période de sécheresse : une étincelle peut suffire à embraser la végétation.',
          'N’allumez jamais de feu dans une maison, une tente, un garage, une cave ou sur un balcon.'
        ]
      },
      {
        heading: 'Préparer le feu',
        text: 'Un feu réussi se prépare avant l’allumette. Tout doit être sec et prêt à portée de main.',
        steps: [
          { title: 'Réunir l’amadou', text: 'Choisissez de la matière fine et sèche : herbe sèche, coton, charpie de bois, papier froissé, brindilles très fines.' },
          { title: 'Préparer le petit bois', text: 'Rassemblez des brindilles plus épaisses, puis des branches de la taille d’un doigt.' },
          { title: 'Prévoir le bois plus gros', text: 'Ajoutez quelques bûches ou branches sèches, fendues si possible.' },
          { title: 'Prévoir l’extinction', text: 'Gardez à proximité un récipient d’eau, du sable ou de la terre, et un moyen de vous protéger les mains.' }
        ],
        bullets: [
          'Gardez allumettes ou briquet au sec dans une boîte fermée.',
          'Séparez l’amadou du bois épais et construisez une petite pyramide aérée.'
        ]
      },
      {
        heading: 'Allumer et entretenir',
        bullets: [
          'Allumez face au vent, protégez la flamme avec votre corps sans vous brûler.',
          'Alimentez progressivement : d’abord les brindilles, puis le petit bois, puis les branches plus grosses.',
          'Maintenez un foyer modéré : un feu trop grand projette des étincelles et devient impossible à contrôler.',
          'N’utilisez jamais d’essence, d’alcool, d’aérosol ou de produit inflammable pour accélérer l’allumage.',
          'Ne laissez jamais un feu sans surveillance, même quelques minutes.',
          'Éloignez les enfants et les animaux et ne portez pas de vêtements synthétiques trop près des flammes.'
        ]
      },
      {
        heading: 'Fumée et extinction',
        text: 'La fumée irrite les yeux et les voies respiratoires. N’installez pas votre feu sous le vent ni dans un lieu où elle stagne.',
        bullets: [
          'Éteignez avec de l’eau abondante, remuez les cendres, ajoutez encore de l’eau ou du sable.',
          'Vérifiez au toucher, avec le dos de la main à distance, que le foyer est complètement froid avant de quitter les lieux.',
          'Ne laissez pas de braises dans un récipient combustible et ne les jetez pas dans la nature.',
          'Un feu qui s’est échappé : éloignez-vous, mettez les personnes à l’abri et appelez le 18 ou le 112. Ne luttez que si vous pouvez le faire sans danger.'
        ],
        callout: {
          tone: 'warn',
          title: 'Fumées et incendies',
          text: 'En cas de feu de végétation à proximité, ne prenez pas de risque pour sauver des biens. Suivez les consignes des secours et ne regagnez pas les lieux sans autorisation.'
        }
      }
    ],
    warnings: [
      'N’allumez jamais de feu dans un logement, une tente, un garage ou une cave : les fumées et le monoxyde de carbone sont mortels.',
      'Un feu laissé sans surveillance ou allumé par vent fort peut provoquer un incendie incontrôlable.',
      'En cas de départ de feu, alertez immédiatement le 18 ou le 112 et ne vous mettez pas en danger.',
      'Ces conseils ne remplacent pas les arrêtés locaux ni les consignes des secours.'
    ],
    sources: [
      'Sécurité civile — Feux de forêt et feux de végétation : les bons réflexes',
      'Ministère de l’Intérieur — Lutte contre les feux de forêt : conseils de prévention (2023)',
      'Santé publique France — Feux de forêt et santé des populations (2026)'
    ],
    related: ['cuisiner-sans-energie', 'se-proteger-du-froid', 'economiser-energie']
  }));

  Abri.guides.registerSheet(fiche({
    id: 'economiser-energie',
    category: 'feu',
    title: 'Économiser l’énergie',
    summary: 'Réduire sa consommation électrique, prioriser les usages en cas de coupure et protéger ses batteries pour tenir plus longtemps.',
    level: 'utile',
    minutes: 5,
    keywords: ['énergie', 'électricité', 'batterie', 'powerbank', 'éclairage', 'LED', 'sobriété', 'coupure'],
    keyPoints: [
      'Définissez trois priorités avant la coupure : éclairage, communication et froid vital (médicaments, aliments).',
      'Éteignez les veilles et les appareils inutiles ; une multiprise à interrupteur simplifie le geste.',
      'Les batteries et les powerbanks se vident : gardez-les pour l’essentiel, pas pour le confort.',
      'Le chauffage et l’eau chaude sont les plus gros postes : baissez d’abord le thermostat.'
    ],
    sections: [
      {
        heading: 'Fixer les priorités',
        text: 'En période de coupure ou de tension sur le réseau, chaque wattheure compte. Réservez l’énergie disponible à ce qui protège la santé et la sécurité.',
        bullets: [
          'Éclairage : une lampe torche ou une lampe LED plutôt qu’un lustre.',
          'Communication : téléphone en mode économie d’énergie et mode avion quand vous ne l’utilisez pas, radio à piles pour les consignes.',
          'Froid vital : gardez le réfrigérateur fermé pour les médicaments ou aliments à risque, sans l’ouvrir pour le plaisir.',
          'Chauffage ou rafraîchissement minimal de la pièce où se tient la famille.',
          'Coupez ou débranchez le reste : télévision, console, matériel de loisir, appareils en veille.'
        ]
      },
      {
        heading: 'Éclairage et appareils électriques',
        text: 'Les LED consomment beaucoup moins que les anciennes ampoules à incandescence ou halogènes pour un éclairage équivalent. Adoptez d’abord les gestes simples.',
        bullets: [
          'Éteignez la lumière en sortant d’une pièce et profitez au maximum de la lumière du jour.',
          'Débranchez ou coupez sur multiprise les appareils en veille : box, ordinateur, chargeurs, petit électroménager.',
          'Éteignez complètement les appareils au lieu de les laisser en veille prolongée.',
          'Réglez la luminosité de l’écran, réduisez les notifications et videz les applications inutiles sur un téléphone.',
          'N’utilisez jamais un four, des plaques ou un sèche-cheveux pour chauffer une pièce.'
        ]
      },
      {
        heading: 'Gérer les batteries et powerbanks',
        steps: [
          { title: 'Connaître leur contenu', text: 'Une powerbank affiche souvent sa capacité en mAh : pour estimer des wattheures, multipliez la tension (souvent 3,7 V pour une batterie externe) par la capacité en ampères-heures, soit mAh / 1000.' },
          { title: 'Charger au bon moment', text: 'Chargez téléphones, lampes et powerbanks avant une coupure annoncée ou dès que le courant revient.' },
          { title: 'Adapter l’usage', text: 'Rechargez le téléphone par courtes séances, débranchez le chargeur dès que la batterie est pleine.' },
          { title: 'Préserver la santé des batteries', text: 'Évitez la chaleur, le froid extrême et les décharges complètes répétées. Pour un stockage long, gardez une charge partielle.' }
        ],
        callout: {
          tone: 'warn',
          title: 'Batterie abîmée',
          text: 'Une batterie gonflée, percée, qui chauffe anormalement ou sent le brûlé doit être éteinte, éloignée de tout matériau inflammable et apportée en déchetterie ou en point de collecte. Ne la percez jamais, ne la jetez pas aux ordures.'
        }
      },
      {
        heading: 'Chauffage, eau chaude et cuisson',
        bullets: [
          'Réglez le chauffage autour de 19 °C dans les pièces occupées et baissez-le la nuit ou dans les pièces inoccupées.',
          'Fermez volets et rideaux la nuit, ouvrez-les au soleil en hiver, et ne bouchez jamais les grilles d’aération.',
          'Ne chauffez pas votre logement avec un appareil non prévu pour cela : brasero, barbecue, four ou cuisinière sont dangereux.',
          'Couvrez les casseroles et utilisez une seule source de cuisson pour plusieurs aliments.',
          'Pour l’eau chaude, ne chauffe que la quantité nécessaire et ne laisse pas couler l’eau en attendant qu’elle soit chaude.'
        ]
      }
    ],
    warnings: [
      'Ne bricolez jamais une installation électrique 230 V sans compétence : faites appel à un professionnel.',
      'Ne démontez pas et ne percez jamais une batterie lithium-ion : risque d’incendie et de brûlures.',
      'N’utilisez jamais de groupe électrogène en intérieur ni près d’une fenêtre ou d’une porte.',
      'Ces gestes réduisent la consommation mais ne remplacent pas les consignes du gestionnaire du réseau.'
    ],
    sources: [
      'ADEME — 20 solutions pour réduire sa consommation d’électricité (2025)',
      'ADEME — 10 gestes pour faire des économies d’énergie chez soi (2022)',
      'Ministère de la Santé — Intoxications par le monoxyde de carbone : adopter les bons gestes (2026)'
    ],
    related: ['faire-du-feu', 'cuisiner-sans-energie', 'abri-urgence']
  }));

  /* ======================================================================
     ABRI & CHALEUR
     ====================================================================== */

  Abri.guides.registerSheet(fiche({
    id: 'se-proteger-du-froid',
    category: 'abri',
    title: 'Se protéger du froid',
    summary: 'Garder la chaleur chez soi, s’habiller efficacement, reconnaître l’hypothermie et éviter les chauffages d’appoint dangereux.',
    level: 'essentiel',
    minutes: 7,
    keywords: ['froid', 'hypothermie', 'grand froid', 'chauffage', 'couverture', 'monoxyde', 'hiver'],
    keyPoints: [
      'Couvrez d’abord la tête, le cou, les mains et les pieds ; plusieurs couches de vêtements secs valent mieux qu’une seule épaisse.',
      'L’hypothermie est progressive : frissons, engourdissement et confusion doivent faire appeler les secours (15 ou 112).',
      'N’utilisez jamais de chauffage d’appoint à combustion en continu, ni brasero, barbecue ou groupe électrogène pour vous chauffer.',
      'En attendant les secours, mettez la personne au chaud, retirez les vêtements mouillés et réchauffez-la progressivement sans masser ni appliquer de chaleur directe.'
    ],
    sections: [
      {
        heading: 'Garder la chaleur chez soi',
        text: 'Un logement mal isolé perd vite sa chaleur. Regroupez la famille dans la pièce la plus tempérée et limitez les déperditions sans bloquer la ventilation.',
        bullets: [
          'Fermez les pièces inutilisées et calfeutrez les bas de porte et les fenêtres avec des linges propres, sans boucher les grilles d’aération.',
          'Fermez volets et rideaux la nuit ; ouvrez-les au soleil dans la journée.',
          'Maintenez une température raisonnable, autour de 19 °C, sans surchauffer, et aérez quelques minutes chaque jour.',
          'Ajoutez des tapis, des rideaux épais et des couvertures sur les fenêtres si nécessaire.',
          'Gardez les pieds au sec et couvrez-vous la tête, même à l’intérieur si la pièce est froide.',
          'Bougez régulièrement les doigts, les orteils et les épaules ; buvez des boissons chaudes non alcoolisées.'
        ]
      },
      {
        heading: 'S’habiller et sortir',
        bullets: [
          'Superposez plusieurs couches : une matière qui évacue l’humidité près du corps, une couche isolante (laine, polaire) et une couche coupe-vent imperméable.',
          'Couvrez la tête et le cou : une grande partie de la chaleur s’échappe par les zones découvertes.',
          'Protégez les mains, les pieds et le visage ; une écharpe devant le nez et la bouche réchauffe l’air respiré.',
          'Portez des chaussures adhérentes pour éviter chutes et blessures sur la neige ou le verglas.',
          'Limitez les sorties et les efforts physiques intenses ; ne sortez pas les nourrissons et les jeunes enfants.',
          'En voiture, emportez couvertures, boissons chaudes, médicaments habituels et téléphone chargé.'
        ]
      },
      {
        heading: 'Reconnaître l’hypothermie',
        text: 'L’hypothermie survient lorsque la température du corps descend sous 35 °C. Les signes apparaissent progressivement et peuvent passer inaperçus, surtout chez les personnes âgées et les nourrissons.',
        bullets: [
          'Frissons, chair de poule, peau froide et pâle, engourdissement des extrémités.',
          'Maladresse, difficultés à parler, confusion, somnolence, comportement inhabituel.',
          'Respiration et pouls ralentis, perte de connaissance dans les formes graves.',
          'Chez le nourrisson : peau froide, teint pâle, geignement, succion faible, somnolence.'
        ],
        steps: [
          { title: 'Alerter', text: 'Appelez le 15 ou le 112. Voir aussi la fiche Premiers gestes (#/fiches/premiers-gestes) et la page Urgences (#/urgences).' },
          { title: 'Mettre à l’abri', text: 'Installez la personne dans un endroit chaud, à l’abri du vent et isolé du sol froid.' },
          { title: 'Retirer le froid', text: 'Enlevez délicatement les vêtements mouillés et remplacez-les par des vêtements secs.' },
          { title: 'Réchauffer progressivement', text: 'Couvrez la personne de couvertures sèches ou d’une couverture de survie, tête comprise. Si elle est consciente, proposez une boisson chaude sucrée et non alcoolisée.' },
          { title: 'Surveiller', text: 'Restez auprès d’elle et surveillez sa conscience et sa respiration jusqu’à l’arrivée des secours.' }
        ],
        callout: {
          tone: 'danger',
          title: 'À ne jamais faire',
          text: 'Ne massez pas la peau, ne donnez pas d’alcool et n’appliquez pas de chaleur directe (bouillotte, couverture chauffante, feu) sur une personne atteinte d’hypothermie grave.'
        }
      },
      {
        heading: 'Chauffage d’appoint : les pièges mortels',
        text: 'Les appareils à combustion dégagent du monoxyde de carbone, un gaz invisible, inodore et mortel. Ils ne doivent jamais servir à chauffer un logement en remplacement d’un chauffage prévu à cet effet.',
        bullets: [
          'N’utilisez jamais de groupe électrogène, de brasero, de barbecue ou de cuisinière pour vous chauffer à l’intérieur, y compris dans un garage ou une cave.',
          'Un chauffage d’appoint à combustion ne doit pas fonctionner en continu ; respectez la notice et ventilez la pièce.',
          'N’obstruez jamais les grilles d’aération et faites entretenir chaudière et conduit de cheminée par un professionnel.',
          'En cas de maux de tête, nausées, vertiges, fatigue ou confusion : arrêtez l’appareil, aérez, sortez et appelez le 15, le 18 ou le 112.'
        ]
      }
    ],
    warnings: [
      'Ne réchauffez jamais une personne en hypothermie grave avec une bouillotte, une couverture chauffante ou un feu, et ne la massez pas.',
      'N’utilisez jamais d’appareil à combustion non prévu pour le chauffage et ne le faites jamais fonctionner en continu.',
      'Appelez les secours (15 ou 112) dès que l’hypothermie est suspectée, surtout chez une personne confuse ou inconsciente.',
      'Ces gestes ne remplacent pas une formation aux premiers secours.'
    ],
    sources: [
      'Santé publique France — Grand froid : les recommandations pour se protéger (2025)',
      'Assurance Maladie — L’hypothermie, un refroidissement parfois dangereux (2026)',
      'Sécurité civile — Intoxication au monoxyde de carbone'
    ],
    related: ['se-rafraichir', 'abri-urgence', 'premiers-gestes']
  }));

  Abri.guides.registerSheet(fiche({
    id: 'se-rafraichir',
    category: 'abri',
    title: 'Se protéger de la chaleur',
    summary: 'Prévenir le coup de chaleur et la déshydratation : boire régulièrement, rafraîchir le logement et savoir réagir quand les signes d’alerte apparaissent.',
    level: 'essentiel',
    minutes: 6,
    keywords: ['chaleur', 'canicule', 'hydratation', 'coup de chaleur', 'déshydratation', 'fraîcheur', 'été'],
    keyPoints: [
      'Buvez régulièrement de l’eau, sans attendre d’avoir soif, et mouillez la peau plusieurs fois par jour.',
      'Fermez volets et fenêtres le jour, aérez la nuit dès que l’air extérieur est plus frais.',
      'Passez plusieurs heures dans un lieu frais si votre logement dépasse 25 à 26 °C, surtout pour les personnes fragiles.',
      'Ne laissez jamais un enfant ou un animal seul dans une voiture ou une pièce surchauffée.'
    ],
    sections: [
      {
        heading: 'Boire et s’alimenter',
        bullets: [
          'Buvez de l’eau régulièrement, par petites quantités, sans attendre la soif.',
          'Les personnes âgées doivent boire environ 1,5 litre d’eau par jour, sauf avis médical contraire.',
          'Ne buvez pas d’alcool : il aggrave la déshydratation. Limitez le café et le thé fort.',
          'Mangez en quantité suffisante des plats légers, riches en eau : fruits, légumes, laitages, soupes froides.',
          'Proposez à boire souvent aux nourrissons et aux jeunes enfants, et surveillez les personnes dépendantes.',
          'Continuez à allaiter les nourrissons ; ne les laissez jamais sans surveillance dans une pièce chaude.'
        ]
      },
      {
        heading: 'Maintenir le logement frais',
        steps: [
          { title: 'Fermer le jour', text: 'Fermez fenêtres, volets et rideaux du côté exposé au soleil entre le matin et la fin de l’après-midi.' },
          { title: 'Aérer la nuit', text: 'Ouvrez les fenêtres tôt le matin et le soir, lorsque l’air extérieur est plus frais que l’intérieur. Créez un courant d’air.' },
          { title: 'Éviter les sources de chaleur', text: 'Éteignez les appareils inutiles : four, plaques, ordinateur, lampes multiples, téléviseur.' },
          { title: 'Humidifier l’air', text: 'Un linge humide tendu devant une fenêtre ouverte peut apporter un peu de fraîcheur si l’air est sec.' },
          { title: 'Choisir la pièce la plus fraîche', text: 'Installez-vous dans la pièce la moins exposée, ou passez plusieurs heures par jour dans un lieu frais (bibliothèque, cinéma, commerce, salle rafraîchie).' }
        ],
        callout: {
          tone: 'info',
          title: 'Ventilateur et brumisation',
          text: 'Un ventilateur ne refroidit pas l’air mais soulage la sensation de chaleur. Ne le dirigez pas directement sur un nourrisson ou une personne âgée et combinez-le avec une peau humide si possible.'
        }
      },
      {
        heading: 'Rafraîchir le corps',
        bullets: [
          'Mouillez-vous le visage, les avant-bras, la nuque et les chevilles plusieurs fois par jour.',
          'Prenez une douche ou un bain tiède, sans eau glacée, et laissez la peau sécher naturellement.',
          'Portez des vêtements amples, légers et de couleur claire, en coton ou en lin.',
          'Évitez les sorties et les efforts physiques entre 11 heures et 21 heures lors des épisodes de canicule.',
          'Si vous devez sortir, portez chapeau, lunettes et emportez de l’eau.',
          'Posez les pieds dans un récipient d’eau fraîche ou utilisez un brumisateur.'
        ]
      },
      {
        heading: 'Reconnaître les signaux graves',
        text: 'L’épuisement par la chaleur et le coup de chaleur peuvent évoluer rapidement. Agissez dès les premiers symptômes.',
        bullets: [
          'Crampes musculaires, fatigue inhabituelle, maux de tête, nausées, vertiges : mettez-vous au frais, buvez et reposez-vous.',
          'Coup de chaleur : peau chaude et rouge, température élevée, confusion, propos incohérents, convulsions ou perte de connaissance.',
          'Chez le nourrisson : irritabilité, somnolence anormale, refus de boire, fontanelle déprimée.',
          'En cas de coup de chaleur ou de malaise grave : appelez le 15 ou le 112, mettez la personne à l’ombre, allégez ses vêtements, rafraîchissez-la avec des linges humides et ventilez-la. Voir #/urgences.'
        ]
      }
    ],
    warnings: [
      'Ne donnez pas d’alcool ni de boissons très sucrées à une personne déshydratée et ne forcez pas à boire une personne inconsciente.',
      'Ne laissez jamais un enfant, une personne âgée ou un animal seul dans une voiture ou une pièce surchauffée, même quelques minutes.',
      'Les personnes suivant un traitement ou un régime sans sel doivent demander conseil à leur médecin avant d’augmenter leur consommation d’eau.',
      'Ces conseils ne remplacent pas un avis médical, en particulier pour les personnes fragiles ou malades chroniques.',
      'En cas de confusion, convulsions ou perte de connaissance, appelez immédiatement le 15 ou le 112.'
    ],
    sources: [
      'Santé publique France — Canicule et fortes chaleurs : les gestes à adopter (2026)',
      'Santé publique France — Quelles mesures pour prévenir les risques liés à la chaleur ? (2026)',
      'Ministère de l’Intérieur — Vigilance canicule et fortes chaleurs : adoptez les bons réflexes'
    ],
    related: ['se-proteger-du-froid', 'purifier-eau', 'premiers-gestes']
  }));

  Abri.guides.registerSheet(fiche({
    id: 'abri-urgence',
    category: 'abri',
    title: 'Organiser l’abri familial en cas d’urgence',
    summary: 'Préparer un plan familial simple, constituer un kit d’urgence 72 heures et savoir quand se confiner ou évacuer en suivant les consignes officielles.',
    level: 'essentiel',
    minutes: 6,
    keywords: ['plan familial', 'abri', 'kit', '72h', 'évacuation', 'confinement', 'urgence', 'sac'],
    keyPoints: [
      'Un plan familial simple, connu de tous, évite la panique : points de rassemblement, contacts et lieu de repli.',
      'Préparez un kit d’urgence 72 heures avec eau, nourriture prête à manger, radio à piles, lampe, trousse et copies de documents.',
      'Confinez-vous ou évacuez uniquement selon les consignes des autorités (préfecture, mairie, secours).',
      'Vérifiez le kit deux fois par an et complétez-le immédiatement après chaque usage.'
    ],
    sections: [
      {
        heading: 'Le plan familial de mise en sûreté',
        text: 'Un plan écrit, discuté à froid, permet à chacun de savoir quoi faire sans téléphone ni réseau. Affichez-le dans un endroit visible et gardez-en une copie papier.',
        bullets: [
          'Membres du foyer : qui prend soin de qui, notamment des enfants, des personnes âgées ou dépendantes et des animaux.',
          'Contacts : proches, voisins, médecin, numéros d’urgence (15, 18, 112, 114 par SMS). Gardez-les aussi sur papier.',
          'Points de rassemblement : un point dans l’immeuble, un dans le quartier et un hors zone si vous êtes séparés.',
          'Plan de repli : un lieu sûr chez un proche, à la campagne ou hors de la zone touchée, avec l’itinéraire et les clés.',
          'Consignes particulières : traitements, allergies, personnes vulnérables, animaux.',
          'Pour rédiger et imprimer votre fiche foyer, utilisez l’outil Plan familial (#/plan).'
        ]
      },
      {
        heading: 'Constituer le kit d’urgence 72 heures',
        text: 'Le kit doit permettre de tenir trois jours sans secours, sans eau courante ni électricité. Rangez-le dans un endroit accessible, hors d’eau, et vérifiez-le deux fois par an.',
        bullets: [
          'Eau potable : 6 litres par personne en bouteilles scellées.',
          'Nourriture non périssable ne nécessitant pas de cuisson : conserves, compotes, biscuits, lait UHT, petits pots, nourriture pour animaux.',
          'Radio à piles avec piles de rechange, lampe torche avec piles ou à dynamo, bougies et allumettes ou briquet.',
          'Chargeur de téléphone, batterie externe chargée, sifflet.',
          'Trousse de secours, médicaments personnel et ordonnances, lunettes de vue de secours.',
          'Photocopies des documents essentiels dans une pochette étanche, argent liquide, double des clés de la maison et de la voiture.',
          'Vêtements chauds, couverture de survie, masques, gel hydroalcoolique, sacs poubelle, jeux ou livres pour occuper le temps.'
        ]
      },
      {
        heading: 'Confinement ou évacuation : suivre les autorités',
        table: {
          head: ['Situation', 'Ce que vous faites'],
          rows: [
            ['Confinement ordonné (nuage toxique, radioactivité, fumées, tempête)', 'Rentrez, fermez portes, fenêtres et volets, arrêtez la ventilation mécanique, bouchez les aérations et bas de porte avec des linges humides. Écoutez la radio et ne sortez qu’à la levée de l’alerte. Si des comprimés d’iode sont distribués, prenez-les uniquement sur instruction des autorités.'],
            ['Évacuation ordonnée', 'Coupez le gaz et l’électricité si possible, fermez à clé, emportez le kit, vos médicaments et vos papiers. Suivez l’itinéraire et les points de rassemblement indiqués par la préfecture, la mairie ou les secours. Ne prenez pas votre voiture sans consigne et ne regagnez pas votre domicile avant autorisation.'],
            ['Sans consigne officielle', 'Restez à l’abri, écoutez la radio et les alertes (sirènes, FR-Alert), prenez des nouvelles de vos proches et n’appelez les secours qu’en cas de besoin vital.']
          ]
        }
      },
      {
        heading: 'Rester informé sans saturer les réseaux',
        bullets: [
          'La radio à piles reste le moyen le plus fiable de recevoir les consignes quand le réseau mobile est saturé.',
          'Limitez les appels et privilégiez les SMS courts pour libérer les lignes.',
          'Ne diffusez pas de rumeur : vérifiez chaque information auprès d’une source officielle.',
          'Prenez des nouvelles de vos voisins isolés et faites savoir aux secours où se trouvent les personnes vulnérables.'
        ],
        callout: {
          tone: 'warn',
          title: 'N’évacuez pas sur une rumeur',
          text: 'Quitter son domicile ou prendre la route sans consigne peut vous exposer davantage au danger. Suivez uniquement les instructions des autorités et des secours.'
        }
      }
    ],
    warnings: [
      'N’évacuez jamais sur une rumeur ou sans consigne des autorités.',
      'N’utilisez jamais de groupe électrogène, de brasero ou de barbecue dans un espace clos, même pendant une coupure prolongée.',
      'La prise d’iode n’est jamais un réflexe spontané : attendez l’instruction des autorités sanitaires.',
      'Votre plan familial et ce kit ne remplacent pas les consignes de la préfecture, de la mairie et des secours.'
    ],
    sources: [
      'Sécurité civile — Kit d’urgence 72 h',
      'Ministère de l’Intérieur — Se préparer à une situation d’urgence (2023)',
      'Secrétariat général de la défense et de la sécurité nationale (SGDSN) — Tous responsables face aux risques (2025)'
    ],
    related: ['se-proteger-du-froid', 'se-rafraichir', 'conserver-aliments', 'trousse-de-secours']
  }));

  /* ======================================================================
     HYGIÈNE & SANTÉ
     ====================================================================== */

  Abri.guides.registerSheet(fiche({
    id: 'hygiene-sans-eau-courante',
    category: 'hygiene',
    title: 'Hygiène sans eau courante',
    summary: 'Se laver les mains avec peu d’eau, gérer les toilettes et les déchets sans tout-à-l’égout, et garder la vaisselle et le linge propres.',
    level: 'essentiel',
    minutes: 6,
    keywords: ['hygiène', 'mains', 'savon', 'toilettes sèches', 'déchets', 'vaisselle', 'sans eau'],
    keyPoints: [
      'Le lavage des mains à l’eau et au savon pendant 30 secondes reste le geste le plus efficace avant de manger, de cuisiner et après les toilettes.',
      'Sans point d’eau, une solution hydroalcoolique sur mains propres et sèches (30 secondes) ou une petite quantité d’eau savonneuse dépanne.',
      'Des toilettes sèches demandent une litière, un contenant étanche et un compostage ou une élimination adaptés pour éviter toute contamination.',
      'Triez les déchets et gardez ceux qui peuvent attirer des nuisibles dans des contenants fermés.'
    ],
    sections: [
      {
        heading: 'Se laver les mains avec peu d’eau',
        text: 'Le lavage des mains à l’eau et au savon pendant 30 secondes limite la transmission des maladies infectieuses. Il est essentiel avant de cuisiner, de manger, de changer un bébé ou de soigner une plaie, et après les toilettes.',
        steps: [
          { title: 'Mouiller et savonner', text: 'Utilisez un savon ordinaire, liquide ou en pain. Frottez paumes, dos des mains, entre les doigts, pouces, bout des doigts et ongles pendant 30 secondes.' },
          { title: 'Rincer', text: 'Si l’eau courante manque, versez lentement de l’eau propre sur les mains au-dessus d’une bassine, sans jamais réutiliser l’eau de rinçage sale.' },
          { title: 'Sécher', text: 'Séchez avec une serviette propre ou laissez sécher à l’air libre.' }
        ],
        bullets: [
          'Sans eau ni savon et si les mains ne sont pas visiblement souillées, frictionnez-les avec une solution hydroalcoolique pendant 30 secondes.',
          'Si les mains sont très sales ou grasses, essuyez d’abord avec du papier ou un linge, puis lavez à l’eau et au savon : le gel hydroalcoolique seul est alors moins efficace.',
          'Économisez l’eau propre : un petit filet ou une bouteille percée suffit pour le rinçage.'
        ]
      },
      {
        heading: 'Toilettes sèches et eaux usées',
        text: 'En l’absence de tout-à-l’égout ou d’eau courante, les toilettes sèches limitent les contaminations à condition de respecter quelques règles strictes.',
        bullets: [
          'Recouvrez les matières après chaque passage avec une litière absorbante : sciure, copeaux, feuilles mortes ou broyat fin.',
          'Utilisez un contenant étanche muni d’un couvercle ; videz-le régulièrement dans un composteur ou une aire dédiée, à l’écart des puits et des jardins comestibles.',
          'Portez des gants et un masque pour manipuler le compost, utilisez des outils réservés à cet usage et lavez-vous les mains au savon ensuite.',
          'Le compost issu de toilettes sèches ne doit jamais servir sur un potager : réservez-le aux arbres et plantes d’ornement, après une maturation longue (plusieurs mois, parfois deux ans selon le dispositif).',
          'En habitat collectif ou en ville, renseignez-vous auprès de votre mairie ou du service d’assainissement avant d’installer des toilettes sèches.'
        ],
        callout: {
          tone: 'warn',
          title: 'Eaux usées',
          text: 'Ne déversez jamais d’eaux usées ou de matières fécales dans un ruisseau, une cave inondée ou sur le sol d’un voisin. En cas de doute, stockez-les dans des contenants fermés et demandez conseil à la mairie.'
        }
      },
      {
        heading: 'Vaisselle, linge et surfaces',
        bullets: [
          'Vaisselle : grattez les restes, lavez à l’eau chaude avec du liquide vaisselle, rincez à l’eau claire et laissez sécher à l’air. Changez l’eau dès qu’elle est grasse ou trouble.',
          'Linge : lavez à la main dans l’eau chaude savonneuse, rincez abondamment et faites sécher au vent et au soleil si possible.',
          'Surfaces : nettoyez d’abord avec de l’eau et du savon pour retirer les salissures. Pour désinfecter après une personne malade, utilisez une solution d’eau de Javel diluée selon l’étiquette, puis rincez les surfaces en contact avec les aliments à l’eau potable.',
          'Ne mélangez jamais la Javel avec un acide, de l’ammoniaque ou un autre produit ménager.',
          'Lavez régulièrement les éponges, chiffons et serviettes et laissez-les sécher entre deux utilisations.'
        ]
      },
      {
        heading: 'Déchets et nuisibles',
        bullets: [
          'Placez les déchets alimentaires et les couches dans des sacs fermés, hors de portée des animaux, et sortez-les selon le calendrier de votre commune.',
          'Ne brûlez pas vos déchets à l’intérieur ni dans un bâtiment : les fumées sont toxiques et le risque d’incendie est élevé.',
          'Ne jetez pas de déchets dans les toilettes, les ravines, les cours d’eau ou les jardins.',
          'Gardez les poubelles couvertes, lavez les bacs et rangez les réserves de nourriture dans des boîtes fermées pour limiter rats et insectes.',
          'En cas de prolifération de rongeurs, ne manipulez pas les cadavres à mains nues et informez votre mairie.'
        ]
      }
    ],
    warnings: [
      'Ne buvez jamais d’eau de lavage ni d’eau grise et ne l’utilisez pas pour la cuisine ou la vaisselle.',
      'Ne mélangez jamais l’eau de Javel avec un autre produit et ne la versez pas sur la peau.',
      'Le compost de toilettes sèches ne doit pas être utilisé sur les légumes ou les fruits consommés crus.',
      'Ces conseils d’hygiène ne remplacent pas un avis médical ni les consignes des services sanitaires.',
      'En cas de diarrhée, vomissements ou fièvre persistants, surtout chez un enfant ou une personne âgée, demandez un avis médical : la déshydratation peut être rapide.'
    ],
    sources: [
      'Santé publique France — Lavage des mains (2026)',
      'Haut Conseil de la santé publique — Mesures universelles d’hygiène pour la prévention des principales maladies infectieuses dans la population générale (2022)',
      'Légifrance — Arrêté du 7 septembre 2009, article 17, prescriptions techniques relatives aux toilettes sèches'
    ],
    related: ['purifier-eau', 'stocker-eau', 'trousse-de-secours']
  }));

  Abri.guides.registerSheet(fiche({
    id: 'trousse-de-secours',
    category: 'hygiene',
    title: 'Préparer une trousse de secours',
    summary: 'Composer une trousse familiale pour les petits soins, sécuriser les médicaments et les ordonnances, et savoir quand appeler les secours.',
    level: 'essentiel',
    minutes: 5,
    keywords: ['trousse', 'secours', 'pharmacie', 'médicaments', 'ordonnance', 'pansements', 'premiers soins'],
    keyPoints: [
      'Une trousse familiale sert aux petits soins du quotidien ; pour une urgence vitale, appelez le 15 ou le 112 et suivez la fiche Premiers gestes.',
      'Adaptez le contenu à l’âge et aux traitements de chacun, sur conseil du médecin ou du pharmacien.',
      'Conservez les médicaments dans leur boîte d’origine, avec notice et ordonnance, hors de portée des enfants.',
      'Vérifiez les dates et le contenu deux fois par an ; rapportez les médicaments non utilisés en pharmacie.'
    ],
    sections: [
      {
        heading: 'Le matériel de soin',
        text: 'Une trousse de base permet de faire face aux petites coupures, chutes et brûlures légères. Complétez-la selon les besoins de votre foyer.',
        bullets: [
          'Protection : gants jetables non latex, masques, sacs poubelle pour les déchets de soins.',
          'Diagnostic : thermomètre, éventuellement saturomètre si un professionnel l’a conseillé.',
          'Plaies : compresses stériles, pansements adhésifs de plusieurs tailles, bandes extensibles, sparadrap, pansements hémostatiques.',
          'Brûlures légères : pansement gras ou hydrogel spécial brûlures.',
          'Nettoyage : sérum physiologique en unidoses, antiseptique à usage local, solution hydroalcoolique, savon doux.',
          'Outils : ciseaux à bouts ronds, pince à épiler ou à écharde, tire-tique, épingle de sûreté.',
          'Divers : couverture de survie, lampe ou téléphone chargé pour éclairer, liste des numéros d’urgence.'
        ]
      },
      {
        heading: 'Médicaments : les règles de sécurité',
        text: 'N’utilisez que des médicaments adaptés à la personne et à son âge. En cas de doute, demandez conseil à votre pharmacien ou à votre médecin.',
        bullets: [
          'Gardez les médicaments dans leur emballage d’origine, avec la notice et la date de péremption.',
          'Respectez les doses maximales, en particulier pour le paracétamol, et ne cumulez pas plusieurs médicaments contenant la même substance.',
          'N’utilisez pas d’ibuprofène ni d’aspirine chez l’enfant sans avis médical.',
          'Ne donnez jamais un antibiotique sans prescription et n’utilisez pas les restes d’une ancienne ordonnance.',
          'Ne partagez jamais vos médicaments avec un proche et ne prenez pas ceux d’un voisin.',
          'Pour les allergies, demandez au pharmacien un produit adapté à l’âge et à la situation.'
        ]
      },
      {
        heading: 'Traitements en cours et ordonnances',
        bullets: [
          'Gardez une liste écrite des traitements, des allergies et des personnes à prévenir en cas d’urgence.',
          'Conservez les copies des ordonnances pour les traitements chroniques et demandez à votre médecin une ordonnance de secours si vous devez vous déplacer.',
          'Emportez toujours vos médicaments dans un sac à part, avec suffisamment d’avance pour quelques jours.',
          'Protégez les médicaments sensibles à la chaleur (insuline, certains sirops) : jamais de congélation, respectez les températures indiquées sur la boîte.',
          'Pour les enfants, notez leur poids et leur âge du moment sur la fiche jointe à la trousse.'
        ]
      },
      {
        heading: 'Rangement, contrôle et élimination',
        steps: [
          { title: 'Choisir un endroit sec et frais', text: 'Boîte fermée, à l’abri de la lumière, de l’humidité et de la chaleur ; pas dans la salle de bain ni près d’une source de chaleur.' },
          { title: 'Garder hors de portée des enfants', text: 'En hauteur ou sous clé, sans en priver les adultes.' },
          { title: 'Contrôler deux fois par an', text: 'Vérifiez les dates, l’état des emballages, les piles du thermomètre et remplacez ce qui a été utilisé.' },
          { title: 'Rapporter les médicaments', text: 'Rapportez les médicaments périmés ou non utilisés en pharmacie dans le cadre de la filière de collecte ; ne les jetez ni dans la poubelle ni dans l’évier.' }
        ],
        callout: {
          tone: 'danger',
          title: 'Urgence vitale',
          text: 'En cas de perte de connaissance, de difficulté à respirer, de saignement abondant ou d’intoxication, appelez le 15, le 18 ou le 112 et suivez la fiche Premiers gestes (#/fiches/premiers-gestes). Cette trousse ne remplace pas une formation aux premiers secours.'
        }
      }
    ],
    warnings: [
      'Ne donnez jamais un médicament prescrit à quelqu’un d’autre et n’utilisez pas de médicament périmé.',
      'Une trousse de secours ne remplace ni un avis médical ni une formation aux gestes qui sauvent.',
      'Tenez les médicaments et les produits à usage ménager hors de portée des enfants.',
      'En cas de doute sur un traitement ou un symptôme inhabituel, contactez un professionnel de santé ou le 15.'
    ],
    sources: [
      'Croix-Rouge française — Trousse de secours : que doit-elle contenir ? (2026)',
      'Assurance Maladie — Bien préparer sa trousse à pharmacie (2026)',
      'Agence régionale de santé Normandie — Que doit contenir ma trousse à pharmacie familiale ? (2024)'
    ],
    related: ['premiers-gestes', 'hygiene-sans-eau-courante', 'sante-mentale-entraide']
  }));

  Abri.guides.registerSheet(fiche({
    id: 'sante-mentale-entraide',
    category: 'hygiene',
    title: 'Santé mentale et entraide',
    summary: 'Reconnaître le stress et les signes d’alerte, s’aider soi-même, soutenir les enfants et les voisins, et savoir quand chercher de l’aide professionnelle.',
    level: 'utile',
    minutes: 7,
    keywords: ['stress', 'moral', 'anxiété', 'sommeil', 'enfants', 'voisins', 'entraide', '3114', 'santé mentale'],
    keyPoints: [
      'En situation de crise, le stress, la peur, la fatigue et les troubles du sommeil sont des réactions fréquentes.',
      'Des gestes simples aident : rythme de sommeil, respiration, activité douce, liens avec les proches et informations vérifiées en quantité limitée.',
      'Les enfants ont besoin de réponses simples, de réassurance et de routines ; les personnes vulnérables doivent être visitées ou appelées.',
      'Une souffrance qui dure ou menace la vie impose un recours aux professionnels ; en cas de danger, appelez le 15, le 112 ou le 3114.'
    ],
    sections: [
      {
        heading: 'Stress normal et signaux d’alerte',
        text: 'Face à une menace ou à une incertitude prolongée, le corps se met en alerte. Ces réactions sont normales et diminuent souvent avec le repos, le soutien et le retour à un rythme.',
        bullets: [
          'Signes fréquents : palpitations, tension musculaire, maux de tête, fatigue, difficultés à se concentrer, irritabilité, sommeil agité, envie de pleurer.',
          'Signaux qui doivent faire consulter : tristesse ou angoisse intense qui dure plus de deux semaines, impossibilité de s’occuper de soi ou de ses enfants, isolement total, consommation d’alcool ou de médicaments pour tenir, troubles du comportement alimentaire.',
          'Urgence : idées suicidaires, propos ou gestes de mise en danger, confusion, hallucinations, violence. N’attendez pas : appelez le 3114 (prévention du suicide, gratuit, 24 h/24) ou le 15 ou le 112 en cas de danger immédiat.'
        ]
      },
      {
        heading: 'S’aider soi-même et aider les autres',
        steps: [
          { title: 'Préserver les bases', text: 'Essayez de garder des horaires réguliers de sommeil, des repas simples et une hygiène de base. Le corps a besoin de repères.' },
          { title: 'Respirer et s’ancrer', text: 'Inspirez lentement, expirez plus longtemps que l’inspiration. Nommez cinq choses que vous voyez, entendez ou touchez pour revenir au présent.' },
          { title: 'Limiter le trop-plein d’informations', text: 'Consultez les informations une à deux fois par jour auprès de sources fiables, puis coupez les écrans.' },
          { title: 'Bouger et se détendre', text: 'Marchez, étirez-vous, bricolez ou faites une activité manuelle si vous le pouvez.' },
          { title: 'Parler à quelqu’un', text: 'Exprimez ce que vous ressentez à un proche de confiance. Écouter sans juger, sans minimiser et sans donner de leçons aide déjà beaucoup.' }
        ],
        bullets: [
          'Ne restez pas seul avec une inquiétude qui vous envahit : demandez de l’aide concrète (courses, garde d’enfants, repas, compagnie).',
          'Réduisez l’alcool, le tabac et le café, qui aggravent le stress et le sommeil.',
          'Aidez un proche en lui proposant une présence calme, en l’aidant à retrouver des routines et en l’accompagnant vers un professionnel si nécessaire.',
          'Ne forcez jamais quelqu’un à parler : proposez votre disponibilité et revenez plus tard.'
        ]
      },
      {
        heading: 'Enfants et adolescents',
        bullets: [
          'Expliquez la situation avec des mots simples et vrais, adaptés à l’âge, sans donner de détails effrayants.',
          'Maintenez les routines : repas, coucher, jeux, câlins et présence rassurante.',
          'Répondez à leurs questions sans les laisser porter les soucis des adultes.',
          'Limitez l’exposition aux images et aux informations anxiogènes, y compris à la télévision.',
          'Surveillez les changements : cauchemars, régressions chez le jeune enfant, colères, retrait, baisse des résultats scolaires, troubles du sommeil ou de l’appétit.',
          'Consultez le médecin, le pédiatre, la PMI, le psychologue scolaire ou un centre médico-psychologique si les difficultés persistent. En cas de danger pour un enfant, appelez le 119.'
        ]
      },
      {
        heading: 'Voisins et personnes isolées',
        text: 'L’entraide de proximité est un puissant facteur de protection. Un voisin qui appelle ou passe voir une personne isolée peut repérer tôt une dégradation.',
        bullets: [
          'Prenez régulièrement des nouvelles des personnes âgées, malades, en situation de handicap ou vivant seules.',
          'Proposez une aide concrète : courses, médicaments récupérés en pharmacie, un repas, un trajet, une recharge de téléphone.',
          'Échangez vos numéros et convenez d’un signe de vie à heure fixe.',
          'En cas de personne sans abri ou en détresse dans la rue, appelez le 115.',
          'Face à une personne sourde ou malentendante, le 114 permet de joindre les urgences par SMS.'
        ],
        callout: {
          tone: 'info',
          title: 'Quand chercher de l’aide',
          text: 'Médecin traitant, pharmacien, psychologue, centre médico-psychologique, maison des adolescents, ligne d’écoute associative : il existe des relais. Demander de l’aide n’est pas un échec.'
        }
      }
    ],
    warnings: [
      'En cas d’idées suicidaires, appelez le 3114 (gratuit, 24 h/24) ou le 15 ou le 112 en cas de danger immédiat.',
      'N’arrêtez jamais un traitement psychiatrique de votre propre initiative et ne donnez pas de médicaments à un proche sans avis médical.',
      'Ne minimisez pas une souffrance prolongée et ne restez pas seul face à une situation de violence ou de danger pour un enfant (119).',
      'Ces conseils ne remplacent ni un diagnostic ni un suivi médical ou psychologique.'
    ],
    sources: [
      'Organisation mondiale de la santé — Premiers secours psychologiques : guide pour les acteurs de terrain (2012)',
      'Croix-Rouge française — Soutien psychosocial : les gestes qui aident',
      'Ministère de la Santé — 3114, numéro national de prévention du suicide'
    ],
    related: ['trousse-de-secours', 'abri-urgence', 'premiers-gestes']
  }));
})(typeof globalThis !== 'undefined' ? globalThis : this);
