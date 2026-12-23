import type { Locale } from "@/content/site";

/**
 * Structured, verified teChia service knowledge.
 *
 * Every entry mirrors the public service catalogue in `src/content/site.ts`
 * (the authoritative source for service titles, slugs and public descriptions).
 * It expands those capabilities into consultative knowledge without inventing
 * prices, guarantees, certifications, clients or delivery timelines.
 *
 * Keep this file bilingual and versioned: update `SERVICE_KNOWLEDGE_VERSION`
 * whenever service facts change so server-side prompt caches invalidate.
 */
export const SERVICE_KNOWLEDGE_VERSION = "2026-12-23.1";

export type ServiceFaq = {
  question: string;
  answer: string;
};

export type LocalizedText = {
  en: string;
  fr: string;
};

export type ServiceKnowledgeEntry = {
  slug: string;
  name: LocalizedText;
  shortDescription: LocalizedText;
  detailedDescription: LocalizedText;
  problemsAddressed: LocalizedText[];
  targetCustomerTypes: LocalizedText[];
  businessUseCases: LocalizedText[];
  deliverables: LocalizedText[];
  benefits: LocalizedText[];
  complementaryServices: string[];
  relatedSolutions: LocalizedText[];
  typicalProjectRequirements: LocalizedText[];
  pricingNote: LocalizedText;
  faqs: Array<{ question: LocalizedText; answer: LocalizedText }>;
  limitations: LocalizedText[];
  servicePath: string;
  cta: LocalizedText;
  priority: number;
  published: boolean;
  keywords: string[];
  capabilityAreas: Array<
    | "digital-marketing"
    | "website-presence"
    | "software-systems"
    | "automation-ai"
    | "branding-creative"
    | "digital-education"
  >;
};

const pricingNote: LocalizedText = {
  en: "Pricing depends on scope, required features, complexity, delivery requirements and the level of ongoing support. teChia prepares a tailored quote after a short discovery conversation.",
  fr: "Le prix dépend du périmètre, des fonctionnalités attendues, de la complexité, des contraintes de livraison et du niveau d’accompagnement. teChia prépare un devis adapté après un court échange de cadrage.",
};

