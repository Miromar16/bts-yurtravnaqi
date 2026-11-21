import { modernUz, normalizeCatalogText } from "./uz";
export class ApiError extends Error {
  fieldErrors?: Record<string, string[]>;
  constructor(message: string, public status: number) { super(message); this.name = 'ApiError'; }
}
export function connectionMessage() {
  const lang = localStorage.getItem('bst-lang');
  return lang === 'ru' ? 'Не удалось связаться с сервером. Проверь соединение и повтори попытку.' : lang === 'en' ? 'Cannot reach the server. Check your connection and try again.' : 'Server bilan bog‘lanib bo‘lmadi. Ulanishni tekshiring va qayta urinib ko‘ring.';
}
export async function api<T = any>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  let response: Response;
  try { response = await fetch(`/api${path}`, {
    ...options,
    credentials: "include",
    signal: options.signal ?? AbortSignal.timeout(10000),
    headers: {
      "X-BST-Request": "1",
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  }); } catch { throw new ApiError(connectionMessage(), 0); }
  let body: any;
  try {
    body = await response.json();
  } catch {
    if (response.ok) throw new ApiError(connectionMessage(), 502);
    body = {};
  }
  if (!response.ok) {
    const en = localStorage.getItem("bst-lang") === "en";
    const messages: Record<string, string> = {
      "Avval tizimga kiring": "Please sign in first",
      "Ruxsat yetarli emas": "Permission denied",
      "Test topilmadi": "Assessment not found",
      "Avval testni yakunlang": "Complete the assessment first",
      "Yangi kodni 60 soniyadan keyin sörang":
        "Please wait 60 seconds before requesting a new code",
      "Tasdiqlaş kodi notögri": "Incorrect verification code",
      "SMS xizmati sozlanmagan. Lokal rejimdan foydalaning.":
        "SMS is not configured. Use the local development mode.",
      "Server xatosi": "Server error",
    };
    const failure = new ApiError(
      en
        ? messages[body.error] ||
            `Request failed (${response.status}). ${body.error || ""}`
        : localStorage.getItem("bst-lang") === "ru"
          ? `Ошибка запроса (${response.status}). ${body.error || ""}`
          : body.error || `HTTP xatosi: ${response.status}`,
      response.status,
    );
    // Keep Zod's field information so forms can show actionable validation errors.
    if (
      body?.details?.fieldErrors &&
      typeof body.details.fieldErrors === "object"
    ) {
      failure.fieldErrors = body.details.fieldErrors;
    }
    throw failure;
  }
  return normalizeCatalogText(body) as T;
}
export const post = (path: string, data: any) =>
  api(path, { method: "POST", body: JSON.stringify(data) });
export const put = (path: string, data: any) =>
  api(path, { method: "PUT", body: JSON.stringify(data) });
export const patch = (path: string, data: any) =>
  api(path, { method: "PATCH", body: JSON.stringify(data) });
export const del = (path: string) => api(path, { method: "DELETE" });
export const dimLabels: Record<string, { ru: string; uz: string; en: string }> =
  {
    analytics: { ru: "Аналитика", uz: "Tahlil", en: "Analytics" },
    technology: { ru: "Технологии", uz: "Texnologiya", en: "Technology" },
    communication: { ru: "Коммуникация", uz: "Muloqot", en: "Communication" },
    management: { ru: "Управление", uz: "Boshqaruv", en: "Management" },
    creativity: { ru: "Творчество", uz: "Ijodkorlik", en: "Creativity" },
    practice: { ru: "Практика", uz: "Amaliyot", en: "Practical skills" },
  };
export { modernUz };
export const gradeLabel = (grade: number, lang: string) =>
  lang === "en"
    ? `Grade ${grade}`
    : lang === "ru"
      ? `${grade}-й класс`
      : `${grade}-sinf`;
