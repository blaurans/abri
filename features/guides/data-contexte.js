/* Abri — fiches « Catastrophes & société » (catastrophes, communication, vie quotidienne sans réseau).
   Contrat : Abri.guides.registerCategory(...) puis Abri.guides.registerSheet(...).
   Sources : recommandations officielles françaises et internationales, sans URL (application hors-ligne). */
(function (root) {
  'use strict';

  const Abri = root.Abri;
  if (!Abri || !Abri.guides) return;

  /* ------------------------------------------------------------------ */
  /* Catégories                                                          */
  /* ------------------------------------------------------------------ */

  Abri.guides.registerCategory({
    id: 'catastrophes',
    title: 'Catastrophes',
    icon: 'alert',
    order: 60,
    blurb: 'Réagir vite et juste face aux séismes, inondations, tempêtes, incendies et risques nucléaires.'
  });

  Abri.guides.registerCategory({
    id: 'communication',
    title: 'Communication & signaux',
    icon: 'radio',
    order: 70,
    blurb: 'S’organiser et transmettre l’essentiel quand les réseaux téléphoniques manquent.'
  });

  Abri.guides.registerCategory({
    id: 'societe',
    title: 'Vie quotidienne sans réseau',
    icon: 'users',
    order: 80,
    blurb: 'Eau non potable, papiers, argent et entraide de proximité en mode dégradé.'
  });

  /* ------------------------------------------------------------------ */
  /* Fiches                                                              */
  /* ------------------------------------------------------------------ */

  Abri.guides.registerSheet({
    id: 'premiers-gestes',
    category: 'catastrophes',
    title: 'Premiers gestes d’urgence',
    summary: 'Les quatre réflexes à appliquer face à un accident ou un malaise : protéger, alerter, examiner et transmettre, sans se mettre en danger.',
    level: 'essentiel',
    minutes: 5,
    keywords: ['secours', '112', 'alerter', 'protéger', 'urgence', 'premiers secours', 'appel', 'victime'],
    keyPoints: [
      'Protégez d’abord la zone pour éviter un second accident, sans jamais vous exposer vous-même.',
      'Appelez le 112 ou le numéro adapté (15, 17, 18, 114) et restez en ligne jusqu’aux instructions de l’opérateur.',
      'Vérifiez la conscience et la respiration sans déplacer la victime, sauf danger immédiat.',
      'Transmettez des faits précis : lieu exact, nombre de victimes, risques et évolution de l’état.',
      'Les gestes de réanimation et l’usage d’un défibrillateur sont détaillés dans la rubrique Urgences (#/urgences) : ils s’apprennent en formation.'
    ],
    sections: [
      {
        heading: 'Protéger : sécuriser avant d’agir',
        text: 'Avant tout geste, repérez ce qui pourrait blesser une autre personne ou vous blesser vous-même : circulation, incendie, fumée, câble électrique au sol, chute de débris, eau en mouvement, animal agité. Votre sécurité passe avant le sauvetage : un secouriste blessé ne peut plus aider personne et complique l’arrivée des secours.',
        bullets: [
          'Coupez ou éloignez la source de danger uniquement si vous pouvez le faire sans risque et si vous savez comment procéder.',
          'Faites reculer les témoins et demandez à quelqu’un de sécuriser les abords (baliser, tenir les portes, empêcher l’approche).',
          'Ne déplacez la victime que si sa vie est immédiatement menacée sur place (flamme, effondrement, gaz, noyade) ; sinon laissez-la dans la position où elle se trouve.',
          'Si le danger dépasse vos moyens (feu important, fumée dense, câble électrique, produit chimique), ne vous engagez pas : éloignez-vous et appelez les secours.'
        ]
      },
      {
        heading: 'Alerter : un appel court et complet',
        text: 'Appelez le 112 depuis un téléphone mobile ou fixe : c’est le numéro d’urgence européen, joignable même sans forfait actif s’il existe un réseau. Selon la situation et le pays, vous pouvez aussi joindre le 15 (SAMU, urgence médicale), le 18 (sapeurs-pompiers), le 17 (police ou gendarmerie) ou le 114 (personnes sourdes ou malentendantes, par SMS ou visiophonie). En mer, canal VHF 16 ou 196 depuis un téléphone.',
        steps: [
          { title: 'Donnez votre numéro', text: 'L’opérateur doit pouvoir vous rappeler si l’appel est coupé.' },
          { title: 'Précisez le lieu exact', text: 'Adresse, étage, code d’entrée, repère visible, nom de la rue et de la commune. Si vous ne connaissez pas l’adresse, décrivez le bâtiment et ce que vous voyez autour de vous.' },
          { title: 'Décrivez la situation', text: 'Nature de l’accident ou du malaise, nombre de victimes, âge approximatif, état apparent, risques présents (feu, fumée, électricité, circulation, produits chimiques).' },
          { title: 'Répondez aux questions', text: 'L’opérateur vous guide pour les gestes immédiats. Ne raccrochez pas avant qu’il vous y invite et laissez la ligne disponible.' }
        ]
      },
      {
        heading: 'Examiner sans déplacer',
        text: 'Approchez-vous calmement et parlez à la personne : demandez-lui son nom, ce qui s’est passé, si elle vous entend et si elle ressent une douleur. Une réponse cohérente et une respiration normale sont rassurantes, mais ne permettent pas à elles seules d’écarter une lésion interne : restez prudent et attendez les consignes des secours.',
        bullets: [
          'Conscience : la personne vous répond-elle ? Réagit-elle quand vous lui serrez doucement la main ou l’appelez ?',
          'Respiration : observez le mouvement de la poitrine ou du ventre et écoutez le souffle. Une respiration très lente, irrégulière, bruyante ou bloquée est un signe d’alerte majeur.',
          'Douleur et mouvement : demandez-lui de ne pas bouger si vous suspectez une lésion du dos, du cou ou de la tête, ou une fracture.',
          'Ne donnez ni à boire, ni à manger, ni médicament à une victime, surtout en cas de trouble de conscience.'
        ],
        callout: {
          tone: 'danger',
          title: 'Réanimation et défibrillateur',
          text: 'Les compressions thoraciques, l’utilisation d’un défibrillateur automatique externe (DAE) et les conduites à tenir selon les signes sont expliquées dans la rubrique Urgences (#/urgences). Sans formation, suivez précisément les instructions de l’opérateur du 112 ; l’application de secours peut aussi vous guider en temps réel.'
        }
      },
      {
        heading: 'Transmettre et passer le relais',
        text: 'Restez auprès de la victime si vous pouvez le faire en sécurité, rassurez-la avec des phrases simples et notez ce que vous observez : heure de l’accident, évolution de son état, gestes déjà effectués, traitements visibles ou connus. Ces informations aideront les secouristes à la prise en charge.',
        bullets: [
          'Préparez l’accès pour les secours : ouvrez la porte de l’immeuble, dégagez l’entrée, allumez la lumière si c’est utile et sans danger, envoyez quelqu’un au-devant de l’ambulance.',
          'Confiez les enfants et les personnes fragiles à un adulte présent ; ne les laissez pas assister seuls à la scène.',
          'Respectez la dignité de la victime : couvrez-la, écartez les curieux, ne photographiez pas et ne diffusez pas son état sur les réseaux.',
          'Si plusieurs personnes sont impliquées, désignez clairement une personne pour appeler et une autre pour guider les secours afin d’éviter les appels en double.'
        ]
      }
    ],
    warnings: [
      'Ces repères ne remplacent pas une formation de premiers secours : inscrivez-vous auprès de la Croix-Rouge française, de la Protection civile ou des sapeurs-pompiers.',
      'Ne vous mettez jamais en danger pour secourir une victime : un second accident aggrave la situation et gêne l’intervention des secours.',
      'Ne déplacez pas une personne blessée ou inconsciente sauf danger immédiat et ne lui donnez rien à boire ni à avaler.',
      'Les numéros d’urgence et leur signification varient selon les pays : renseignez-vous avant un déplacement à l’étranger.'
    ],
    sources: [
      'Croix-Rouge française — Les gestes qui sauvent : formations grand public aux premiers secours',
      'Ministère de l’Intérieur — Les numéros d’urgence en France (112, 15, 17, 18, 114)',
      'Direction générale de la Sécurité civile et de la gestion des crises — Les bons réflexes face aux situations d’urgence'
    ],
    related: ['communication-sans-reseau', 'trousse-de-secours', 'seisme', 'incendie', 'risque-nucleaire']
  });

  Abri.guides.registerSheet({
    id: 'seisme',
    category: 'catastrophes',
    title: 'Séisme : les bons réflexes',
    summary: 'Adopter le bon réflexe pendant la secousse, se protéger des chutes d’objets, gérer l’après-réplique et réagir en bord de mer.',
    level: 'essentiel',
    minutes: 6,
    keywords: ['séisme', 'tremblement de terre', 'secousse', 'réplique', 'tsunami', 'abri', 'préparation'],
    keyPoints: [
      'Pendant la secousse, mettez-vous à l’abri sous un meuble solide, protégez votre tête et votre nuque et restez loin des fenêtres.',
      'Ne sortez pas en courant, ne prenez pas l’ascenseur et n’allumez aucune flamme.',
      'Après la secousse, coupez le gaz, l’électricité et l’eau si vous pouvez le faire sans risque, puis attendez les consignes des autorités.',
      'Ne rentrez pas dans un bâtiment fissuré et attendez la fin des répliques.',
      'En bord de mer, éloignez-vous immédiatement de la côte et gagnez un point haut ou l’intérieur des terres dès qu’une secousse forte et longue est ressentie.'
    ],
    sections: [
      {
        heading: 'Pendant la secousse : où que vous soyez',
        text: 'Une secousse peut durer de quelques secondes à plus d’une minute. Les blessures sont le plus souvent causées par des objets qui tombent, des meubles qui basculent, des vitres brisées et des chutes, pas par l’effondrement du bâtiment lui-même. Agissez immédiatement, sans attendre de savoir si la secousse va s’arrêter.',
        bullets: [
          'À l’intérieur : éloignez-vous des fenêtres, des étagères et des objets suspendus ; abritez-vous sous une table solide ou contre un mur porteur, accroupissez-vous, protégez votre tête et votre nuque avec vos bras ; tenez fermement le meuble s’il peut se déplacer.',
          'Dans un lit : restez-y si vous ne pouvez pas rejoindre un abri solide, retournez-vous et protégez votre tête avec un oreiller ou vos bras.',
          'Dans une cuisine : coupez les feux si vous pouvez le faire en une seconde, puis éloignez-vous des placards et du plan de travail.',
          'À l’extérieur : éloignez-vous des façades, des balcons, des arbres, des poteaux et des lignes électriques ; rejoignez un espace dégagé comme une place ou un parking, sans courir au milieu des véhicules.',
          'En voiture : arrêtez-vous dès que possible dans un endroit dégagé, si nécessaire sur le bas-côté ; restez à l’intérieur, ne vous garez pas sous un pont, un tunnel, un immeuble ou une ligne à haute tension.',
          'En montagne ou en bord de mer : éloignez-vous des pentes instables et des falaises ; au bord de l’eau, mettez-vous en sécurité en hauteur dès la fin de la secousse.'
        ],
        callout: {
          tone: 'warn',
          title: 'Aucune flamme, aucun ascenseur',
          text: 'N’allumez pas de briquet ni d’allumette et ne touchez pas aux interrupteurs pendant ou juste après la secousse : une fuite de gaz peut être à l’origine d’une explosion. N’utilisez jamais l’ascenseur pour évacuer : les portes peuvent se bloquer et la cage descendre ou s’arrêter entre deux étages.'
        }
      },
      {
        heading: 'Juste après : sécuriser et s’informer',
        text: 'La première réplique peut survenir dans les minutes ou les heures qui suivent, et certaines répliques sont fortes. Évaluez calmement les dégâts autour de vous avant de vous déplacer, puis appliquez les consignes des secours et des autorités locales.',
        bullets: [
          'Aidez les personnes blessées ou bloquées sans déplacer les victimes, protégez-vous des chutes d’objets et appelez le 112 ou le 18 en cas de nécessité.',
          'Si vous pouvez le faire sans risque et sans aller dans une zone endommagée, coupez le gaz au compteur, l’électricité au disjoncteur et l’eau au robinet d’arrêt.',
          'N’utilisez pas de briquet, d’allumette ni d’appareil produisant une flamme ; ne fumez pas et ne remettez pas le gaz avant le contrôle d’un professionnel.',
          'N’utilisez le téléphone que pour les urgences graves : les réseaux sont saturés et doivent rester disponibles pour les secours.',
          'En cas d’évacuation ordonnée, emportez votre kit d’urgence, vos médicaments, vos documents et une radio à piles ; fermez la porte à clé et coupez les arrivées d’énergie.',
          'Ne prenez pas votre voiture pour aller chercher les enfants à l’école sauf instruction contraire : les enfants sont encadrés sur place et les routes doivent rester libres pour les secours.',
          'Écoutez la radio ou les messages officiels (FR-Alert, préfecture, mairie) et ne tenez compte que des informations des autorités.'
        ]
      },
      {
        heading: 'Si vous êtes bloqué sous des décombres',
        text: 'Si vous vous retrouvez piégé sous des débris ou dans une pièce partiellement effondrée, votre objectif est de rester conscient, visible ou audible, et de limiter les poussières.',
        bullets: [
          'Protégez votre bouche et votre nez avec un tissu, si possible légèrement humide, et respirez lentement.',
          'Évitez de crier en continu pour ne pas vous épuiser ; frappez sur un tuyau, un mur ou un objet métallique à intervalles réguliers pour signaler votre présence.',
          'Ne dégagez pas un poids qui comprime un membre si vous ne savez pas le faire : cela peut aggraver une lésion et provoquer des complications graves à la libération.',
          'Si vous avez un téléphone à portée, envoyez un message court et essayez d’appeler en économisant la batterie ; indiquez le bâtiment, l’étage et votre position dans la pièce.',
          'Gardez une source de lumière à portée sans allumer de flamme et couvrez-vous si possible pour lutter contre le froid.'
        ]
      },
      {
        heading: 'En bord de mer : le réflexe tsunami',
        text: 'Un séisme sous-marin ou proche de la côte peut provoquer un raz-de-marée. Une secousse forte, longue ou difficile à tenir debout est le signal naturel d’alerte : n’attendez pas le message des autorités pour réagir.',
        bullets: [
          'Éloignez-vous immédiatement de la plage, des ports, des embouchures et des rives ; ne restez pas pour observer la mer ni pour récupérer des affaires.',
          'Gagnez un point haut, un étage supérieur en béton ou l’intérieur des terres, aussi loin que possible de l’eau.',
          'Ne revenez pas sur la côte avant la levée officielle de l’alerte : plusieurs vagues peuvent suivre la première pendant des heures.',
          'Si vous êtes en mer, éloignez-vous vers le large en eau profonde et suivez les consignes du CROSS ou des autorités maritimes.'
        ]
      }
    ],
    warnings: [
      'Ne restez pas près des fenêtres, des balcons ou des façades pendant la secousse : les débris de verre et les éléments de construction tombent d’abord.',
      'Ne prenez pas l’ascenseur et ne rejoignez pas les escaliers en courant au milieu des secousses : attendez la fin du tremblement pour évacuer si nécessaire.',
      'N’entrez pas dans un bâtiment fissuré, même pour récupérer des affaires, et ne vous approchez pas des lignes électriques tombées.',
      'En bord de mer, ne vous fiez pas au calme apparent après la secousse : un retrait de l’eau peut précéder une vague et une secousse forte impose de gagner les hauteurs sans attendre.',
      'Les consignes locales priment sur ces repères généraux ; ne vous improvisez pas secouriste si vous n’y êtes pas formé.'
    ],
    sources: [
      'Ministère de l’Intérieur — Sécurité civile : Les bons réflexes en cas de séisme',
      'Géorisques (Ministère de la Transition écologique) — Le risque sismique et le plan familial de mise à l’abri',
      'BRGM — Le risque sismique en France métropolitaine et dans les Antilles'
    ],
    related: ['premiers-gestes', 'abri-urgence', 'communication-sans-reseau', 'papiers-argent-et-entraide', 'incendie']
  });

  Abri.guides.registerSheet({
    id: 'inondation',
    category: 'catastrophes',
    title: 'Inondation : les bons réflexes',
    summary: 'Anticiper la montée des eaux, ne jamais s’engager dans l’eau, se réfugier en hauteur et gérer l’après-crue sans risque sanitaire.',
    level: 'essentiel',
    minutes: 6,
    keywords: ['inondation', 'crue', 'montée des eaux', 'pluie', 'vigilance', 'sous-sol', 'eau non potable'],
    keyPoints: [
      'Ne circulez jamais à pied, à vélo ou en voiture sur une route ou un passage inondé : quelques dizaines de centimètres d’eau suffisent à emporter un véhicule ou à faire chuter un adulte.',
      'Ne descendez jamais dans une cave, un sous-sol, un parking souterrain ou un tunnel inondé : gagnez l’étage le plus haut, signalez-vous à une fenêtre ou au toit et appelez les secours.',
      'Ne touchez pas aux installations électriques mouillées et ne rétablissez pas l’électricité sans contrôle.',
      'Après la crue, ne buvez pas l’eau du robinet sans confirmation des autorités et ne consommez aucun aliment touché par l’eau.',
      'N’allez pas chercher les enfants à l’école sans consigne : ils sont généralement mis à l’abri et encadrés sur place.'
    ],
    sections: [
      {
        heading: 'Avant la montée des eaux',
        text: 'Les alertes météorologiques de Météo-France, les bulletins de Vigicrues et les messages des préfectures et des mairies informent sur le risque de crue. Une pluie intense en amont peut faire monter une rivière très rapidement, même s’il ne pleut pas encore chez vous. Préparez votre logement et vos affaires dès que l’alerte est annoncée.',
        bullets: [
          'Surveillez la vigilance pluie-inondation, crues et orages et tenez compte des consignes de votre commune.',
          'Montez les objets fragiles, les appareils électriques, les produits toxiques et les documents importants en hauteur ou à l’étage.',
          'Placez une trousse de secours, vos médicaments, une radio à piles, une lampe, des piles, de l’eau embouteillée et des aliments prêts à consommer dans un sac accessible.',
          'Dégagez si possible les regards et les gouttières sans monter sur le toit, et n’essayez pas de réparer seul une toiture détériorée.',
          'Garez votre véhicule sur un point haut uniquement si vous pouvez le faire avant la montée des eaux, sans emprunter de route déjà inondée.',
          'Prévenez un proche de votre situation et convenez d’un point de rassemblement si votre quartier est évacué.'
        ],
        callout: {
          tone: 'info',
          title: 'Électricité et gaz',
          text: 'Si l’eau monte et que vous pouvez couper le disjoncteur et le gaz sans vous mettre en danger, faites-le. Ne touchez jamais un tableau électrique avec les mains mouillées ou les pieds dans l’eau et ne descendez pas au sous-sol pour couper quoi que ce soit.'
        }
      },
      {
        heading: 'Si l’eau monte autour de vous',
        text: 'L’eau de crue est opaque, froide et peut cacher des plaques d’égout ouvertes, des trous, des branches, du mobilier et des fils électriques. Sa vitesse et la force du courant augmentent le danger bien au-delà de sa hauteur apparente.',
        steps: [
          { title: 'Ne vous engagez pas', text: 'Ne traversez pas une rue, un chemin ou un parking inondé à pied, à vélo, en trottinette ou en voiture. Faites demi-tour dès que l’eau recouvre la chaussée ou que le courant est visible.' },
          { title: 'Gagnez les étages', text: 'Montez au niveau le plus haut de la construction, emportez eau, médicaments, téléphone, radio et vêtements chauds. Restez éloigné des fenêtres et des vitres.' },
          { title: 'Ne descendez pas', text: 'N’allez jamais dans une cave, un sous-sol, un ascenseur ou un parking souterrain pour sauver des objets ou couper l’eau. L’eau peut y monter très vite et bloquer la sortie.' },
          { title: 'Signalez-vous', text: 'Si vous êtes bloqué, appelez le 112 ou le 18, donnez l’adresse exacte, l’étage et le nombre de personnes. Faites un signe visible à la fenêtre ou sur le toit sans monter sur une toiture dangereuse.' },
          { title: 'Attendez les secours', text: 'Ne tentez pas de nager ou de vous laisser porter par le courant. Suivez les instructions des sapeurs-pompiers et de la commune.' }
        ]
      },
      {
        heading: 'Pendant l’alerte et l’évacuation',
        text: 'Les secours et la mairie organisent les évacuations et ouvrent des lieux d’hébergement. Écoutez la radio et les messages officiels, et ne vous déplacez qu’en suivant les itinéraires indiqués.',
        bullets: [
          'N’allez pas chercher vos enfants à l’école sauf si les autorités le demandent : le personnel applique un plan de mise à l’abri.',
          'Ne prenez pas la voiture pour quitter la zone : les routes basses sont rapidement coupées et les embouteillages gênent les secours.',
          'Emportez vos médicaments, vos papiers, un chargeur ou une batterie externe, de l’eau et des provisions si vous devez évacuer.',
          'Fermez les portes et les fenêtres en partant si cela ne vous retarde pas ; ne laissez pas les animaux divaguer.',
          'Restez à l’écoute d’un poste radio à piles et ne croyez ni aux rumeurs ni aux informations non officielles.',
          'Si vous devez vous déplacer dans une zone partiellement inondée malgré les consignes, ne vous approchez pas des poteaux électriques, des câbles tombés et des bouches d’égout.'
        ]
      },
      {
        heading: 'Après la crue : eau, aliments et logement',
        text: 'L’eau d’une inondation est polluée par les boues, les égouts, les hydrocarbures et les produits chimiques. Le nettoyage, la remise en service des installations et la consommation d’eau et d’aliments demandent les mêmes précautions que pendant la crue.',
        bullets: [
          'Ne buvez pas l’eau du robinet et ne l’utilisez pas pour cuisiner, rincer les aliments ou vous brosser les dents tant que les autorités n’ont pas confirmé qu’elle est redevenue potable ; utilisez de l’eau embouteillée ou les points de distribution officiels.',
          'Jetez les aliments restés à température ambiante plus de deux heures et tous les produits frais ou emballés qui ont été en contact avec l’eau de crue.',
          'Aérez et faites sécher les pièces, désinfectez les surfaces touchées par l’eau avec des produits adaptés, et portez des gants et un masque lors du nettoyage des boues.',
          'Ne remettez pas en service un appareil électrique mouillé sans contrôle par un professionnel compétent et faites vérifier le gaz et le système de chauffage.',
          'Ne circulez pas dans les zones sinistrées pour regarder : laissez passer les secours et les équipes de rétablissement.',
          'Photographiez les dégâts et conservez les justificatifs avant les réparations pour votre assurance.'
        ],
        callout: {
          tone: 'warn',
          title: 'Eau non potable',
          text: 'Quand le réseau est restreint, respectez l’arrêté préfectoral ou le communiqué sanitaire : l’eau peut rester consommable pour la chasse d’eau ou le nettoyage selon les usages autorisés, mais jamais pour la boisson ou la préparation des repas sans consigne officielle. Voir la fiche « Eau du robinet non potable ».'
        }
      }
    ],
    warnings: [
      'Ne vous engagez jamais sur une route inondée : même une faible hauteur d’eau peut cacher un trou, un courant violent ou emporter votre véhicule.',
      'Ne descendez jamais dans une cave ou un parking souterrain en crue et ne touchez pas aux câbles électriques tombés.',
      'Ne buvez pas l’eau du robinet tant que les autorités n’ont pas levé la restriction, et ne consommez aucun aliment touché par l’eau de crue.',
      'Ne retirez pas une victime de sa voiture ou d’une zone d’eau courante sans l’intervention des secours, sauf danger immédiat pour vous et sans risquer votre propre vie.',
      'Ces repères ne remplacent pas les consignes de votre préfecture, de votre mairie et des sapeurs-pompiers.'
    ],
    sources: [
      'Ministère de l’Intérieur — Sécurité civile : Les bons réflexes en cas d’inondation',
      'Météo-France — La vigilance météorologique : pluie-inondation et orages',
      'Santé publique France — Recommandations sanitaires après une inondation'
    ],
    related: ['eau-du-robinet-non-potable', 'purifier-eau', 'abri-urgence', 'premiers-gestes', 'seisme']
  });

  Abri.guides.registerSheet({
    id: 'tempete-vent',
    category: 'catastrophes',
    title: 'Tempête et vents violents',
    summary: 'Se préparer avant la tempête, rester à l’abri pendant les rafales, éviter les chutes d’arbres et les câbles électriques et gérer l’après-tempête.',
    level: 'essentiel',
    minutes: 5,
    keywords: ['tempête', 'vent violent', 'rafales', 'alerte', 'câble électrique', 'arbre', 'tuile', 'groupe électrogène'],
    keyPoints: [
      'Fermez volets et fenêtres, rangez les objets qui peuvent s’envoler et restez à l’intérieur pendant l’alerte.',
      'Éloignez-vous des fenêtres et ne sortez pas observer la tempête.',
      'Ne touchez jamais un câble électrique tombé ou un arbre qui touche une ligne, même avec un objet en bois.',
      'Ne vous promenez pas en forêt ni sur le bord de mer après la tempête : arbres et branches peuvent tomber longtemps après les rafales.',
      'Utilisez un groupe électrogène ou un appareil à combustion uniquement à l’extérieur, à l’écart des fenêtres et des pièces de vie.'
    ],
    sections: [
      {
        heading: 'Avant l’arrivée des rafales',
        text: 'Les vigilances orange et rouge de Météo-France annoncent des vents pouvant mettre en danger les personnes et endommager les bâtiments. Anticipez la veille ou dès l’annonce pour ne pas avoir à sortir au moment le plus dangereux.',
        bullets: [
          'Rentrez ou fixez les objets extérieurs : mobilier de jardin, pots, poubelles, échelles, bâches, matériaux de chantier.',
          'Fermez volets, fenêtres et portes, et vérifiez que les ouvertures ne claquent pas.',
          'Dégagez les gouttières si vous pouvez le faire sans monter sur le toit et sans vous pencher ; confiez toute intervention en hauteur à un professionnel.',
          'Garez votre véhicule dans un garage ou un endroit dégagé, loin des arbres et des panneaux.',
          'Préparez une lampe de poche, une radio à piles, des piles, un chargeur ou une batterie externe, de l’eau et quelques aliments prêts à consommer.',
          'Faites le plein de carburant si vous en avez la possibilité avant l’alerte, sans faire d’attroupement aux stations.',
          'Rangez les animaux à l’abri et ne laissez rien sur le balcon qui pourrait être projeté.'
        ]
      },
      {
        heading: 'Pendant la tempête : rester à l’abri',
        text: 'La majorité des blessures surviennent pendant les rafales, lors de sorties inutiles ou de chutes d’objets. Même si une accalmie apparaît, une nouvelle rafale peut survenir brutalement.',
        bullets: [
          'Restez à l’intérieur et éloignez-vous des fenêtres, des baies vitrées et des pièces exposées au vent : dormez si possible dans une pièce sans fenêtre.',
          'Ne sortez pas sur le balcon, dans le jardin ou sur le toit pour observer ou réparer quoi que ce soit.',
          'Écoutez la radio et les bulletins de vigilance ; utilisez le téléphone seulement en cas d’urgence pour ne pas saturer les réseaux.',
          'Si vous devez sortir impérativement, couvrez-vous la tête et méfiez-vous des tuiles, branches, enseignes et vitrines ; ne passez pas sous les échafaudages ni près des arbres.',
          'En voiture, ralentissez, tenez fermement le volant et arrêtez-vous si nécessaire dans un endroit dégagé, jamais sous un arbre, un panneau, un pont ou une ligne électrique.',
          'Ne prenez pas la mer ni ne vous approchez du bord de mer ou des digues pendant la tempête.'
        ],
        callout: {
          tone: 'danger',
          title: 'Monoxyde de carbone',
          text: 'N’utilisez jamais un groupe électrogène, un réchaud à charbon, un poêle à pétrole d’appoint ou une cheminée obstruée dans une pièce fermée. Ces appareils dégagent du monoxyde de carbone, un gaz invisible et mortel : ils doivent fonctionner à l’extérieur ou être installés et entretenus selon les règles.'
        }
      },
      {
        heading: 'Arbres, lignes électriques et toitures',
        text: 'Après la tempête, les dangers persistent : branches fragilisées, arbres déracinés en attente de tomber, lignes électriques au sol, toitures et cheminées endommagées. Ne vous improvisez pas bûcheron, électricien ni couvreur.',
        bullets: [
          'Ne touchez jamais un câble électrique tombé, ni directement ni avec un bâton, une échelle ou un outil : une ligne peut rester sous tension. Éloignez les enfants et les animaux et appelez le 18 ou le gestionnaire du réseau.',
          'Signalez les arbres prêts à tomber ou les branches menaçant une route sans vous en approcher ; ne coupez pas un arbre qui touche une ligne électrique.',
          'Ne montez pas sur le toit pour poser une bâche ou remplacer des tuiles, surtout par vent résiduel : faites appel à un professionnel.',
          'N’entrez pas dans une forêt ou un bois après la tempête : des arbres et des branches peuvent chuter des heures ou des jours après.',
          'Ne vous approchez pas des bâtiments endommagés, des hangars déformés ou des murs fissurés.',
          'Si votre logement est privé d’électricité, utilisez une lampe de poche plutôt que des bougies et ne surchargez pas une batterie ou une installation de fortune.'
        ]
      },
      {
        heading: 'Après la tempête : vérifier et rendre service',
        text: 'Quand la vigilance est levée et que les autorités confirment la fin de l’épisode, faites prudemment le tour de votre logement et de vos proches, sans prendre de risque inutile.',
        bullets: [
          'Prenez des nouvelles de vos voisins âgés ou isolés et signalez toute personne qui a besoin d’aide.',
          'Vérifiez les cheminées, les évacuations de fumée et les appareils de chauffage avant de les utiliser : un conduit endommagé peut provoquer une intoxication au monoxyde de carbone ou un incendie.',
          'Jetez les aliments restés plus de deux heures à température ambiante et vérifiez les denrées du congélateur avec un thermomètre.',
          'Documentez les dégâts pour votre assurance avant de commencer les réparations et conservez les factures.',
          'Ne rétablissez pas vous-même un réseau ou un compteur endommagé : attendez les équipes compétentes.'
        ]
      }
    ],
    warnings: [
      'Ne sortez pas pendant les rafales et ne vous approchez pas des fenêtres : les vitres brisées et les objets projetés sont une cause fréquente de blessures.',
      'Ne touchez jamais un câble électrique tombé ou un objet en contact avec une ligne, et ne vous abritez pas sous un arbre.',
      'N’utilisez jamais de groupe électrogène, de chauffage d’appoint à combustion ou de barbecue dans une maison, un garage ou une cave : risque mortel d’intoxication au monoxyde de carbone.',
      'N’allez pas en forêt, sur le littoral ou sur un toit avant la levée de l’alerte et les consignes des autorités.',
      'Les consignes de votre préfecture et de votre mairie priment sur ces recommandations générales.'
    ],
    sources: [
      'Météo-France — Vigilance météorologique : vent violent et tempête',
      'Ministère de l’Intérieur — Sécurité civile : Les bons réflexes en cas de tempête',
      'Santé publique France — Monoxyde de carbone : les bons gestes pour éviter les intoxications'
    ],
    related: ['incendie', 'abri-urgence', 'premiers-gestes', 'communication-sans-reseau', 'grand-froid-canicule']
  });

  Abri.guides.registerSheet({
    id: 'incendie',
    category: 'catastrophes',
    title: 'Incendie : évacuer et réagir',
    summary: 'Alerter, évacuer sans attendre, se protéger des fumées, intervenir seulement sur un feu naissant et ne jamais retourner dans le bâtiment.',
    level: 'essentiel',
    minutes: 6,
    keywords: ['incendie', 'feu', 'fumée', 'évacuation', 'extincteur', 'friteuse', 'électrique', 'pompiers'],
    keyPoints: [
      'Appelez le 18 ou le 112 dès que vous constatez un incendie et restez en ligne.',
      'Évacuez immédiatement, fermez la porte derrière vous, ne prenez pas l’ascenseur et ne revenez jamais en arrière.',
      'En cas de fumée, restez baissé, protégez vos voies respiratoires avec un linge humide et rejoignez la sortie la plus proche.',
      'Si vous êtes bloqué dans une pièce, ne l’ouvrez pas si la porte est chaude ou si de la fumée entre : calfeutrez, signalez-vous à la fenêtre et appelez les secours.',
      'N’utilisez un extincteur que sur un feu naissant, avec l’appareil adapté et une issue libre derrière vous ; n’utilisez jamais d’eau sur une friteuse en feu ou un feu d’origine électrique.'
    ],
    sections: [
      {
        heading: 'Alerter et évacuer sans attendre',
        text: 'Un feu se développe en quelques minutes et la fumée peut rendre un logement ou un couloir impraticable en moins de deux ou trois minutes. Chaque seconde compte : donnez l’alerte et sortez avant de chercher à sauver des objets.',
        steps: [
          { title: 'Alertez les occupants', text: 'Criez « Au feu ! » en frappant aux portes, déclenchez l’alarme si elle est accessible sans danger et faites sortir tout le monde.' },
          { title: 'Appelez les secours', text: 'Composez le 18 ou le 112 depuis un lieu sûr, donnez l’adresse exacte, l’étage, la nature du feu, le nombre de personnes présentes et signalez toute personne encore à l’intérieur.' },
          { title: 'Sortez', text: 'Quittez le bâtiment par l’escalier, fermez la porte du logement ou de la pièce derrière vous pour limiter la fumée, et ne prenez ni ascenseur ni linge à récupérer.' },
          { title: 'Regroupez-vous', text: 'Rejoignez le point de rassemblement convenu, éloignez-vous des façades et des véhicules de secours, et signalez aux pompiers toute personne manquante.' },
          { title: 'Attendez', text: 'Ne rentrez pas dans le bâtiment avant l’autorisation des pompiers, même si le feu semble éteint.' }
        ],
        callout: {
          tone: 'danger',
          title: 'Ne jamais retourner en arrière',
          text: 'Un logement peut s’embraser brutalement lors d’un retour d’air ou d’une reprise de feu. Ne rentrez pas chercher un animal, un téléphone ou des papiers : indiquez-le aux pompiers, qui sont équipés pour intervenir.'
        }
      },
      {
        heading: 'Se protéger des fumées',
        text: 'La fumée est chaude, opaque et chargée de gaz toxiques comme le monoxyde de carbone. Elle s’accumule d’abord au plafond puis descend et comble les pièces et les cages d’escalier. C’est elle qui tue le plus souvent, avant les flammes.',
        bullets: [
          'Déplacez-vous accroupi ou à quatre pattes, sous la couche de fumée, en suivant un mur pour ne pas vous perdre.',
          'Masquez votre nez et votre bouche avec un linge humide si vous en avez un à portée, sans perdre de temps à le chercher.',
          'Ne prenez pas l’ascenseur : la cage peut s’ouvrir sur un niveau en feu ou s’arrêter entre deux étages.',
          'Ne sautez pas par une fenêtre ou un balcon en étage : si la porte est bloquée, signalez-vous par la fenêtre et attendez les secours.',
          'Si vous croisez une personne inconsciente ou à mobilité réduite sans pouvoir la porter en sécurité, sortez, indiquez sa localisation aux secours et n’entrez pas dans la fumée.'
        ]
      },
      {
        heading: 'Bloqué dans une pièce : attendre et se signaler',
        text: 'Si la fumée ou les flammes vous empêchent de rejoindre l’escalier, restez dans la pièce la plus éloignée du feu, si possible avec une fenêtre sur l’extérieur. L’objectif est de ralentir l’entrée de la fumée et de permettre aux pompiers de vous repérer.',
        bullets: [
          'Avant d’ouvrir une porte, touchez sa poignée et le haut de la porte avec le dos de la main : si c’est chaud, ou si de la fumée passe par les interstices, ne l’ouvrez pas.',
          'Bouchez les fentes du bas et des côtés de la porte avec des serviettes humides ou des draps, et si possible coupez la ventilation et le chauffage.',
          'Ouvrez la fenêtre seulement si elle donne sur l’extérieur et si la fumée n’y entre pas en masse ; restez près de l’air frais.',
          'Appelez le 112 ou le 18, indiquez que vous êtes bloqué à l’étage et dans quelle pièce, et agitez un linge clair à la fenêtre pour vous faire repérer.',
          'Restez calme, allongé sous la fenêtre si la fumée monte, et suivez les instructions des opérateurs.'
        ]
      },
      {
        heading: 'Extincteur et feu de cuisson',
        text: 'Un extincteur portatif ne sert qu’à éteindre un feu naissant, de la taille d’un petit tas de papiers ou d’une casserole, et seulement si vous avez déjà une issue libre derrière vous. Un extincteur mal choisi ou une mauvaise manipulation peut aggraver le feu.',
        bullets: [
          'Vérifiez le type d’extincteur : eau pulvérisée pour les matériaux solides, poudre ou dioxyde de carbone (CO2) pour les feux de gaz ou d’électricité et les liquides inflammables. L’eau est interdite sur les feux d’origine électrique et sur les huiles.',
          'Pour utiliser un extincteur : retirez la goupille, saisissez le tuyau ou la poignée, approchez-vous prudemment et dirigez le jet vers la base des flammes par mouvements réguliers ; gardez toujours la sortie derrière vous.',
          'Si le feu ne s’éteint pas immédiatement, si la pièce se remplit de fumée ou si vous hésitez, abandonnez l’appareil, fermez la porte et évacuez.',
          'Pour une friteuse ou une poêle en feu : coupez le gaz ou l’électricité si vous pouvez le faire sans vous brûler, couvrez aussitôt le récipient avec un couvercle ou une grande plaque, laissez refroidir sans bouger et n’ajoutez jamais d’eau.',
          'Un appareil électrique qui prend feu doit d’abord être débranché ou coupé au disjoncteur uniquement si vous pouvez le faire sans danger ; sinon évacuez et appelez les secours.'
        ],
        callout: {
          tone: 'warn',
          title: 'Feu de cuisson et monoxyde de carbone',
          text: 'N’utilisez jamais d’eau sur une poêle d’huile enflammée : l’eau se transforme en vapeur et projette l’huile en feu. Après un incendie, faites vérifier les installations et aérez avant de rallumer un appareil à combustion ; une intoxication au monoxyde de carbone peut persister dans l’air et les conduits.'
        }
      },
      {
        heading: 'Après l’incendie',
        text: 'Même un petit incendie peut laisser des braises cachées et des fumées toxiques dans les murs, les tissus et les gaines. Les personnes exposées à la fumée doivent signaler leurs symptômes aux secours ou à un médecin.',
        bullets: [
          'Ne rentrez pas dans le logement avant l’accord des pompiers, même pour ouvrir les fenêtres.',
          'Faites examiner toute personne exposée à la fumée, surtout en cas de maux de tête, nausées, vertiges, troubles de la conscience ou gêne respiratoire ; appelez le 15 ou le 112 en cas de symptômes inquiétants.',
          'Nettoyez les surfaces et les textiles touchés par les suies, et jetez les aliments exposés à la fumée ou restés à température ambiante.',
          'Ne rallumez pas un appareil de chauffage ou d’eau chaude endommagé sans contrôle d’un professionnel.',
          'Prévenez votre bailleur ou votre assurance et conservez les preuves des dégâts.'
        ]
      }
    ],
    warnings: [
      'Ne retournez jamais dans un bâtiment en feu ou encore fumant, même pour des personnes, des animaux ou des objets : indiquez leur présence aux sapeurs-pompiers.',
      'Ne prenez jamais l’ascenseur et ne vous réfugiez pas dans une salle de bain sans fenêtre pour fuir un incendie.',
      'Ne jetez jamais d’eau sur une friteuse enflammée, une casserole d’huile ou un appareil électrique sous tension.',
      'N’utilisez un extincteur que sur un feu naissant et si vous connaissez son fonctionnement ; sinon évacuez et appelez le 18 ou le 112.',
      'Une intoxication au monoxyde de carbone peut être mortelle : faites vérifier chaque année chaudières, chauffe-eau et conduits par un professionnel qualifié.'
    ],
    sources: [
      'Ministère de l’Intérieur — Sécurité civile : Les bons réflexes en cas d’incendie',
      'Fédération nationale des sapeurs-pompiers de France — Prévention des incendies domestiques et usage des extincteurs',
      'Santé publique France — Monoxyde de carbone : les bons gestes pour éviter les intoxications'
    ],
    related: ['tempete-vent', 'premiers-gestes', 'cuisiner-sans-energie', 'communication-sans-reseau', 'papiers-argent-et-entraide']
  });

  Abri.guides.registerSheet({
    id: 'risque-nucleaire',
    category: 'catastrophes',
    title: 'Risque nucléaire : se confiner et écouter',
    summary: 'Les bons réflexes en cas d’alerte nucléaire : se mettre à l’abri, écouter les consignes officielles, ne pas prendre d’iode de sa propre initiative et préparer une éventuelle évacuation.',
    level: 'essentiel',
    minutes: 6,
    keywords: ['nucléaire', 'accident nucléaire', 'confinement', 'iode', 'iode stable', 'sirène', 'alerte', 'irradiation'],
    keyPoints: [
      'Dès l’alerte, mettez-vous à l’abri dans un bâtiment en dur, fermez portes, fenêtres et volets, coupez la ventilation, la climatisation et le chauffage, et n’évacuez pas sans ordre des autorités.',
      'Écoutez la radio et suivez les consignes officielles de la préfecture et de l’Autorité de sûreté nucléaire (ASN).',
      'Ne prenez des comprimés d’iode stable que sur instruction expresse des autorités, à la posologie indiquée : jamais de votre propre initiative.',
      'N’allez pas chercher les enfants à l’école : ils sont mis à l’abri et pris en charge sur place selon le plan d’urgence.',
      'L’iode stable ne protège que la thyroïde et ne remplace ni le confinement ni les autres mesures.'
    ],
    sections: [
      {
        heading: 'Reconnaître l’alerte et se mettre à l’abri',
        text: 'Les installations nucléaires françaises sont entourées de sirènes d’alerte et les autorités peuvent relayer l’alerte par FR-Alert, la radio, la télévision ou les canaux officiels. Un accident peut être signalé par une sirène, un message d’alerte ou une consigne de confinement. Dans tous les cas, la première action est de se mettre à l’abri rapidement, sans attendre de détails.',
        steps: [
          { title: 'Entrez dans un bâtiment en dur', text: 'Rejoignez au plus vite une maison, un immeuble ou un local fermé, de préférence en maçonnerie. Ne restez pas dehors et n’allez pas chercher vos proches.' },
          { title: 'Confinez le logement', text: 'Fermez portes, fenêtres, volets et stores ; calfeutrez si possible les entrées d’air ; arrêtez la ventilation mécanique, la climatisation, le chauffage central et les ventilateurs.' },
          { title: 'Éloignez-vous des ouvertures', text: 'Installez-vous dans une pièce intérieure sans fenêtre, si possible au centre du bâtiment, et restez-y avec les occupants.' },
          { title: 'Écoutez les consignes', text: 'Allumez la radio à piles ou la radio du téléphone et attendez les informations officielles de la préfecture et de l’ASN.' },
          { title: 'Ne téléphonez pas inutilement', text: 'Réservez le téléphone aux urgences vitales et aux personnes dépendantes dont vous avez la charge ; les réseaux doivent rester disponibles pour les secours.' }
        ],
        callout: {
          tone: 'warn',
          title: 'Les enfants à l’école',
          text: 'Ne vous précipitez pas à l’école pour récupérer vos enfants : les établissements scolaires appliquent les consignes de confinement et gardent les élèves jusqu’à l’autorisation des autorités. Vous pourriez vous exposer au panache radioactif et compliquer leur prise en charge.'
        }
      },
      {
        heading: 'L’iode stable : uniquement sur ordre des autorités',
        text: 'Des comprimés d’iode stable (iodure de potassium) sont distribués autour de certaines installations nucléaires et peuvent être disponibles en pharmacie sur instruction des autorités. Ils saturent temporairement la thyroïde et réduisent la fixation de l’iode radioactif, en particulier chez les enfants, les adolescents et les femmes enceintes. Ils ne protègent pas des autres radionucléides ni de l’irradiation externe.',
        bullets: [
          'N’ouvrez et n’ingérez aucun comprimé d’iode stable sans instruction expresse de la préfecture, de l’ASN ou des autorités sanitaires.',
          'Suivez la posologie et les contre-indications indiquées par les autorités ou le pharmacien ; ne donnez pas de dose improvisée à un enfant, une femme enceinte ou une personne souffrant d’un trouble thyroïdien.',
          'Ne prenez pas d’iode à titre préventif « au cas où » : un usage inutile ou inadapté peut provoquer des effets indésirables, notamment thyroïdiens.',
          'L’iode ne remplace pas le confinement, l’évacuation ou les restrictions alimentaires décidées par les autorités.',
          'Si vous ne disposez pas de comprimés, ne vous déplacez pas pour en chercher : restez confiné et attendez les instructions sanitaires.'
        ],
        callout: {
          tone: 'danger',
          title: 'Jamais d’iode par précaution',
          text: 'L’iode stable n’est pas un médicament à prendre en prévention avant un accident. Une prise inutile ou sans consigne officielle n’apporte aucun bénéfice en cas d’accident et peut exposer à des effets indésirables. Seules les autorités décident de son utilisation et de son calendrier.'
        }
      },
      {
        heading: 'Manger, boire et sortir pendant l’alerte',
        text: 'Pendant la phase de confinement, les consignes sanitaires peuvent restreindre la consommation de l’eau du robinet, des produits frais du jardin, du lait local ou de certains aliments. Ne prenez aucune décision seul : les autorités précisent les zones et les produits concernés.',
        bullets: [
          'Ne buvez pas l’eau du robinet et ne consommez pas de fruits, légumes, lait ou produits frais locaux sans consigne officielle.',
          'Utilisez de l’eau embouteillée ou stockée à l’intérieur et des aliments emballés pour vous alimenter en attendant les instructions.',
          'N’ouvrez pas les fenêtres et ne sortez pas pour promener un animal ou jeter des déchets pendant le confinement.',
          'Ne prenez pas la voiture sauf nécessité absolue ou ordre d’évacuation : restez à l’abri des retombées et laissez les routes aux secours.',
          'Si vous devez sortir sur ordre des autorités pour une évacuation, fermez les arrivées d’air, coupez le gaz et l’électricité si cela est possible sans danger, emportez vos médicaments, papiers, eau et une radio.'
        ]
      },
      {
        heading: 'Attendre la levée des consignes et préparer la suite',
        text: 'Un accident nucléaire peut donner lieu à des mesures prolongées : confinement, évacuation, distribution d’iode, restrictions de consommation ou surveillance sanitaire. Les autorités communiquent sur les fréquences de radio et les canaux officiels.',
        bullets: [
          'Suivez les consignes de la préfecture et de l’ASN, même si vous n’habitez pas dans la commune directement concernée.',
          'Tenez compte des besoins particuliers : personnes âgées, malades, femmes enceintes et jeunes enfants, dont la prise en charge est précisée par les autorités sanitaires.',
          'Ne consommez aucun produit régional ou de jardin avant l’autorisation officielle et respectez les consignes de lavage ou de mise à l’écart.',
          'Si des symptômes apparaissent ou si vous êtes inquiet pour votre santé, contactez un professionnel de santé ou le 15 en signalant votre situation.',
          'Préparez une évacuation éventuelle avec un sac d’urgence, des copies de documents, des médicaments pour plusieurs jours et un contact extérieur à la zone.'
        ]
      }
    ],
    warnings: [
      'Ne prenez jamais de comprimés d’iode stable de votre propre initiative : uniquement sur ordre des autorités, qui précisent qui, quand et à quelle dose.',
      'Le confinement et les consignes de la préfecture passent avant toute autre action : ne sortez pas, n’allez pas chercher les enfants à l’école et n’évacuez pas sans ordre.',
      'L’iode stable ne protège pas contre tous les rayonnements ni contre tous les radionucléides : ne relâchez pas les autres précautions.',
      'Ne consommez pas d’eau du robinet, de produits frais locaux ni de lait sans autorisation des autorités sanitaires.',
      'Ces repères ne remplacent pas les consignes spécifiques à votre zone, publiées par la préfecture, l’ASN et les autorités sanitaires.'
    ],
    sources: [
      'Autorité de sûreté nucléaire (ASN) — Le risque nucléaire et les bons réflexes',
      'Ministère de l’Intérieur — Sécurité civile : Les bons réflexes en cas d’accident nucléaire',
      'Organisation mondiale de la Santé — Utilisation de l’iodure de potassium pour la protection de la thyroïde en situation d’urgence nucléaire ou radiologique'
    ],
    related: ['abri-urgence', 'communication-sans-reseau', 'premiers-gestes', 'trousse-de-secours', 'eau-du-robinet-non-potable']
  });

  Abri.guides.registerSheet({
    id: 'grand-froid-canicule',
    category: 'catastrophes',
    title: 'Grand froid et canicule',
    summary: 'Se protéger des températures extrêmes, reconnaître l’hypothermie, les engelures et le coup de chaleur, et prendre soin des personnes vulnérables.',
    level: 'essentiel',
    minutes: 7,
    keywords: ['grand froid', 'canicule', 'chaleur', 'hypothermie', 'engelure', 'déshydratation', 'coup de chaleur', 'vulnérables'],
    keyPoints: [
      'En grand froid, couvrez-vous en plusieurs couches, gardez la tête, les mains et les pieds au sec et chauffez votre logement à environ 19 °C si possible.',
      'N’utilisez jamais à l’intérieur un réchaud, un barbecue, un groupe électrogène ou un appareil à combustion non prévu pour le chauffage : le monoxyde de carbone est mortel.',
      'En cas d’hypothermie, réchauffez progressivement la personne, couvrez-la, donnez une boisson chaude sucrée et non alcoolisée si elle est consciente et appelez le 15 ou le 112 si elle est confuse ou somnolente.',
      'En canicule, buvez régulièrement sans attendre la soif et restez dans la pièce la plus fraîche ; un coup de chaleur (température élevée, confusion, peau chaude, perte de connaissance) est une urgence vitale : appelez le 112 ou le 15 et refroidissez immédiatement la personne.',
      'Prenez des nouvelles au moins deux fois par jour des personnes âgées, isolées, handicapées, des femmes enceintes et des jeunes enfants.'
    ],
    sections: [
      {
        heading: 'Grand froid : se protéger et rester au chaud',
        text: 'Le froid peut provoquer des engelures et une hypothermie en quelques heures, même à l’intérieur d’un logement mal chauffé. Les personnes âgées, les nourrissons, les personnes sans abri ou malades et celles qui prennent certains médicaments sont plus vulnérables.',
        bullets: [
          'Superposez plusieurs couches de vêtements, couvrez la tête, le cou, les mains et les pieds, et changez-vous dès que vos vêtements sont mouillés.',
          'Dans la maison, chauffez à environ 19 °C si possible, fermez les pièces inutilisées et calfeutrez les entrées d’air de la pièce de vie sans boucher les ventilations prévues pour les appareils à combustion.',
          'Si le chauffage est coupé, regroupez-vous dans une seule pièce, fermez les volets la nuit, utilisez des couvertures et des rideaux, et dormez dans la pièce la plus chaude.',
          'Ne surchauffez pas un logement avec un réchaud de camping, un four, un barbecue ou un appareil à combustion non destiné au chauffage : le monoxyde de carbone s’accumule sans odeur.',
          'Faites vérifier les appareils de chauffage et ramonez les conduits avant l’hiver ; n’obstruez jamais les grilles de ventilation.',
          'Protégez les canalisations du gel en fermant le robinet extérieur et en laissant couler un filet d’eau pendant les épisodes les plus froids si les tuyaux sont exposés.',
          'Limitez les sorties, surtout pour les personnes fragiles, et évitez l’alcool qui donne une fausse sensation de chaleur.'
        ]
      },
      {
        heading: 'Reconnaître l’hypothermie et les engelures',
        text: 'L’hypothermie est une baisse dangereuse de la température du corps. Elle s’installe progressivement et peut rendre la personne confuse avant qu’elle ne comprenne le danger. Les engelures touchent surtout les doigts, les orteils, le nez et les oreilles.',
        bullets: [
          'Hypothermie légère : frissons, peau froide et pâle, extrémités froides, fatigue et maladresse. Hypothermie grave : frissons qui disparaissent, peau grisâtre ou bleutée, confusion, parole pâteuse, somnolence, perte de connaissance.',
          'Conduite à tenir : mettez la personne à l’abri du froid et du vent, retirez les vêtements mouillés, couvrez-la avec des couvertures ou des vêtements secs, couvrez-lui la tête et réchauffez-la progressivement.',
          'Si la personne est consciente et peut avaler, donnez-lui une boisson chaude sucrée et non alcoolisée, sans forcer.',
          'N’utilisez pas de source de chaleur directe (bouillotte brûlante, cheminée, radiateur contre la peau), ne frictionnez pas la peau, ne donnez pas d’alcool et ne plongez pas la personne dans un bain chaud.',
          'Engelures : peau blanche, jaunâtre, cireuse ou bleutée, froide, avec parfois perte de sensibilité. Réchauffez lentement avec la main ou de l’eau tiède autour de 37 à 39 °C, ne frottez pas, ne percez pas les cloques et couvrez avec un pansement propre.',
          'Appelez le 15 ou le 112 en cas de confusion, de somnolence, de perte de connaissance, d’engelure étendue ou de douleur intense.'
        ],
        callout: {
          tone: 'danger',
          title: 'Aucune combustion dans la maison',
          text: 'Un groupe électrogène, un barbecue, un réchaud à charbon ou une chaudière mal entretenue dégagent du monoxyde de carbone, un gaz inodore et mortel. N’utilisez ces appareils à combustion jamais dans un logement, un garage ou une cave, et installez une alarme de monoxyde de carbone recommandée par les autorités si vous utilisez des appareils à combustion.'
        }
      },
      {
        heading: 'Canicule : se rafraîchir et bien s’hydrater',
        text: 'Les fortes chaleurs peuvent entraîner déshydratation, malaise et coup de chaleur, en particulier chez les personnes âgées, les jeunes enfants, les personnes handicapées, les femmes enceintes, les travailleurs exposés et les personnes sans abri. La chaleur s’accumule surtout dans les logements exposés au soleil.',
        bullets: [
          'Buvez régulièrement de l’eau, sans attendre la soif, et plus que d’habitude : plusieurs verres par jour, sauf avis médical contraire pour certaines personnes.',
          'Évitez l’alcool, les boissons très sucrées et les boissons énergisantes ; mangez normalement, avec des fruits et légumes riches en eau.',
          'Fermez volets, rideaux et fenêtres exposés au soleil pendant la journée, et aérez tôt le matin ou la nuit quand l’air extérieur est plus frais.',
          'Restez dans la pièce la plus fraîche du logement, de préférence au rez-de-chaussée ou au sous-sol si votre logement en dispose et si l’accès est sûr.',
          'Mouillez-vous le corps (visage, bras, jambes) avec un linge humide, aspergez-vous, ventilez si possible et prenez des douches ou des bains tièdes si vous le pouvez.',
          'Évitez les efforts physiques aux heures les plus chaudes, ne sortez pas sans chapeau ni vêtements clairs et légers, et ne laissez jamais un enfant, une personne âgée ou un animal dans une voiture stationnée.',
          'Prévoyez des repas sans cuisson qui n’exigent pas d’allumer le four ou les plaques, et vérifiez la température des aliments conservés.'
        ]
      },
      {
        heading: 'Reconnaître le coup de chaleur',
        text: 'L’épuisement par la chaleur se manifeste par une grande fatigue, des vertiges, des maux de tête, des nausées, des crampes ou une transpiration abondante. Le coup de chaleur est plus grave : le corps ne parvient plus à réguler sa température et la personne peut perdre connaissance ou faire des convulsions.',
        bullets: [
          'Signes d’alerte : peau très chaude et souvent sèche ou moite, température élevée, confusion, propos incohérents, agitation, somnolence, convulsions, perte de connaissance.',
          'Appelez immédiatement le 112 ou le 15 et décrivez les symptômes.',
          'En attendant les secours, installez la personne à l’ombre ou dans un endroit frais, retirez les vêtements superflus, aspergez-la ou baignez-la dans de l’eau fraîche si possible, ventilez et refroidissez le corps le plus vite possible.',
          'Ne donnez à boire que si la personne est parfaitement consciente et peut avaler sans difficulté ; n’attendez pas pour refroidir.',
          'Pour un malaise léger chez une personne consciente, installez-la au frais, faites-la boire de l’eau et surveillez son état ; si les symptômes persistent ou s’aggravent, appelez le 15.'
        ]
      },
      {
        heading: 'Protéger les personnes vulnérables et s’entraider',
        text: 'Les épisodes de froid et de chaleur peuvent isoler les personnes fragiles. Un appel ou une visite peut suffire à repérer un malaise, une déshydratation ou un logement trop froid ou trop chaud.',
        bullets: [
          'Prenez des nouvelles au moins deux fois par jour des voisins âgés, isolés, malades ou handicapés, et proposez-leur de l’eau, une pièce fraîche ou de l’aide pour se couvrir.',
          'Établissez une liste des personnes vulnérables de votre entourage ou de votre immeuble, avec un contact d’urgence papier.',
          'En canicule, donnez l’alerte au 15 si vous trouvez une personne confuse, très chaude, incapable de boire ou inconsciente ; en cas de froid, si elle est glacée, confuse ou ne frissonne plus.',
          'Ne couvrez pas un nourrisson ni une personne âgée de trop de couvertures en cas de forte fièvre ou de coup de chaleur : cherchez à refroidir.',
          'Signalez aux services sociaux ou à la mairie les personnes sans abri exposées ou les logements sans chauffage en hiver ; en cas de danger immédiat, appelez le 112 ou le 15.'
        ]
      }
    ],
    warnings: [
      'N’utilisez jamais de groupe électrogène, de barbecue, de réchaud à charbon ou d’appareil à combustion non destiné au chauffage dans un logement, un garage ou une cave : le monoxyde de carbone est mortel et invisible.',
      'Ne donnez pas d’alcool pour réchauffer une personne et n’appliquez pas de chaleur intense directement sur la peau (bouillotte brûlante, flamme, bain très chaud).',
      'Ne frictionnez pas une engelure et ne percez pas les cloques.',
      'Un coup de chaleur ou une hypothermie avec confusion, somnolence ou perte de connaissance est une urgence vitale : appelez le 112 ou le 15 et refroidissez ou réchauffez immédiatement la personne.',
      'Ne laissez jamais un enfant, une personne âgée ou un animal dans une voiture stationnée, même quelques minutes.',
      'Ces conseils ne remplacent pas un avis médical, en particulier si la personne prend des médicaments ou souffre d’une maladie chronique.'
    ],
    sources: [
      'Santé publique France — Canicule et fortes chaleurs : les bons gestes',
      'Santé publique France — Grand froid : les bons gestes',
      'Ministère de l’Intérieur — Sécurité civile : Vague de chaleur et grand froid, les bons réflexes'
    ],
    related: ['se-proteger-du-froid', 'se-rafraichir', 'abri-urgence', 'eau-du-robinet-non-potable', 'premiers-gestes']
  });

  Abri.guides.registerSheet({
    id: 'communication-sans-reseau',
    category: 'communication',
    title: 'Communiquer sans réseau',
    summary: 'Préparer des moyens de communication de secours, utiliser radios et points de rassemblement, et transmettre des messages courts et clairs quand téléphone et internet ne fonctionnent plus.',
    level: 'utile',
    minutes: 6,
    keywords: ['radio', 'PMR446', 'CB', 'communication', 'point de rassemblement', 'message court', 'téléphone', 'réseau', 'SMS'],
    keyPoints: [
      'Quand le réseau est saturé ou coupé, privilégiez les messages écrits courts, les SMS et les points de rassemblement convenus à l’avance.',
      'Une radio PMR446 ou une CB 27 MHz permet de communiquer sans abonnement à courte portée, mais un réseau radio amateur exige une licence.',
      'Convenez à l’avance d’un point de rassemblement proche, d’un point de repli et d’un point hors zone, et écrivez-les sur papier.',
      'Un message efficace suit un ordre simple : qui parle, d’où, quand, état, besoin et prochaine action.',
      'Les secours et les messages de détresse ont priorité absolue : n’émettez jamais d’appel fictif et ne monopolisez pas les fréquences.'
    ],
    sections: [
      {
        heading: 'Préparer une communication qui ne dépend pas du réseau',
        text: 'Lors d’une panne électrique prolongée, d’une catastrophe ou d’une saturation des réseaux, les appels mobiles peuvent échouer alors que le quartier reste debout. Une préparation simple, écrite sur papier et connue de tous les membres du foyer, permet de garder le lien.',
        bullets: [
          'Notez sur une feuille les numéros importants (famille, voisins, médecin, mairie, secours) et gardez-la dans votre portefeuille, votre sac d’urgence et près du téléphone.',
          'Prévoyez une radio à piles ou à manivelle, avec piles de rechange, et repérez les stations locales qui diffusent les consignes des autorités.',
          'Conservez une batterie externe chargée, des câbles et si possible un moyen de recharge solaire ; économisez la batterie du téléphone en activant le mode avion ou en le laissant éteint entre deux utilisations.',
          'Imprimez un plan du quartier avec les points de rassemblement, les boîtes à lettres, la mairie, les commerces et les abris possibles, et convenez de rendez-vous horaires si vous êtes séparés.',
          'Apprenez par cœur deux ou trois numéros essentiels et le nom de votre rue et de votre quartier, sans compter sur l’application de cartes du téléphone.'
        ]
      },
      {
        heading: 'Radios PMR446 et CB 27 MHz : ce qu’elles permettent',
        text: 'Les talkies-walkies PMR446 et les postes CB 27 MHz permettent de parler sans abonnement ni réseau téléphonique, à condition de respecter la réglementation et les limites de portée. Ils sont utiles pour rester en contact dans un quartier, un chantier familial ou un convoi, pas pour joindre les secours à longue distance.',
        bullets: [
          'PMR446 : canaux dans la bande 446 MHz, puissance limitée, utilisables sans licence en Europe ; la portée va de quelques centaines de mètres en ville à quelques kilomètres en vue dégagée, moins dans un bâtiment ou un sous-sol.',
          'CB 27 MHz : 40 canaux dans la bande 26,965 à 27,405 MHz, utilisable sans licence en France ; la portée dépend fortement de l’antenne, du relief et de la météo.',
          'Éloignez l’antenne du corps, parlez distinctement à 5 à 10 cm du micro et attendez un court instant entre « reçu » et votre réponse.',
          'Convenez à l’avance d’un canal et d’une plage horaire d’écoute (par exemple toutes les heures pendant cinq minutes) pour économiser les piles et éviter que tout le monde parle en même temps.',
          'Les réseaux de radio amateur sont organisés et nécessitent une licence : n’émettez pas sur leurs fréquences sans autorisation.',
          'La VHF marine, dont le canal 16 (156,800 MHz), est réservée aux navires et à la détresse en mer : elle ne doit pas être utilisée pour des conversations privées depuis la terre.',
          'Testez vos radios avant l’épisode de crise, notez les canaux convenus et apprenez aux enfants à les utiliser sans jouer avec les boutons.'
        ],
        callout: {
          tone: 'warn',
          title: 'Réglementation et portée',
          text: 'La réglementation des fréquences et des puissances peut varier selon les pays et évoluer : vérifiez les règles locales et n’émettez jamais sans autorisation sur une bande réservée. La portée annoncée par les fabricants est souvent obtenue en vue directe et par beau temps : ne comptez pas sur une radio pour appeler les secours.'
        }
      },
      {
        heading: 'Points de rassemblement et messages écrits',
        text: 'La communication ne se limite pas aux ondes : un lieu et une heure convenus à l’avance, un mot laissé sur la porte ou une boîte aux lettres partagée fonctionnent même sans électricité ni réseau. C’est souvent le moyen le plus fiable de retrouver un proche après une séparation.',
        bullets: [
          'Définissez trois lieux : un point proche de chez vous (devant l’immeuble ou l’école), un point de quartier (place, mairie, stade) et un point hors zone (chez un proche ou à la sortie de la ville).',
          'Fixez des rendez-vous précis : par exemple à H+1, H+3 et H+12 après l’événement, en sachant que le point hors zone sera le dernier utilisé si le quartier est fermé.',
          'Laissez un mot visible sur la porte ou dans la boîte aux lettres avec la date, l’heure, les personnes parties et le lieu où vous vous trouvez ; ne laissez pas de clé ni d’information sensible.',
          'Utilisez le SMS ou la messagerie quand le réseau passe brièvement : un message court et horodaté atteint souvent sa destination quand un appel ne peut pas se connecter.',
          'Si vous laissez un message sur un répondeur ou une boîte vocale, parlez lentement : nom, date et heure, lieu, état des personnes, besoin éventuel, numéro ou lieu où vous joindre.',
          'Formez un message type pour la radio : « Ici Marie, quartier des Halles, 18 h 30, tout le monde va bien, besoin de rien, je réécoute à 19 h. » Un message radio ne doit pas contenir d’informations personnelles sensibles.'
        ]
      },
      {
        heading: 'Donner et recevoir une information utile',
        text: 'En situation dégradée, l’objectif n’est pas de raconter la journée mais de transmettre des faits vérifiés et de coordonner l’entraide. Les rumeurs et les appels répétés encombrent les réseaux et fatiguent les équipes.',
        bullets: [
          'Avant de relayer une information, vérifiez sa source : autorité, préfecture, radio officielle, mairie ou personne directement concernée.',
          'Soyez bref et précis : qui, où, quand, combien de personnes, état, besoin et prochaine action ; notez le message et l’heure.',
          'Ne divulguez pas l’adresse d’une personne isolée, sa maladie ou ses codes à des inconnus ; partagez seulement ce qui est nécessaire à l’entraide.',
          'En cas de détresse, appelez le 112 ou le 18 dès que possible ; sur radio marine, lancez un message de détresse sur le canal 16 selon votre formation.',
          'Préservez les piles : baissez le volume, coupez les appareils inutiles, notez les rendez-vous d’écoute et évitez les émissions longues.',
          'Tenez un petit carnet de bord : heure des appels, messages reçus, décisions prises et personnes à prévenir. Cela aide quand la fatigue brouille la mémoire.'
        ]
      }
    ],
    warnings: [
      'N’émettez jamais de faux appel de détresse ni d’appel fantaisiste : cela mobilise des secours et expose à des sanctions.',
      'La portée des radios PMR446 et CB est très variable et ne permet pas de joindre les secours à distance : ne remplacez pas un appel d’urgence par une tentative radio.',
      'N’utilisez pas de fréquences réservées aux secours, à l’aviation, à la marine ou aux radioamateurs sans y être autorisé.',
      'Ne communiquez jamais de données bancaires, de codes ou d’informations médicales sur des ondes ouvertes ou à des inconnus.',
      'Conservez des piles et testez régulièrement votre matériel : une radio ou une lampe sans piles ne sert à rien le jour du besoin.'
    ],
    sources: [
      'Agence nationale des fréquences (ANFR) — Conditions d’utilisation des bandes PMR446 et 27 MHz (CB)',
      'Ministère de l’Intérieur — Sécurité civile : Le plan familial de mise à l’abri et les consignes de sauvegarde',
      'Ministère de la Mer — La VHF marine et le canal 16 de détresse'
    ],
    related: ['papiers-argent-et-entraide', 'premiers-gestes', 'abri-urgence', 'seisme', 'risque-nucleaire']
  });

  Abri.guides.registerSheet({
    id: 'eau-du-robinet-non-potable',
    category: 'societe',
    title: 'Eau du robinet non potable',
    summary: 'Comprendre une restriction d’usage de l’eau potable, respecter les interdictions, s’approvisionner en eau sûre et attendre la levée officielle des consignes.',
    level: 'essentiel',
    minutes: 5,
    keywords: ['eau du robinet', 'non potable', 'restriction', 'préfecture', 'ARS', 'javel', 'biberon', 'vaisselle', 'eau embouteillée'],
    keyPoints: [
      'Une eau qui semble claire et sans odeur peut être contaminée : seule l’annonce des autorités (préfecture, ARS, mairie) permet de savoir si l’eau du robinet est consommable.',
      'Quand l’eau est déclarée non potable, ne la buvez pas et ne l’utilisez pas pour vous brosser les dents, faire des glaçons, cuisiner, laver les fruits et légumes ou préparer les biberons.',
      'Utilisez de l’eau embouteillée scellée ou les points de distribution officiels ; en cas de doute sur la qualité bactériologique, seule l’ébullition ou une désinfection autorisée convient, jamais contre une pollution chimique.',
      'N’ajoutez pas d’eau de Javel dans l’eau du robinet sans instruction précise des autorités sanitaires et ne la versez jamais dans une eau trouble.',
      'Attendez la levée officielle de la restriction avant de consommer l’eau du robinet et respectez les consignes de purge des canalisations.'
    ],
    sections: [
      {
        heading: 'Reconnaître une restriction et comprendre l’enjeu',
        text: 'Les restrictions d’usage de l’eau du robinet sont annoncées par la préfecture, l’Agence régionale de santé (ARS), la commune ou le gestionnaire du réseau, par courrier, affichage, presse, radio, SMS ou site officiel. Elles peuvent être préventives ou consécutives à une pollution, à une crue, à une panne ou à une contamination bactériologique.',
        bullets: [
          'Ne vous fiez ni à la limpidité, ni à l’absence d’odeur ou de goût : une eau peut contenir des bactéries, des nitrates, des pesticides, du plomb ou d’autres polluants sans que cela se voie.',
          'Lisez précisément la nature de la restriction : elle peut concerner toute consommation, seulement la boisson, les aliments des nourrissons, ou certains usages comme le lavage des dents ou la vaisselle.',
          'Tenez compte des populations sensibles : nourrissons, femmes enceintes, personnes âgées ou immunodéprimées doivent utiliser uniquement l’eau embouteillée ou les points de distribution officiels.',
          'Conservez le communiqué ou l’arrêté préfectoral et notez la date de début de la restriction pour suivre sa levée.'
        ]
      },
      {
        heading: 'Ce qu’il ne faut pas faire avec l’eau non potable',
        text: 'L’eau du robinet déclarée non potable ne doit pas être utilisée pour tout ce qui entre en contact avec la bouche ou les aliments. Les usages domestiques non alimentaires peuvent rester autorisés, mais ils dépendent du motif de la restriction et des consignes locales.',
        table: {
          head: ['Usage', 'Eau non potable : à retenir'],
          rows: [
            ['Boisson et brossage des dents', 'Interdit : utilisez de l’eau embouteillée scellée ou de l’eau bouillie selon les consignes.'],
            ['Biberons, soupes, glaçons, aliments crus', 'Interdit : préparez uniquement avec de l’eau potable officielle.'],
            ['Lavage des fruits, légumes et de la vaisselle', 'Interdit à l’eau du robinet non potable si la restriction porte sur l’usage alimentaire.'],
            ['Douche, lavage des mains, lessive', 'À vérifier dans le communiqué local : certains usages restent autorisés, d’autres sont déconseillés.'],
            ['Chasse d’eau, nettoyage des sols', 'Souvent tolérés selon les instructions de la préfecture et de la mairie ; évitez tout contact avec la bouche et les yeux.']
          ]
        },
        callout: {
          tone: 'warn',
          title: 'Biberons et nourrissons',
          text: 'Pour les nourrissons et les personnes fragiles, n’utilisez jamais l’eau du robinet non potable, même bouillie, si la restriction est liée à une pollution chimique. Utilisez de l’eau embouteillée adaptée ou les points de distribution indiqués par la mairie, et suivez les consignes sanitaires locales.'
        }
      },
      {
        heading: 'Comment obtenir de l’eau potable en attendant',
        text: 'Le moyen le plus sûr est de l’eau embouteillée scellée ou l’eau fournie par les points de distribution officiels. Les méthodes de traitement domestique ne conviennent que dans certaines situations et ne doivent pas être improvisées.',
        bullets: [
          'Faites bouillir l’eau claire à gros bouillons pendant 1 minute (3 minutes au-dessus de 2 000 m d’altitude) si les autorités indiquent qu’il s’agit d’une contamination microbiologique et qu’aucune pollution chimique n’est en cause ; laissez refroidir à couvert et conservez-la au frais.',
          'L’ébullition tue les bactéries et les virus, mais ne retire ni les nitrates, ni les pesticides, ni les métaux lourds, ni les matières chimiques : en cas de doute sur une pollution chimique, utilisez uniquement de l’eau embouteillée ou les points de distribution.',
          'N’ajoutez pas d’eau de Javel dans l’eau du robinet sans instruction expresse des autorités sanitaires ; la dose et le temps de contact dépendent de la concentration du produit et de la qualité de l’eau. Consultez la fiche « Purifier l’eau » et l’outil Eau avant toute désinfection.',
          'Ne désinfectez jamais une eau trouble ou colorée avec de la Javel sans l’avoir filtrée et sans consigne sanitaire.',
          'Pour la vaisselle et le lavage des mains quand la restriction est totale, utilisez de l’eau embouteillée ou des lingettes et solutions hydroalcooliques adaptées ; ne gaspillez pas l’eau de boisson.',
          'En cas de rupture d’approvisionnement, la mairie ou la préfecture organise en général une distribution d’eau et des points d’accueil : écoutez la radio ou consultez les affichages officiels.'
        ]
      },
      {
        heading: 'Après la restriction : purger et vérifier',
        text: 'La fin de l’alerte est annoncée par les autorités sanitaires : ne la déduisez pas du retour d’une odeur normale ni de la fin de la panne. Quand la levée est confirmée, quelques précautions restent utiles.',
        bullets: [
          'Laissez couler l’eau du robinet quelques minutes avant de l’utiliser, en respectant les consignes de purge fournies par votre gestionnaire ou votre mairie.',
          'Démarrez ou videz les appareils qui ont stocké de l’eau non potable : filtre à eau, carafe filtrante, machine à glaçons, réservoir de cafetière, humidificateur.',
          'Jetez les glaçons, boissons et aliments préparés avec l’eau du robinet pendant la restriction et nettoyez les récipients avec de l’eau potable.',
          'Si un symptôme digestif ou une autre inquiétude apparaît après consommation d’eau non potable, contactez un médecin ou le 15 en signalant la situation.',
          'Conservez une réserve d’eau embouteillée pour les prochaines coupures ou restrictions, à l’abri de la chaleur et de la lumière, sans dépasser les dates de péremption.'
        ]
      }
    ],
    warnings: [
      'Ne buvez jamais une eau déclarée non potable et n’en faites pas boire à un enfant, à une personne âgée, à une femme enceinte ou à une personne malade.',
      'Ne vous fiez jamais à l’aspect, à l’odeur ou au goût de l’eau pour la croire potable : seules les autorités sanitaires peuvent lever une restriction.',
      'L’ébullition ou la Javel ne neutralisent pas les pollutions chimiques (nitrates, pesticides, métaux lourds) et ne remplacent jamais de l’eau embouteillée en cas de doute.',
      'N’ajoutez jamais d’eau de Javel dans l’eau du robinet sans consigne précise des autorités et ne la mélangez avec aucun autre produit.',
      'En cas de symptômes médicaux ou de doute sur votre santé, appelez le 15 ou consultez un professionnel de santé ; ces conseils ne remplacent pas un avis médical.'
    ],
    sources: [
      'Ministère de la Santé et de l’Accès aux soins — Eau du robinet : qualité, restrictions d’usage et consignes sanitaires',
      'Santé publique France — L’eau du robinet : les bons réflexes en cas de restriction',
      'ANSES — Eau du robinet et sécurité sanitaire des aliments'
    ],
    related: ['inondation', 'purifier-eau', 'stocker-eau']
  });

  Abri.guides.registerSheet({
    id: 'papiers-argent-et-entraide',
    category: 'societe',
    title: 'Papiers, argent et entraide',
    summary: 'Sauvegarder ses documents, garder un peu d’argent en mode dégradé et organiser une entraide de quartier qui protège les personnes vulnérables.',
    level: 'utile',
    minutes: 6,
    keywords: ['documents', 'papiers', 'argent', 'espèces', 'entraide', 'voisins', 'personnes vulnérables', 'arnaques', 'sauvegarde'],
    keyPoints: [
      'Conservez des copies papier et numériques de vos documents essentiels à deux endroits distincts, et gardez les originaux dans une pochette étanche.',
      'Gardez un peu d’argent liquide en petites coupures, sans tout retirer : cartes et distributeurs peuvent être hors service si le réseau ou l’électricité manquent.',
      'Établissez une liste écrite de voisins et de personnes vulnérables, convenez de points de rassemblement et de messages simples par écrit, avec un binôme chargé de prendre des nouvelles matin et soir.',
      'Méfiez-vous des faux agents, faux travaux et demandes de codes bancaires, surtout auprès des personnes âgées ou isolées.',
      'En cas de danger vital, appelez le 15 ou le 112 ; pour un soutien social, contactez la mairie ou le CCAS.'
    ],
    sections: [
      {
        heading: 'Préparer une pochette de documents',
        text: 'Perdre ses papiers au moment d’une évacuation, d’un sinistre ou d’une fermeture administrative complique les démarches médicales, bancaires et de logement. Une pochette préparée à l’avance, connue de tous les adultes du foyer, évite de fouiller dans l’urgence.',
        bullets: [
          'Copiez ou scannez les pièces d’identité, le livret de famille, les actes de naissance et de mariage, le carnet de santé ou de vaccination, la carte Vitale et la carte de mutuelle.',
          'Ajoutez les contrats d’assurance habitation et automobile, le bail ou le titre de propriété, les factures récentes d’eau et d’électricité, les coordonnées de la banque et les numéros d’opposition.',
          'Préparez une liste à jour des médicaments, des allergies, des traitements en cours et des coordonnées du médecin traitant, ainsi que les ordonnances pour plusieurs jours si un traitement est indispensable.',
          'Conservez les originaux dans une pochette étanche, à l’abri de l’humidité, et rangez les copies papier dans le sac d’évacuation ; placez une copie numérique sur une clé USB ou un disque rangé à un autre endroit.',
          'Notez sur une fiche les personnes à prévenir, leur lien et leur téléphone, et vérifiez que les adolescents savent où se trouve la pochette.'
        ],
        callout: {
          tone: 'info',
          title: 'Version papier d’abord',
          text: 'Sans électricité ni réseau, une copie papier reste accessible et se présente facilement à un médecin ou à un agent. La copie numérique est un complément, pas un remplacement : vérifiez régulièrement que vous pouvez encore lire la clé USB.'
        }
      },
      {
        heading: 'Argent et paiements quand le réseau tombe',
        text: 'En cas de coupure prolongée, les terminaux de paiement, les distributeurs automatiques et les applications bancaires peuvent cesser de fonctionner même si votre compte est approvisionné. Un peu de liquidités permet de faire face aux premières dépenses, sans tomber dans la panique ni l’accumulation dangereuse.',
        bullets: [
          'Gardez à domicile une somme modeste en petites coupures et en pièces, dans une cachette discrète et connue d’un seul adulte de confiance.',
          'Ne retirez pas tout votre argent en période de crise : les files aux distributeurs exposent aux vols et aggravent la panne des automates.',
          'Conservez les numéros d’opposition de vos cartes et de votre banque sur papier ; en cas de perte ou de vol, faites opposition au plus vite.',
          'Ne communiquez jamais votre code confidentiel, même à un agent ou à un proche qui prétend agir pour votre compte ; ne le notez pas près de la carte.',
          'Gardez les reçus et justificatifs des achats importants, surtout si vous demandez une indemnisation ou une aide sociale.',
          'En cas de difficulté financière, adressez-vous à la mairie, au centre communal d’action sociale (CCAS) ou à une association d’aide alimentaire ; en cas d’urgence vitale, appelez le 112 ou le 15.'
        ]
      },
      {
        heading: 'Organiser une entraide de quartier',
        text: 'Les secours professionnels peuvent être débordés ou ralentis. Un réseau de voisins préparé, discret et solidaire apporte une première réponse pour l’eau, un repas, un médicament, une information ou simplement une présence, à condition de rester organisé et respectueux.',
        bullets: [
          'Établissez une liste de voisins avec nom, logement, téléphone et besoins particuliers (mobilité, traitement, aide à domicile), sous forme papier et à jour.',
          'Créez des binômes pour prendre des nouvelles des personnes âgées, malades, handicapées ou isolées matin et soir, par téléphone ou en frappant à la porte.',
          'Convenez d’un point de rassemblement et d’un centre de quartier ou d’immeuble où afficher les informations et les besoins ; ne diffusez pas de données de santé publiquement.',
          'Proposez concrètement : chercher de l’eau, cuisiner un repas, garder un enfant, promener un chien, prêter une lampe ou un outil, aider à remplir un formulaire.',
          'Respectez la dignité et le refus de chacun, ne forcez pas la porte d’une personne qui ne répond pas sans prévenir un proche ou les secours, et ne vous déplacez pas seul dans une zone dangereuse.',
          'Passez par les autorités locales pour signaler une personne sans abri, une personne vulnérable sans aide ou une situation dangereuse ; appelez le 112 en cas d’urgence.'
        ]
      },
      {
        heading: 'Protéger les personnes vulnérables des risques et des arnaques',
        text: 'Les périodes de crise et de coupure attirent les démarcheurs mal intentionnés : faux agents chargés de contrôler les compteurs, faux ouvriers proposant des réparations, faux bénévoles récoltant des dons, appels demandant un code bancaire ou un virement pour « débloquer » une aide.',
        bullets: [
          'Rappelez qu’aucun agent sérieux ne demande un code bancaire, un paiement immédiat en espèces pour un contrôle ou une intervention urgente non commandée.',
          'Demandez à voir une carte professionnelle et vérifiez l’identité du service par un numéro officiel que vous trouvez vous-même, sans rappeler le numéro communiqué par l’inconnu.',
          'Ne signez pas de devis ni de mandat à la hâte, ne laissez pas entrer un inconnu seul chez une personne vulnérable, et prévenez la police ou la gendarmerie (17) en cas de tentative d’arnaque.',
          'Aidez les personnes âgées ou isolées à consulter leurs comptes, leurs courriers et leurs médicaments, sans les dessaisir de leurs décisions.',
          'Surveillez les enfants et les personnes dépendantes : ne les laissez pas seuls sans adulte responsable, expliquez-leur qu’ils ne doivent ouvrir à personne sans consigne, et veillez à leurs médicaments et à leur hydratation.',
          'Relayez les informations officielles par écrit, avec la date et la source, pour éviter les rumeurs qui inquiètent et divisent.'
        ]
      },
      {
        heading: 'Connaître les relais et les limites',
        text: 'L’entraide de voisinage complète l’action publique mais ne la remplace pas : les secours, les soins, les contrôles sanitaires et les décisions administratives relèvent des autorités et des professionnels.',
        bullets: [
          'Urgence vitale ou danger immédiat : 112, 15 (SAMU), 18 (pompiers), 17 (police ou gendarmerie), 114 par SMS ou visiophonie pour les personnes sourdes ou malentendantes.',
          'Aide sociale, hébergement, distribution alimentaire ou difficultés administratives : mairie, CCAS, département, associations caritatives et Croix-Rouge française.',
          'Après un sinistre, déclarez le dossier à votre assurance dans les délais prévus par le contrat et conservez photos, factures et copies de courriers.',
          'Si vous aidez une personne en difficulté, ne dépassez pas vos compétences : appelez les professionnels et signalez ce que vous avez observé.'
        ]
      }
    ],
    warnings: [
      'Ne transportez pas tous vos originaux dans le même sac et ne les laissez pas visibles dans une voiture ou un logement inoccupé.',
      'Ne communiquez jamais de code bancaire, de mot de passe ni de données de carte par téléphone ou à un inconnu, même s’il se présente comme un agent officiel.',
      'Ne gardez pas à domicile une somme importante en espèces : un peu de liquidités suffit, dans une cachette sûre.',
      'Ne vous mettez pas en danger pour aider quelqu’un : en cas d’incendie, d’effondrement, de violence ou de risque électrique, éloignez-vous et appelez les secours.',
      'L’entraide de quartier ne remplace ni les autorités ni les professionnels de santé ; en cas de danger vital, appelez le 15 ou le 112.'
    ],
    sources: [
      'Service-public.fr (DILA) — Perte ou vol de documents d’identité et démarches en ligne',
      'Ministère de l’Intérieur — Sécurité civile : Le plan familial de mise à l’abri',
      'DGCCRF — Démarchage à domicile : vos droits et conseils pour éviter les abus'
    ],
    related: ['communication-sans-reseau', 'trousse-de-secours', 'abri-urgence', 'eau-du-robinet-non-potable', 'premiers-gestes']
  });

  /* Les fiches liées ne retiennent que des identifiants réellement enregistrés.
     data-vital.js est chargé avant ce fichier : les renvois vers les fiches vitales
     sont conservés dès lors qu’elles existent, et aucun lien mort n’est publié. */
  Abri.guides.sheets().forEach(function (sheet) {
    if (sheet && Array.isArray(sheet.related)) {
      sheet.related = sheet.related.filter(function (id) {
        return !!Abri.guides.getSheet(id) && id !== sheet.id;
      });
    }
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