export const SERVICE_KNOWLEDGE: ServiceKnowledgeEntry[] = [
  {
    slug: "social-media-management",
    name: { en: "Social Media Management", fr: "Gestion des réseaux sociaux" },
    shortDescription: {
      en: "Plan and manage social content that builds attention, trust and steady customer conversations.",
      fr: "Planifier et gérer un contenu social qui crée de l’attention, de la confiance et des conversations clients régulières.",
    },
    detailedDescription: {
      en: "teChia helps businesses publish consistently and communicate with purpose on social media. The work connects content planning, creative direction, community management and performance reporting so social channels support real business growth instead of occasional posting.",
      fr: "teChia aide les entreprises à publier avec régularité et intention sur les réseaux sociaux. Le travail relie planification de contenu, direction créative, community management et reporting de performance pour que les réseaux soutiennent la croissance réelle de l’entreprise.",
    },
    problemsAddressed: [
      { en: "Inconsistent or irregular posting", fr: "Publication irrégulière ou incohérente" },
      { en: "Low engagement and weak brand recall", fr: "Faible engagement et marque peu mémorable" },
      { en: "No clear content system or calendar", fr: "Absence de système ou de calendrier éditorial clair" },
      { en: "Missed customer questions in comments and messages", fr: "Questions clients manquées dans les commentaires et messages" },
    ],
    targetCustomerTypes: [
      { en: "Local businesses and SMEs", fr: "Entreprises locales et PME" },
      { en: "Service businesses relying on trust and visibility", fr: "Entreprises de services fondées sur la confiance et la visibilité" },
      { en: "Brands launching or refreshing their online presence", fr: "Marques lançant ou renouvelant leur présence en ligne" },
    ],
    businessUseCases: [
      { en: "Build a recognizable brand presence on priority channels", fr: "Construire une présence de marque reconnaissable sur les canaux prioritaires" },
      { en: "Turn social conversations into qualified inquiries", fr: "Transformer les conversations sociales en demandes qualifiées" },
      { en: "Keep content consistent around campaigns and launches", fr: "Maintenir un contenu cohérent autour des campagnes et lancements" },
    ],
    deliverables: [
      { en: "Content planning and editorial calendar", fr: "Planification de contenu et calendrier éditorial" },
      { en: "Creative direction for posts and campaigns", fr: "Direction créative pour publications et campagnes" },
      { en: "Community management routine", fr: "Routine de community management" },
      { en: "Performance reporting and recommendations", fr: "Rapports de performance et recommandations" },
    ],
    benefits: [
      { en: "More consistent visibility", fr: "Visibilité plus régulière" },
      { en: "Stronger audience trust", fr: "Confiance renforcée de l’audience" },
      { en: "Clearer content priorities", fr: "Priorités de contenu plus claires" },
    ],
    complementaryServices: ["branding-graphic-design", "digital-marketing", "seo"],
    relatedSolutions: [
      { en: "Campaign landing pages for social offers", fr: "Pages de campagne pour les offres sociales" },
      { en: "Lead capture forms connected to follow-up", fr: "Formulaires de capture reliés au suivi" },
    ],
    typicalProjectRequirements: [
      { en: "Access to existing business channels and brand assets", fr: "Accès aux canaux existants et aux éléments de marque" },
      { en: "Clear target audience and priority offers", fr: "Public cible et offres prioritaires clairs" },
      { en: "A contact person for approvals", fr: "Une personne de contact pour les validations" },
    ],
    pricingNote,
    faqs: [
      {
        question: { en: "Can you manage only one or two social channels?", fr: "Pouvez-vous gérer seulement un ou deux réseaux ?" },
        answer: { en: "Yes. The channel mix is agreed during scoping so effort goes to the platforms that matter for your audience.", fr: "Oui. Le choix des canaux est convenu pendant le cadrage pour concentrer les efforts sur les plateformes utiles à votre audience." },
      },
      {
        question: { en: "Do you create the visual content too?", fr: "Créez-vous aussi les contenus visuels ?" },
        answer: { en: "Creative direction and campaign creatives can be included with branding and graphic design support.", fr: "La direction créative et les visuels de campagne peuvent être inclus avec l’appui branding et design graphique." },
      },
    ],
    limitations: [
      { en: "teChia does not guarantee follower counts, viral results or sales from organic posts.", fr: "teChia ne garantit pas de nombre d’abonnés, de résultats viraux ou de ventes issues des publications organiques." },
    ],
    servicePath: "/services/social-media-management",
    cta: { en: "Discuss social media management", fr: "Parler de gestion des réseaux sociaux" },
    priority: 90,
    published: true,
    keywords: ["social media", "social", "instagram", "facebook", "linkedin", "tiktok", "community", "content", "posting", "audience", "réseaux sociaux", "reseaux sociaux", "community management", "publication", "abonnés"],
    capabilityAreas: ["digital-marketing", "branding-creative"],
  },
  {
    slug: "digital-marketing",
    name: { en: "Digital Marketing", fr: "Marketing digital" },
    shortDescription: {
      en: "Build digital marketing systems that generate qualified demand and measurable business growth.",
      fr: "Construire un dispositif marketing digital qui génère une demande qualifiée et une croissance mesurable.",
    },
    detailedDescription: {
      en: "When leads are unpredictable and campaigns feel scattered, teChia helps structure campaign strategy, paid media support, email funnels and growth analytics into one clearer demand system. The goal is to make marketing repeatable and measurable rather than a series of disconnected actions.",
      fr: "Quand les leads sont imprévisibles et les campagnes dispersées, teChia structure la stratégie de campagne, l’appui média payant, les funnels email et les analytics de croissance dans un système de demande plus clair. L’objectif est de rendre le marketing répétable et mesurable.",
    },
    problemsAddressed: [
      { en: "Unpredictable lead flow", fr: "Flux de prospects imprévisible" },
      { en: "Scattered campaigns with no clear measurement", fr: "Campagnes dispersées sans mesure claire" },
      { en: "Traffic that does not turn into inquiries", fr: "Trafic qui ne se transforme pas en demandes" },
    ],
    targetCustomerTypes: [
      { en: "SMEs ready to systematize customer acquisition", fr: "PME prêtes à structurer l’acquisition client" },
      { en: "Businesses running multiple campaigns", fr: "Entreprises pilotant plusieurs campagnes" },
      { en: "Teams needing clearer funnel visibility", fr: "Équipes ayant besoin de visibilité sur le tunnel" },
    ],
    businessUseCases: [
      { en: "Campaign strategy and paid media support", fr: "Stratégie de campagne et appui média payant" },
      { en: "Email funnels for nurturing inquiries", fr: "Funnels email pour nourrir les demandes" },
      { en: "Lead generation and growth analytics", fr: "Génération de leads et analytics de croissance" },
    ],
    deliverables: [
      { en: "Campaign strategy and messaging direction", fr: "Stratégie de campagne et orientation des messages" },
      { en: "Paid media support plan", fr: "Plan d’appui média payant" },
      { en: "Email funnel structure", fr: "Structure de funnel email" },
      { en: "Growth analytics and reporting", fr: "Analytics de croissance et reporting" },
    ],
    benefits: [
      { en: "More predictable inquiry flow", fr: "Flux de demandes plus prévisible" },
      { en: "Clearer campaign priorities", fr: "Priorités de campagne plus claires" },
      { en: "Better visibility on what converts", fr: "Meilleure visibilité sur ce qui convertit" },
    ],
    complementaryServices: ["social-media-management", "seo", "website-design-development", "branding-graphic-design"],
    relatedSolutions: [
      { en: "Conversion landing pages", fr: "Pages de conversion" },
      { en: "Lead capture and follow-up workflows", fr: "Capture de prospects et workflows de suivi" },
      { en: "Analytics and conversion tracking", fr: "Analytics et suivi des conversions" },
    ],
    typicalProjectRequirements: [
      { en: "Current offers and target customer profile", fr: "Offres actuelles et profil client cible" },
      { en: "Access to existing channels and analytics", fr: "Accès aux canaux et analytics existants" },
      { en: "A budget range for media and production", fr: "Une fourchette budgétaire pour les médias et la production" },
    ],
    pricingNote,
    faqs: [
      {
        question: { en: "Do you manage paid ads directly?", fr: "Gérez-vous directement les publicités payantes ?" },
        answer: { en: "Paid media support is part of the digital marketing scope. The exact level of hands-on management is confirmed during scoping.", fr: "L’appui média payant fait partie du périmètre marketing digital. Le niveau exact de gestion opérationnelle est confirmé au cadrage." },
      },
      {
        question: { en: "Which metrics matter most?", fr: "Quels indicateurs comptent le plus ?" },
        answer: { en: "Qualified inquiries, cost per inquiry, conversion rate and follow-up quality matter more than vanity metrics.", fr: "Les demandes qualifiées, le coût par demande, le taux de conversion et la qualité du suivi comptent davantage que les indicateurs de vanité." },
      },
    ],
    limitations: [
      { en: "No specific advertising results, ROAS or lead volume can be guaranteed in advance.", fr: "Aucun résultat publicitaire précis, ROAS ou volume de leads ne peut être garanti à l’avance." },
    ],
    servicePath: "/services/digital-marketing",
    cta: { en: "Plan my digital marketing", fr: "Planifier mon marketing digital" },
    priority: 88,
    published: true,
    keywords: ["marketing", "campaign", "campagne", "ads", "advertising", "publicité", "publicite", "funnel", "tunnel", "email", "leads", "prospects", "growth", "croissance", "acquisition", "demand", "demande"],
    capabilityAreas: ["digital-marketing"],
  },
  {
    slug: "branding-graphic-design",
    name: { en: "Branding & Graphic Design", fr: "Branding & design graphique" },
    shortDescription: {
      en: "Sharpen positioning and design so customers recognize the value, trust the offer and remember the brand.",
      fr: "Clarifier le positionnement et le design pour que la valeur soit comprise, crédible et mémorable.",
    },
    detailedDescription: {
      en: "When a business looks unclear or forgettable, teChia works on brand strategy, visual identity, sales collateral and message refinement. The aim is a coherent brand expression that makes the offer easier to understand and easier to choose.",
      fr: "Quand une entreprise paraît floue ou oubliable, teChia travaille la stratégie de marque, l’identité visuelle, les supports commerciaux et l’affinage du message. L’objectif est une expression de marque cohérente qui rend l’offre plus claire et plus facile à choisir.",
    },
    problemsAddressed: [
      { en: "Brand looks inconsistent or amateur", fr: "Marque incohérente ou peu professionnelle" },
      { en: "Offer is hard to understand quickly", fr: "Offre difficile à comprendre rapidement" },
      { en: "Marketing materials do not feel connected", fr: "Supports marketing sans cohérence" },
    ],
    targetCustomerTypes: [
      { en: "Businesses launching or repositioning", fr: "Entreprises en lancement ou repositionnement" },
      { en: "SMEs competing for trust with larger buyers", fr: "PME en concurrence sur la confiance avec de plus grands acheteurs" },
      { en: "Founders whose services have outgrown their current identity", fr: "Fondateurs dont l’activité dépasse l’identité actuelle" },
    ],
    businessUseCases: [
      { en: "Clarify brand positioning and messaging", fr: "Clarifier le positionnement et le message de marque" },
      { en: "Create a consistent visual identity", fr: "Créer une identité visuelle cohérente" },
      { en: "Prepare sales collateral and campaign assets", fr: "Préparer des supports commerciaux et visuels de campagne" },
    ],
    deliverables: [
      { en: "Brand strategy and message refinement", fr: "Stratégie de marque et affinage du message" },
      { en: "Visual identity direction", fr: "Direction d’identité visuelle" },
      { en: "Sales and marketing collateral", fr: "Supports commerciaux et marketing" },
      { en: "Brand usage guidance", fr: "Guide d’utilisation de la marque" },
    ],
    benefits: [
      { en: "Stronger first impression", fr: "Première impression plus forte" },
      { en: "Clearer value proposition", fr: "Proposition de valeur plus claire" },
      { en: "Consistent communication across channels", fr: "Communication cohérente sur tous les canaux" },
    ],
    complementaryServices: ["website-design-development", "social-media-management", "digital-marketing"],
    relatedSolutions: [
      { en: "Premium website presentation", fr: "Présentation web premium" },
      { en: "Campaign and social creatives", fr: "Visuels de campagne et réseaux sociaux" },
    ],
    typicalProjectRequirements: [
      { en: "Existing logo, colours and materials if available", fr: "Logo, couleurs et supports existants si disponibles" },
      { en: "Audience and positioning context", fr: "Contexte audience et positionnement" },
      { en: "Examples of brands you admire", fr: "Exemples de marques appréciées" },
    ],
    pricingNote,
    faqs: [
      {
        question: { en: "Is a logo included?", fr: "Un logo est-il inclus ?" },
        answer: { en: "Visual identity work can include logo refinement or logo design depending on the agreed scope.", fr: "Le travail d’identité visuelle peut inclure l’ajustement ou la création de logo selon le périmètre convenu." },
      },
    ],
    limitations: [
      { en: "Final logo files, number of concepts and revision rounds are defined in the written scope.", fr: "Les fichiers finaux, le nombre de pistes et les cycles de révision sont définis dans le périmètre écrit." },
    ],
    servicePath: "/services/branding-graphic-design",
    cta: { en: "Strengthen my brand", fr: "Renforcer ma marque" },
    priority: 74,
    published: true,
    keywords: ["brand", "branding", "marque", "logo", "identity", "identité", "identite", "design", "graphic", "graphique", "visual", "visuel", "collateral", "positioning", "positionnement"],
    capabilityAreas: ["branding-creative"],
  },
  {
    slug: "website-design-development",
    name: { en: "Website Design & Development", fr: "Design & développement web" },
    shortDescription: {
      en: "High-performance websites that clarify the offer, capture leads and turn attention into opportunity.",
      fr: "Des sites performants qui clarifient l’offre, captent les demandes et transforment l’attention en opportunité.",
    },
    detailedDescription: {
      en: "teChia designs and develops marketing websites, conversion pages and CMS-ready site structures. The work combines UX copywriting, clear information architecture and responsive performance so visitors quickly understand the business and know what to do next.",
      fr: "teChia conçoit et développe des sites marketing, des pages de conversion et une structure de site prête pour un CMS. Le travail combine UX writing, architecture d’information claire et performance responsive pour que le visiteur comprenne vite l’entreprise et sache quoi faire ensuite.",
    },
    problemsAddressed: [
      { en: "Website looks outdated or does not build trust", fr: "Site daté ou qui n’inspire pas confiance" },
      { en: "Visitors do not understand the offer or take action", fr: "Les visiteurs ne comprennent pas l’offre ou n’agissent pas" },
      { en: "No clear path from visit to inquiry", fr: "Pas de parcours clair de la visite à la demande" },
      { en: "Site is slow, hard to update or not mobile-friendly", fr: "Site lent, difficile à mettre à jour ou peu adapté mobile" },
    ],
    targetCustomerTypes: [
      { en: "SMEs needing a credible online home", fr: "PME ayant besoin d’une vitrine en ligne crédible" },
      { en: "Businesses redesigning an underperforming website", fr: "Entreprises refondant un site peu performant" },
      { en: "Organizations launching campaigns or new offers", fr: "Organisations lançant des campagnes ou de nouvelles offres" },
    ],
    businessUseCases: [
      { en: "Design a conversion-focused business website", fr: "Concevoir un site d’entreprise orienté conversion" },
      { en: "Build landing pages for campaigns and offers", fr: "Créer des landing pages pour campagnes et offres" },
      { en: "Redesign an existing website for clarity and speed", fr: "Refondre un site existant pour plus de clarté et de vitesse" },
      { en: "Add lead capture, booking or inquiry flows", fr: "Ajouter capture de leads, réservation ou parcours de demande" },
    ],
    deliverables: [
      { en: "Marketing website or focused landing pages", fr: "Site marketing ou pages de conversion ciblées" },
      { en: "Conversion-oriented page structure and UX copywriting", fr: "Structure de pages orientée conversion et UX writing" },
      { en: "Responsive design with CMS-ready structure", fr: "Design responsive avec structure prête pour CMS" },
      { en: "SEO foundations, analytics and secure forms", fr: "Bases SEO, analytics et formulaires sécurisés" },
    ],
    benefits: [
      { en: "Clearer first impression and credibility", fr: "Première impression et crédibilité renforcées" },
      { en: "More qualified inquiries", fr: "Davantage de demandes qualifiées" },
      { en: "A website that is easier to update and measure", fr: "Un site plus facile à mettre à jour et à mesurer" },
    ],
    complementaryServices: ["seo", "branding-graphic-design", "digital-marketing", "e-commerce-solutions", "ai-solutions"],
    relatedSolutions: [
      { en: "Booking and appointment request flows", fr: "Parcours de réservation et demande de rendez-vous" },
      { en: "Client portals and admin dashboards", fr: "Portails clients et tableaux de bord admin" },
      { en: "Google Ads landing pages", fr: "Landing pages Google Ads" },
    ],
    typicalProjectRequirements: [
      { en: "Business goals and target audience", fr: "Objectifs business et audience cible" },
      { en: "Content, brand assets and examples of preferred sites", fr: "Contenus, éléments de marque et exemples de sites appréciés" },
      { en: "Required pages, integrations and domain/hosting access", fr: "Pages requises, intégrations et accès domaine/hébergement" },
    ],
    pricingNote,
    faqs: [
      {
        question: { en: "Can you improve an existing website instead of rebuilding it?", fr: "Peut-on améliorer un site existant sans le refaire entièrement ?" },
        answer: { en: "Yes. Some projects are best handled as a focused conversion and SEO improvement, while others need a redesign. The recommendation depends on the current site and goals.", fr: "Oui. Certains projets gagnent à être traités comme une amélioration ciblée conversion et SEO, d’autres nécessitent une refonte. La recommandation dépend du site actuel et des objectifs." },
      },
      {
        question: { en: "Do you also handle ongoing maintenance?", fr: "Gérez-vous aussi la maintenance ?" },
        answer: { en: "Ongoing website maintenance and support can be arranged as a separate support plan.", fr: "La maintenance et le support du site peuvent être organisés via un plan d’accompagnement distinct." },
      },
    ],
    limitations: [
      { en: "Specific delivery timelines and page counts are confirmed in the project scope.", fr: "Les délais précis et le nombre de pages sont confirmés dans le périmètre du projet." },
      { en: "teChia does not guarantee a specific ranking or sales volume from a website alone.", fr: "teChia ne garantit pas un classement précis ni un volume de ventes issu du seul site." },
    ],
    servicePath: "/services/website-design-development",
    cta: { en: "Plan my website", fr: "Planifier mon site web" },
    priority: 96,
    published: true,
    keywords: ["website", "site", "web", "redesign", "refonte", "landing", "page", "booking", "réservation", "reservation", "maintenance", "support", "vitrine", "ux", "cms", "online presence", "présence en ligne", "presence en ligne"],
    capabilityAreas: ["website-presence", "digital-marketing"],
  },
  {
    slug: "e-commerce-solutions",
    name: { en: "E-commerce Solutions", fr: "Solutions e-commerce" },
    shortDescription: {
      en: "E-commerce experiences that streamline buying, increase order confidence and make revenue easier to scale.",
      fr: "Des expériences e-commerce qui fluidifient l’achat, renforcent la confiance et facilitent la croissance du chiffre d’affaires.",
    },
    detailedDescription: {
      en: "When sales depend on manual chats and fragmented payments, teChia designs online catalogues, checkout flows, payment integrations and clearer order journeys. The focus is a buying experience that feels trustworthy and reduces friction between product discovery and purchase.",
      fr: "Quand les ventes dépendent de messages manuels et de paiements fragmentés, teChia conçoit des catalogues en ligne, des parcours de paiement, des intégrations de paiement et des parcours de commande plus clairs. L’objectif est une expérience d’achat fiable qui réduit les frictions entre découverte et achat.",
    },
    problemsAddressed: [
      { en: "Orders handled manually through chat", fr: "Commandes gérées manuellement par messagerie" },
      { en: "Fragmented or unclear payment process", fr: "Processus de paiement fragmenté ou peu clair" },
      { en: "Catalogue hard to browse or update", fr: "Catalogue difficile à parcourir ou mettre à jour" },
      { en: "Cart abandonment from a confusing purchase journey", fr: "Abandons liés à un parcours d’achat confus" },
    ],
    targetCustomerTypes: [
      { en: "Retailers and product businesses", fr: "Commerçants et entreprises de produits" },
      { en: "Service businesses selling packages or online catalogues", fr: "Entreprises de services vendant forfaits ou catalogues en ligne" },
      { en: "Brands moving from direct messages to structured online sales", fr: "Marques passant des messages directs à une vente en ligne structurée" },
    ],
    businessUseCases: [
      { en: "Product catalogues and online storefronts", fr: "Catalogues produits et vitrines en ligne" },
      { en: "Checkout flows with payment integration", fr: "Parcours de paiement avec intégration" },
      { en: "Order journeys and customer communication", fr: "Parcours de commande et communication client" },
    ],
    deliverables: [
      { en: "Product catalogue structure", fr: "Structure de catalogue produits" },
      { en: "Checkout and order journey", fr: "Parcours de paiement et de commande" },
      { en: "Payment integration setup", fr: "Mise en place de l’intégration de paiement" },
      { en: "Order management support flows", fr: "Flux de support de gestion des commandes" },
    ],
    benefits: [
      { en: "Easier buying experience", fr: "Expérience d’achat plus simple" },
      { en: "Higher order confidence", fr: "Confiance renforcée au moment de commander" },
      { en: "Less manual sales administration", fr: "Moins d’administration commerciale manuelle" },
    ],
    complementaryServices: ["website-design-development", "digital-marketing", "business-automation", "seo"],
    relatedSolutions: [
      { en: "Online catalogues", fr: "Catalogues en ligne" },
      { en: "Booking and appointment systems", fr: "Systèmes de réservation et rendez-vous" },
    ],
    typicalProjectRequirements: [
      { en: "Product or service list with pricing rules", fr: "Liste de produits ou services avec règles tarifaires" },
      { en: "Payment provider preferences and business details", fr: "Préférences de prestataire de paiement et informations entreprise" },
      { en: "Delivery, order and customer support process", fr: "Processus de livraison, commande et support client" },
    ],
    pricingNote,
    faqs: [
      {
        question: { en: "Which payment methods can be integrated?", fr: "Quels moyens de paiement peuvent être intégrés ?" },
        answer: { en: "Payment options depend on your country, business setup and provider availability. The realistic options are confirmed during scoping.", fr: "Les options de paiement dépendent de votre pays, de votre structure et des prestataires disponibles. Les options réalistes sont confirmées au cadrage." },
      },
    ],
    limitations: [
      { en: "teChia does not guarantee payment provider approval or transaction volumes.", fr: "teChia ne garantit pas l’acceptation par un prestataire de paiement ni les volumes de transactions." },
    ],
    servicePath: "/services/e-commerce-solutions",
    cta: { en: "Plan my online store", fr: "Planifier ma boutique en ligne" },
    priority: 80,
    published: true,
    keywords: ["ecommerce", "e-commerce", "commerce", "shop", "boutique", "store", "produits", "products", "catalogue", "catalog", "payment", "paiement", "checkout", "commande", "orders", "vente en ligne"],
    capabilityAreas: ["website-presence", "software-systems"],
  },
  {
    slug: "seo",
    name: { en: "SEO", fr: "SEO" },
    shortDescription: {
      en: "Technical SEO, content structure and search-intent alignment so your business earns visibility and inbound leads.",
      fr: "SEO technique, structure de contenu et alignement avec l’intention de recherche pour gagner en visibilité et en demandes entrantes.",
    },
    detailedDescription: {
      en: "If customers cannot find you on Google, teChia improves technical SEO, on-page optimisation, content mapping and search reporting. The work focuses on helping search engines understand the site and helping the right visitors find answers that lead to an inquiry.",
      fr: "Si vos prospects ne vous trouvent pas sur Google, teChia améliore le SEO technique, l’optimisation on-page, la cartographie de contenu et le reporting search. Le travail aide les moteurs à comprendre le site et les bons visiteurs à trouver des réponses qui mènent à une demande.",
    },
    problemsAddressed: [
      { en: "Business is invisible in search results", fr: "Entreprise invisible dans les résultats de recherche" },
      { en: "Pages target the wrong search intent", fr: "Pages mal alignées avec l’intention de recherche" },
      { en: "Technical issues limit indexing or speed", fr: "Problèmes techniques limitant l’indexation ou la vitesse" },
    ],
    targetCustomerTypes: [
      { en: "Local and national service businesses", fr: "Entreprises de services locales et nationales" },
      { en: "Sites with content but weak organic traffic", fr: "Sites avec du contenu mais peu de trafic organique" },
      { en: "Businesses investing in content and ads", fr: "Entreprises investissant dans le contenu et la publicité" },
    ],
    businessUseCases: [
      { en: "Technical SEO audit and fixes", fr: "Audit et corrections SEO technique" },
      { en: "On-page optimisation and content mapping", fr: "Optimisation on-page et cartographie de contenu" },
      { en: "Local visibility foundations for service pages", fr: "Bases de visibilité locale pour les pages services" },
      { en: "Search performance reporting", fr: "Reporting de performance search" },
    ],
    deliverables: [
      { en: "Technical SEO review and priorities", fr: "Revue SEO technique et priorités" },
      { en: "On-page optimisation plan", fr: "Plan d’optimisation on-page" },
      { en: "Content mapping by search intent", fr: "Cartographie de contenu par intention de recherche" },
      { en: "Search reporting and next actions", fr: "Reporting search et actions suivantes" },
    ],
    benefits: [
      { en: "Better organic visibility over time", fr: "Meilleure visibilité organique dans le temps" },
      { en: "Stronger alignment with buyer questions", fr: "Meilleur alignement avec les questions des acheteurs" },
      { en: "Compounding inbound demand", fr: "Demande entrante qui se construit dans la durée" },
    ],
    complementaryServices: ["website-design-development", "digital-marketing", "branding-graphic-design"],
    relatedSolutions: [
      { en: "Service and industry landing pages", fr: "Pages services et secteurs" },
      { en: "Campaign landing pages with SEO metadata", fr: "Landing pages avec métadonnées SEO" },
    ],
    typicalProjectRequirements: [
      { en: "Website access and Google Search Console if available", fr: "Accès au site et Google Search Console si disponible" },
      { en: "Priority services and locations", fr: "Services et zones géographiques prioritaires" },
      { en: "Existing content and analytics access", fr: "Contenus existants et accès analytics" },
    ],
    pricingNote,
    faqs: [
      {
        question: { en: "How long does SEO take to show results?", fr: "Combien de temps avant de voir des résultats SEO ?" },
        answer: { en: "SEO results depend on competition, site history and content quality. teChia does not promise fixed rankings or timelines, but reports measurable progress.", fr: "Les résultats SEO dépendent de la concurrence, de l’historique du site et de la qualité du contenu. teChia ne promet pas de classements ou délais fixes, mais suit des progrès mesurables." },
      },
    ],
    limitations: [
      { en: "teChia cannot guarantee specific Google rankings, traffic or revenue.", fr: "teChia ne peut pas garantir de classements Google, trafic ou revenus précis." },
      { en: "Google Business Profile ownership stays with the business; support level is scoped separately if needed.", fr: "La propriété de la fiche Google Business reste à l’entreprise ; le niveau d’appui est cadré séparément si nécessaire." },
    ],
    servicePath: "/services/seo",
    cta: { en: "Improve my search visibility", fr: "Améliorer ma visibilité search" },
    priority: 85,
    published: true,
    keywords: ["seo", "google", "search", "recherche", "visibility", "visibilité", "visibilite", "ranking", "classement", "organic", "organique", "local seo", "référencement", "referencement", "traffic", "trafic"],
    capabilityAreas: ["digital-marketing", "website-presence"],
  },
  {
    slug: "business-automation",
    name: { en: "Business Automation", fr: "Automatisation métier" },
    shortDescription: {
      en: "Automate follow-up, approvals, notifications and workflows so operations become faster, cleaner and less manual.",
      fr: "Automatiser relances, validations, notifications et workflows pour rendre les opérations plus rapides, propres et moins manuelles.",
    },
    detailedDescription: {
      en: "When repetitive admin slows the team down, teChia maps the workflow and automates follow-up sequences, notifications, approvals and process handoffs. Automation is designed around practical operational friction rather than adding unnecessary complexity.",
      fr: "Quand les tâches répétitives ralentissent l’équipe, teChia cartographie le workflow et automatise séquences de relance, notifications, validations et passages de relais. L’automatisation répond à une friction opérationnelle concrète sans ajouter de complexité inutile.",
    },
    problemsAddressed: [
      { en: "Manual follow-up and lost inquiries", fr: "Relances manuelles et demandes perdues" },
      { en: "Repetitive admin and approvals", fr: "Administration et validations répétitives" },
      { en: "Disconnected tools and spreadsheets", fr: "Outils et tableurs déconnectés" },
      { en: "Slow customer response times", fr: "Temps de réponse client trop lent" },
    ],
    targetCustomerTypes: [
      { en: "SMEs with growing inquiry volume", fr: "PME dont le volume de demandes augmente" },
      { en: "Operations teams using manual tracking", fr: "Équipes opérationnelles en suivi manuel" },
      { en: "Service businesses needing reliable follow-up", fr: "Entreprises de services ayant besoin d’un suivi fiable" },
    ],
    businessUseCases: [
      { en: "Workflow automation and internal notifications", fr: "Automatisation de workflows et notifications internes" },
      { en: "Follow-up sequences for inquiries and quotes", fr: "Séquences de relance pour demandes et devis" },
      { en: "Process optimisation and approval routing", fr: "Optimisation de processus et routage des validations" },
      { en: "API integrations between existing tools", fr: "Intégrations API entre outils existants" },
    ],
    deliverables: [
      { en: "Workflow map and automation priorities", fr: "Cartographie des workflows et priorités d’automatisation" },
      { en: "Automated follow-up sequences", fr: "Séquences de relance automatisées" },
      { en: "Notifications, approvals and handoffs", fr: "Notifications, validations et passages de relais" },
      { en: "Integration and process documentation", fr: "Documentation des intégrations et processus" },
    ],
    benefits: [
      { en: "Faster response and less manual work", fr: "Réponses plus rapides et moins de travail manuel" },
      { en: "Fewer forgotten follow-ups", fr: "Moins de relances oubliées" },
      { en: "Cleaner operational visibility", fr: "Meilleure visibilité opérationnelle" },
    ],
    complementaryServices: ["custom-business-software", "ai-solutions", "digital-marketing"],
    relatedSolutions: [
      { en: "CRM and lead routing workflows", fr: "CRM et routage des leads" },
      { en: "Quote and document workflows", fr: "Workflows de devis et documents" },
      { en: "Reporting dashboards", fr: "Tableaux de bord de reporting" },
    ],
    typicalProjectRequirements: [
      { en: "Description of the current manual process", fr: "Description du processus manuel actuel" },
      { en: "List of tools, spreadsheets and systems used", fr: "Liste des outils, tableurs et systèmes utilisés" },
      { en: "Access or API availability for connected tools", fr: "Accès ou disponibilité API des outils à connecter" },
    ],
    pricingNote,
    faqs: [
      {
        question: { en: "Will automation replace my team?", fr: "L’automatisation va-t-elle remplacer mon équipe ?" },
        answer: { en: "The goal is to remove repetitive tasks so the team can focus on customers and higher-value work, not to remove people.", fr: "L’objectif est de supprimer les tâches répétitives pour que l’équipe se concentre sur les clients et les tâches à forte valeur, pas de supprimer des personnes." },
      },
    ],
    limitations: [
      { en: "Automation depends on the access and capabilities of connected third-party tools.", fr: "L’automatisation dépend des accès et capacités des outils tiers connectés." },
    ],
    servicePath: "/services/business-automation",
    cta: { en: "Automate my operations", fr: "Automatiser mes opérations" },
    priority: 82,
    published: true,
    keywords: ["automation", "automatisation", "automate", "workflow", "workflows", "process", "processus", "follow-up", "relance", "notifications", "integration", "intégration", "api", "manual", "manuel", "ops", "operations", "opérations"],
    capabilityAreas: ["automation-ai", "software-systems"],
  },
  {
    slug: "ai-solutions",
    name: { en: "AI Solutions", fr: "Solutions IA" },
    shortDescription: {
      en: "Practical AI tools that guide customers, assist teams and speed up decision-making.",
      fr: "Des outils IA pratiques qui guident les clients, assistent les équipes et accélèrent la prise de décision.",
    },
    detailedDescription: {
      en: "When growth is limited by slow response times or information overload, teChia deploys practical AI assistants, knowledge tools, smart intake and decision-support workflows. The focus is useful, bounded AI integrated into real business processes, not hype.",
      fr: "Quand la croissance est freinée par des réponses lentes ou une surcharge d’informations, teChia déploie des assistants IA pratiques, des outils de connaissance, un intake intelligent et des workflows d’aide à la décision. L’objectif est une IA utile et encadrée, intégrée à de vrais processus métier.",
    },
    problemsAddressed: [
      { en: "Slow response to common customer questions", fr: "Réponses lentes aux questions clients fréquentes" },
      { en: "Team time spent answering repetitive requests", fr: "Temps d’équipe consacré aux demandes répétitives" },
      { en: "Information scattered across documents and tools", fr: "Informations dispersées entre documents et outils" },
    ],
    targetCustomerTypes: [
      { en: "Businesses handling high inquiry volumes", fr: "Entreprises traitant un fort volume de demandes" },
      { en: "Support and sales teams needing faster answers", fr: "Équipes support et ventes ayant besoin de réponses plus rapides" },
      { en: "Organizations exploring practical AI adoption", fr: "Organisations explorant une adoption concrète de l’IA" },
    ],
    businessUseCases: [
      { en: "AI chatbots and business assistants", fr: "Chatbots IA et assistants métier" },
      { en: "Smart intake and guided qualification", fr: "Intake intelligent et qualification guidée" },
      { en: "Knowledge tools and decision support", fr: "Outils de connaissance et aide à la décision" },
      { en: "AI workflow integrations and support automation", fr: "Intégrations IA dans les workflows et automatisation du support" },
    ],
    deliverables: [
      { en: "AI use-case assessment", fr: "Évaluation des cas d’usage IA" },
      { en: "AI assistant or guided intake flow", fr: "Assistant IA ou parcours d’intake guidé" },
      { en: "Knowledge grounding and guardrails", fr: "Ancrage des connaissances et garde-fous" },
      { en: "Integration into the chosen business workflow", fr: "Intégration au workflow métier choisi" },
    ],
    benefits: [
      { en: "Faster first response", fr: "Première réponse plus rapide" },
      { en: "More consistent customer guidance", fr: "Orientation client plus cohérente" },
      { en: "Better use of team time", fr: "Meilleure utilisation du temps d’équipe" },
    ],
    complementaryServices: ["business-automation", "custom-business-software", "website-design-development"],
    relatedSolutions: [
      { en: "AI business assistant", fr: "Assistant IA métier" },
      { en: "Smart intake and qualification", fr: "Intake intelligent et qualification" },
      { en: "Customer support automation", fr: "Automatisation du support client" },
    ],
    typicalProjectRequirements: [
      { en: "Target use case and expected behavior", fr: "Cas d’usage cible et comportement attendu" },
      { en: "Approved knowledge sources and FAQs", fr: "Sources de connaissance et FAQ validées" },
      { en: "Data privacy and escalation rules", fr: "Règles de confidentialité et d’escalade" },
    ],
    pricingNote,
    faqs: [
      {
        question: { en: "Can the AI assistant be limited to our own information?", fr: "L’assistant IA peut-il être limité à nos propres informations ?" },
        answer: { en: "Yes. The assistant can be grounded in approved business knowledge and designed to escalate when it does not know the answer.", fr: "Oui. L’assistant peut être ancré dans des connaissances métier validées et conçu pour passer le relais lorsqu’il ne sait pas." },
      },
      {
        question: { en: "Will it work in French and English?", fr: "Fonctionne-t-il en français et en anglais ?" },
        answer: { en: "Bilingual English and French experiences are part of teChia’s standard website architecture and can be included in AI flows.", fr: "Les expériences bilingues anglais et français font partie de l’architecture standard teChia et peuvent être incluses dans les parcours IA." },
      },
    ],
    limitations: [
      { en: "AI outputs are assistive. teChia does not guarantee perfect accuracy, and human review or escalation should be kept for sensitive decisions.", fr: "Les réponses IA sont une aide. teChia ne garantit pas une exactitude parfaite et une revue humaine ou une escalade reste recommandée pour les décisions sensibles." },
      { en: "teChia does not collect passwords, payment details or confidential business secrets through public AI chat.", fr: "teChia ne collecte pas de mots de passe, données de paiement ni secrets commerciaux via le chat IA public." },
    ],
    servicePath: "/services/ai-solutions",
    cta: { en: "Explore an AI solution", fr: "Explorer une solution IA" },
    priority: 94,
    published: true,
    keywords: ["ai", "ia", "chatbot", "assistant", "intelligence artificielle", "automation", "support automation", "knowledge", "connaissance", "ai agent", "agent ia", "intake", "decision"],
    capabilityAreas: ["automation-ai", "software-systems"],
  },
  {
    slug: "custom-business-software",
    name: { en: "Custom Business Software", fr: "Logiciels métier sur mesure" },
    shortDescription: {
      en: "Custom software that centralizes operations, organizes data and gives your team better control.",
      fr: "Un logiciel sur mesure qui centralise les opérations, structure les données et améliore le pilotage.",
    },
    detailedDescription: {
      en: "When off-the-shelf tools do not match how the business works, teChia develops custom web applications, admin dashboards, client portals, operational systems and data workflows. The software is shaped around real business processes, roles and reporting needs.",
      fr: "Quand les outils standards ne correspondent pas à la façon de travailler de l’entreprise, teChia développe des applications web sur mesure, tableaux de bord admin, portails clients, systèmes opérationnels et workflows de données. Le logiciel est construit autour des processus, rôles et besoins de reporting réels.",
    },
    problemsAddressed: [
      { en: "Operations spread across spreadsheets and messaging apps", fr: "Opérations éparpillées entre tableurs et messageries" },
      { en: "No single source of truth for leads, orders or projects", fr: "Pas de source unique pour les leads, commandes ou projets" },
      { en: "Standard software forces awkward workarounds", fr: "Les logiciels standards imposent des contournements" },
      { en: "Clients lack a clear portal for updates and documents", fr: "Les clients manquent d’un espace clair pour suivre et partager" },
    ],
    targetCustomerTypes: [
      { en: "SMEs with specific operational workflows", fr: "PME avec des workflows opérationnels spécifiques" },
      { en: "Growing service businesses", fr: "Entreprises de services en croissance" },
      { en: "Founders building a SaaS product or internal platform", fr: "Fondateurs construisant un SaaS ou une plateforme interne" },
    ],
    businessUseCases: [
      { en: "Admin dashboards and reporting", fr: "Tableaux de bord admin et reporting" },
      { en: "CRM, client portals and internal business tools", fr: "CRM, portails clients et outils internes" },
      { en: "Workflow and operations management systems", fr: "Systèmes de gestion des workflows et opérations" },
      { en: "Custom web applications and SaaS MVPs", fr: "Applications web sur mesure et MVP SaaS" },
    ],
    deliverables: [
      { en: "Discovery and workflow specification", fr: "Cadrage et spécification des workflows" },
      { en: "Custom web application or dashboard", fr: "Application web ou tableau de bord sur mesure" },
      { en: "Role-based access and data structure", fr: "Accès par rôle et structure de données" },
      { en: "Reporting views and handover documentation", fr: "Vues de reporting et documentation de transfert" },
    ],
    benefits: [
      { en: "Centralized operations and data", fr: "Opérations et données centralisées" },
      { en: "Clearer accountability and status visibility", fr: "Responsabilités et statuts plus clairs" },
      { en: "Software aligned with how the business actually works", fr: "Un outil aligné sur le fonctionnement réel de l’entreprise" },
    ],
    complementaryServices: ["business-automation", "ai-solutions", "cloud-digital-transformation-consulting"],
    relatedSolutions: [
      { en: "Client portals", fr: "Portails clients" },
      { en: "Quote generators", fr: "Générateurs de devis" },
      { en: "Booking systems", fr: "Systèmes de réservation" },
      { en: "Admin dashboards", fr: "Tableaux de bord admin" },
    ],
    typicalProjectRequirements: [
      { en: "Current process and pain points", fr: "Processus actuel et points de friction" },
      { en: "User roles and permissions needed", fr: "Rôles utilisateurs et permissions nécessaires" },
      { en: "Data to migrate or connect", fr: "Données à migrer ou connecter" },
      { en: "Timeline expectations and budget range", fr: "Attentes de délai et fourchette budgétaire" },
    ],
    pricingNote,
    faqs: [
      {
        question: { en: "Can we start with a smaller MVP?", fr: "Peut-on commencer par un MVP plus réduit ?" },
        answer: { en: "Yes. A focused first release is often the safest way to validate the workflow before expanding.", fr: "Oui. Une première version ciblée est souvent le moyen le plus sûr de valider le workflow avant de l’étendre." },
      },
      {
        question: { en: "Will the software be maintainable?", fr: "Le logiciel sera-t-il maintenable ?" },
        answer: { en: "teChia builds on a modern, secure web stack with documented structure so the platform can evolve with the business.", fr: "teChia construit sur une stack web moderne et sécurisée avec une structure documentée pour que la plateforme évolue avec l’entreprise." },
      },
    ],
    limitations: [
      { en: "Exact features, integrations and delivery timeline are defined in a written scope after discovery.", fr: "Les fonctionnalités exactes, intégrations et délais sont définis dans un périmètre écrit après cadrage." },
    ],
    servicePath: "/services/custom-business-software",
    cta: { en: "Discuss custom software", fr: "Parler de logiciel sur mesure" },
    priority: 92,
    published: true,
    keywords: ["software", "logiciel", "application", "app", "web app", "saas", "mvp", "dashboard", "tableau de bord", "portal", "portail", "crm", "system", "système", "systeme", "internal tool", "outil interne", "database", "base de données", "booking system", "custom"],
    capabilityAreas: ["software-systems"],
  },
  {
    slug: "cloud-digital-transformation-consulting",
    name: { en: "Cloud & Digital Transformation Consulting", fr: "Conseil cloud & transformation digitale" },
    shortDescription: {
      en: "Guidance on cloud and digital transformation decisions so technology investments stay aligned with business goals.",
      fr: "Un accompagnement des décisions cloud et transformation digitale pour garder les investissements technologiques alignés avec les objectifs business.",
    },
    detailedDescription: {
      en: "When systems feel disconnected or growth requires a bigger shift, teChia leads transformation audits, cloud planning, systems roadmaps and advisory support. The work connects business priorities to a realistic sequence of digital improvements.",
      fr: "Quand les systèmes sont déconnectés ou que la croissance exige un changement plus profond, teChia mène des audits de transformation, planifie le cloud, construit une roadmap système et apporte un conseil stratégique. Le travail relie les priorités business à une séquence réaliste d’améliorations digitales.",
    },
    problemsAddressed: [
      { en: "Disconnected tools and unclear technology priorities", fr: "Outils déconnectés et priorités technologiques floues" },
      { en: "Investment in tools without a clear roadmap", fr: "Investissements dans des outils sans roadmap claire" },
      { en: "Growing operations straining current systems", fr: "Opérations en croissance qui dépassent les systèmes actuels" },
    ],
    targetCustomerTypes: [
      { en: "Growing SMEs planning their next digital phase", fr: "PME en croissance préparant leur prochaine phase digitale" },
      { en: "Leadership teams aligning marketing, operations and technology", fr: "Directions alignant marketing, opérations et technologie" },
      { en: "Businesses preparing a larger software or cloud project", fr: "Entreprises préparant un projet logiciel ou cloud plus large" },
    ],
    businessUseCases: [
      { en: "Transformation audit and systems roadmap", fr: "Audit de transformation et roadmap système" },
      { en: "Cloud planning and migration priorities", fr: "Planification cloud et priorités de migration" },
      { en: "Technology alignment advisory", fr: "Conseil d’alignement technologique" },
    ],
    deliverables: [
      { en: "Transformation audit summary", fr: "Synthèse d’audit de transformation" },
      { en: "Cloud and systems roadmap", fr: "Roadmap cloud et systèmes" },
      { en: "Prioritized improvement plan", fr: "Plan d’amélioration priorisé" },
      { en: "Advisory sessions with leadership", fr: "Sessions de conseil avec la direction" },
    ],
    benefits: [
      { en: "Clearer technology decisions", fr: "Décisions technologiques plus claires" },
      { en: "Reduced wasted spend on disconnected tools", fr: "Moins de dépenses inutiles en outils déconnectés" },
      { en: "A realistic sequence for digital investment", fr: "Une séquence réaliste pour l’investissement digital" },
    ],
    complementaryServices: ["custom-business-software", "business-automation", "ai-solutions"],
    relatedSolutions: [
      { en: "Operational systems roadmap", fr: "Roadmap des systèmes opérationnels" },
      { en: "Automation and AI adoption plan", fr: "Plan d’adoption automatisation et IA" },
    ],
    typicalProjectRequirements: [
      { en: "Current systems and tool inventory", fr: "Inventaire des systèmes et outils actuels" },
      { en: "Growth goals and operational bottlenecks", fr: "Objectifs de croissance et blocages opérationnels" },
      { en: "Decision-makers available for advisory sessions", fr: "Décideurs disponibles pour les sessions de conseil" },
    ],
    pricingNote,
    faqs: [
      {
        question: { en: "Is this only for large companies?", fr: "Est-ce réservé aux grandes entreprises ?" },
        answer: { en: "No. Growing SMEs often benefit most because a clear roadmap prevents scattered spending.", fr: "Non. Les PME en croissance en profitent souvent le plus, car une roadmap claire évite les dépenses dispersées." },
      },
    ],
    limitations: [
      { en: "Consulting does not include guaranteed cost savings or implementation unless separately scoped.", fr: "Le conseil n’inclut pas de garantie d’économies ni la mise en œuvre, sauf périmètre distinct." },
    ],
    servicePath: "/services/cloud-digital-transformation-consulting",
    cta: { en: "Discuss digital transformation", fr: "Parler de transformation digitale" },
    priority: 70,
    published: true,
    keywords: ["transformation", "cloud", "strategy", "stratégie", "strategie", "roadmap", "audit", "consulting", "conseil", "digitalisation", "digitalization", "modernization", "modernisation", "systems", "systèmes"],
    capabilityAreas: ["software-systems", "automation-ai"],
  },
];

/** Digital Academy capability block — course details always come from the live DB catalogue. */
export const ACADEMY_KNOWLEDGE_SUMMARY: LocalizedText = {
  en: "teChia Digital Academy offers practical digital-skills courses and curated course packs, including marketing, creative design, AI and tech, office and business skills, and finance/market education. Course titles, prices, availability and checkout links must always come from the live published catalogue.",
  fr: "teChia Digital Academy propose des cours pratiques de compétences digitales et des packs de cours sélectionnés : marketing, design créatif, IA et tech, bureautique et compétences professionnelles, éducation financière et marchés. Les titres, prix, disponibilités et liens de paiement doivent toujours venir du catalogue publié en direct.",
};

export function localize(text: LocalizedText, locale: Locale) {
  return locale === "fr" ? text.fr : text.en;
}
