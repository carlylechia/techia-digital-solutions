import type { EngagementCampaignInput } from "./validation";

/**
 * Starter campaign templates exposed in the admin "new campaign" screen and
 * documented in the handover guide. All templates are created as DRAFT so an
 * administrator must review copy, targeting and frequency before activation.
 */
export type CampaignTemplate = {
  id: string;
  label: { en: string; fr: string };
  description: { en: string; fr: string };
  config: EngagementCampaignInput;
};

export const CAMPAIGN_TEMPLATES: CampaignTemplate[] = [
  {
    id: "homepage-welcome",
    label: { en: "Homepage welcome", fr: "Bienvenue page d’accueil" },
    description: {
      en: "A delayed, first-visit welcome card on the homepage that offers directions without asking for personal data.",
      fr: "Une carte de bienvenue différée sur la page d’accueil, sans demande de données personnelles.",
    },
    config: {
      name: "Homepage welcome",
      interactionType: "WELCOME",
      headline: {
        en: "Welcome to teChia Digital Solutions.",
        fr: "Bienvenue chez teChia Digital Solutions.",
      },
      description: {
        en: "We help businesses grow with marketing, websites, software, automation and AI. What would you like to work on today?",
        fr: "Nous aidons les entreprises à grandir avec le marketing, le web, le logiciel, l’automatisation et l’IA. Sur quoi souhaitez-vous travailler ?",
      },
      triggerType: "DELAY",
      pageIncludePatterns: ["/"],
      pageExcludePatterns: ["/admin", "/writer", "/checkout", "/courses/checkout"],
      deviceTargeting: [],
      localeTargeting: [],
      visitorTargeting: "NEW",
      delaySeconds: 8,
      scrollThreshold: 0,
      minPagesViewed: 0,
      timeOnPageSeconds: 0,
      frequencyDays: 14,
      maxPerSession: 1,
      priority: 60,
      status: "DRAFT",
      ctaLabel: { en: "Talk to the AI consultant", fr: "Parler au consultant IA" },
      ctaAction: "OPEN_CHAT",
      chatMode: "WELCOME",
    },
  },
  {
    id: "services-contextual",
    label: { en: "Services page prompt", fr: "Prompt page services" },
    description: {
      en: "A compact prompt on service pages after the visitor has spent time exploring.",
      fr: "Un prompt compact sur les pages services après un temps d’exploration.",
    },
    config: {
      name: "Services contextual prompt",
      interactionType: "CONTEXTUAL_PROMPT",
      headline: {
        en: "Not sure which service fits your business?",
        fr: "Vous hésitez entre plusieurs services ?",
      },
      description: {
        en: "Describe your situation and the AI consultant will narrow it down with you.",
        fr: "Décrivez votre situation et le consultant IA vous aidera à y voir plus clair.",
      },
      triggerType: "TIME_ON_PAGE",
      pageIncludePatterns: ["/services", "/solutions"],
      pageExcludePatterns: ["/checkout"],
      deviceTargeting: [],
      localeTargeting: [],
      visitorTargeting: "ALL",
      delaySeconds: 0,
      scrollThreshold: 30,
      minPagesViewed: 0,
      timeOnPageSeconds: 25,
      frequencyDays: 3,
      maxPerSession: 1,
      priority: 50,
      status: "DRAFT",
      ctaLabel: { en: "Help me choose", fr: "Aidez-moi à choisir" },
      ctaAction: "OPEN_CHAT",
      chatMode: "SERVICE_DISCOVERY",
    },
  },
  {
    id: "web-development-exit",
    label: { en: "Website development exit intent", fr: "Intention de sortie développement web" },
    description: {
      en: "A low-pressure exit prompt on the website development service page.",
      fr: "Un prompt de sortie sans pression sur la page de développement web.",
    },
    config: {
      name: "Website development exit intent",
      interactionType: "EXIT_INTENT",
      headline: {
        en: "Planning a new website or improving an existing one?",
        fr: "Un nouveau site ou une amélioration de l’existant ?",
      },
      description: {
        en: "Before you go, I can help you compare options or prepare a short brief.",
        fr: "Avant de partir, je peux vous aider à comparer les options ou préparer un brief.",
      },
      triggerType: "EXIT_INTENT",
      pageIncludePatterns: ["/services/*"],
      pageExcludePatterns: ["/checkout", "/admin"],
      deviceTargeting: ["desktop", "tablet"],
      localeTargeting: [],
      visitorTargeting: "ALL",
      delaySeconds: 0,
      scrollThreshold: 0,
      minPagesViewed: 1,
      timeOnPageSeconds: 15,
      frequencyDays: 7,
      maxPerSession: 1,
      priority: 70,
      status: "DRAFT",
      ctaLabel: { en: "Ask about my project", fr: "Parler de mon projet" },
      ctaAction: "OPEN_CHAT",
      chatMode: "EXIT_INTENT",
    },
  },
  {
    id: "social-media-engagement",
    label: { en: "Social media services", fr: "Services réseaux sociaux" },
    description: {
      en: "Contextual help on the social media management page, opened by the visitor.",
      fr: "Aide contextuelle sur la page réseaux sociaux, ouverte par le visiteur.",
    },
    config: {
      name: "Social media services engagement",
      interactionType: "ACTIVE_DIRECTIVE",
      headline: {
        en: "Want more consistent social media?",
        fr: "Envie de réseaux sociaux plus réguliers ?",
      },
      description: {
        en: "Ask the AI consultant what a realistic content rhythm could look like.",
        fr: "Demandez au consultant IA à quoi pourrait ressembler un rythme de publication réaliste.",
      },
      triggerType: "SCROLL",
      pageIncludePatterns: ["/services/social-media-management"],
      pageExcludePatterns: [],
      deviceTargeting: [],
      localeTargeting: [],
      visitorTargeting: "ALL",
      delaySeconds: 0,
      scrollThreshold: 40,
      minPagesViewed: 0,
      timeOnPageSeconds: 0,
      frequencyDays: 5,
      maxPerSession: 1,
      priority: 40,
      status: "DRAFT",
      ctaLabel: { en: "Ask about social media", fr: "Questions réseaux sociaux" },
      ctaAction: "OPEN_CHAT",
      chatMode: "PAGE_ASSIST",
    },
  },
  {
    id: "academy-engagement",
    label: { en: "Academy engagement", fr: "Engagement Academy" },
    description: {
      en: "A course-advisor prompt on the Academy catalogue using the existing checkout flow.",
      fr: "Un prompt conseiller sur le catalogue Academy, avec le parcours de paiement existant.",
    },
    config: {
      name: "Academy engagement",
      interactionType: "CONTEXTUAL_PROMPT",
      headline: {
        en: "Looking for the right skill to learn?",
        fr: "Vous cherchez la bonne compétence à apprendre ?",
      },
      description: {
        en: "The AI course advisor can compare courses and packs from the live catalogue.",
        fr: "Le conseiller IA peut comparer cours et packs du catalogue en ligne.",
      },
      triggerType: "DELAY",
      pageIncludePatterns: ["/courses", "/cours"],
      pageExcludePatterns: ["/checkout"],
      deviceTargeting: [],
      localeTargeting: [],
      visitorTargeting: "ALL",
      delaySeconds: 12,
      scrollThreshold: 0,
      minPagesViewed: 0,
      timeOnPageSeconds: 0,
      frequencyDays: 7,
      maxPerSession: 1,
      priority: 55,
      status: "DRAFT",
      ctaLabel: { en: "Help me choose a course", fr: "M’aider à choisir un cours" },
      ctaAction: "OPEN_CHAT",
      chatMode: "ACADEMY",
    },
  },
  {
    id: "general-business-enquiry",
    label: { en: "General business enquiry", fr: "Demande générale" },
    description: {
      en: "A short three-step qualification flow that ends in a chat handoff.",
      fr: "Un parcours court en trois étapes qui se termine par une conversation.",
    },
    config: {
      name: "General business enquiry",
      interactionType: "CONTEXTUAL_PROMPT",
      headline: {
        en: "What is slowing your business down?",
        fr: "Qu’est-ce qui ralentit votre entreprise ?",
      },
      description: {
        en: "Three quick questions help the team point you to the right solution.",
        fr: "Trois questions rapides pour vous orienter vers la bonne solution.",
      },
      triggerType: "PAGES_VIEWED",
      pageIncludePatterns: [],
      pageExcludePatterns: ["/checkout", "/admin", "/writer"],
      deviceTargeting: [],
      localeTargeting: [],
      visitorTargeting: "RETURNING",
      delaySeconds: 0,
      scrollThreshold: 0,
      minPagesViewed: 3,
      timeOnPageSeconds: 0,
      frequencyDays: 14,
      maxPerSession: 1,
      priority: 35,
      status: "DRAFT",
      ctaAction: "START_QUESTION_FLOW",
      questionFlow: {
        version: 1,
        startStepId: "goal",
        steps: [
          {
            id: "goal",
            question: {
              en: "What would help most right now?",
              fr: "Qu’est-ce qui vous aiderait le plus maintenant ?",
            },
            answerType: "SINGLE_CHOICE",
            required: true,
            allowFreeText: false,
            options: [
              { id: "more-customers", label: { en: "More customers", fr: "Plus de clients" } },
              { id: "better-website", label: { en: "A better website", fr: "Un meilleur site" } },
              { id: "save-time", label: { en: "Save time with automation", fr: "Gagner du temps avec l’automatisation" } },
              { id: "ai-tool", label: { en: "An AI tool", fr: "Un outil IA" } },
            ],
            nextStepId: "urgency",
          },
          {
            id: "urgency",
            question: {
              en: "How soon do you want to move?",
              fr: "Quand souhaitez-vous avancer ?",
            },
            answerType: "SINGLE_CHOICE",
            required: true,
            allowFreeText: false,
            options: [
              { id: "now", label: { en: "As soon as possible", fr: "Dès que possible" } },
              { id: "month", label: { en: "This month", fr: "Ce mois-ci" } },
              { id: "exploring", label: { en: "I’m exploring", fr: "J’explore" } },
            ],
            nextStepId: "detail",
          },
          {
            id: "detail",
            question: {
              en: "Anything else we should know?",
              fr: "Autre chose à nous préciser ?",
            },
            answerType: "SHORT_TEXT",
            allowFreeText: true,
            required: false,
            cta: {
              label: { en: "Continue in chat", fr: "Continuer en discussion" },
              action: "OPEN_CHAT",
            },
          },
        ],
      },
    },
  },
  {
    id: "contact-assistance",
    label: { en: "Contact page assistance", fr: "Aide page contact" },
    description: {
      en: "Offers help before the visitor sends a contact request.",
      fr: "Propose de l’aide avant l’envoi d’une demande de contact.",
    },
    config: {
      name: "Contact page assistance",
      interactionType: "ACTIVE_DIRECTIVE",
      headline: {
        en: "Have a question before sending your request?",
        fr: "Une question avant d’envoyer votre demande ?",
      },
      description: {
        en: "The AI consultant can answer quickly, or you can continue with the form.",
        fr: "Le consultant IA peut répondre rapidement, ou continuez avec le formulaire.",
      },
      triggerType: "DELAY",
      pageIncludePatterns: ["/contact"],
      pageExcludePatterns: [],
      deviceTargeting: [],
      localeTargeting: [],
      visitorTargeting: "ALL",
      delaySeconds: 10,
      scrollThreshold: 0,
      minPagesViewed: 0,
      timeOnPageSeconds: 0,
      frequencyDays: 2,
      maxPerSession: 1,
      priority: 30,
      status: "DRAFT",
      ctaLabel: { en: "Ask a quick question", fr: "Poser une question rapide" },
      ctaAction: "OPEN_CHAT",
      chatMode: "PAGE_ASSIST",
    },
  },
];

export function getCampaignTemplate(id: string) {
  return CAMPAIGN_TEMPLATES.find((template) => template.id === id) ?? null;
}
