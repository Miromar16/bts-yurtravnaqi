/** Generated illustrative images, not actual students or photos of specific BST groups. */
export type ProgramVisual = {
  src: string;
  portrait: string;
  label: { ru: string; uz: string; en: string };
  position: string;
};
const photos: Record<string, ProgramVisual> = {
  "bank-inspector": {
    portrait: "/directions/bank-inspector.webp",
    src: "/directions/bank-inspector.webp",
    label: {
      ru: "Банковские операции",
      uz: "Bank amaliyotlari",
      en: "Banking operations",
    },
    position: "50% 50%",
  },
  "digital-data": {
    portrait: "/directions/digital-data.webp",
    src: "/directions/digital-data.webp",
    label: {
      ru: "Обработка цифровой информации",
      uz: "Raqamli axborotni qayta işlaş",
      en: "Digital information processing",
    },
    position: "50% 50%",
  },
  "it-networks": {
    portrait: "/directions/it-networks.webp",
    src: "/directions/it-networks.webp",
    label: {
      ru: "Компьютерные сети и IT-сервис",
      uz: "Kompyuter tarmoqlari va IT-servis",
      en: "Computer networks and IT service",
    },
    position: "50% 50%",
  },
  "graphic-design": {
    portrait: "/directions/graphic-design.webp",
    src: "/directions/graphic-design.webp",
    label: {
      ru: "Графика и дизайн",
      uz: "Grafik va dizayn",
      en: "Graphic design",
    },
    position: "50% 50%",
  },
  taxation: {
    portrait: "/directions/taxation.webp",
    src: "/directions/taxation.webp",
    label: {
      ru: "Налоги и отчётность",
      uz: "Soliq va hisobotlar",
      en: "Taxation and reporting",
    },
    position: "50% 50%",
  },
  logistics: {
    portrait: "/directions/logistics.webp",
    src: "/directions/logistics.webp",
    label: {
      ru: "Логистика и доставки",
      uz: "Logistika va yetkazib beriş",
      en: "Logistics and deliveries",
    },
    position: "50% 50%",
  },
  cybersecurity: {
    portrait: "/directions/cybersecurity.webp",
    src: "/directions/cybersecurity.webp",
    label: {
      ru: "Информационная безопасность",
      uz: "Axborot xavfsizligi",
      en: "Information security",
    },
    position: "50% 50%",
  },
  telecom: {
    portrait: "/directions/telecom.webp",
    src: "/directions/telecom.webp",
    label: {
      ru: "Телекоммуникационные технологии",
      uz: "Telekommunikatsiya texnologiyalari",
      en: "Telecommunications technology",
    },
    position: "50% 50%",
  },
  accounting: {
    portrait: "/directions/accounting.webp",
    src: "/campus/campus-study.webp",
    label: {
      ru: "Студенты техникума · бухгалтерия",
      uz: "Texnikum öquvçilari · buxgalteriya",
      en: "College students · accounting",
    },
    position: "30% center",
  },
  finance: {
    portrait: "/directions/finance.webp",
    src: "/campus/campus-study-wide.webp",
    label: {
      ru: "Студенты техникума · финансы",
      uz: "Texnikum öquvçilari · moliya",
      en: "College students · finance",
    },
    position: "72% center",
  },
  business: {
    portrait: "/directions/business.webp",
    src: "/campus/campus-community.webp",
    label: {
      ru: "Студенты техникума · управление",
      uz: "Texnikum öquvçilari · boşqaruv",
      en: "College students · management",
    },
    position: "50% 38%",
  },
  software: {
    portrait: "/directions/software.webp",
    src: "/campus/campus-classroom.webp",
    label: {
      ru: "Учебные занятия · IT",
      uz: "Öquv maşğulotlari · IT",
      en: "Student learning · IT",
    },
    position: "60% center",
  },
  data: {
    portrait: "/directions/data.webp",
    src: "/campus/campus-study-wide.webp",
    label: {
      ru: "Студенты техникума · аналитика",
      uz: "Texnikum öquvçilari · tahlil",
      en: "College students · analytics",
    },
    position: "35% center",
  },
  "it-support": {
    portrait: "/directions/it-support.webp",
    src: "/campus/campus-classroom.webp",
    label: {
      ru: "Учебные занятия · IT-системы",
      uz: "Öquv maşğulotlari · IT tizimlari",
      en: "Student learning · IT systems",
    },
    position: "75% center",
  },
  design: {
    portrait: "/directions/design.webp",
    src: "/campus/campus-classroom.webp",
    label: {
      ru: "Учебные занятия · дизайн",
      uz: "Öquv maşğulotlari · dizayn",
      en: "Student learning · design",
    },
    position: "30% center",
  },
  marketing: {
    portrait: "/directions/marketing.webp",
    src: "/campus/campus-community.webp",
    label: {
      ru: "Студенческая команда · маркетинг",
      uz: "Öquvçi jamoasi · marketing",
      en: "Student community · marketing",
    },
    position: "65% center",
  },
  tourism: {
    portrait: "/directions/tourism.webp",
    src: "/campus/campus-community.webp",
    label: {
      ru: "Студенческая среда · сервис",
      uz: "Öquvçi muhiti · servis",
      en: "Student community · service",
    },
    position: "26% center",
  },
};
const fallback: ProgramVisual = {
  portrait: "/directions/it-support.webp",
  src: "/campus/campus-classroom.webp",
  label: {
    ru: "Студенты техникума",
    uz: "Texnikum öquvçilari",
    en: "College students",
  },
  position: "center",
};
export function directionVisual(program: any): ProgramVisual {
  return photos[program?.specialty?.slug || ""] || fallback;
}
