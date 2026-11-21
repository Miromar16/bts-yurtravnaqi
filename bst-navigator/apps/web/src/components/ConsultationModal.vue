<script setup lang="ts">
import { reactive, ref } from "vue";
import { X, Send, CheckCircle2 } from "lucide-vue-next";
import { post } from "../lib/api";
import { useApp } from "../stores/app";
const props = defineProps<{ direction: string }>();
const emit = defineEmits<{ close: [] }>();
const store = useApp();
const data = reactive({
  name: "",
  contact: "",
  direction: props.direction,
  preferredTime: "",
  note: "",
  consent: false,
});
const saving = ref(false),
  done = ref(false),
  error = ref("");
async function submit() {
  saving.value = true;
  error.value = "";
  try {
    await post("/consultations", data);
    done.value = true;
  } catch (e: any) {
    error.value = e.message;
  } finally {
    saving.value = false;
  }
}
</script>
<template>
  <div class="modal-overlay" @click.self="emit('close')">
    <section class="modal-panel" role="dialog" aria-modal="true">
      <button class="modal-close" @click="emit('close')" aria-label="Close">
        <X :size="20" /></button
      ><template v-if="done"
        ><div class="success-icon"><CheckCircle2 :size="36" /></div>
        <h2>{{ store.label("Заявка отправлена", "So‘rov yuborildi") }}</h2>
        <p class="muted">
          {{
            store.label(
              "Сотрудник сможет связаться с вами после обработки запроса.",
              "Xodim so‘rov ko‘rib chiqilgach bog‘lanishi mumkin.",
            )
          }}
        </p>
        <button class="btn btn-primary" @click="emit('close')">
          OK
        </button></template
      ><template v-else
        ><span class="eyebrow">{{
          store.label("Консультация", "Maslahat")
        }}</span>
        <h2>
          {{
            store.label(
              "Обсудим твоё направление?",
              "Yo‘nalishingni muhokama qilamizmi?",
            )
          }}
        </h2>
        <p class="muted">
          {{
            store.label(
              "Оставь контакт только по желанию.",
              "Aloqa ma’lumotlarini faqat xohlasang qoldir.",
            )
          }}
        </p>
        <form class="form-stack" @submit.prevent="submit">
          <label
            >{{ store.label("Имя", "Ism")
            }}<input
              v-model="data.name"
              required
              minlength="2"
              maxlength="80" /></label
          ><label
            >{{ store.label("Как связаться", "Bog‘lanish usuli")
            }}<input
              v-model="data.contact"
              required
              maxlength="160"
              :placeholder="
                store.label('Telegram или телефон', 'Telegram yoki telefon')
              " /></label
          ><label
            >{{ store.label("Направление", "Yo‘nalish")
            }}<input v-model="data.direction" required /></label
          ><label
            >{{
              store.label(
                "Удобное время (необязательно)",
                "Qulay vaqt (ixtiyoriy)",
              )
            }}<input v-model="data.preferredTime" /></label
          ><label
            >{{ store.label("Комментарий (необязательно)", "Izoh (ixtiyoriy)")
            }}<textarea v-model="data.note" rows="3" maxlength="800" /></label
          ><label class="consent"
            ><input v-model="data.consent" type="checkbox" required /><span>{{
              store.label(
                "Согласен(на) на обработку указанных данных для связи. Если мне нет 18 лет, обращение согласовано с родителем или законным представителем.",
                "Aloqa uchun kiritilgan ma’lumotlarni qayta ishlashga roziman. 18 yoshga to‘lmagan bo‘lsam, ota-onam roziligini olganman.",
              )
            }}</span></label
          >
          <p v-if="error" class="error-text">{{ error }}</p>
          <button
            class="btn btn-primary full"
            :disabled="saving || !data.consent"
          >
            {{
              saving
                ? "..."
                : store.label("Отправить запрос", "So‘rov yuborish")
            }}
            <Send :size="17" />
          </button></form
      ></template>
    </section>
  </div>
</template>
