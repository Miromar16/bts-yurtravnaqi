<script setup lang="ts">
import {computed, nextTick, onMounted, onUnmounted, ref, type VNodeRef} from 'vue'
import {ArrowLeft, ArrowRight, MoveUpRight, Pause, Play} from 'lucide-vue-next'
import {useApp} from '../stores/app'
import {modernUz} from '../lib/uz'

type Multilingual = {ru:string; uz:string; en:string}
type Alumni = {
  name:string
  year:string
  educationYears?:string
  yearLabel?:Multilingual
  role:Multilingual
  story:Multilingual
  photo:string
  fallback:string
  submitted?:boolean
  student?:boolean
  displayLabel?:Multilingual
}

const store = useApp()
const tr = (ru:string, uz:string, en:string) => store.lang==='ru'?ru:store.lang==='en'?en:modernUz(uz)
const localized=(copy:Multilingual)=>store.lang==='uz'?modernUz(copy.uz):copy[store.lang]
const displayName=(person:Alumni)=>person.displayLabel?localized(person.displayLabel):person.name
// Education years from other academies are not a BST graduation year.
const shownYear=(person:Alumni)=>person.educationYears||(person.year==='—'?'BST':person.year)
const shownYearLabel=(person:Alumni)=>person.yearLabel?localized(person.yearLabel):person.year==='—'?tr('ГОД УТОЧНЯЕТСЯ','BITIRGAN YILI ANIQLANMOQDA','GRADUATION YEAR PENDING'):person.student?tr('УЧИТСЯ В BST','BST O‘QUVCHISI','STUDIES AT BST'):tr('ГОД ВЫПУСКА','BITIRGAN YILI','CLASS OF')
// Real profiles supplied for the BST alumni section. Some source biographies
// do not state the college graduation year; do not infer a date from other education.
const alumni:Alumni[] = [
  {
    "name": "Soxibov Ulugbek",
    "year": "2025",
    "submitted": true,
    "role": {
      "ru": "Программист",
      "uz": "Dasturchi",
      "en": "Programmer"
    },
    "story": {
      "ru": "Окончил Buxoro Soliq Texnikumi в 2025 году. Работает программистом.",
      "uz": "2025-yilda Buxoro Soliq Texnikumini bitirgan. Hozir dasturchi bo‘lib ishlaydi.",
      "en": "Graduated from Buxoro Soliq Texnikumi in 2025. Works as a programmer."
    },
    "photo": "/alumni/soxibov-ulugbek.jpg",
    "fallback": "/alumni/alumni-2.svg"
  },
  {
    "name": "Asadov Husniddin",
    "year": "2016",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "Davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Окончил Бухарский налоговый колледж в 2016 году. Работает в Налоговом комитете.",
      "uz": "2016-yilda Buxoro soliq kollejini bitirgan. Soliq qo‘mitasida faoliyat yuritadi.",
      "en": "Graduated from Bukhara Tax College in 2016. Works at the Tax Committee."
    },
    "photo": "/alumni/asadov-husniddin.webp?v=20261124-original",
    "fallback": "/alumni/alumni-2.svg"
  },
  {
    "name": "Xusunov Bekzod",
    "year": "2015",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "Davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник Бухарского налогового колледжа 2015 года. Работает в направлении взыскания налоговой задолженности.",
      "uz": "2015-yilda Buxoro soliq kollejini bitirgan. Soliq qarzini undirish yo‘nalishida ishlaydi.",
      "en": "Graduated from Bukhara Tax College in 2015. Works in tax-debt recovery."
    },
    "photo": "/alumni/xusunov-bekzod.webp",
    "fallback": "/alumni/alumni-2.svg"
  },
  {
    "name": "Safarov Sobir",
    "year": "2017",
    "submitted": true,
    "role": {
      "ru": "Главный специалист по управлению проектами",
      "uz": "Loyihalarni boshqarish bo‘yicha bosh mutaxassis",
      "en": "Senior project-management specialist"
    },
    "story": {
      "ru": "Окончил Бухарский налоговый колледж в 2017 году. Работает в научно-информационном центре «Yangi texnologiyalar».",
      "uz": "2017-yilda Buxoro soliq kollejini bitirgan. «Yangi texnologiyalar» ilmiy-axborot markazida ishlaydi.",
      "en": "Graduated from Bukhara Tax College in 2017. Works at the Yangi texnologiyalar research and information center."
    },
    "photo": "/alumni/safarov-sobir.webp?v=20261124-original",
    "fallback": "/alumni/alumni-2.svg"
  },
  {
    "name": "Norpulotov Dilmurodjon",
    "year": "2009",
    "submitted": true,
    "role": {
      "ru": "Инспектор Бюро принудительного исполнения",
      "uz": "Majburiy ijro byurosi inspektori",
      "en": "Enforcement Bureau inspector"
    },
    "story": {
      "ru": "Обучался в Бухарском налоговом колледже в 2005–2009 годах. Работает в областном управлении Бюро принудительного исполнения.",
      "uz": "2005–2009-yillarda Buxoro soliq kollejida o‘qigan. Majburiy ijro byurosining viloyat boshqarmasida ishlaydi.",
      "en": "Studied at Bukhara Tax College in 2005–2009. Works at the regional Enforcement Bureau."
    },
    "photo": "/alumni/norpulotov-dilmurodjon.webp",
    "fallback": "/alumni/alumni-2.svg"
  },
  {
    "name": "Fayziyev Farrux",
    "year": "—",
    "submitted": true,
    "role": {
      "ru": "Специалист центра повышения квалификации",
      "uz": "Malaka oshirish markazi mutaxassisi",
      "en": "Professional development specialist"
    },
    "story": {
      "ru": "В 2008 году окончил Налоговую академию, в 2013 году — Банковско-финансовую академию. Преподавал в Бухарском налоговом колледже. Работает в центре повышения квалификации при Налоговом комитете.",
      "uz": "2008-yilda Soliq akademiyasini, 2013-yilda Bank-moliya akademiyasini tamomlagan. Buxoro soliq kollejida dars bergan. Soliq qo‘mitasi huzuridagi malaka oshirish markazida ishlaydi.",
      "en": "Graduated from the Tax Academy in 2008 and the Banking and Finance Academy in 2013. Previously taught at Bukhara Tax College and works at a Tax Committee professional development center."
    },
    "photo": "/alumni/fayziyev-farrux.webp",
    "fallback": "/alumni/alumni-2.svg",
    "educationYears": "2008 / 2013",
    "yearLabel": {
      "ru": "ГОДЫ ОКОНЧАНИЯ АКАДЕМИЙ",
      "uz": "AKADEMIYALARNI BITIRGAN YILLARI",
      "en": "ACADEMY GRADUATION YEARS"
    }
  },
  {
    "name": "Ismoilov Shuhrat Akramovich",
    "year": "2004",
    "submitted": true,
    "role": {
      "ru": "Заместитель директора департамента Налогового комитета",
      "uz": "Soliq qo‘mitasi departamenti direktori o‘rinbosari",
      "en": "Deputy department director, Tax Committee"
    },
    "story": {
      "ru": "Окончил Бухарский налоговый колледж в 2004 году, Налоговую академию в 2008 году и Банковско-финансовую академию в 2016 году. С 12 июня 2026 года — заместитель директора департамента организации работы налоговых органов по махаллям.",
      "uz": "2004-yilda Buxoro soliq kollejini, 2008-yilda Soliq akademiyasini, 2016-yilda Bank-moliya akademiyasini tamomlagan. 2026-yil 12-iyundan Soliq organlarida «Mahallabay» ishlarni tashkil etish departamenti direktori o‘rinbosari.",
      "en": "Graduated from Bukhara Tax College in 2004, the Tax Academy in 2008 and the Banking and Finance Academy in 2016. Since 12 June 2026, deputy director of the department organizing tax authorities’ work in mahallas."
    },
    "photo": "/alumni/ismoilov-shuhrat.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Ismoilov Shuhrat",
      "uz": "Ismoilov Shuhrat",
      "en": "Ismoilov Shuhrat"
    }
  },
  {
    "name": "Mirzayev Shahzod Shukurullo oʻgʻli",
    "year": "2015",
    "submitted": true,
    "role": {
      "ru": "Сотрудник головного офиса Национального банка Узбекистана",
      "uz": "O‘zbekiston Respublikasi Milliy banki bosh ofisi xodimi",
      "en": "Employee at the head office of the National Bank of Uzbekistan"
    },
    "story": {
      "ru": "2011–2015 — Бухарский налоговый колледж; 2017–2018 — Налоговая академия; 2018–2021 — Ташкентский финансовый институт; 2022–2025 — Ташкентский экономический университет. С 2021 года занимал различные должности в Национальном банке Узбекистана. Сейчас работает в головном офисе банка.",
      "uz": "2011–2015-yillarda Buxoro soliq kollejida, 2017–2018-yillarda Soliq akademiyasida, 2018–2021-yillarda Toshkent Moliya institutida, 2022–2025-yillarda Toshkent iqtisodiyot universitetida tahsil olgan. 2021-yildan buyon O‘zbekiston Respublikasi Milliy bankida turli lavozimlarda ishlagan. Hozirda Milliy bank bosh ofisida ishlamoqda.",
      "en": "Studied at Bukhara Tax College (2011–2015), the Tax Academy (2017–2018), Tashkent Financial Institute (2018–2021) and Tashkent University of Economics (2022–2025). Has held various positions at the National Bank of Uzbekistan since 2021 and currently works at its head office."
    },
    "photo": "/alumni/mirzayev-shahzod.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Mirzayev Shahzod",
      "uz": "Mirzayev Shahzod",
      "en": "Mirzayev Shahzod"
    }
  },
  {
    "name": "Yuldashev Dilshod Rustamovich",
    "year": "2007",
    "submitted": true,
    "role": {
      "ru": "Начальник налогового управления",
      "uz": "boshlig'i",
      "en": "Head of regional tax department"
    },
    "story": {
      "ru": "Выпускник (2007) — Бухарский налоговый колледж. Место работы: Налоговое управление Бухарской области.",
      "uz": "2007-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati soliq boshqarmasi.",
      "en": "Class of 2007, Bukhara Tax College. Workplace: Bukhara regional tax department."
    },
    "photo": "/alumni/bukhara-001.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Yuldashev Dilshod",
      "uz": "Yuldashev Dilshod",
      "en": "Yuldashev Dilshod"
    }
  },
  {
    "name": "To'rayev Zavqiy Abualiyevich",
    "year": "2005",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2005) — Бухарский налоговый колледж. Место работы: Налоговое управление Бухарской области. Направление: Первый отдел.",
      "uz": "2005-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati soliq boshqarmasi, Birinchi bo'lim.",
      "en": "Class of 2005, Bukhara Tax College. Workplace: Bukhara regional tax department. Division: First department."
    },
    "photo": "/alumni/bukhara-002.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "To'rayev Zavqiy",
      "uz": "To'rayev Zavqiy",
      "en": "To'rayev Zavqiy"
    }
  },
  {
    "name": "Javharov Erkin Maxmudovich",
    "year": "2008",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2008) — Бухарский налоговый колледж. Место работы: Налоговое управление Бухарской области. Направление: Организация взыскания налоговой задолженности.",
      "uz": "2008-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati soliq boshqarmasi, Soliq qarzini undirishni tashkil qilish bo'limi.",
      "en": "Class of 2008, Bukhara Tax College. Workplace: Bukhara regional tax department. Division: Tax debt recovery."
    },
    "photo": "/alumni/bukhara-003.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Javharov Erkin",
      "uz": "Javharov Erkin",
      "en": "Javharov Erkin"
    }
  },
  {
    "name": "Mansurov Maqsud Maxmudovich",
    "year": "2011",
    "submitted": true,
    "role": {
      "ru": "Старший государственный налоговый инспектор",
      "uz": "davlat soliq katta inspektori",
      "en": "Senior state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2011) — Бухарский налоговый колледж. Место работы: Налоговое управление Бухарской области. Направление: Организация взыскания налоговой задолженности.",
      "uz": "2011-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati soliq boshqarmasi, Soliq qarzini undirishni tashkil qilish bo'limi.",
      "en": "Class of 2011, Bukhara Tax College. Workplace: Bukhara regional tax department. Division: Tax debt recovery."
    },
    "photo": "/alumni/bukhara-004.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Mansurov Maqsud",
      "uz": "Mansurov Maqsud",
      "en": "Mansurov Maqsud"
    }
  },
  {
    "name": "Negmurodov Muhriddin Erkinovich",
    "year": "2016",
    "submitted": true,
    "role": {
      "ru": "Старший государственный налоговый инспектор",
      "uz": "davlat soliq katta inspektori",
      "en": "Senior state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2016) — Бухарский налоговый колледж. Место работы: Налоговое управление Бухарской области. Направление: Информационно-коммуникационные технологии.",
      "uz": "2016-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati soliq boshqarmasi, Axborot-kommunikatsiya texnologiyalari sho'basi.",
      "en": "Class of 2016, Bukhara Tax College. Workplace: Bukhara regional tax department. Division: Information and communication technology."
    },
    "photo": "/alumni/bukhara-005.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Negmurodov Muhriddin",
      "uz": "Negmurodov Muhriddin",
      "en": "Negmurodov Muhriddin"
    }
  },
  {
    "name": "Avezov Ramzidin Rustamovich",
    "year": "2009",
    "submitted": true,
    "role": {
      "ru": "Старший государственный налоговый инспектор",
      "uz": "davlat soliq katta inspektori",
      "en": "Senior state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2009) — Бухарский налоговый колледж. Место работы: Налоговое управление Бухарской области. Направление: Администрирование НДС.",
      "uz": "2009-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati soliq boshqarmasi, Qo'shilgan qiymat solig'i ma'murchiligi bo'limi.",
      "en": "Class of 2009, Bukhara Tax College. Workplace: Bukhara regional tax department. Division: VAT administration."
    },
    "photo": "/alumni/bukhara-006.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Avezov Ramzidin",
      "uz": "Avezov Ramzidin",
      "en": "Avezov Ramzidin"
    }
  },
  {
    "name": "Jo'rayev Sherzod Sheraliyevich",
    "year": "2009",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2009) — Бухарский налоговый колледж. Место работы: Налоговое управление Бухарской области. Направление: Налоговый аудит.",
      "uz": "2009-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati soliq boshqarmasi, Soliq auditi bo'limi.",
      "en": "Class of 2009, Bukhara Tax College. Workplace: Bukhara regional tax department. Division: Tax audit."
    },
    "photo": "/alumni/bukhara-007.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Jo'rayev Sherzod",
      "uz": "Jo'rayev Sherzod",
      "en": "Jo'rayev Sherzod"
    }
  },
  {
    "name": "Zoyirov O‘tkir O‘ktam o‘g‘li",
    "year": "2012",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2012) — Бухарский налоговый колледж. Место работы: Налоговое управление Бухарской области. Направление: Налоговый аудит.",
      "uz": "2012-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati soliq boshqarmasi, Soliq auditi bo'limi.",
      "en": "Class of 2012, Bukhara Tax College. Workplace: Bukhara regional tax department. Division: Tax audit."
    },
    "photo": "/alumni/bukhara-008.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Zoyirov O‘tkir",
      "uz": "Zoyirov O‘tkir",
      "en": "Zoyirov O‘tkir"
    }
  },
  {
    "name": "Abdullayev Otabek Hamdamovich",
    "year": "2004",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2004) — Бухарский налоговый колледж. Место работы: Налоговое управление Бухарской области. Направление: Налоговый аудит.",
      "uz": "2004-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati soliq boshqarmasi, Soliq auditi bo'limi.",
      "en": "Class of 2004, Bukhara Tax College. Workplace: Bukhara regional tax department. Division: Tax audit."
    },
    "photo": "/alumni/bukhara-009.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Abdullayev Otabek",
      "uz": "Abdullayev Otabek",
      "en": "Abdullayev Otabek"
    }
  },
  {
    "name": "Kamolov Firuz Marufovich",
    "year": "2009",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2009) — Бухарский налоговый колледж. Место работы: Налоговое управление Бухарской области. Направление: Налоговый аудит.",
      "uz": "2009-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati soliq boshqarmasi, Soliq auditi bo'limi.",
      "en": "Class of 2009, Bukhara Tax College. Workplace: Bukhara regional tax department. Division: Tax audit."
    },
    "photo": "/alumni/bukhara-010.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Kamolov Firuz",
      "uz": "Kamolov Firuz",
      "en": "Kamolov Firuz"
    }
  },
  {
    "name": "Mahmudov Elchin Mirzohid o‘g‘li",
    "year": "2021",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2021) — Бухарский налоговый колледж. Место работы: Налоговое управление Бухарской области. Направление: Налоговый аудит.",
      "uz": "2021-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati soliq boshqarmasi, Soliq auditi bo'limi.",
      "en": "Class of 2021, Bukhara Tax College. Workplace: Bukhara regional tax department. Division: Tax audit."
    },
    "photo": "/alumni/bukhara-011.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Mahmudov Elchin",
      "uz": "Mahmudov Elchin",
      "en": "Mahmudov Elchin"
    }
  },
  {
    "name": "Ziyayev Umid Baxodirovich",
    "year": "2007",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2007) — Бухарский налоговый колледж. Место работы: Налоговое управление Бухарской области. Направление: Налоговый аудит.",
      "uz": "2007-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati soliq boshqarmasi, Soliq auditi bo'limi.",
      "en": "Class of 2007, Bukhara Tax College. Workplace: Bukhara regional tax department. Division: Tax audit."
    },
    "photo": "/alumni/bukhara-012.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Ziyayev Umid",
      "uz": "Ziyayev Umid",
      "en": "Ziyayev Umid"
    }
  },
  {
    "name": "Hasanov To'rabek Murodovich",
    "year": "2017",
    "submitted": true,
    "role": {
      "ru": "Старший государственный налоговый инспектор",
      "uz": "davlat soliq katta inspektori",
      "en": "Senior state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2017) — Бухарский налоговый колледж. Место работы: Налоговое управление Бухарской области. Направление: Налоговый аудит.",
      "uz": "2017-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati soliq boshqarmasi, Soliq auditi bo'limi.",
      "en": "Class of 2017, Bukhara Tax College. Workplace: Bukhara regional tax department. Division: Tax audit."
    },
    "photo": "/alumni/bukhara-013.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Hasanov To'rabek",
      "uz": "Hasanov To'rabek",
      "en": "Hasanov To'rabek"
    }
  },
  {
    "name": "Abidov Habibullo Shukurullayevich",
    "year": "2003",
    "submitted": true,
    "role": {
      "ru": "Начальник отдела",
      "uz": "boshlig'i",
      "en": "Division head"
    },
    "story": {
      "ru": "Выпускник (2003) — Бухарский налоговый колледж. Место работы: Налоговое управление Бухарской области. Направление: Развитие и управление человеческими ресурсами.",
      "uz": "2003-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati soliq boshqarmasi, Inson resurslarini rivojlantirish va boshqarish bo'limi.",
      "en": "Class of 2003, Bukhara Tax College. Workplace: Bukhara regional tax department. Division: Human resources development and management."
    },
    "photo": "/alumni/bukhara-014.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Abidov Habibullo",
      "uz": "Abidov Habibullo",
      "en": "Abidov Habibullo"
    }
  },
  {
    "name": "Toxirov Toxir Tojiddinovich",
    "year": "2004",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2004) — Бухарский налоговый колледж. Место работы: Налоговое управление Бухарской области. Направление: Развитие и управление человеческими ресурсами.",
      "uz": "2004-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati soliq boshqarmasi, Inson resurslarini rivojlantirish va boshqarish bo'limi.",
      "en": "Class of 2004, Bukhara Tax College. Workplace: Bukhara regional tax department. Division: Human resources development and management."
    },
    "photo": "/alumni/bukhara-015.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Toxirov Toxir",
      "uz": "Toxirov Toxir",
      "en": "Toxirov Toxir"
    }
  },
  {
    "name": "Zikriyoyev Shamshodjon Farhodovich",
    "year": "2012",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2012) — Бухарский налоговый колледж. Место работы: Налоговое управление Бухарской области. Направление: Административная практика.",
      "uz": "2012-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati soliq boshqarmasi, Ma'muriy amaliyot sho'basi.",
      "en": "Class of 2012, Bukhara Tax College. Workplace: Bukhara regional tax department. Division: Administrative practice."
    },
    "photo": "/alumni/bukhara-016.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Zikriyoyev Shamshodjon",
      "uz": "Zikriyoyev Shamshodjon",
      "en": "Zikriyoyev Shamshodjon"
    }
  },
  {
    "name": "Kosimov Ixtiyor Baxtiyorovich",
    "year": "2004",
    "submitted": true,
    "role": {
      "ru": "Начальник отдела",
      "uz": "boshlig'i",
      "en": "Division head"
    },
    "story": {
      "ru": "Выпускник (2004) — Бухарский налоговый колледж. Место работы: Налоговое управление Бухарской области. Направление: Контроль организационной работы и рассмотрение обращений.",
      "uz": "2004-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati soliq boshqarmasi, Tashkiliy ishlarni nazorat qilish va murojaatlar bilan ishlash sho'basi.",
      "en": "Class of 2004, Bukhara Tax College. Workplace: Bukhara regional tax department. Division: Organizational oversight and handling appeals."
    },
    "photo": "/alumni/bukhara-017.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Kosimov Ixtiyor",
      "uz": "Kosimov Ixtiyor",
      "en": "Kosimov Ixtiyor"
    }
  },
  {
    "name": "To'xtayev Dilshod Sayfullo o'g'li",
    "year": "2014",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2014) — Бухарский налоговый колледж. Место работы: Налоговое управление Бухарской области. Направление: Контроль организационной работы и рассмотрение обращений.",
      "uz": "2014-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati soliq boshqarmasi, Tashkiliy ishlarni nazorat qilish va murojaatlar bilan ishlash sho'basi.",
      "en": "Class of 2014, Bukhara Tax College. Workplace: Bukhara regional tax department. Division: Organizational oversight and handling appeals."
    },
    "photo": "/alumni/bukhara-018.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "To'xtayev Dilshod",
      "uz": "To'xtayev Dilshod",
      "en": "To'xtayev Dilshod"
    }
  },
  {
    "name": "Ibragimova Marjona Maxmudovna",
    "year": "2013",
    "submitted": true,
    "role": {
      "ru": "Старший государственный налоговый инспектор",
      "uz": "davlat soliq katta inspektori",
      "en": "Senior state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2013) — Бухарский налоговый колледж. Место работы: Налоговое управление Бухарской области. Направление: Контроль организационной работы и рассмотрение обращений.",
      "uz": "2013-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati soliq boshqarmasi, Tashkiliy ishlarni nazorat qilish va murojaatlar bilan ishlash sho'basi.",
      "en": "Class of 2013, Bukhara Tax College. Workplace: Bukhara regional tax department. Division: Organizational oversight and handling appeals."
    },
    "photo": "/alumni/bukhara-019.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Ibragimova Marjona",
      "uz": "Ibragimova Marjona",
      "en": "Ibragimova Marjona"
    }
  },
  {
    "name": "Mo'minov Umruzoq Zarifovich",
    "year": "2009",
    "submitted": true,
    "role": {
      "ru": "Начальник отдела",
      "uz": "boshlig'i",
      "en": "Division head"
    },
    "story": {
      "ru": "Выпускник (2009) — Бухарский налоговый колледж. Место работы: Налоговое управление Бухарской области. Направление: Организация работы налоговых органов по махаллям.",
      "uz": "2009-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati soliq boshqarmasi, Soliq organlarining \"mahallabay\" ishini tashkil etish sho'basi.",
      "en": "Class of 2009, Bukhara Tax College. Workplace: Bukhara regional tax department. Division: Organization of tax authorities’ mahalla-based work."
    },
    "photo": "/alumni/bukhara-020.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Mo'minov Umruzoq",
      "uz": "Mo'minov Umruzoq",
      "en": "Mo'minov Umruzoq"
    }
  },
  {
    "name": "Fayzulloyev Shahboz Farhod o'g'li",
    "year": "2012",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2012) — Бухарский налоговый колледж. Место работы: Налоговое управление Бухарской области. Направление: Камеральные налоговые проверки.",
      "uz": "2012-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati soliq boshqarmasi, Kameral soliq tekshiruvlari bo'limi.",
      "en": "Class of 2012, Bukhara Tax College. Workplace: Bukhara regional tax department. Division: Desk tax inspections."
    },
    "photo": "/alumni/bukhara-021.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Fayzulloyev Shahboz",
      "uz": "Fayzulloyev Shahboz",
      "en": "Fayzulloyev Shahboz"
    }
  },
  {
    "name": "Artikov Sherzod Maxmudovich",
    "year": "2004",
    "submitted": true,
    "role": {
      "ru": "Начальник отдела",
      "uz": "boshlig'i",
      "en": "Division head"
    },
    "story": {
      "ru": "Выпускник (2004) — Бухарский налоговый колледж. Место работы: Налоговое управление Бухарской области. Направление: Выездные налоговые проверки.",
      "uz": "2004-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati soliq boshqarmasi, Sayyor soliq tekshiruvlari bo'limi.",
      "en": "Class of 2004, Bukhara Tax College. Workplace: Bukhara regional tax department. Division: Field tax inspections."
    },
    "photo": "/alumni/bukhara-022.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Artikov Sherzod",
      "uz": "Artikov Sherzod",
      "en": "Artikov Sherzod"
    }
  },
  {
    "name": "Allayarov Umed Fatilloyevich",
    "year": "2010",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2010) — Бухарский налоговый колледж. Место работы: Налоговое управление Бухарской области. Направление: Экономический анализ и выявление теневой экономики.",
      "uz": "2010-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati soliq boshqarmasi, Iqtisodiy tahlil va yashirin iqtisodiyotni aniqlash sho'basi.",
      "en": "Class of 2010, Bukhara Tax College. Workplace: Bukhara regional tax department. Division: Economic analysis and detection of the shadow economy."
    },
    "photo": "/alumni/bukhara-023.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Allayarov Umed",
      "uz": "Allayarov Umed",
      "en": "Allayarov Umed"
    }
  },
  {
    "name": "Saloxiddinov Nodir Farxodovich",
    "year": "2010",
    "submitted": true,
    "role": {
      "ru": "Начальник отдела",
      "uz": "boshlig'i",
      "en": "Division head"
    },
    "story": {
      "ru": "Выпускник (2010) — Бухарский налоговый колледж. Место работы: Налоговое управление Бухарской области. Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2010-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati soliq boshqarmasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash bo'limi.",
      "en": "Class of 2010, Bukhara Tax College. Workplace: Bukhara regional tax department. Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-024.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Saloxiddinov Nodir",
      "uz": "Saloxiddinov Nodir",
      "en": "Saloxiddinov Nodir"
    }
  },
  {
    "name": "Qurbonov Mirjalol Ubaydilloyevich",
    "year": "2011",
    "submitted": true,
    "role": {
      "ru": "Заместитель начальника отдела",
      "uz": "boshlig'i o'rinbosari",
      "en": "Deputy division head"
    },
    "story": {
      "ru": "Выпускник (2011) — Бухарский налоговый колледж. Место работы: Налоговое управление Бухарской области. Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2011-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati soliq boshqarmasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash bo'limi.",
      "en": "Class of 2011, Bukhara Tax College. Workplace: Bukhara regional tax department. Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-025.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Qurbonov Mirjalol",
      "uz": "Qurbonov Mirjalol",
      "en": "Qurbonov Mirjalol"
    }
  },
  {
    "name": "Suvonov Hazrat Hamzayevich",
    "year": "2015",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2015) — Бухарский налоговый колледж. Место работы: Налоговое управление Бухарской области. Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2015-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati soliq boshqarmasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash bo'limi.",
      "en": "Class of 2015, Bukhara Tax College. Workplace: Bukhara regional tax department. Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-026.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Suvonov Hazrat",
      "uz": "Suvonov Hazrat",
      "en": "Suvonov Hazrat"
    }
  },
  {
    "name": "Axtamov Rauf Ramazonovich",
    "year": "2011",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2011) — Бухарский налоговый колледж. Место работы: Налоговое управление Бухарской области. Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2011-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati soliq boshqarmasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash bo'limi.",
      "en": "Class of 2011, Bukhara Tax College. Workplace: Bukhara regional tax department. Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-027.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Axtamov Rauf",
      "uz": "Axtamov Rauf",
      "en": "Axtamov Rauf"
    }
  },
  {
    "name": "Baxtiyorov Dilshod Baxshulla o'g'li",
    "year": "2012",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2012) — Бухарский налоговый колледж. Место работы: Налоговое управление Бухарской области. Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2012-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati soliq boshqarmasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash bo'limi.",
      "en": "Class of 2012, Bukhara Tax College. Workplace: Bukhara regional tax department. Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-028.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Baxtiyorov Dilshod",
      "uz": "Baxtiyorov Dilshod",
      "en": "Baxtiyorov Dilshod"
    }
  },
  {
    "name": "Ganiyev Rasul Raxmatovich",
    "year": "2008",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2008) — Бухарский налоговый колледж. Место работы: Налоговое управление Бухарской области. Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2008-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati soliq boshqarmasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash bo'limi.",
      "en": "Class of 2008, Bukhara Tax College. Workplace: Bukhara regional tax department. Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-029.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Ganiyev Rasul",
      "uz": "Ganiyev Rasul",
      "en": "Ganiyev Rasul"
    }
  },
  {
    "name": "Safarov Asriddin Jalol o‘g‘li",
    "year": "2021",
    "submitted": true,
    "role": {
      "ru": "Старший государственный налоговый инспектор",
      "uz": "davlat soliq katta inspektori",
      "en": "Senior state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2021) — Бухарский налоговый колледж. Место работы: Налоговое управление Бухарской области. Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2021-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati soliq boshqarmasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash bo'limi.",
      "en": "Class of 2021, Bukhara Tax College. Workplace: Bukhara regional tax department. Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-030.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Safarov Asriddin",
      "uz": "Safarov Asriddin",
      "en": "Safarov Asriddin"
    }
  },
  {
    "name": "Shodmonov Umidjon Isroil o‘g‘li",
    "year": "2012",
    "submitted": true,
    "role": {
      "ru": "Старший государственный налоговый инспектор",
      "uz": "davlat soliq katta inspektori",
      "en": "Senior state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2012) — Бухарский налоговый колледж. Место работы: Налоговое управление Бухарской области. Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2012-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati soliq boshqarmasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash bo'limi.",
      "en": "Class of 2012, Bukhara Tax College. Workplace: Bukhara regional tax department. Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-031.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Shodmonov Umidjon",
      "uz": "Shodmonov Umidjon",
      "en": "Shodmonov Umidjon"
    }
  },
  {
    "name": "Urunova Gulnoza Uktamovna",
    "year": "2010",
    "submitted": true,
    "role": {
      "ru": "Государственный налоговый инспектор",
      "uz": "davlat soliq inspektori",
      "en": "State tax inspector"
    },
    "story": {
      "ru": "Выпускник (2010) — Бухарский налоговый колледж. Место работы: Налоговое управление Бухарской области. Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2010-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati soliq boshqarmasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash bo'limi.",
      "en": "Class of 2010, Bukhara Tax College. Workplace: Bukhara regional tax department. Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-032.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Urunova Gulnoza",
      "uz": "Urunova Gulnoza",
      "en": "Urunova Gulnoza"
    }
  },
  {
    "name": "G‘afurov Anvar Ahrorovich",
    "year": "2005",
    "submitted": true,
    "role": {
      "ru": "Начальник налоговой инспекции",
      "uz": "boshlig'i",
      "en": "Head of tax inspectorate"
    },
    "story": {
      "ru": "Выпускник (2005) — Бухарский налоговый колледж. Место работы: Бухарская городская налоговая инспекция.",
      "uz": "2005-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Buxoro shahar soliq inspeksiyasi.",
      "en": "Class of 2005, Bukhara Tax College. Workplace: Bukhara city tax inspectorate."
    },
    "photo": "/alumni/bukhara-033.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "G‘afurov Anvar",
      "uz": "G‘afurov Anvar",
      "en": "G‘afurov Anvar"
    }
  },
  {
    "name": "Xakimova Umida Xalimovna",
    "year": "2013",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2013) — Бухарский налоговый колледж. Место работы: Бухарская городская налоговая инспекция. Направление: Организационная работа и контроль.",
      "uz": "2013-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Buxoro shahar soliq inspeksiyasi, Tashkiliy ishlar va nazorat sho'basi.",
      "en": "Class of 2013, Bukhara Tax College. Workplace: Bukhara city tax inspectorate. Division: Organizational work and oversight."
    },
    "photo": "/alumni/bukhara-034.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Xakimova Umida",
      "uz": "Xakimova Umida",
      "en": "Xakimova Umida"
    }
  },
  {
    "name": "Jo‘rayev Mirfayz Jo‘rayevich",
    "year": "2014",
    "submitted": true,
    "role": {
      "ru": "Начальник отдела",
      "uz": "boshlig'i",
      "en": "Division head"
    },
    "story": {
      "ru": "Выпускник (2014) — Бухарский налоговый колледж. Место работы: Бухарская городская налоговая инспекция. Направление: Камеральные налоговые проверки.",
      "uz": "2014-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Buxoro shahar soliq inspeksiyasi, Kameral soliq tekshiruvlari sho'basi.",
      "en": "Class of 2014, Bukhara Tax College. Workplace: Bukhara city tax inspectorate. Division: Desk tax inspections."
    },
    "photo": "/alumni/bukhara-035.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Jo‘rayev Mirfayz",
      "uz": "Jo‘rayev Mirfayz",
      "en": "Jo‘rayev Mirfayz"
    }
  },
  {
    "name": "Raxmatova Dilrabo Olimovna",
    "year": "2011",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2011) — Бухарский налоговый колледж. Место работы: Бухарская городская налоговая инспекция. Направление: Камеральные налоговые проверки.",
      "uz": "2011-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Buxoro shahar soliq inspeksiyasi, Kameral soliq tekshiruvlari sho'basi.",
      "en": "Class of 2011, Bukhara Tax College. Workplace: Bukhara city tax inspectorate. Division: Desk tax inspections."
    },
    "photo": "/alumni/bukhara-036.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Raxmatova Dilrabo",
      "uz": "Raxmatova Dilrabo",
      "en": "Raxmatova Dilrabo"
    }
  },
  {
    "name": "Odilova Nozima Borisovna",
    "year": "2008",
    "submitted": true,
    "role": {
      "ru": "Старший государственный налоговый инспектор",
      "uz": "davlat soliq katta inspektori",
      "en": "Senior state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2008) — Бухарский налоговый колледж. Место работы: Бухарская городская налоговая инспекция. Направление: Камеральные налоговые проверки.",
      "uz": "2008-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Buxoro shahar soliq inspeksiyasi, Kameral soliq tekshiruvlari sho'basi.",
      "en": "Class of 2008, Bukhara Tax College. Workplace: Bukhara city tax inspectorate. Division: Desk tax inspections."
    },
    "photo": "/alumni/bukhara-037.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Odilova Nozima",
      "uz": "Odilova Nozima",
      "en": "Odilova Nozima"
    }
  },
  {
    "name": "Sharipov Sobir Safarovich",
    "year": "2004",
    "submitted": true,
    "role": {
      "ru": "Старший государственный налоговый инспектор",
      "uz": "davlat soliq katta inspektori",
      "en": "Senior state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2004) — Бухарский налоговый колледж. Место работы: Бухарская городская налоговая инспекция. Направление: Выездные налоговые проверки.",
      "uz": "2004-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Buxoro shahar soliq inspeksiyasi, Sayyor soliq tekshiruvlari sho'basi.",
      "en": "Class of 2004, Bukhara Tax College. Workplace: Bukhara city tax inspectorate. Division: Field tax inspections."
    },
    "photo": "/alumni/bukhara-038.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Sharipov Sobir",
      "uz": "Sharipov Sobir",
      "en": "Sharipov Sobir"
    }
  },
  {
    "name": "Kamalov Rustam Raxmatovich",
    "year": "2008",
    "submitted": true,
    "role": {
      "ru": "Старший государственный налоговый инспектор",
      "uz": "davlat soliq katta inspektori",
      "en": "Senior state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2008) — Бухарский налоговый колледж. Место работы: Бухарская городская налоговая инспекция. Направление: Выездные налоговые проверки.",
      "uz": "2008-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Buxoro shahar soliq inspeksiyasi, Sayyor soliq tekshiruvlari sho'basi.",
      "en": "Class of 2008, Bukhara Tax College. Workplace: Bukhara city tax inspectorate. Division: Field tax inspections."
    },
    "photo": "/alumni/bukhara-039.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Kamalov Rustam",
      "uz": "Kamalov Rustam",
      "en": "Kamalov Rustam"
    }
  },
  {
    "name": "Raxmatov Mirshod Erkinovich",
    "year": "2010",
    "submitted": true,
    "role": {
      "ru": "Начальник отдела",
      "uz": "boshlig'i",
      "en": "Division head"
    },
    "story": {
      "ru": "Выпускник (2010) — Бухарский налоговый колледж. Место работы: Бухарская городская налоговая инспекция. Направление: Налоговые инспекторы, закреплённые за махаллями.",
      "uz": "2010-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Buxoro shahar soliq inspeksiyasi, Mahallalarga biriktirilgan soliq inspektorlari sho'basi.",
      "en": "Class of 2010, Bukhara Tax College. Workplace: Bukhara city tax inspectorate. Division: Tax inspectors assigned to mahallas."
    },
    "photo": "/alumni/bukhara-040.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Raxmatov Mirshod",
      "uz": "Raxmatov Mirshod",
      "en": "Raxmatov Mirshod"
    }
  },
  {
    "name": "Xamrayev Nodir Baxodirovich",
    "year": "2009",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2009) — Бухарский налоговый колледж. Место работы: Бухарская городская налоговая инспекция. Направление: Налоговые инспекторы, закреплённые за махаллями.",
      "uz": "2009-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Buxoro shahar soliq inspeksiyasi, Mahallalarga biriktirilgan soliq inspektorlari sho'basi.",
      "en": "Class of 2009, Bukhara Tax College. Workplace: Bukhara city tax inspectorate. Division: Tax inspectors assigned to mahallas."
    },
    "photo": "/alumni/bukhara-041.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Xamrayev Nodir",
      "uz": "Xamrayev Nodir",
      "en": "Xamrayev Nodir"
    }
  },
  {
    "name": "Choriyev Mirshod Yuldashevich",
    "year": "2014",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2014) — Бухарский налоговый колледж. Место работы: Бухарская городская налоговая инспекция. Направление: Налоговые инспекторы, закреплённые за махаллями.",
      "uz": "2014-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Buxoro shahar soliq inspeksiyasi, Mahallalarga biriktirilgan soliq inspektorlari sho'basi.",
      "en": "Class of 2014, Bukhara Tax College. Workplace: Bukhara city tax inspectorate. Division: Tax inspectors assigned to mahallas."
    },
    "photo": "/alumni/bukhara-042.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Choriyev Mirshod",
      "uz": "Choriyev Mirshod",
      "en": "Choriyev Mirshod"
    }
  },
  {
    "name": "Salamov Shaxriyor Ismatillo o'g'li",
    "year": "2012",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2012) — Бухарский налоговый колледж. Место работы: Бухарская городская налоговая инспекция. Направление: Налоговые инспекторы, закреплённые за махаллями.",
      "uz": "2012-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Buxoro shahar soliq inspeksiyasi, Mahallalarga biriktirilgan soliq inspektorlari sho'basi.",
      "en": "Class of 2012, Bukhara Tax College. Workplace: Bukhara city tax inspectorate. Division: Tax inspectors assigned to mahallas."
    },
    "photo": "/alumni/bukhara-043.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Salamov Shaxriyor",
      "uz": "Salamov Shaxriyor",
      "en": "Salamov Shaxriyor"
    }
  },
  {
    "name": "Bozorov Feruz Obidovich",
    "year": "2009",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2009) — Бухарский налоговый колледж. Место работы: Бухарская городская налоговая инспекция. Направление: Налоговые инспекторы, закреплённые за махаллями.",
      "uz": "2009-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Buxoro shahar soliq inspeksiyasi, Mahallalarga biriktirilgan soliq inspektorlari sho'basi.",
      "en": "Class of 2009, Bukhara Tax College. Workplace: Bukhara city tax inspectorate. Division: Tax inspectors assigned to mahallas."
    },
    "photo": "/alumni/bukhara-044.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Bozorov Feruz",
      "uz": "Bozorov Feruz",
      "en": "Bozorov Feruz"
    }
  },
  {
    "name": "Xamroyev Mirfayz Akramovich",
    "year": "2015",
    "submitted": true,
    "role": {
      "ru": "Старший государственный налоговый инспектор",
      "uz": "davlat soliq katta inspektori",
      "en": "Senior state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2015) — Бухарский налоговый колледж. Место работы: Бухарская городская налоговая инспекция. Направление: Налоговые инспекторы, закреплённые за махаллями.",
      "uz": "2015-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Buxoro shahar soliq inspeksiyasi, Mahallalarga biriktirilgan soliq inspektorlari sho'basi.",
      "en": "Class of 2015, Bukhara Tax College. Workplace: Bukhara city tax inspectorate. Division: Tax inspectors assigned to mahallas."
    },
    "photo": "/alumni/bukhara-045.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Xamroyev Mirfayz",
      "uz": "Xamroyev Mirfayz",
      "en": "Xamroyev Mirfayz"
    }
  },
  {
    "name": "Baxritdinov Bobirjon Baxritdinovich",
    "year": "2014",
    "submitted": true,
    "role": {
      "ru": "Старший государственный налоговый инспектор",
      "uz": "davlat soliq katta inspektori",
      "en": "Senior state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2014) — Бухарский налоговый колледж. Место работы: Бухарская городская налоговая инспекция. Направление: Налоговые инспекторы, закреплённые за махаллями.",
      "uz": "2014-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Buxoro shahar soliq inspeksiyasi, Mahallalarga biriktirilgan soliq inspektorlari sho'basi.",
      "en": "Class of 2014, Bukhara Tax College. Workplace: Bukhara city tax inspectorate. Division: Tax inspectors assigned to mahallas."
    },
    "photo": "/alumni/bukhara-046.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Baxritdinov Bobirjon",
      "uz": "Baxritdinov Bobirjon",
      "en": "Baxritdinov Bobirjon"
    }
  },
  {
    "name": "Safarov Akmal Islamovich",
    "year": "2008",
    "submitted": true,
    "role": {
      "ru": "Начальник отдела",
      "uz": "boshlig'i",
      "en": "Division head"
    },
    "story": {
      "ru": "Выпускник (2008) — Бухарский налоговый колледж. Место работы: Бухарская городская налоговая инспекция. Направление: Прогнозирование доходов бюджета и ведение лицевых счетов налогоплательщиков.",
      "uz": "2008-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Buxoro shahar soliq inspeksiyasi, Budjet daromadlarini prognozlashtirish va soliq to'lovchilarning shaxsiy hisobvaraqlarini yuritish sho'basi.",
      "en": "Class of 2008, Bukhara Tax College. Workplace: Bukhara city tax inspectorate. Division: Budget revenue forecasting and taxpayer account management."
    },
    "photo": "/alumni/bukhara-047.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Safarov Akmal",
      "uz": "Safarov Akmal",
      "en": "Safarov Akmal"
    }
  },
  {
    "name": "Sharopova Mexriniso Baxodirovna",
    "year": "2008",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2008) — Бухарский налоговый колледж. Место работы: Бухарская городская налоговая инспекция. Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2008-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Buxoro shahar soliq inspeksiyasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash sho'basi.",
      "en": "Class of 2008, Bukhara Tax College. Workplace: Bukhara city tax inspectorate. Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-048.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Sharopova Mexriniso",
      "uz": "Sharopova Mexriniso",
      "en": "Sharopova Mexriniso"
    }
  },
  {
    "name": "Kaxxorov Nurbek Hafizovich",
    "year": "2003",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2003) — Бухарский налоговый колледж. Место работы: Бухарская городская налоговая инспекция. Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2003-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Buxoro shahar soliq inspeksiyasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash sho'basi.",
      "en": "Class of 2003, Bukhara Tax College. Workplace: Bukhara city tax inspectorate. Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-049.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Kaxxorov Nurbek",
      "uz": "Kaxxorov Nurbek",
      "en": "Kaxxorov Nurbek"
    }
  },
  {
    "name": "Raxmatova Shaxnoza Kamolovna",
    "year": "2008",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2008) — Бухарский налоговый колледж. Место работы: Бухарская городская налоговая инспекция. Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2008-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Buxoro shahar soliq inspeksiyasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash sho'basi.",
      "en": "Class of 2008, Bukhara Tax College. Workplace: Bukhara city tax inspectorate. Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-050.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Raxmatova Shaxnoza",
      "uz": "Raxmatova Shaxnoza",
      "en": "Raxmatova Shaxnoza"
    }
  },
  {
    "name": "Djurayev Rustam Raximovich",
    "year": "2005",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektor",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2005) — Бухарский налоговый колледж. Место работы: Бухарская городская налоговая инспекция. Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2005-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Buxoro shahar soliq inspeksiyasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash sho'basi.",
      "en": "Class of 2005, Bukhara Tax College. Workplace: Bukhara city tax inspectorate. Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-051.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Djurayev Rustam",
      "uz": "Djurayev Rustam",
      "en": "Djurayev Rustam"
    }
  },
  {
    "name": "Sadikova Madinabonu Ziyodilloyevna",
    "year": "2008",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2008) — Бухарский налоговый колледж. Место работы: Бухарская городская налоговая инспекция. Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2008-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Buxoro shahar soliq inspeksiyasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash sho'basi.",
      "en": "Class of 2008, Bukhara Tax College. Workplace: Bukhara city tax inspectorate. Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-052.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Sadikova Madinabonu",
      "uz": "Sadikova Madinabonu",
      "en": "Sadikova Madinabonu"
    }
  },
  {
    "name": "Djumayeva Shoxida Muminovna",
    "year": "2004",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2004) — Бухарский налоговый колледж. Место работы: Бухарская городская налоговая инспекция. Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2004-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Buxoro shahar soliq inspeksiyasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash sho'basi.",
      "en": "Class of 2004, Bukhara Tax College. Workplace: Bukhara city tax inspectorate. Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-053.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Djumayeva Shoxida",
      "uz": "Djumayeva Shoxida",
      "en": "Djumayeva Shoxida"
    }
  },
  {
    "name": "Axmedov Mansur Nematovich",
    "year": "2003",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2003) — Бухарский налоговый колледж. Место работы: Бухарская городская налоговая инспекция. Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2003-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Buxoro shahar soliq inspeksiyasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash sho'basi.",
      "en": "Class of 2003, Bukhara Tax College. Workplace: Bukhara city tax inspectorate. Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-054.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Axmedov Mansur",
      "uz": "Axmedov Mansur",
      "en": "Axmedov Mansur"
    }
  },
  {
    "name": "Abdullayeva Nigora Furqatovna",
    "year": "2013",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2013) — Бухарский налоговый колледж. Место работы: Бухарская городская налоговая инспекция. Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2013-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Buxoro shahar soliq inspeksiyasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash sho'basi.",
      "en": "Class of 2013, Bukhara Tax College. Workplace: Bukhara city tax inspectorate. Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-055.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Abdullayeva Nigora",
      "uz": "Abdullayeva Nigora",
      "en": "Abdullayeva Nigora"
    }
  },
  {
    "name": "Namozov Faxritdin Sobirovich",
    "year": "2011",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2011) — Бухарский налоговый колледж. Место работы: Бухарская городская налоговая инспекция. Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2011-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Buxoro shahar soliq inspeksiyasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash sho'basi.",
      "en": "Class of 2011, Bukhara Tax College. Workplace: Bukhara city tax inspectorate. Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-056.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Namozov Faxritdin",
      "uz": "Namozov Faxritdin",
      "en": "Namozov Faxritdin"
    }
  },
  {
    "name": "Salomov Abdusalom Ismatovich",
    "year": "2015",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2015) — Бухарский налоговый колледж. Место работы: Бухарская городская налоговая инспекция. Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2015-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Buxoro shahar soliq inspeksiyasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash sho'basi.",
      "en": "Class of 2015, Bukhara Tax College. Workplace: Bukhara city tax inspectorate. Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-057.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Salomov Abdusalom",
      "uz": "Salomov Abdusalom",
      "en": "Salomov Abdusalom"
    }
  },
  {
    "name": "Tolibov Zovqiddin Olimovich",
    "year": "2012",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2012) — Бухарский налоговый колледж. Место работы: Бухарская городская налоговая инспекция. Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2012-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Buxoro shahar soliq inspeksiyasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash sho'basi.",
      "en": "Class of 2012, Bukhara Tax College. Workplace: Bukhara city tax inspectorate. Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-058.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Tolibov Zovqiddin",
      "uz": "Tolibov Zovqiddin",
      "en": "Tolibov Zovqiddin"
    }
  },
  {
    "name": "Majidov Farruxjon Ashrapovich",
    "year": "2005",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2005) — Бухарский налоговый колледж. Место работы: Бухарская городская налоговая инспекция. Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2005-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Buxoro shahar soliq inspeksiyasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash sho'basi.",
      "en": "Class of 2005, Bukhara Tax College. Workplace: Bukhara city tax inspectorate. Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-059.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Majidov Farruxjon",
      "uz": "Majidov Farruxjon",
      "en": "Majidov Farruxjon"
    }
  },
  {
    "name": "Ubaydilloyev Mehriddin Nodir o'g'li",
    "year": "2014",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2014) — Бухарский налоговый колледж. Место работы: Бухарская городская налоговая инспекция. Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2014-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Buxoro shahar soliq inspeksiyasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash sho'basi.",
      "en": "Class of 2014, Bukhara Tax College. Workplace: Bukhara city tax inspectorate. Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-060.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Ubaydilloyev Mehriddin",
      "uz": "Ubaydilloyev Mehriddin",
      "en": "Ubaydilloyev Mehriddin"
    }
  },
  {
    "name": "Safarov Komiljon Faxriddinovich",
    "year": "2026",
    "submitted": true,
    "role": {
      "ru": "И. о. главного государственного налогового инспектора",
      "uz": "davlat soliq bosh inspektori vazifasini bajaruvchisi",
      "en": "Acting chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2026) — Бухарский налоговый колледж. Место работы: Бухарская городская налоговая инспекция. Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2026-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Buxoro shahar soliq inspeksiyasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash sho'basi.",
      "en": "Class of 2026, Bukhara Tax College. Workplace: Bukhara city tax inspectorate. Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-061.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Safarov Komiljon",
      "uz": "Safarov Komiljon",
      "en": "Safarov Komiljon"
    }
  },
  {
    "name": "Madjidova Shaxnoza Baxshilloyevna",
    "year": "2011",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2011) — Бухарский налоговый колледж. Место работы: Бухарская городская налоговая инспекция. Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2011-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Buxoro shahar soliq inspeksiyasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash sho'basi.",
      "en": "Class of 2011, Bukhara Tax College. Workplace: Bukhara city tax inspectorate. Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-062.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Madjidova Shaxnoza",
      "uz": "Madjidova Shaxnoza",
      "en": "Madjidova Shaxnoza"
    }
  },
  {
    "name": "Radjabov Akmal Bafoyevich",
    "year": "2003",
    "submitted": true,
    "role": {
      "ru": "Заместитель начальника налоговой инспекции",
      "uz": "boshliq o'rinbosari",
      "en": "Deputy head of tax inspectorate"
    },
    "story": {
      "ru": "Выпускник (2003) — Бухарский налоговый колледж. Место работы: Каганская городская налоговая инспекция.",
      "uz": "2003-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Kogon shahar soliq inspeksiyasi.",
      "en": "Class of 2003, Bukhara Tax College. Workplace: Kogon city tax inspectorate."
    },
    "photo": "/alumni/bukhara-063.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Radjabov Akmal",
      "uz": "Radjabov Akmal",
      "en": "Radjabov Akmal"
    }
  },
  {
    "name": "Xudoyberdiyeva Mavlyuda Rashidovna",
    "year": "2009",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2009) — Бухарский налоговый колледж. Место работы: Каганская городская налоговая инспекция. Направление: Организационная работа и контроль.",
      "uz": "2009-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Kogon shahar soliq inspeksiyasi, Tashkiliy ishlar va nazorat sho'basi.",
      "en": "Class of 2009, Bukhara Tax College. Workplace: Kogon city tax inspectorate. Division: Organizational work and oversight."
    },
    "photo": "/alumni/bukhara-064.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Xudoyberdiyeva Mavlyuda",
      "uz": "Xudoyberdiyeva Mavlyuda",
      "en": "Xudoyberdiyeva Mavlyuda"
    }
  },
  {
    "name": "Nekov Ilxom Istamovich",
    "year": "2011",
    "submitted": true,
    "role": {
      "ru": "Начальник отдела",
      "uz": "boshlig'i",
      "en": "Division head"
    },
    "story": {
      "ru": "Выпускник (2011) — Бухарский налоговый колледж. Место работы: Каганская городская налоговая инспекция. Направление: Выездные налоговые проверки.",
      "uz": "2011-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Kogon shahar soliq inspeksiyasi, Sayyor soliq tekshiruvlari sho'basi.",
      "en": "Class of 2011, Bukhara Tax College. Workplace: Kogon city tax inspectorate. Division: Field tax inspections."
    },
    "photo": "/alumni/bukhara-065.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Nekov Ilxom",
      "uz": "Nekov Ilxom",
      "en": "Nekov Ilxom"
    }
  },
  {
    "name": "Ergashev Botir Israilovich",
    "year": "2007",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2007) — Бухарский налоговый колледж. Место работы: Каганская городская налоговая инспекция. Направление: Налоговые инспекторы, закреплённые за махаллями.",
      "uz": "2007-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Kogon shahar soliq inspeksiyasi, Mahallalarga biriktirilgan soliq inspektorlari sho'basi.",
      "en": "Class of 2007, Bukhara Tax College. Workplace: Kogon city tax inspectorate. Division: Tax inspectors assigned to mahallas."
    },
    "photo": "/alumni/bukhara-066.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Ergashev Botir",
      "uz": "Ergashev Botir",
      "en": "Ergashev Botir"
    }
  },
  {
    "name": "Djumayev Mirshodjon Rustamovich",
    "year": "2012",
    "submitted": true,
    "role": {
      "ru": "Старший государственный налоговый инспектор",
      "uz": "davlat soliq katta inspektori",
      "en": "Senior state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2012) — Бухарский налоговый колледж. Место работы: Каганская городская налоговая инспекция. Направление: Налоговые инспекторы, закреплённые за махаллями.",
      "uz": "2012-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Kogon shahar soliq inspeksiyasi, Mahallalarga biriktirilgan soliq inspektorlari sho'basi.",
      "en": "Class of 2012, Bukhara Tax College. Workplace: Kogon city tax inspectorate. Division: Tax inspectors assigned to mahallas."
    },
    "photo": "/alumni/bukhara-067.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Djumayev Mirshodjon",
      "uz": "Djumayev Mirshodjon",
      "en": "Djumayev Mirshodjon"
    }
  },
  {
    "name": "Rustamova Rayhon Laziz qizi",
    "year": "2015",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2015) — Бухарский налоговый колледж. Место работы: Каганская городская налоговая инспекция. Направление: Прогнозирование доходов бюджета и ведение лицевых счетов налогоплательщиков.",
      "uz": "2015-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Kogon shahar soliq inspeksiyasi, Budjet daromadlarini prognozlashtirish va soliq to'lovchilarning shaxsiy hisobvaraqlarini yuritish sho'basi.",
      "en": "Class of 2015, Bukhara Tax College. Workplace: Kogon city tax inspectorate. Division: Budget revenue forecasting and taxpayer account management."
    },
    "photo": "/alumni/bukhara-068.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Rustamova Rayhon",
      "uz": "Rustamova Rayhon",
      "en": "Rustamova Rayhon"
    }
  },
  {
    "name": "Sharipov Radjab Sadulloyevich",
    "year": "2005",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2005) — Бухарский налоговый колледж. Место работы: Каганская городская налоговая инспекция. Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2005-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Kogon shahar soliq inspeksiyasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash sho'basi.",
      "en": "Class of 2005, Bukhara Tax College. Workplace: Kogon city tax inspectorate. Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-069.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Sharipov Radjab",
      "uz": "Sharipov Radjab",
      "en": "Sharipov Radjab"
    }
  },
  {
    "name": "Zokirov Izzat Ismatovich",
    "year": "2011",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2011) — Бухарский налоговый колледж. Место работы: Каганская городская налоговая инспекция. Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2011-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Kogon shahar soliq inspeksiyasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash sho'basi.",
      "en": "Class of 2011, Bukhara Tax College. Workplace: Kogon city tax inspectorate. Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-070.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Zokirov Izzat",
      "uz": "Zokirov Izzat",
      "en": "Zokirov Izzat"
    }
  },
  {
    "name": "Usmonov Nuriddin Turamurodovich",
    "year": "2013",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2013) — Бухарский налоговый колледж. Место работы: Алатский район, налоговая инспекция (Бухарской области). Направление: Организация взыскания налоговой задолженности.",
      "uz": "2013-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Olot tumani soliq inspeksiyasi, Soliq qarzini undirishni tashkil qilish sho'basi.",
      "en": "Class of 2013, Bukhara Tax College. Workplace: Olot district tax inspectorate (Bukhara region). Division: Tax debt recovery."
    },
    "photo": "/alumni/bukhara-071.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Usmonov Nuriddin",
      "uz": "Usmonov Nuriddin",
      "en": "Usmonov Nuriddin"
    }
  },
  {
    "name": "Baxromov Xusainjon Asrorovich",
    "year": "2022",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2022) — Бухарский налоговый колледж. Место работы: Алатский район, налоговая инспекция (Бухарской области). Направление: Камеральные налоговые проверки.",
      "uz": "2022-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Olot tumani soliq inspeksiyasi, Kameral soliq tekshiruvlari sho'basi.",
      "en": "Class of 2022, Bukhara Tax College. Workplace: Olot district tax inspectorate (Bukhara region). Division: Desk tax inspections."
    },
    "photo": "/alumni/bukhara-072.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Baxromov Xusainjon",
      "uz": "Baxromov Xusainjon",
      "en": "Baxromov Xusainjon"
    }
  },
  {
    "name": "Hasanov Ilyos Qo‘chqorovich",
    "year": "2013",
    "submitted": true,
    "role": {
      "ru": "Начальник отдела",
      "uz": "boshlig'i",
      "en": "Division head"
    },
    "story": {
      "ru": "Выпускник (2013) — Бухарский налоговый колледж. Место работы: Алатский район, налоговая инспекция (Бухарской области). Направление: Выездные налоговые проверки.",
      "uz": "2013-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Olot tumani soliq inspeksiyasi, Sayyor soliq tekshiruvlari sho'basi.",
      "en": "Class of 2013, Bukhara Tax College. Workplace: Olot district tax inspectorate (Bukhara region). Division: Field tax inspections."
    },
    "photo": "/alumni/bukhara-073.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Hasanov Ilyos",
      "uz": "Hasanov Ilyos",
      "en": "Hasanov Ilyos"
    }
  },
  {
    "name": "Allanazarova Lochin Boboqulovna",
    "year": "2013",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2013) — Бухарский налоговый колледж. Место работы: Алатский район, налоговая инспекция (Бухарской области). Направление: Налоговые инспекторы, закреплённые за махаллями.",
      "uz": "2013-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Olot tumani soliq inspeksiyasi, Mahallalarga biriktirilgan soliq inspektorlari sho'basi.",
      "en": "Class of 2013, Bukhara Tax College. Workplace: Olot district tax inspectorate (Bukhara region). Division: Tax inspectors assigned to mahallas."
    },
    "photo": "/alumni/bukhara-074.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Allanazarova Lochin",
      "uz": "Allanazarova Lochin",
      "en": "Allanazarova Lochin"
    }
  },
  {
    "name": "Murodova Mushtora Ziyoyevna",
    "year": "2017",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2017) — Бухарский налоговый колледж. Место работы: Алатский район, налоговая инспекция (Бухарской области). Направление: Налоговые инспекторы, закреплённые за махаллями.",
      "uz": "2017-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Olot tumani soliq inspeksiyasi, Mahallalarga biriktirilgan soliq inspektorlari sho'basi.",
      "en": "Class of 2017, Bukhara Tax College. Workplace: Olot district tax inspectorate (Bukhara region). Division: Tax inspectors assigned to mahallas."
    },
    "photo": "/alumni/bukhara-075.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Murodova Mushtora",
      "uz": "Murodova Mushtora",
      "en": "Murodova Mushtora"
    }
  },
  {
    "name": "Xodjanapasova Dilorom Egamberdiyevna",
    "year": "2012",
    "submitted": true,
    "role": {
      "ru": "Старший государственный налоговый инспектор",
      "uz": "davlat soliq katta inspektori",
      "en": "Senior state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2012) — Бухарский налоговый колледж. Место работы: Алатский район, налоговая инспекция (Бухарской области). Направление: Налоговые инспекторы, закреплённые за махаллями.",
      "uz": "2012-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Olot tumani soliq inspeksiyasi, Mahallalarga biriktirilgan soliq inspektorlari sho'basi.",
      "en": "Class of 2012, Bukhara Tax College. Workplace: Olot district tax inspectorate (Bukhara region). Division: Tax inspectors assigned to mahallas."
    },
    "photo": "/alumni/bukhara-076.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Xodjanapasova Dilorom",
      "uz": "Xodjanapasova Dilorom",
      "en": "Xodjanapasova Dilorom"
    }
  },
  {
    "name": "Avezov Bobir Boxodirovich",
    "year": "2005",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2005) — Бухарский налоговый колледж. Место работы: Алатский район, налоговая инспекция (Бухарской области). Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2005-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Olot tumani soliq inspeksiyasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash sho'basi.",
      "en": "Class of 2005, Bukhara Tax College. Workplace: Olot district tax inspectorate (Bukhara region). Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-077.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Avezov Bobir",
      "uz": "Avezov Bobir",
      "en": "Avezov Bobir"
    }
  },
  {
    "name": "Nurxonov Abdulaziz Muxtorovich",
    "year": "2015",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2015) — Бухарский налоговый колледж. Место работы: Алатский район, налоговая инспекция (Бухарской области). Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2015-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Olot tumani soliq inspeksiyasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash sho'basi.",
      "en": "Class of 2015, Bukhara Tax College. Workplace: Olot district tax inspectorate (Bukhara region). Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-078.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Nurxonov Abdulaziz",
      "uz": "Nurxonov Abdulaziz",
      "en": "Nurxonov Abdulaziz"
    }
  },
  {
    "name": "Ortiqov Zafar Zarifovich",
    "year": "2008",
    "submitted": true,
    "role": {
      "ru": "Заместитель начальника налоговой инспекции",
      "uz": "boshliq o'rinbosari",
      "en": "Deputy head of tax inspectorate"
    },
    "story": {
      "ru": "Выпускник (2008) — Бухарский налоговый колледж. Место работы: Бухарский район, налоговая инспекция (Бухарской области).",
      "uz": "2008-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Buxoro tumani soliq inspeksiyasi.",
      "en": "Class of 2008, Bukhara Tax College. Workplace: Bukhara district tax inspectorate (Bukhara region)."
    },
    "photo": "/alumni/bukhara-079.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Ortiqov Zafar",
      "uz": "Ortiqov Zafar",
      "en": "Ortiqov Zafar"
    }
  },
  {
    "name": "Jalilova Ferangiza To‘ymurod qizi",
    "year": "2014",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2014) — Бухарский налоговый колледж. Место работы: Бухарский район, налоговая инспекция (Бухарской области). Направление: Организация взыскания налоговой задолженности.",
      "uz": "2014-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Buxoro tumani soliq inspeksiyasi, Soliq qarzini undirishni tashkil qilish sho'basi.",
      "en": "Class of 2014, Bukhara Tax College. Workplace: Bukhara district tax inspectorate (Bukhara region). Division: Tax debt recovery."
    },
    "photo": "/alumni/bukhara-080.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Jalilova Ferangiza",
      "uz": "Jalilova Ferangiza",
      "en": "Jalilova Ferangiza"
    }
  },
  {
    "name": "Avezova Sevara Boymurodovna",
    "year": "2012",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2012) — Бухарский налоговый колледж. Место работы: Бухарский район, налоговая инспекция (Бухарской области). Направление: Организационная работа и контроль.",
      "uz": "2012-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Buxoro tumani soliq inspeksiyasi, Tashkiliy ishlar va nazorat sho'basi.",
      "en": "Class of 2012, Bukhara Tax College. Workplace: Bukhara district tax inspectorate (Bukhara region). Division: Organizational work and oversight."
    },
    "photo": "/alumni/bukhara-081.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Avezova Sevara",
      "uz": "Avezova Sevara",
      "en": "Avezova Sevara"
    }
  },
  {
    "name": "Yusupov Shoxruh Qahramon o‘g‘li",
    "year": "2021",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2021) — Бухарский налоговый колледж. Место работы: Бухарский район, налоговая инспекция (Бухарской области). Направление: Налоговые инспекторы, закреплённые за махаллями.",
      "uz": "2021-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Buxoro tumani soliq inspeksiyasi, Mahallalarga biriktirilgan soliq inspektorlari sho'basi.",
      "en": "Class of 2021, Bukhara Tax College. Workplace: Bukhara district tax inspectorate (Bukhara region). Division: Tax inspectors assigned to mahallas."
    },
    "photo": "/alumni/bukhara-082.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Yusupov Shoxruh",
      "uz": "Yusupov Shoxruh",
      "en": "Yusupov Shoxruh"
    }
  },
  {
    "name": "Nematova Sayyora Sadulloyevna",
    "year": "2008",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2008) — Бухарский налоговый колледж. Место работы: Бухарский район, налоговая инспекция (Бухарской области). Направление: Налоговые инспекторы, закреплённые за махаллями.",
      "uz": "2008-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Buxoro tumani soliq inspeksiyasi, Mahallalarga biriktirilgan soliq inspektorlari sho'basi.",
      "en": "Class of 2008, Bukhara Tax College. Workplace: Bukhara district tax inspectorate (Bukhara region). Division: Tax inspectors assigned to mahallas."
    },
    "photo": "/alumni/bukhara-083.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Nematova Sayyora",
      "uz": "Nematova Sayyora",
      "en": "Nematova Sayyora"
    }
  },
  {
    "name": "Fazliyev Zuhriddin Zavqiddinovich",
    "year": "2018",
    "submitted": true,
    "role": {
      "ru": "Старший государственный налоговый инспектор",
      "uz": "davlat soliq katta inspektori",
      "en": "Senior state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2018) — Бухарский налоговый колледж. Место работы: Бухарский район, налоговая инспекция (Бухарской области). Направление: Налоговые инспекторы, закреплённые за махаллями.",
      "uz": "2018-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Buxoro tumani soliq inspeksiyasi, Mahallalarga biriktirilgan soliq inspektorlari sho'basi.",
      "en": "Class of 2018, Bukhara Tax College. Workplace: Bukhara district tax inspectorate (Bukhara region). Division: Tax inspectors assigned to mahallas."
    },
    "photo": "/alumni/bukhara-084.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Fazliyev Zuhriddin",
      "uz": "Fazliyev Zuhriddin",
      "en": "Fazliyev Zuhriddin"
    }
  },
  {
    "name": "Jo'rayev Ulug'bek Ubaydullo o'g'li",
    "year": "2012",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2012) — Бухарский налоговый колледж. Место работы: Бухарский район, налоговая инспекция (Бухарской области). Направление: Прогнозирование доходов бюджета и ведение лицевых счетов налогоплательщиков.",
      "uz": "2012-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Buxoro tumani soliq inspeksiyasi, Budjet daromadlarini prognozlashtirish va soliq to'lovchilarning shaxsiy hisobvaraqlarini yuritish sho'basi.",
      "en": "Class of 2012, Bukhara Tax College. Workplace: Bukhara district tax inspectorate (Bukhara region). Division: Budget revenue forecasting and taxpayer account management."
    },
    "photo": "/alumni/bukhara-085.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Jo'rayev Ulug'bek",
      "uz": "Jo'rayev Ulug'bek",
      "en": "Jo'rayev Ulug'bek"
    }
  },
  {
    "name": "Toshev Xusniddin Rustamovich",
    "year": "2007",
    "submitted": true,
    "role": {
      "ru": "Начальник отдела",
      "uz": "boshlig'i",
      "en": "Division head"
    },
    "story": {
      "ru": "Выпускник (2007) — Бухарский налоговый колледж. Место работы: Бухарский район, налоговая инспекция (Бухарской области). Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2007-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Buxoro tumani soliq inspeksiyasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash sho'basi.",
      "en": "Class of 2007, Bukhara Tax College. Workplace: Bukhara district tax inspectorate (Bukhara region). Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-086.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Toshev Xusniddin",
      "uz": "Toshev Xusniddin",
      "en": "Toshev Xusniddin"
    }
  },
  {
    "name": "Kambarov Aziz Azimovich",
    "year": "2009",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2009) — Бухарский налоговый колледж. Место работы: Бухарский район, налоговая инспекция (Бухарской области). Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2009-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Buxoro tumani soliq inspeksiyasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash sho'basi.",
      "en": "Class of 2009, Bukhara Tax College. Workplace: Bukhara district tax inspectorate (Bukhara region). Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-087.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Kambarov Aziz",
      "uz": "Kambarov Aziz",
      "en": "Kambarov Aziz"
    }
  },
  {
    "name": "Akramova Dildora Dilshod qizi",
    "year": "2020",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2020) — Бухарский налоговый колледж. Место работы: Бухарский район, налоговая инспекция (Бухарской области). Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2020-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Buxoro tumani soliq inspeksiyasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash sho'basi.",
      "en": "Class of 2020, Bukhara Tax College. Workplace: Bukhara district tax inspectorate (Bukhara region). Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-088.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Akramova Dildora",
      "uz": "Akramova Dildora",
      "en": "Akramova Dildora"
    }
  },
  {
    "name": "Barotov Bahodir Ergashevich",
    "year": "2003",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2003) — Бухарский налоговый колледж. Место работы: Бухарский район, налоговая инспекция (Бухарской области). Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2003-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Buxoro tumani soliq inspeksiyasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash sho'basi.",
      "en": "Class of 2003, Bukhara Tax College. Workplace: Bukhara district tax inspectorate (Bukhara region). Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-089.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Barotov Bahodir",
      "uz": "Barotov Bahodir",
      "en": "Barotov Bahodir"
    }
  },
  {
    "name": "Imomov Ilyosbek Ilhom o'g'li",
    "year": "2019",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2019) — Бухарский налоговый колледж. Место работы: Вабкентский район, налоговая инспекция (Бухарской области). Направление: Камеральные налоговые проверки.",
      "uz": "2019-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Vobkent tumani soliq inspeksiyasi, Kameral soliq tekshiruvlari sho'basi.",
      "en": "Class of 2019, Bukhara Tax College. Workplace: Vobkent district tax inspectorate (Bukhara region). Division: Desk tax inspections."
    },
    "photo": "/alumni/bukhara-090.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Imomov Ilyosbek",
      "uz": "Imomov Ilyosbek",
      "en": "Imomov Ilyosbek"
    }
  },
  {
    "name": "Axmedov Abror Zaynitdinovich",
    "year": "2012",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2012) — Бухарский налоговый колледж. Место работы: Вабкентский район, налоговая инспекция (Бухарской области). Направление: Налоговые инспекторы, закреплённые за махаллями.",
      "uz": "2012-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Vobkent tumani soliq inspeksiyasi, Mahallalarga biriktirilgan soliq inspektorlari sho'basi.",
      "en": "Class of 2012, Bukhara Tax College. Workplace: Vobkent district tax inspectorate (Bukhara region). Division: Tax inspectors assigned to mahallas."
    },
    "photo": "/alumni/bukhara-091.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Axmedov Abror",
      "uz": "Axmedov Abror",
      "en": "Axmedov Abror"
    }
  },
  {
    "name": "Shohiddinov Almos Ixtiyor o‘g‘li",
    "year": "2015",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2015) — Бухарский налоговый колледж. Место работы: Вабкентский район, налоговая инспекция (Бухарской области). Направление: Налоговые инспекторы, закреплённые за махаллями.",
      "uz": "2015-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Vobkent tumani soliq inspeksiyasi, Mahallalarga biriktirilgan soliq inspektorlari sho'basi.",
      "en": "Class of 2015, Bukhara Tax College. Workplace: Vobkent district tax inspectorate (Bukhara region). Division: Tax inspectors assigned to mahallas."
    },
    "photo": "/alumni/bukhara-092.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Shohiddinov Almos",
      "uz": "Shohiddinov Almos",
      "en": "Shohiddinov Almos"
    }
  },
  {
    "name": "Safarov Shahriyor Baxodirovich",
    "year": "2010",
    "submitted": true,
    "role": {
      "ru": "Старший государственный налоговый инспектор",
      "uz": "davlat soliq katta inspektori",
      "en": "Senior state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2010) — Бухарский налоговый колледж. Место работы: Вабкентский район, налоговая инспекция (Бухарской области). Направление: Налоговые инспекторы, закреплённые за махаллями.",
      "uz": "2010-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Vobkent tumani soliq inspeksiyasi, Mahallalarga biriktirilgan soliq inspektorlari sho'basi.",
      "en": "Class of 2010, Bukhara Tax College. Workplace: Vobkent district tax inspectorate (Bukhara region). Division: Tax inspectors assigned to mahallas."
    },
    "photo": "/alumni/bukhara-093.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Safarov Shahriyor",
      "uz": "Safarov Shahriyor",
      "en": "Safarov Shahriyor"
    }
  },
  {
    "name": "Salimov Sanjar Mirzohid o‘g‘li",
    "year": "2022",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2022) — Бухарский налоговый колледж. Место работы: Вабкентский район, налоговая инспекция (Бухарской области). Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2022-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Vobkent tumani soliq inspeksiyasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash sho'basi.",
      "en": "Class of 2022, Bukhara Tax College. Workplace: Vobkent district tax inspectorate (Bukhara region). Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-094.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Salimov Sanjar",
      "uz": "Salimov Sanjar",
      "en": "Salimov Sanjar"
    }
  },
  {
    "name": "Safarov Jonibek G'olibjon o'g'li",
    "year": "2013",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2013) — Бухарский налоговый колледж. Место работы: Вабкентский район, налоговая инспекция (Бухарской области). Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2013-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Vobkent tumani soliq inspeksiyasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash sho'basi.",
      "en": "Class of 2013, Bukhara Tax College. Workplace: Vobkent district tax inspectorate (Bukhara region). Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-095.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Safarov Jonibek",
      "uz": "Safarov Jonibek",
      "en": "Safarov Jonibek"
    }
  },
  {
    "name": "Azimova Umida Axatboyevna",
    "year": "2013",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2013) — Бухарский налоговый колледж. Место работы: Вабкентский район, налоговая инспекция (Бухарской области). Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2013-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Vobkent tumani soliq inspeksiyasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash sho'basi.",
      "en": "Class of 2013, Bukhara Tax College. Workplace: Vobkent district tax inspectorate (Bukhara region). Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-096.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Azimova Umida",
      "uz": "Azimova Umida",
      "en": "Azimova Umida"
    }
  },
  {
    "name": "Tursunov Jasurbek Bekmurodovich",
    "year": "2005",
    "submitted": true,
    "role": {
      "ru": "Заместитель начальника налоговой инспекции",
      "uz": "boshliq o'rinbosari",
      "en": "Deputy head of tax inspectorate"
    },
    "story": {
      "ru": "Выпускник (2005) — Бухарский налоговый колледж. Место работы: Гиждуванский район, налоговая инспекция (Бухарской области).",
      "uz": "2005-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati G'ijduvon tumani soliq inspeksiyasi.",
      "en": "Class of 2005, Bukhara Tax College. Workplace: Gijduvon district tax inspectorate (Bukhara region)."
    },
    "photo": "/alumni/bukhara-097.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Tursunov Jasurbek",
      "uz": "Tursunov Jasurbek",
      "en": "Tursunov Jasurbek"
    }
  },
  {
    "name": "Normurodov Dilshod Erkinovich",
    "year": "2009",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2009) — Бухарский налоговый колледж. Место работы: Гиждуванский район, налоговая инспекция (Бухарской области). Направление: Организационная работа и контроль.",
      "uz": "2009-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati G'ijduvon tumani soliq inspeksiyasi, Tashkiliy ishlar va nazorat sho'basi.",
      "en": "Class of 2009, Bukhara Tax College. Workplace: Gijduvon district tax inspectorate (Bukhara region). Division: Organizational work and oversight."
    },
    "photo": "/alumni/bukhara-098.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Normurodov Dilshod",
      "uz": "Normurodov Dilshod",
      "en": "Normurodov Dilshod"
    }
  },
  {
    "name": "Nasilloyev Nodirshoh Nurillo o'g'li",
    "year": "2014",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2014) — Бухарский налоговый колледж. Место работы: Гиждуванский район, налоговая инспекция (Бухарской области). Направление: Камеральные налоговые проверки.",
      "uz": "2014-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati G'ijduvon tumani soliq inspeksiyasi, Kameral soliq tekshiruvlari sho'basi.",
      "en": "Class of 2014, Bukhara Tax College. Workplace: Gijduvon district tax inspectorate (Bukhara region). Division: Desk tax inspections."
    },
    "photo": "/alumni/bukhara-099.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Nasilloyev Nodirshoh",
      "uz": "Nasilloyev Nodirshoh",
      "en": "Nasilloyev Nodirshoh"
    }
  },
  {
    "name": "Narzulloyev Jahongir Nodir o'g'li",
    "year": "2016",
    "submitted": true,
    "role": {
      "ru": "Начальник отдела",
      "uz": "boshlig'i",
      "en": "Division head"
    },
    "story": {
      "ru": "Выпускник (2016) — Бухарский налоговый колледж. Место работы: Гиждуванский район, налоговая инспекция (Бухарской области). Направление: Выездные налоговые проверки.",
      "uz": "2016-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati G'ijduvon tumani soliq inspeksiyasi, Sayyor soliq tekshiruvlari sho'basi.",
      "en": "Class of 2016, Bukhara Tax College. Workplace: Gijduvon district tax inspectorate (Bukhara region). Division: Field tax inspections."
    },
    "photo": "/alumni/bukhara-100.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Narzulloyev Jahongir",
      "uz": "Narzulloyev Jahongir",
      "en": "Narzulloyev Jahongir"
    }
  },
  {
    "name": "Rahmonov Hakimjon Hamid o'g'li",
    "year": "2013",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2013) — Бухарский налоговый колледж. Место работы: Гиждуванский район, налоговая инспекция (Бухарской области). Направление: Выездные налоговые проверки.",
      "uz": "2013-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati G'ijduvon tumani soliq inspeksiyasi, Sayyor soliq tekshiruvlari sho'basi.",
      "en": "Class of 2013, Bukhara Tax College. Workplace: Gijduvon district tax inspectorate (Bukhara region). Division: Field tax inspections."
    },
    "photo": "/alumni/bukhara-101.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Rahmonov Hakimjon",
      "uz": "Rahmonov Hakimjon",
      "en": "Rahmonov Hakimjon"
    }
  },
  {
    "name": "Karimov Shaxbozjon Sharafovich",
    "year": "2013",
    "submitted": true,
    "role": {
      "ru": "Старший государственный налоговый инспектор",
      "uz": "davlat soliq katta inspektori",
      "en": "Senior state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2013) — Бухарский налоговый колледж. Место работы: Гиждуванский район, налоговая инспекция (Бухарской области). Направление: Выездные налоговые проверки.",
      "uz": "2013-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati G'ijduvon tumani soliq inspeksiyasi, Sayyor soliq tekshiruvlari sho'basi.",
      "en": "Class of 2013, Bukhara Tax College. Workplace: Gijduvon district tax inspectorate (Bukhara region). Division: Field tax inspections."
    },
    "photo": "/alumni/bukhara-102.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Karimov Shaxbozjon",
      "uz": "Karimov Shaxbozjon",
      "en": "Karimov Shaxbozjon"
    }
  },
  {
    "name": "Xolniyozov Azamat Hayotovich",
    "year": "2009",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2009) — Бухарский налоговый колледж. Место работы: Гиждуванский район, налоговая инспекция (Бухарской области). Направление: Налоговые инспекторы, закреплённые за махаллями.",
      "uz": "2009-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati G'ijduvon tumani soliq inspeksiyasi, Mahallalarga biriktirilgan soliq inspektorlari sho'basi.",
      "en": "Class of 2009, Bukhara Tax College. Workplace: Gijduvon district tax inspectorate (Bukhara region). Division: Tax inspectors assigned to mahallas."
    },
    "photo": "/alumni/bukhara-103.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Xolniyozov Azamat",
      "uz": "Xolniyozov Azamat",
      "en": "Xolniyozov Azamat"
    }
  },
  {
    "name": "Qahramonov Bekzod Ibrohimovich",
    "year": "2013",
    "submitted": true,
    "role": {
      "ru": "Старший государственный налоговый инспектор",
      "uz": "davlat soliq katta inspektori",
      "en": "Senior state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2013) — Бухарский налоговый колледж. Место работы: Гиждуванский район, налоговая инспекция (Бухарской области). Направление: Налоговые инспекторы, закреплённые за махаллями.",
      "uz": "2013-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati G'ijduvon tumani soliq inspeksiyasi, Mahallalarga biriktirilgan soliq inspektorlari sho'basi.",
      "en": "Class of 2013, Bukhara Tax College. Workplace: Gijduvon district tax inspectorate (Bukhara region). Division: Tax inspectors assigned to mahallas."
    },
    "photo": "/alumni/bukhara-104.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Qahramonov Bekzod",
      "uz": "Qahramonov Bekzod",
      "en": "Qahramonov Bekzod"
    }
  },
  {
    "name": "Jalolov Jahongir Jamshid o'g'li",
    "year": "2015",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2015) — Бухарский налоговый колледж. Место работы: Гиждуванский район, налоговая инспекция (Бухарской области). Направление: Прогнозирование доходов бюджета и ведение лицевых счетов налогоплательщиков.",
      "uz": "2015-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati G'ijduvon tumani soliq inspeksiyasi, Budjet daromadlarini prognozlashtirish va soliq to'lovchilarning shaxsiy hisobvaraqlarini yuritish sho'basi.",
      "en": "Class of 2015, Bukhara Tax College. Workplace: Gijduvon district tax inspectorate (Bukhara region). Division: Budget revenue forecasting and taxpayer account management."
    },
    "photo": "/alumni/bukhara-105.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Jalolov Jahongir",
      "uz": "Jalolov Jahongir",
      "en": "Jalolov Jahongir"
    }
  },
  {
    "name": "Nasullayeva Mohigul Shuhrat qizi",
    "year": "2013",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2013) — Бухарский налоговый колледж. Место работы: Гиждуванский район, налоговая инспекция (Бухарской области). Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2013-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati G'ijduvon tumani soliq inspeksiyasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash sho'basi.",
      "en": "Class of 2013, Bukhara Tax College. Workplace: Gijduvon district tax inspectorate (Bukhara region). Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-106.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Nasullayeva Mohigul",
      "uz": "Nasullayeva Mohigul",
      "en": "Nasullayeva Mohigul"
    }
  },
  {
    "name": "Muxamadov Jasurbek Homid o'g'li",
    "year": "2014",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2014) — Бухарский налоговый колледж. Место работы: Гиждуванский район, налоговая инспекция (Бухарской области). Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2014-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati G'ijduvon tumani soliq inspeksiyasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash sho'basi.",
      "en": "Class of 2014, Bukhara Tax College. Workplace: Gijduvon district tax inspectorate (Bukhara region). Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-107.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Muxamadov Jasurbek",
      "uz": "Muxamadov Jasurbek",
      "en": "Muxamadov Jasurbek"
    }
  },
  {
    "name": "Xudoyberdiyev Nosirbek Tohir o'g'li",
    "year": "2011",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2011) — Бухарский налоговый колледж. Место работы: Гиждуванский район, налоговая инспекция (Бухарской области). Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2011-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati G'ijduvon tumani soliq inspeksiyasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash sho'basi.",
      "en": "Class of 2011, Bukhara Tax College. Workplace: Gijduvon district tax inspectorate (Bukhara region). Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-108.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Xudoyberdiyev Nosirbek",
      "uz": "Xudoyberdiyev Nosirbek",
      "en": "Xudoyberdiyev Nosirbek"
    }
  },
  {
    "name": "To'xtayev Alisher Rasul o'g'li",
    "year": "2014",
    "submitted": true,
    "role": {
      "ru": "Начальник отдела",
      "uz": "boshlig'i",
      "en": "Division head"
    },
    "story": {
      "ru": "Выпускник (2014) — Бухарский налоговый колледж. Место работы: Жондорский район, налоговая инспекция (Бухарской области). Направление: Камеральные налоговые проверки.",
      "uz": "2014-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Jondor tumani soliq inspeksiyasi, Kameral soliq tekshiruvlari sho'basi.",
      "en": "Class of 2014, Bukhara Tax College. Workplace: Jondor district tax inspectorate (Bukhara region). Division: Desk tax inspections."
    },
    "photo": "/alumni/bukhara-109.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "To'xtayev Alisher",
      "uz": "To'xtayev Alisher",
      "en": "To'xtayev Alisher"
    }
  },
  {
    "name": "Qalandarov Shermat Raxmatilloyevich",
    "year": "2008",
    "submitted": true,
    "role": {
      "ru": "Начальник отдела",
      "uz": "boshlig'i",
      "en": "Division head"
    },
    "story": {
      "ru": "Выпускник (2008) — Бухарский налоговый колледж. Место работы: Жондорский район, налоговая инспекция (Бухарской области). Направление: Выездные налоговые проверки.",
      "uz": "2008-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Jondor tumani soliq inspeksiyasi, Sayyor soliq tekshiruvlari sho'basi.",
      "en": "Class of 2008, Bukhara Tax College. Workplace: Jondor district tax inspectorate (Bukhara region). Division: Field tax inspections."
    },
    "photo": "/alumni/bukhara-110.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Qalandarov Shermat",
      "uz": "Qalandarov Shermat",
      "en": "Qalandarov Shermat"
    }
  },
  {
    "name": "Rabiyev Namoz Idiyevich",
    "year": "2015",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2015) — Бухарский налоговый колледж. Место работы: Жондорский район, налоговая инспекция (Бухарской области). Направление: Выездные налоговые проверки.",
      "uz": "2015-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Jondor tumani soliq inspeksiyasi, Sayyor soliq tekshiruvlari sho'basi.",
      "en": "Class of 2015, Bukhara Tax College. Workplace: Jondor district tax inspectorate (Bukhara region). Division: Field tax inspections."
    },
    "photo": "/alumni/bukhara-111.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Rabiyev Namoz",
      "uz": "Rabiyev Namoz",
      "en": "Rabiyev Namoz"
    }
  },
  {
    "name": "Nasrulloyev Hafiz Askar o‘g‘li",
    "year": "2022",
    "submitted": true,
    "role": {
      "ru": "Старший государственный налоговый инспектор",
      "uz": "davlat soliq katta inspektori",
      "en": "Senior state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2022) — Бухарский налоговый колледж. Место работы: Жондорский район, налоговая инспекция (Бухарской области). Направление: Выездные налоговые проверки.",
      "uz": "2022-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Jondor tumani soliq inspeksiyasi, Sayyor soliq tekshiruvlari sho'basi.",
      "en": "Class of 2022, Bukhara Tax College. Workplace: Jondor district tax inspectorate (Bukhara region). Division: Field tax inspections."
    },
    "photo": "/alumni/bukhara-112.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Nasrulloyev Hafiz",
      "uz": "Nasrulloyev Hafiz",
      "en": "Nasrulloyev Hafiz"
    }
  },
  {
    "name": "Sadullaev Sanjar O'ktamovich",
    "year": "2008",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2008) — Бухарский налоговый колледж. Место работы: Жондорский район, налоговая инспекция (Бухарской области). Направление: Налоговые инспекторы, закреплённые за махаллями.",
      "uz": "2008-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Jondor tumani soliq inspeksiyasi, Mahallalarga biriktirilgan soliq inspektorlari sho'basi.",
      "en": "Class of 2008, Bukhara Tax College. Workplace: Jondor district tax inspectorate (Bukhara region). Division: Tax inspectors assigned to mahallas."
    },
    "photo": "/alumni/bukhara-113.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Sadullaev Sanjar",
      "uz": "Sadullaev Sanjar",
      "en": "Sadullaev Sanjar"
    }
  },
  {
    "name": "Rahimov Azizjon G'afurovich",
    "year": "2008",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2008) — Бухарский налоговый колледж. Место работы: Жондорский район, налоговая инспекция (Бухарской области). Направление: Налоговые инспекторы, закреплённые за махаллями.",
      "uz": "2008-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Jondor tumani soliq inspeksiyasi, Mahallalarga biriktirilgan soliq inspektorlari sho'basi.",
      "en": "Class of 2008, Bukhara Tax College. Workplace: Jondor district tax inspectorate (Bukhara region). Division: Tax inspectors assigned to mahallas."
    },
    "photo": "/alumni/bukhara-114.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Rahimov Azizjon",
      "uz": "Rahimov Azizjon",
      "en": "Rahimov Azizjon"
    }
  },
  {
    "name": "Temirov Oxunjon Orifovich",
    "year": "2010",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2010) — Бухарский налоговый колледж. Место работы: Жондорский район, налоговая инспекция (Бухарской области). Направление: Налоговые инспекторы, закреплённые за махаллями.",
      "uz": "2010-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Jondor tumani soliq inspeksiyasi, Mahallalarga biriktirilgan soliq inspektorlari sho'basi.",
      "en": "Class of 2010, Bukhara Tax College. Workplace: Jondor district tax inspectorate (Bukhara region). Division: Tax inspectors assigned to mahallas."
    },
    "photo": "/alumni/bukhara-115.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Temirov Oxunjon",
      "uz": "Temirov Oxunjon",
      "en": "Temirov Oxunjon"
    }
  },
  {
    "name": "Hamroyev Ilyos Tolib o'g'li",
    "year": "2013",
    "submitted": true,
    "role": {
      "ru": "Государственный налоговый инспектор",
      "uz": "davlat soliq inspektori",
      "en": "State tax inspector"
    },
    "story": {
      "ru": "Выпускник (2013) — Бухарский налоговый колледж. Место работы: Жондорский район, налоговая инспекция (Бухарской области). Направление: Налоговые инспекторы, закреплённые за махаллями.",
      "uz": "2013-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Jondor tumani soliq inspeksiyasi, Mahallalarga biriktirilgan soliq inspektorlari sho'basi.",
      "en": "Class of 2013, Bukhara Tax College. Workplace: Jondor district tax inspectorate (Bukhara region). Division: Tax inspectors assigned to mahallas."
    },
    "photo": "/alumni/bukhara-116.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Hamroyev Ilyos",
      "uz": "Hamroyev Ilyos",
      "en": "Hamroyev Ilyos"
    }
  },
  {
    "name": "Sharopov Mahmudjon G‘aniyevich",
    "year": "2009",
    "submitted": true,
    "role": {
      "ru": "Начальник отдела",
      "uz": "boshlig'i",
      "en": "Division head"
    },
    "story": {
      "ru": "Выпускник (2009) — Бухарский налоговый колледж. Место работы: Жондорский район, налоговая инспекция (Бухарской области). Направление: Прогнозирование доходов бюджета и ведение лицевых счетов налогоплательщиков.",
      "uz": "2009-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Jondor tumani soliq inspeksiyasi, Budjet daromadlarini prognozlashtirish va soliq to'lovchilarning shaxsiy hisobvaraqlarini yuritish sho'basi.",
      "en": "Class of 2009, Bukhara Tax College. Workplace: Jondor district tax inspectorate (Bukhara region). Division: Budget revenue forecasting and taxpayer account management."
    },
    "photo": "/alumni/bukhara-117.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Sharopov Mahmudjon",
      "uz": "Sharopov Mahmudjon",
      "en": "Sharopov Mahmudjon"
    }
  },
  {
    "name": "Abrorov Doston Barotovich",
    "year": "2015",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2015) — Бухарский налоговый колледж. Место работы: Жондорский район, налоговая инспекция (Бухарской области). Направление: Прогнозирование доходов бюджета и ведение лицевых счетов налогоплательщиков.",
      "uz": "2015-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Jondor tumani soliq inspeksiyasi, Budjet daromadlarini prognozlashtirish va soliq to'lovchilarning shaxsiy hisobvaraqlarini yuritish sho'basi.",
      "en": "Class of 2015, Bukhara Tax College. Workplace: Jondor district tax inspectorate (Bukhara region). Division: Budget revenue forecasting and taxpayer account management."
    },
    "photo": "/alumni/bukhara-118.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Abrorov Doston",
      "uz": "Abrorov Doston",
      "en": "Abrorov Doston"
    }
  },
  {
    "name": "Bahriddinov Behruz Baxtiyor o'g'li",
    "year": "2015",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2015) — Бухарский налоговый колледж. Место работы: Жондорский район, налоговая инспекция (Бухарской области). Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2015-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Jondor tumani soliq inspeksiyasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash sho'basi.",
      "en": "Class of 2015, Bukhara Tax College. Workplace: Jondor district tax inspectorate (Bukhara region). Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-119.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Bahriddinov Behruz",
      "uz": "Bahriddinov Behruz",
      "en": "Bahriddinov Behruz"
    }
  },
  {
    "name": "Ibragimov Xurshidbek Anvar o‘g‘li",
    "year": "2022",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2022) — Бухарский налоговый техникум. Место работы: Жондорский район, налоговая инспекция (Бухарской области). Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2022-yilda Buxoro soliq texnikumini bitirgan. Ish joyi: Buxoro viloyati Jondor tumani soliq inspeksiyasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash sho'basi.",
      "en": "Class of 2022, Bukhara Tax Technical School. Workplace: Jondor district tax inspectorate (Bukhara region). Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-120.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Ibragimov Xurshidbek",
      "uz": "Ibragimov Xurshidbek",
      "en": "Ibragimov Xurshidbek"
    }
  },
  {
    "name": "Temirov Ozodbek Zayniddin o'g'li",
    "year": "2013",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2013) — Бухарский налоговый колледж. Место работы: Жондорский район, налоговая инспекция (Бухарской области). Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2013-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Jondor tumani soliq inspeksiyasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash sho'basi.",
      "en": "Class of 2013, Bukhara Tax College. Workplace: Jondor district tax inspectorate (Bukhara region). Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-121.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Temirov Ozodbek",
      "uz": "Temirov Ozodbek",
      "en": "Temirov Ozodbek"
    }
  },
  {
    "name": "Sharipova Go'zal Zokir qizi",
    "year": "2018",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2018) — Бухарский налоговый колледж. Место работы: Жондорский район, налоговая инспекция (Бухарской области). Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2018-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Jondor tumani soliq inspeksiyasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash sho'basi.",
      "en": "Class of 2018, Bukhara Tax College. Workplace: Jondor district tax inspectorate (Bukhara region). Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-122.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Sharipova Go'zal",
      "uz": "Sharipova Go'zal",
      "en": "Sharipova Go'zal"
    }
  },
  {
    "name": "Jomurodov Husniddin Shuhrat o'g'li",
    "year": "2013",
    "submitted": true,
    "role": {
      "ru": "Начальник отдела",
      "uz": "boshlig'i",
      "en": "Division head"
    },
    "story": {
      "ru": "Выпускник (2013) — Бухарский налоговый колледж. Место работы: Каганский район, налоговая инспекция (Бухарской области). Направление: Камеральные налоговые проверки.",
      "uz": "2013-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Kogon tumani soliq inspeksiyasi, Kameral soliq tekshiruvlari sho'basi.",
      "en": "Class of 2013, Bukhara Tax College. Workplace: Kogon district tax inspectorate (Bukhara region). Division: Desk tax inspections."
    },
    "photo": "/alumni/bukhara-123.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Jomurodov Husniddin",
      "uz": "Jomurodov Husniddin",
      "en": "Jomurodov Husniddin"
    }
  },
  {
    "name": "Sharipov Umid Fazliddinovich",
    "year": "2008",
    "submitted": true,
    "role": {
      "ru": "Начальник отдела",
      "uz": "boshlig'i",
      "en": "Division head"
    },
    "story": {
      "ru": "Выпускник (2008) — Бухарский налоговый колледж. Место работы: Каганский район, налоговая инспекция (Бухарской области). Направление: Выездные налоговые проверки.",
      "uz": "2008-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Kogon tumani soliq inspeksiyasi, Sayyor soliq tekshiruvlari sho'basi.",
      "en": "Class of 2008, Bukhara Tax College. Workplace: Kogon district tax inspectorate (Bukhara region). Division: Field tax inspections."
    },
    "photo": "/alumni/bukhara-124.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Sharipov Umid",
      "uz": "Sharipov Umid",
      "en": "Sharipov Umid"
    }
  },
  {
    "name": "Ubaydullayev G'aybullo Ubaydulloyevich",
    "year": "2011",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2011) — Бухарский налоговый колледж. Место работы: Каганский район, налоговая инспекция (Бухарской области). Направление: Выездные налоговые проверки.",
      "uz": "2011-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Kogon tumani soliq inspeksiyasi, Sayyor soliq tekshiruvlari sho'basi.",
      "en": "Class of 2011, Bukhara Tax College. Workplace: Kogon district tax inspectorate (Bukhara region). Division: Field tax inspections."
    },
    "photo": "/alumni/bukhara-125.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Ubaydullayev G'aybullo",
      "uz": "Ubaydullayev G'aybullo",
      "en": "Ubaydullayev G'aybullo"
    }
  },
  {
    "name": "Murodov Sherali Erkinovich",
    "year": "2005",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2005) — Бухарский налоговый колледж. Место работы: Каганский район, налоговая инспекция (Бухарской области). Направление: Выездные налоговые проверки.",
      "uz": "2005-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Kogon tumani soliq inspeksiyasi, Sayyor soliq tekshiruvlari sho'basi.",
      "en": "Class of 2005, Bukhara Tax College. Workplace: Kogon district tax inspectorate (Bukhara region). Division: Field tax inspections."
    },
    "photo": "/alumni/bukhara-126.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Murodov Sherali",
      "uz": "Murodov Sherali",
      "en": "Murodov Sherali"
    }
  },
  {
    "name": "Boltayev Zokir Zikrilloyevich",
    "year": "2014",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2014) — Бухарский налоговый колледж. Место работы: Каганский район, налоговая инспекция (Бухарской области). Направление: Налоговые инспекторы, закреплённые за махаллями.",
      "uz": "2014-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Kogon tumani soliq inspeksiyasi, Mahallalarga biriktirilgan soliq inspektorlari sho'basi.",
      "en": "Class of 2014, Bukhara Tax College. Workplace: Kogon district tax inspectorate (Bukhara region). Division: Tax inspectors assigned to mahallas."
    },
    "photo": "/alumni/bukhara-127.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Boltayev Zokir",
      "uz": "Boltayev Zokir",
      "en": "Boltayev Zokir"
    }
  },
  {
    "name": "Faxriddinova Zilola Faxriddinovna",
    "year": "2013",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2013) — Бухарский налоговый колледж. Место работы: Каганский район, налоговая инспекция (Бухарской области). Направление: Прогнозирование доходов бюджета и ведение лицевых счетов налогоплательщиков.",
      "uz": "2013-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Kogon tumani soliq inspeksiyasi, Budjet daromadlarini prognozlashtirish va soliq to'lovchilarning shaxsiy hisobvaraqlarini yuritish sho'basi.",
      "en": "Class of 2013, Bukhara Tax College. Workplace: Kogon district tax inspectorate (Bukhara region). Division: Budget revenue forecasting and taxpayer account management."
    },
    "photo": "/alumni/bukhara-128.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Faxriddinova Zilola",
      "uz": "Faxriddinova Zilola",
      "en": "Faxriddinova Zilola"
    }
  },
  {
    "name": "Kenjayev Bexruz Baxtiyerovich",
    "year": "2012",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2012) — Бухарский налоговый колледж. Место работы: Каганский район, налоговая инспекция (Бухарской области). Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2012-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Kogon tumani soliq inspeksiyasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash sho'basi.",
      "en": "Class of 2012, Bukhara Tax College. Workplace: Kogon district tax inspectorate (Bukhara region). Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-129.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Kenjayev Bexruz",
      "uz": "Kenjayev Bexruz",
      "en": "Kenjayev Bexruz"
    }
  },
  {
    "name": "Xodjayeva Sugdiyona Sadriddinovna",
    "year": "2015",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2015) — Бухарский налоговый колледж. Место работы: Каганский район, налоговая инспекция (Бухарской области). Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2015-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Kogon tumani soliq inspeksiyasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash sho'basi.",
      "en": "Class of 2015, Bukhara Tax College. Workplace: Kogon district tax inspectorate (Bukhara region). Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-130.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Xodjayeva Sugdiyona",
      "uz": "Xodjayeva Sugdiyona",
      "en": "Xodjayeva Sugdiyona"
    }
  },
  {
    "name": "Salixova Ma'rifat Djalolovna",
    "year": "2008",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2008) — Бухарский налоговый колледж. Место работы: Каганский район, налоговая инспекция (Бухарской области). Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2008-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Kogon tumani soliq inspeksiyasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash sho'basi.",
      "en": "Class of 2008, Bukhara Tax College. Workplace: Kogon district tax inspectorate (Bukhara region). Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-131.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Salixova Ma'rifat",
      "uz": "Salixova Ma'rifat",
      "en": "Salixova Ma'rifat"
    }
  },
  {
    "name": "Kamolov Azizjon Azimjonovich",
    "year": "2012",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2012) — Бухарский налоговый колледж. Место работы: Каракульский район, налоговая инспекция (Бухарской области). Направление: Организация взыскания налоговой задолженности.",
      "uz": "2012-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Qorako'l tumani soliq inspeksiyasi, Soliq qarzini undirishni tashkil qilish sho'basi.",
      "en": "Class of 2012, Bukhara Tax College. Workplace: Qorakol district tax inspectorate (Bukhara region). Division: Tax debt recovery."
    },
    "photo": "/alumni/bukhara-132.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Kamolov Azizjon",
      "uz": "Kamolov Azizjon",
      "en": "Kamolov Azizjon"
    }
  },
  {
    "name": "Mahmudov Lutfullo Mamasher o'g'li",
    "year": "2014",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2014) — Бухарский налоговый колледж. Место работы: Каракульский район, налоговая инспекция (Бухарской области). Направление: Камеральные налоговые проверки.",
      "uz": "2014-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Qorako'l tumani soliq inspeksiyasi, Kameral soliq tekshiruvlari sho'basi.",
      "en": "Class of 2014, Bukhara Tax College. Workplace: Qorakol district tax inspectorate (Bukhara region). Division: Desk tax inspections."
    },
    "photo": "/alumni/bukhara-133.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Mahmudov Lutfullo",
      "uz": "Mahmudov Lutfullo",
      "en": "Mahmudov Lutfullo"
    }
  },
  {
    "name": "Askarov Abbos Akbar o'g'li",
    "year": "2012",
    "submitted": true,
    "role": {
      "ru": "Начальник отдела",
      "uz": "boshlig'i",
      "en": "Division head"
    },
    "story": {
      "ru": "Выпускник (2012) — Бухарский налоговый колледж. Место работы: Каракульский район, налоговая инспекция (Бухарской области). Направление: Выездные налоговые проверки.",
      "uz": "2012-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Qorako'l tumani soliq inspeksiyasi, Sayyor soliq tekshiruvlari sho'basi.",
      "en": "Class of 2012, Bukhara Tax College. Workplace: Qorakol district tax inspectorate (Bukhara region). Division: Field tax inspections."
    },
    "photo": "/alumni/bukhara-134.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Askarov Abbos",
      "uz": "Askarov Abbos",
      "en": "Askarov Abbos"
    }
  },
  {
    "name": "Fozilov Otabek Savriddinovich",
    "year": "2007",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2007) — Бухарский налоговый колледж. Место работы: Каракульский район, налоговая инспекция (Бухарской области). Направление: Административная практика.",
      "uz": "2007-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Qorako'l tumani soliq inspeksiyasi, Ma'muriy amaliyot sho'basi.",
      "en": "Class of 2007, Bukhara Tax College. Workplace: Qorakol district tax inspectorate (Bukhara region). Division: Administrative practice."
    },
    "photo": "/alumni/bukhara-135.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Fozilov Otabek",
      "uz": "Fozilov Otabek",
      "en": "Fozilov Otabek"
    }
  },
  {
    "name": "Bozorov Renat Shavkatovich",
    "year": "2009",
    "submitted": true,
    "role": {
      "ru": "Начальник отдела",
      "uz": "boshlig'i",
      "en": "Division head"
    },
    "story": {
      "ru": "Выпускник (2009) — Бухарский налоговый колледж. Место работы: Каракульский район, налоговая инспекция (Бухарской области). Направление: Налоговые инспекторы, закреплённые за махаллями.",
      "uz": "2009-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Qorako'l tumani soliq inspeksiyasi, Mahallalarga biriktirilgan soliq inspektorlari sho'basi.",
      "en": "Class of 2009, Bukhara Tax College. Workplace: Qorakol district tax inspectorate (Bukhara region). Division: Tax inspectors assigned to mahallas."
    },
    "photo": "/alumni/bukhara-136.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Bozorov Renat",
      "uz": "Bozorov Renat",
      "en": "Bozorov Renat"
    }
  },
  {
    "name": "Polvonova Zaynura Rustamovna",
    "year": "2010",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2010) — Бухарский налоговый колледж. Место работы: Каракульский район, налоговая инспекция (Бухарской области). Направление: Налоговые инспекторы, закреплённые за махаллями.",
      "uz": "2010-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Qorako'l tumani soliq inspeksiyasi, Mahallalarga biriktirilgan soliq inspektorlari sho'basi.",
      "en": "Class of 2010, Bukhara Tax College. Workplace: Qorakol district tax inspectorate (Bukhara region). Division: Tax inspectors assigned to mahallas."
    },
    "photo": "/alumni/bukhara-137.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Polvonova Zaynura",
      "uz": "Polvonova Zaynura",
      "en": "Polvonova Zaynura"
    }
  },
  {
    "name": "Rustamov Sunatillo Rustamovich",
    "year": "2011",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2011) — Бухарский налоговый колледж. Место работы: Каракульский район, налоговая инспекция (Бухарской области). Направление: Налоговые инспекторы, закреплённые за махаллями.",
      "uz": "2011-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Qorako'l tumani soliq inspeksiyasi, Mahallalarga biriktirilgan soliq inspektorlari sho'basi.",
      "en": "Class of 2011, Bukhara Tax College. Workplace: Qorakol district tax inspectorate (Bukhara region). Division: Tax inspectors assigned to mahallas."
    },
    "photo": "/alumni/bukhara-138.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Rustamov Sunatillo",
      "uz": "Rustamov Sunatillo",
      "en": "Rustamov Sunatillo"
    }
  },
  {
    "name": "Shodiyev Shahzodbek Shuxrat o'g'li",
    "year": "2014",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2014) — Бухарский налоговый колледж. Место работы: Каракульский район, налоговая инспекция (Бухарской области). Направление: Налоговые инспекторы, закреплённые за махаллями.",
      "uz": "2014-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Qorako'l tumani soliq inspeksiyasi, Mahallalarga biriktirilgan soliq inspektorlari sho'basi.",
      "en": "Class of 2014, Bukhara Tax College. Workplace: Qorakol district tax inspectorate (Bukhara region). Division: Tax inspectors assigned to mahallas."
    },
    "photo": "/alumni/bukhara-139.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Shodiyev Shahzodbek",
      "uz": "Shodiyev Shahzodbek",
      "en": "Shodiyev Shahzodbek"
    }
  },
  {
    "name": "Norboyev Bobur Mavlon o'g'li",
    "year": "2013",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2013) — Бухарский налоговый колледж. Место работы: Каракульский район, налоговая инспекция (Бухарской области). Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2013-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Qorako'l tumani soliq inspeksiyasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash sho'basi.",
      "en": "Class of 2013, Bukhara Tax College. Workplace: Qorakol district tax inspectorate (Bukhara region). Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-140.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Norboyev Bobur",
      "uz": "Norboyev Bobur",
      "en": "Norboyev Bobur"
    }
  },
  {
    "name": "Amonov Muhammad Elmurod o‘g‘li",
    "year": "2022",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2022) — Бухарский налоговый колледж. Место работы: Пешкунский район, налоговая инспекция (Бухарской области). Направление: Организация взыскания налоговой задолженности.",
      "uz": "2022-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Peshku tumani soliq inspeksiyasi, Soliq qarzini undirishni tashkil qilish sho'basi.",
      "en": "Class of 2022, Bukhara Tax College. Workplace: Peshku district tax inspectorate (Bukhara region). Division: Tax debt recovery."
    },
    "photo": "/alumni/bukhara-141.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Amonov Muhammad",
      "uz": "Amonov Muhammad",
      "en": "Amonov Muhammad"
    }
  },
  {
    "name": "Aslonov Shodibek Utkirjonovich",
    "year": "2014",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2014) — Бухарский налоговый колледж. Место работы: Пешкунский район, налоговая инспекция (Бухарской области). Направление: Камеральные налоговые проверки.",
      "uz": "2014-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Peshku tumani soliq inspeksiyasi, Kameral soliq tekshiruvlari sho'basi.",
      "en": "Class of 2014, Bukhara Tax College. Workplace: Peshku district tax inspectorate (Bukhara region). Division: Desk tax inspections."
    },
    "photo": "/alumni/bukhara-142.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Aslonov Shodibek",
      "uz": "Aslonov Shodibek",
      "en": "Aslonov Shodibek"
    }
  },
  {
    "name": "Ramazonov Kamoliddin Jamolovich",
    "year": "2009",
    "submitted": true,
    "role": {
      "ru": "Начальник отдела",
      "uz": "boshlig'i",
      "en": "Division head"
    },
    "story": {
      "ru": "Выпускник (2009) — Бухарский налоговый колледж. Место работы: Пешкунский район, налоговая инспекция (Бухарской области). Направление: Выездные налоговые проверки.",
      "uz": "2009-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Peshku tumani soliq inspeksiyasi, Sayyor soliq tekshiruvlari sho'basi.",
      "en": "Class of 2009, Bukhara Tax College. Workplace: Peshku district tax inspectorate (Bukhara region). Division: Field tax inspections."
    },
    "photo": "/alumni/bukhara-143.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Ramazonov Kamoliddin",
      "uz": "Ramazonov Kamoliddin",
      "en": "Ramazonov Kamoliddin"
    }
  },
  {
    "name": "Ismoilov Farrux Fazliddin o'g'li",
    "year": "2018",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2018) — Бухарский налоговый колледж. Место работы: Пешкунский район, налоговая инспекция (Бухарской области). Направление: Выездные налоговые проверки.",
      "uz": "2018-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Peshku tumani soliq inspeksiyasi, Sayyor soliq tekshiruvlari sho'basi.",
      "en": "Class of 2018, Bukhara Tax College. Workplace: Peshku district tax inspectorate (Bukhara region). Division: Field tax inspections."
    },
    "photo": "/alumni/bukhara-144.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Ismoilov Farrux",
      "uz": "Ismoilov Farrux",
      "en": "Ismoilov Farrux"
    }
  },
  {
    "name": "Tursunov Azizbek Ilxomovich",
    "year": "2013",
    "submitted": true,
    "role": {
      "ru": "Начальник отдела",
      "uz": "boshlig'i",
      "en": "Division head"
    },
    "story": {
      "ru": "Выпускник (2013) — Бухарский налоговый колледж. Место работы: Пешкунский район, налоговая инспекция (Бухарской области). Направление: Налоговые инспекторы, закреплённые за махаллями.",
      "uz": "2013-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Peshku tumani soliq inspeksiyasi, Mahallalarga biriktirilgan soliq inspektorlari sho'basi.",
      "en": "Class of 2013, Bukhara Tax College. Workplace: Peshku district tax inspectorate (Bukhara region). Division: Tax inspectors assigned to mahallas."
    },
    "photo": "/alumni/bukhara-145.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Tursunov Azizbek",
      "uz": "Tursunov Azizbek",
      "en": "Tursunov Azizbek"
    }
  },
  {
    "name": "Amonov Sherzod Hayot o'g'li",
    "year": "2011",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2011) — Бухарский налоговый колледж. Место работы: Пешкунский район, налоговая инспекция (Бухарской области). Направление: Налоговые инспекторы, закреплённые за махаллями.",
      "uz": "2011-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Peshku tumani soliq inspeksiyasi, Mahallalarga biriktirilgan soliq inspektorlari sho'basi.",
      "en": "Class of 2011, Bukhara Tax College. Workplace: Peshku district tax inspectorate (Bukhara region). Division: Tax inspectors assigned to mahallas."
    },
    "photo": "/alumni/bukhara-146.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Amonov Sherzod",
      "uz": "Amonov Sherzod",
      "en": "Amonov Sherzod"
    }
  },
  {
    "name": "Saidov Navro'z Oripovich",
    "year": "2013",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2013) — Бухарский налоговый колледж. Место работы: Пешкунский район, налоговая инспекция (Бухарской области). Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2013-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Peshku tumani soliq inspeksiyasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash sho'basi.",
      "en": "Class of 2013, Bukhara Tax College. Workplace: Peshku district tax inspectorate (Bukhara region). Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-147.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Saidov Navro'z",
      "uz": "Saidov Navro'z",
      "en": "Saidov Navro'z"
    }
  },
  {
    "name": "Qosimov Dilshod Dilmurodovich",
    "year": "2015",
    "submitted": true,
    "role": {
      "ru": "Начальник отдела",
      "uz": "boshlig'i",
      "en": "Division head"
    },
    "story": {
      "ru": "Выпускник (2015) — Бухарский налоговый колледж. Место работы: Ромитанский район, налоговая инспекция (Бухарской области). Направление: Камеральные налоговые проверки.",
      "uz": "2015-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Romitan tumani soliq inspeksiyasi, Kameral soliq tekshiruvlari sho'basi.",
      "en": "Class of 2015, Bukhara Tax College. Workplace: Romitan district tax inspectorate (Bukhara region). Division: Desk tax inspections."
    },
    "photo": "/alumni/bukhara-148.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Qosimov Dilshod",
      "uz": "Qosimov Dilshod",
      "en": "Qosimov Dilshod"
    }
  },
  {
    "name": "Ashurov Xurshid Rajabovich",
    "year": "2005",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2005) — Бухарский налоговый колледж. Место работы: Ромитанский район, налоговая инспекция (Бухарской области). Направление: Камеральные налоговые проверки.",
      "uz": "2005-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Romitan tumani soliq inspeksiyasi, Kameral soliq tekshiruvlari sho'basi.",
      "en": "Class of 2005, Bukhara Tax College. Workplace: Romitan district tax inspectorate (Bukhara region). Division: Desk tax inspections."
    },
    "photo": "/alumni/bukhara-149.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Ashurov Xurshid",
      "uz": "Ashurov Xurshid",
      "en": "Ashurov Xurshid"
    }
  },
  {
    "name": "Jumayev Tolmas To‘lqinovich",
    "year": "2007",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2007) — Бухарский налоговый колледж. Место работы: Ромитанский район, налоговая инспекция (Бухарской области). Направление: Выездные налоговые проверки.",
      "uz": "2007-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Romitan tumani soliq inspeksiyasi, Sayyor soliq tekshiruvlari sho'basi.",
      "en": "Class of 2007, Bukhara Tax College. Workplace: Romitan district tax inspectorate (Bukhara region). Division: Field tax inspections."
    },
    "photo": "/alumni/bukhara-150.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Jumayev Tolmas",
      "uz": "Jumayev Tolmas",
      "en": "Jumayev Tolmas"
    }
  },
  {
    "name": "Nekboyev Sherzod Bekmurodovich",
    "year": "2014",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2014) — Бухарский налоговый колледж. Место работы: Ромитанский район, налоговая инспекция (Бухарской области). Направление: Налоговые инспекторы, закреплённые за махаллями.",
      "uz": "2014-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Romitan tumani soliq inspeksiyasi, Mahallalarga biriktirilgan soliq inspektorlari sho'basi.",
      "en": "Class of 2014, Bukhara Tax College. Workplace: Romitan district tax inspectorate (Bukhara region). Division: Tax inspectors assigned to mahallas."
    },
    "photo": "/alumni/bukhara-151.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Nekboyev Sherzod",
      "uz": "Nekboyev Sherzod",
      "en": "Nekboyev Sherzod"
    }
  },
  {
    "name": "Igamov O'lmasjon Baxtiyorovich",
    "year": "2012",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2012) — Бухарский налоговый колледж. Место работы: Ромитанский район, налоговая инспекция (Бухарской области). Направление: Налоговые инспекторы, закреплённые за махаллями.",
      "uz": "2012-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Romitan tumani soliq inspeksiyasi, Mahallalarga biriktirilgan soliq inspektorlari sho'basi.",
      "en": "Class of 2012, Bukhara Tax College. Workplace: Romitan district tax inspectorate (Bukhara region). Division: Tax inspectors assigned to mahallas."
    },
    "photo": "/alumni/bukhara-152.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Igamov O'lmasjon",
      "uz": "Igamov O'lmasjon",
      "en": "Igamov O'lmasjon"
    }
  },
  {
    "name": "Babayev Xurshid Komilovich",
    "year": "2007",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2007) — Бухарский налоговый колледж. Место работы: Ромитанский район, налоговая инспекция (Бухарской области). Направление: Налоговые инспекторы, закреплённые за махаллями.",
      "uz": "2007-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Romitan tumani soliq inspeksiyasi, Mahallalarga biriktirilgan soliq inspektorlari sho'basi.",
      "en": "Class of 2007, Bukhara Tax College. Workplace: Romitan district tax inspectorate (Bukhara region). Division: Tax inspectors assigned to mahallas."
    },
    "photo": "/alumni/bukhara-153.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Babayev Xurshid",
      "uz": "Babayev Xurshid",
      "en": "Babayev Xurshid"
    }
  },
  {
    "name": "Xalilov Baxriddin Fazliddinovich",
    "year": "2008",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2008) — Бухарский налоговый колледж. Место работы: Ромитанский район, налоговая инспекция (Бухарской области). Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2008-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Romitan tumani soliq inspeksiyasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash sho'basi.",
      "en": "Class of 2008, Bukhara Tax College. Workplace: Romitan district tax inspectorate (Bukhara region). Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-154.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Xalilov Baxriddin",
      "uz": "Xalilov Baxriddin",
      "en": "Xalilov Baxriddin"
    }
  },
  {
    "name": "Boboqulov Aliyor Bahodirovich",
    "year": "2011",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2011) — Бухарский налоговый колледж. Место работы: Ромитанский район, налоговая инспекция (Бухарской области). Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2011-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Romitan tumani soliq inspeksiyasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash sho'basi.",
      "en": "Class of 2011, Bukhara Tax College. Workplace: Romitan district tax inspectorate (Bukhara region). Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-155.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Boboqulov Aliyor",
      "uz": "Boboqulov Aliyor",
      "en": "Boboqulov Aliyor"
    }
  },
  {
    "name": "Olimova Shahlo Erkin qizi",
    "year": "2013",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2013) — Бухарский налоговый колледж. Место работы: Шафирканский район, налоговая инспекция (Бухарской области). Направление: Камеральные налоговые проверки.",
      "uz": "2013-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Shofirkon tumani soliq inspeksiyasi, Kameral soliq tekshiruvlari sho'basi.",
      "en": "Class of 2013, Bukhara Tax College. Workplace: Shofirkon district tax inspectorate (Bukhara region). Division: Desk tax inspections."
    },
    "photo": "/alumni/bukhara-156.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Olimova Shahlo",
      "uz": "Olimova Shahlo",
      "en": "Olimova Shahlo"
    }
  },
  {
    "name": "Sadulloyev Sardorbek Sanjarovich",
    "year": "2020",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2020) — Бухарский налоговый колледж. Место работы: Шафирканский район, налоговая инспекция (Бухарской области). Направление: Выездные налоговые проверки.",
      "uz": "2020-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Shofirkon tumani soliq inspeksiyasi, Sayyor soliq tekshiruvlari sho'basi.",
      "en": "Class of 2020, Bukhara Tax College. Workplace: Shofirkon district tax inspectorate (Bukhara region). Division: Field tax inspections."
    },
    "photo": "/alumni/bukhara-157.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Sadulloyev Sardorbek",
      "uz": "Sadulloyev Sardorbek",
      "en": "Sadulloyev Sardorbek"
    }
  },
  {
    "name": "Muxammedov Farrux Sadriddinovich",
    "year": "2009",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2009) — Бухарский налоговый колледж. Место работы: Шафирканский район, налоговая инспекция (Бухарской области). Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2009-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Shofirkon tumani soliq inspeksiyasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash sho'basi.",
      "en": "Class of 2009, Bukhara Tax College. Workplace: Shofirkon district tax inspectorate (Bukhara region). Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-158.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Muxammedov Farrux",
      "uz": "Muxammedov Farrux",
      "en": "Muxammedov Farrux"
    }
  },
  {
    "name": "Hidoyev Muhriddin Muhitdinovich",
    "year": "2012",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2012) — Бухарский налоговый колледж. Место работы: Шафирканский район, налоговая инспекция (Бухарской области). Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2012-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Shofirkon tumani soliq inspeksiyasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash sho'basi.",
      "en": "Class of 2012, Bukhara Tax College. Workplace: Shofirkon district tax inspectorate (Bukhara region). Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-159.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Hidoyev Muhriddin",
      "uz": "Hidoyev Muhriddin",
      "en": "Hidoyev Muhriddin"
    }
  },
  {
    "name": "Rajabov Dilmurod Rashid o'g'li",
    "year": "2010",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2010) — Бухарский налоговый колледж. Место работы: Шафирканский район, налоговая инспекция (Бухарской области). Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2010-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Shofirkon tumani soliq inspeksiyasi, Yuridik shaxslarga xizmat ko'rsatish va tadbirkorlikni qo'llab-quvvatlash sho'basi.",
      "en": "Class of 2010, Bukhara Tax College. Workplace: Shofirkon district tax inspectorate (Bukhara region). Division: Legal entity services and business support."
    },
    "photo": "/alumni/bukhara-160.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Rajabov Dilmurod",
      "uz": "Rajabov Dilmurod",
      "en": "Rajabov Dilmurod"
    }
  },
  {
    "name": "Qodirov San‘atjon Tuymurodovich",
    "year": "2008",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2008) — Бухарский налоговый колледж. Место работы: Караулбазарский район, налоговая инспекция (Бухарской области). Направление: Выездные налоговые проверки.",
      "uz": "2008-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Qorovulbozor tumani soliq inspeksiyasi, Sayyor soliq tekshiruvlari sho'basi.",
      "en": "Class of 2008, Bukhara Tax College. Workplace: Qorovulbozor district tax inspectorate (Bukhara region). Division: Field tax inspections."
    },
    "photo": "/alumni/bukhara-161.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Qodirov San‘atjon",
      "uz": "Qodirov San‘atjon",
      "en": "Qodirov San‘atjon"
    }
  },
  {
    "name": "Barotova Zuhra Hayot qizi",
    "year": "2022",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2022) — Бухарский налоговый колледж. Место работы: Караулбазарский район, налоговая инспекция (Бухарской области). Направление: Административная практика.",
      "uz": "2022-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Qorovulbozor tumani soliq inspeksiyasi, Ma'muriy amaliyot sho'basi.",
      "en": "Class of 2022, Bukhara Tax College. Workplace: Qorovulbozor district tax inspectorate (Bukhara region). Division: Administrative practice."
    },
    "photo": "/alumni/bukhara-162.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Barotova Zuhra",
      "uz": "Barotova Zuhra",
      "en": "Barotova Zuhra"
    }
  },
  {
    "name": "Navro‘zov Avazbek Oybek o'g'li",
    "year": "2011",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2011) — Бухарский налоговый колледж. Место работы: Караулбазарский район, налоговая инспекция (Бухарской области). Направление: Налоговые инспекторы, закреплённые за махаллями.",
      "uz": "2011-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Qorovulbozor tumani soliq inspeksiyasi, Mahallalarga biriktirilgan soliq inspektorlari sho'basi.",
      "en": "Class of 2011, Bukhara Tax College. Workplace: Qorovulbozor district tax inspectorate (Bukhara region). Division: Tax inspectors assigned to mahallas."
    },
    "photo": "/alumni/bukhara-163.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Navro‘zov Avazbek",
      "uz": "Navro‘zov Avazbek",
      "en": "Navro‘zov Avazbek"
    }
  },
  {
    "name": "Norov Vahob G‘aybullo o‘g‘li",
    "year": "2014",
    "submitted": true,
    "role": {
      "ru": "Начальник отдела",
      "uz": "boshlig'i",
      "en": "Division head"
    },
    "story": {
      "ru": "Выпускник (2014) — Бухарский налоговый колледж. Место работы: Караулбазарский район, налоговая инспекция (Бухарской области). Направление: Прогнозирование доходов бюджета и ведение лицевых счетов налогоплательщиков.",
      "uz": "2014-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Buxoro viloyati Qorovulbozor tumani soliq inspeksiyasi, Budjet daromadlarini prognozlashtirish va soliq to'lovchilarning shaxsiy hisobvaraqlarini yuritish sho'basi.",
      "en": "Class of 2014, Bukhara Tax College. Workplace: Qorovulbozor district tax inspectorate (Bukhara region). Division: Budget revenue forecasting and taxpayer account management."
    },
    "photo": "/alumni/bukhara-164.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Norov Vahob",
      "uz": "Norov Vahob",
      "en": "Norov Vahob"
    }
  },
  {
    "name": "Sultanov Murod Otabayevich",
    "year": "2003",
    "submitted": true,
    "role": {
      "ru": "Начальник отдела",
      "uz": "Bo‘lim boshlig‘i",
      "en": "Division head"
    },
    "story": {
      "ru": "Выпускник (2003) — Бухарский налоговый колледж. Место работы: Налоговое управление Хорезмской области. Направление: Анализ и оценка налогового администрирования.",
      "uz": "2003-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Xorazm viloyati soliq boshqarmasi, Soliq maʼmurchiligini tahlil qilish va baholash boʻlimi.",
      "en": "Class of 2003, Bukhara Tax College. Workplace: Khorezm regional tax department. Division: Tax administration analysis and evaluation."
    },
    "photo": "/alumni/khorezm-01.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Sultanov Murod",
      "uz": "Sultanov Murod",
      "en": "Sultanov Murod"
    }
  },
  {
    "name": "Bog'bekov Baxodir Allaberganovich",
    "year": "2003",
    "submitted": true,
    "role": {
      "ru": "Дежурный администратор",
      "uz": "Navbatchi administrator",
      "en": "Duty administrator"
    },
    "story": {
      "ru": "Выпускник (2003) — Бухарский налоговый колледж. Место работы: Хазараспский район, налоговая инспекция (Хорезмской области).",
      "uz": "2003-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Xorazm viloyati Hazorasp tumani soliq inspeksiyasi.",
      "en": "Class of 2003, Bukhara Tax College. Workplace: Hazorasp district tax inspectorate (Khorezm region)."
    },
    "photo": "/alumni/khorezm-02.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Bog'bekov Baxodir",
      "uz": "Bog'bekov Baxodir",
      "en": "Bog'bekov Baxodir"
    }
  },
  {
    "name": "Sobirov Bobomurod Kuvondikovich",
    "year": "2012",
    "submitted": true,
    "role": {
      "ru": "Старший государственный налоговый инспектор",
      "uz": "Davlat soliq katta inspektori",
      "en": "Senior state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2012) — Бухарский налоговый колледж. Место работы: Хазараспский район, налоговая инспекция (Хорезмской области). Направление: Выездные налоговые проверки.",
      "uz": "2012-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Xorazm viloyati Hazorasp tumani soliq inspeksiyasi, Sayyor soliq tekshiruvlari shoʻbasi.",
      "en": "Class of 2012, Bukhara Tax College. Workplace: Hazorasp district tax inspectorate (Khorezm region). Division: Field tax inspections."
    },
    "photo": "/alumni/khorezm-03.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Sobirov Bobomurod",
      "uz": "Sobirov Bobomurod",
      "en": "Sobirov Bobomurod"
    }
  },
  {
    "name": "Babajanov Mahkamjon Bekturdiyevich",
    "year": "2003",
    "submitted": true,
    "role": {
      "ru": "Главный государственный налоговый инспектор",
      "uz": "Davlat soliq bosh inspektori",
      "en": "Chief state tax inspector"
    },
    "story": {
      "ru": "Выпускник (2003) — Бухарский налоговый колледж. Место работы: Ханкинский район, налоговая инспекция (Хорезмской области). Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2003-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Xorazm viloyati Xonqa tumani soliq inspeksiyasi, Yuridik shaxslarga xizmat koʻrsatish va tadbirkorlikni qoʻllab-quvvatlash shoʻbasi.",
      "en": "Class of 2003, Bukhara Tax College. Workplace: Xonqa district tax inspectorate (Khorezm region). Division: Legal entity services and business support."
    },
    "photo": "/alumni/khorezm-04.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Babajanov Mahkamjon",
      "uz": "Babajanov Mahkamjon",
      "en": "Babajanov Mahkamjon"
    }
  },
  {
    "name": "Zaribov Oybek Azamat o'g'li",
    "year": "2014",
    "submitted": true,
    "role": {
      "ru": "Начальник отдела",
      "uz": "Sho‘ba boshlig‘i",
      "en": "Division head"
    },
    "story": {
      "ru": "Выпускник (2014) — Бухарский налоговый колледж. Место работы: Янгибазарский район, налоговая инспекция (Хорезмской области). Направление: Выездные налоговые проверки.",
      "uz": "2014-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Xorazm viloyati Yangibozor tumani soliq inspeksiyasi, Sayyor soliq tekshiruvlari shoʻbasi.",
      "en": "Class of 2014, Bukhara Tax College. Workplace: Yangibozor district tax inspectorate (Khorezm region). Division: Field tax inspections."
    },
    "photo": "/alumni/khorezm-05.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Zaribov Oybek",
      "uz": "Zaribov Oybek",
      "en": "Zaribov Oybek"
    }
  },
  {
    "name": "Karimov Suxrob Uktam o‘g‘li",
    "year": "2018",
    "submitted": true,
    "role": {
      "ru": "Начальник отдела",
      "uz": "Sho‘ba boshlig‘i",
      "en": "Division head"
    },
    "story": {
      "ru": "Выпускник (2018) — Бухарский налоговый колледж. Место работы: Тупроккалинский район, налоговая инспекция (Хорезмской области). Направление: Обслуживание юридических лиц и поддержка предпринимательства.",
      "uz": "2018-yilda Buxoro soliq kollejini bitirgan. Ish joyi: Xorazm viloyati Tuproqqala tumani soliq inspeksiyasi, Yuridik shaxslarga xizmat koʻrsatish va tadbirkorlikni qoʻllab-quvvatlash shoʻbasi.",
      "en": "Class of 2018, Bukhara Tax College. Workplace: Tuproqqala district tax inspectorate (Khorezm region). Division: Legal entity services and business support."
    },
    "photo": "/alumni/khorezm-06.webp",
    "fallback": "/alumni/alumni-2.svg",
    "displayLabel": {
      "ru": "Karimov Suxrob",
      "uz": "Karimov Suxrob",
      "en": "Karimov Suxrob"
    }
  }
]
const rail = ref<HTMLElement|null>(null)
const track = ref<HTMLElement|null>(null)
const originalGroup = ref<HTMLElement|null>(null)
const active = ref(0)
const manualPaused = ref(false)
const dragging = ref(false)
const total = alumni.length
// Show every individual once; duplicate only the whole group for infinite scrolling.
const visualAlumni = alumni.map((person,index)=>({...person,tileId:index}))
const copies = ref(2)
const selectedProfile = ref<number|null>(null)
const profileQuery = ref('')
const matchingProfiles = computed(() => {
  const normalize=(value:string)=>value.toLowerCase().replace(/[‘’ʻʼ']/g,'').trim()
  const query=normalize(profileQuery.value)
  return alumni.map((person,index)=>({person,index})).filter(({person})=>normalize(person.name).includes(query))
    .sort((a,b)=>a.person.name.localeCompare(b.person.name))
})
const detailsProfile = computed(() => selectedProfile.value===null?null:alumni[selectedProfile.value])
function chooseProfile(index:number){
  if(!Number.isInteger(index)||index<0||index>=total)return
  selectedProfile.value=index
  manualPaused.value=true
  manualDistance=0
  if(cardStep>0){offset=mod(index*cardStep,cycleWidth);paint()}
}
function selectProfile(event:Event){
  const value=(event.target as HTMLSelectElement).value
  if(value!=='')chooseProfile(Number(value))
}
const progress = computed(() => `${String(active.value+1).padStart(2,'0')} / ${String(total).padStart(2,'0')}`)

// Truly continuous motion (pixels per second), instead of a 5-second jump.
// The complete sequence is duplicated: when it has passed, the track
// wraps back exactly one sequence width, giving a seamless infinite loop.
let frameId = 0
let previousTime = 0
let offset = 0
let cycleWidth = 0
let cardStep = 0
let manualDistance = 0
let pointerX = 0
let pointerId:number|null = null
let motionQuery:MediaQueryList|null = null
let reduceMotion = false
let observer:ResizeObserver|null = null

function mod(value:number, size:number){return size>0 ? ((value%size)+size)%size : 0}
const captureOriginalGroup: VNodeRef = (el) => { originalGroup.value = el instanceof HTMLElement ? el : null }
function measure(){
  if(!track.value || !originalGroup.value)return
  const gap=parseFloat(getComputedStyle(track.value).columnGap)||0
  cycleWidth=originalGroup.value.getBoundingClientRect().width + gap
  // Keep enough copies for ultrawide monitors as well as mobile screens.
  if(cycleWidth>0){
    const needed=Math.max(2,Math.ceil((rail.value?.clientWidth||0)/cycleWidth)+1)
    if(copies.value!==needed)copies.value=needed
  }
  const first=originalGroup.value.querySelector<HTMLElement>('.bst-showcase-item')
  const itemGap=parseFloat(getComputedStyle(originalGroup.value).columnGap)||0
  cardStep=(first?.getBoundingClientRect().width||270) + itemGap
  offset=mod(offset,cycleWidth)
  paint()
}
function paint(){
  if(!track.value)return
  track.value.style.transform=`translate3d(${-offset.toFixed(3)}px, 0, 0)`
  if(cardStep>0){
    const index=Math.floor((offset+cardStep*0.5)/cardStep)%total
    if(active.value!==index) active.value=index
  }
}
function animate(time:number){
  // Stop movement while the tab is hidden. Clamp the delta to avoid a jump
  // when someone returns to the site after minutes or hours.
  const seconds=previousTime?Math.min((time-previousTime)/1000,0.06):0
  previousTime=time
  const running=!reduceMotion && document.visibilityState==='visible' && !manualPaused.value && !dragging.value
  if(cycleWidth>0){
    if(running)offset=mod(offset+(window.innerWidth<680?31:43)*seconds,cycleWidth)
    if(Math.abs(manualDistance)>0.35){
      const part=manualDistance*Math.min(1,seconds*9)
      offset=mod(offset+part,cycleWidth)
      manualDistance-=part
    }else manualDistance=0
    paint()
  }
  frameId=requestAnimationFrame(animate)
}
function shift(direction:-1|1){
  if(cardStep<=0)return
  if(reduceMotion){offset=mod(offset+direction*cardStep,cycleWidth);paint();return}
  manualDistance += direction*cardStep
}
function next(){shift(1)}
function previous(){shift(-1)}
function go(index:number){
  if(cardStep<=0)return
  const target=mod(index,total)*cardStep
  let distance=mod(target-offset,cycleWidth)
  if(distance>cycleWidth/2)distance-=cycleWidth
  if(reduceMotion){offset=mod(offset+distance,cycleWidth);paint();return}
  manualDistance+=distance
}
function onPointerDown(event:PointerEvent){
  if(event.pointerType==='mouse' && event.button!==0)return
  dragging.value=true
  manualDistance=0
  pointerX=event.clientX
  pointerId=event.pointerId
  rail.value?.setPointerCapture(event.pointerId)
}
function onPointerMove(event:PointerEvent){
  if(!dragging.value || pointerId!==event.pointerId || cycleWidth<=0)return
  const delta=event.clientX-pointerX
  pointerX=event.clientX
  offset=mod(offset-delta,cycleWidth)
  paint()
}
function onPointerUp(event:PointerEvent){
  if(pointerId!==event.pointerId)return
  dragging.value=false
  pointerId=null
  if(rail.value?.hasPointerCapture(event.pointerId))rail.value.releasePointerCapture(event.pointerId)
}
function onKeydown(event:KeyboardEvent){
  if(event.key==='ArrowRight'){event.preventDefault();next()}
  if(event.key==='ArrowLeft'){event.preventDefault();previous()}
}
function fallback(event:Event,person:Alumni){
  const img=event.currentTarget as HTMLImageElement
  // Use a local SVG placeholder only if a portrait fails to load.
  const candidates=[person.photo,person.fallback]
  const current=img.getAttribute('src')||''
  const index=candidates.indexOf(current)
  const next=candidates[index+1]
  if(next)img.src=next
}
onMounted(async()=>{
  await nextTick()
  motionQuery=window.matchMedia('(prefers-reduced-motion: reduce)')
  reduceMotion=motionQuery.matches
  motionQuery.addEventListener('change',onMotionChange)
  measure()
  observer=new ResizeObserver(measure)
  if(originalGroup.value)observer.observe(originalGroup.value)
  frameId=requestAnimationFrame(animate)
})
function onMotionChange(event:MediaQueryListEvent){reduceMotion=event.matches;previousTime=0}
onUnmounted(()=>{
  cancelAnimationFrame(frameId)
  observer?.disconnect()
  motionQuery?.removeEventListener('change',onMotionChange)
})
</script>

<template>
<section id="graduates" class="bst-showcase"  :aria-label="tr('Наши выпускники','Bitiruvchilarimiz','Our graduates')">
  <div class="container bst-showcase-heading">
    <div class="bst-showcase-eyebrow"><span class="bst-showcase-dot"></span> BST NAVIGATOR / ALUMNI</div>
    <h2>{{tr('Наши выпускники','Bitiruvchilarimiz','Our graduates')}}<span class="bst-showcase-comma">,</span> <em>{{tr('наш повод гордиться','bizning faxrimiz','our pride')}}</em></h2>
    <p>{{tr('Истории выпускников Buxoro Soliq Texnikumi.',
    'Buxoro Soliq Texnikumi bitiruvchilari bilan tanishing.',
    'Meet graduates of Buxoro Soliq Texnikumi.')}}</p>
  </div>
  <div class="bst-showcase-gallery">
    <div ref="rail" class="bst-showcase-rail" role="region" tabindex="0"
      :aria-label="tr('Непрерывная лента выпускников','Bitiruvchilar karuseli','Continuously scrolling alumni carousel')"
      @keydown="onKeydown" @pointerdown="onPointerDown" @pointermove="onPointerMove" @pointerup="onPointerUp" @pointercancel="onPointerUp" @lostpointercapture="onPointerUp">
      <div ref="track" class="bst-showcase-track">
        <div v-for="copy in copies" :key="copy" :ref="copy===1?captureOriginalGroup:undefined" class="bst-showcase-group" :aria-hidden="copy>1?'true':undefined">
          <article v-for="(person,index) in visualAlumni" :key="person.tileId" class="bst-showcase-item" :aria-hidden="copy>1?true:undefined">
            <div class="bst-showcase-stat">
              <div class="bst-showcase-stat-top"><span>{{String((index%total)+1).padStart(2,'0')}} / {{person.student?tr('УЧАЩИЙСЯ','O‘QUVCHI','STUDENT'):tr('ВЫПУСКНИК','BITIRUVCHI','GRADUATE')}}</span><MoveUpRight :size="15"/></div>
              <div class="bst-showcase-year" :class="{'bst-showcase-year--combined':person.educationYears}">{{shownYear(person)}}</div>
              <div class="bst-showcase-stat-bottom"><strong>{{displayName(person)}}</strong><span>{{shownYearLabel(person)}}</span></div>
            </div>
            <div class="bst-showcase-poster">
              <div class="bst-showcase-poster-lines" aria-hidden="true"></div>
              <img class="bst-showcase-portrait" :src="person.photo" :alt="displayName(person)" :loading="copy===2||index>3?'lazy':'eager'" decoding="async" @error="fallback($event,person)" draggable="false"/>
              <div class="bst-showcase-poster-shade"></div>
              <div class="bst-showcase-poster-logo"><span>BST</span><span>NAVIGATOR</span></div>
              <div class="bst-showcase-poster-number" :class="{'bst-showcase-poster-number--combined':person.educationYears}" aria-hidden="true">{{shownYear(person)}}</div>
              <div class="bst-showcase-poster-bottom">
                <span class="bst-showcase-poster-kicker">{{person.student?tr('УЧАЩИЙСЯ BST','BST O‘QUVCHISI','BST STUDENT'):tr('ИСТОРИЯ ВЫПУСКНИКА','BITIRUVCHI HIKOYASI','GRADUATE STORY')}}</span>
                <h3>{{displayName(person)}}</h3>
                <strong>{{localized(person.role)}}</strong>
                <p>{{localized(person.story)}}</p>
              </div>
            </div>
          </article>
        </div>
      </div>
    </div>
    <div class="bst-showcase-edge bst-showcase-edge-left" aria-hidden="true"></div>
    <div class="bst-showcase-edge bst-showcase-edge-right" aria-hidden="true"></div>
  </div>
  <div class="container bst-showcase-controls">
    <div class="bst-showcase-progress"><span>{{progress}}</span><span>{{tr('Лента движется непрерывно — можно листать вручную','Lenta uzluksiz harakatlanadi — qo‘lda surish mumkin','Continuous motion — drag or use the arrows')}}</span></div>
    <div v-if="total<=12" class="bst-showcase-pagination" role="group" :aria-label="tr('Выбрать карточку','Kartani tanlash','Select a card')">
      <button v-for="(person,index) in alumni" :key="person.name" type="button" :class="{active:active===index}" :aria-label="displayName(person)" :aria-pressed="active===index" @click="go(index)"></button>
    </div>
    <div v-else class="bst-showcase-find">
      <input v-model="profileQuery" type="search" :placeholder="tr('Поиск по имени','Ism bo‘yicha qidirish','Search by name')" :aria-label="tr('Поиск выпускника','Bitiruvchini qidirish','Find a graduate')" />
      <select :value="selectedProfile===null?'':String(selectedProfile)" @change="selectProfile" :aria-label="tr('Выбрать выпускника','Bitiruvchini tanlash','Select a graduate')">
        <option value="" disabled>{{matchingProfiles.length?tr('Выбрать выпускника','Bitiruvchini tanlash','Select a graduate'):tr('Ничего не найдено','Hech narsa topilmadi','No matches')}}</option>
        <option v-for="entry in matchingProfiles" :key="entry.index" :value="String(entry.index)">{{entry.person.name}} — {{shownYear(entry.person)}}</option>
      </select>
      <button type="button" @click="chooseProfile(active)">{{tr('Подробнее о текущем','Joriy bitiruvchi haqida','Current profile details')}}</button>
    </div>
    <div class="bst-showcase-buttons">
      <button type="button" :aria-label="manualPaused?tr('Продолжить движение','Harakatni davom ettirish','Resume motion'):tr('Остановить движение','Harakatni to‘xtatish','Pause motion')"
        :aria-pressed="manualPaused" @click="manualPaused=!manualPaused">
        <Play v-if="manualPaused" :size="19"/><Pause v-else :size="19"/>
      </button>
      <button type="button" :aria-label="tr('Предыдущие','Oldingi','Previous')" @click="previous"><ArrowLeft :size="20"/></button>
      <button type="button" :aria-label="tr('Следующие','Keyingi','Next')" @click="next"><ArrowRight :size="20"/></button>
    </div>
  </div>
  <div v-if="detailsProfile" class="container bst-showcase-details">
    <div class="bst-showcase-details-card">
      <img :src="detailsProfile.photo" :alt="detailsProfile.name" @error="fallback($event,detailsProfile)" loading="lazy" />
      <div>
        <h3>{{detailsProfile.name}}</h3>
        <p class="bst-showcase-details-role">{{localized(detailsProfile.role)}} · {{shownYear(detailsProfile)}}</p>
        <p>{{localized(detailsProfile.story)}}</p>
      </div>
      <button type="button" @click="selectedProfile=null" :aria-label="tr('Закрыть','Yopish','Close')">×</button>
    </div>
  </div>
  <p class="container bst-showcase-disclaimer">* {{tr(
    'Фотографии и сведения предоставлены для размещения. Для некоторых участников год окончания колледжа требует уточнения.',
    'Suratlar va ma’lumotlar joylashtirish uchun taqdim etilgan. Ayrim ishtirokchilarning kollejni bitirgan yili aniqlashtirilmoqda.',
    'Photos and biographies were provided for publication. Graduation years for some participants remain to be confirmed.'
  )}}</p>
</section>
</template>

<style scoped>
.bst-showcase-find{display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:center;min-width:0}
.bst-showcase-find input,.bst-showcase-find select,.bst-showcase-find button{min-height:40px;border:1px solid #cec6b0;border-radius:10px;background:#fff;color:#0b0b49;padding:7px 10px;font:inherit;font-size:12px;font-weight:600;max-width:100%;box-sizing:border-box}
.bst-showcase-find input{width:160px}
.bst-showcase-find select{width:220px}
.bst-showcase-find button{cursor:pointer}
.bst-showcase-details{margin-top:24px}
.bst-showcase-details-card{display:flex;align-items:flex-start;gap:20px;background:#fff;border:1px solid #ded9cc;padding:20px;border-radius:18px;color:#171b40}
.bst-showcase-details-card img{width:96px;aspect-ratio:3/4;object-fit:cover;border-radius:10px;flex-shrink:0}
.bst-showcase-details-card div{flex:1;min-width:0}
.bst-showcase-details-card h3{font-size:20px;margin:0 0 8px}
.bst-showcase-details-card p{font-size:14px;line-height:1.6;margin:6px 0}
.bst-showcase-details-role{font-weight:700}
.bst-showcase-details-card button{border:0;background:transparent;color:#171b40;font-size:24px;cursor:pointer}
@media(max-width:650px){.bst-showcase-find{grid-column:1/-1;grid-row:2;justify-content:flex-start}.bst-showcase-find input,.bst-showcase-find select{width:100%}.bst-showcase-details-card{gap:10px;padding:12px}.bst-showcase-details-card img{width:62px}.bst-showcase-details-card h3{font-size:17px}}
</style>
