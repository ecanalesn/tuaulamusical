<template>
  <div class="chatbot">
    <section v-if="abierto" class="chatbot__ventana" role="dialog" aria-label="Asistente de Tu Aula Musical">
      <header class="chatbot__cabecera">
        <span class="chatbot__titulo"><i class="fas fa-robot" aria-hidden="true"></i> Asistente de Tu Aula Musical</span>
        <div class="chatbot__acciones">
          <!-- Acceso directo para quien prefiere escribir sin pasar por el asistente -->
          <a
            :href="whatsappUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="chatbot__wa-directo"
            aria-label="Escribir directamente por WhatsApp"
            title="Escribir por WhatsApp"
            @click="irAWhatsapp('cabecera')"
          ><i class="fab fa-whatsapp" aria-hidden="true"></i></a>
          <button type="button" class="chatbot__cerrar" aria-label="Cerrar chat" @click="abierto = false">×</button>
        </div>
      </header>

      <div ref="lista" class="chatbot__mensajes" aria-live="polite">
        <div
          v-for="(m, i) in mensajes"
          :key="i"
          :class="['chatbot__msg', m.role === 'user' ? 'chatbot__msg--user' : 'chatbot__msg--bot']"
        >
          {{ m.content }}
          <a
            v-if="m.whatsapp"
            :href="whatsappUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="chatbot__whatsapp"
            @click="irAWhatsapp('respuesta')"
          ><i class="fab fa-whatsapp" aria-hidden="true"></i> WhatsApp</a>
        </div>
        <div v-if="cargando" class="chatbot__msg chatbot__msg--bot chatbot__escribiendo">Escribiendo…</div>
      </div>

      <form class="chatbot__form" @submit.prevent="enviar">
        <input
          v-model="texto"
          :disabled="cargando || limiteAlcanzado"
          maxlength="500"
          :placeholder="limiteAlcanzado ? 'Sigamos por WhatsApp 😊' : 'Escribe tu pregunta…'"
          aria-label="Tu mensaje"
        />
        <button type="submit" :disabled="cargando || !texto.trim() || limiteAlcanzado" aria-label="Enviar">
          <i class="fas fa-paper-plane" aria-hidden="true"></i>
        </button>
      </form>
      <p class="chatbot__aviso">Asistente con IA. No escribas datos personales aquí.</p>
    </section>

    <button
      type="button"
      :class="['chatbot__burbuja', { 'chatbot__burbuja--abierta': abierto }]"
      :aria-label="abierto ? 'Cerrar chat' : 'Abrir el asistente'"
      :aria-expanded="abierto"
      @click="abierto ? (abierto = false) : abrir()"
    >
      <i :class="abierto ? 'fas fa-times' : 'fas fa-robot'" aria-hidden="true"></i>
    </button>
  </div>
</template>

<script>
import { track } from '@/utils/track'
import { WHATSAPP_CHAT_URL } from '@/utils/whatsapp'

const MAX_MENSAJES_USUARIO = 5

export default {
  name: 'ChatBot',
  data () {
    return {
      abierto: false,
      texto: '',
      cargando: false,
      whatsappUrl: WHATSAPP_CHAT_URL,
      mensajes: [
        {
          role: 'assistant',
          content: '¡Hola! 👋 Soy el asistente de Tu Aula Musical. ¿Qué necesitas saber? Puedo ayudarte con las clases, los precios, los horarios o la clase de prueba.'
        }
      ]
    }
  },
  computed: {
    mensajesUsuario () {
      return this.mensajes.filter(m => m.role === 'user').length
    },
    limiteAlcanzado () {
      return this.mensajesUsuario >= MAX_MENSAJES_USUARIO
    },
    origen () {
      return this.$route?.name || this.$route?.path || 'unknown'
    }
  },
  methods: {
    abrir () {
      this.abierto = true
      track('chatbot_open', { origin: this.origen })
      this.bajar()
    },
    irAWhatsapp (desde) {
      // Conversión del embudo: `desde` distingue el botón de una respuesta del asistente
      // del acceso directo de la cabecera
      track('chatbot_whatsapp', { origin: this.origen, source: desde })
    },
    async enviar () {
      const contenido = this.texto.trim()
      if (!contenido || this.cargando || this.limiteAlcanzado) return

      if (this.mensajesUsuario === 0) track('chatbot_first_message', { origin: this.origen })
      this.mensajes.push({ role: 'user', content: contenido })
      this.texto = ''
      this.cargando = true
      this.bajar()

      try {
        const res = await fetch('/.netlify/functions/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: this.mensajes.map(({ role, content }) => ({ role, content }))
          })
        })
        const data = await res.json()
        if (!data.reply) throw new Error(data.error || 'Sin respuesta')

        const conWhatsapp = data.reply.includes('[WHATSAPP]')
        this.mensajes.push({
          role: 'assistant',
          content: data.reply.replace(/\[WHATSAPP\]/g, '').trim(),
          whatsapp: conWhatsapp
        })
        if (conWhatsapp) track('chatbot_whatsapp_offer', { origin: this.origen })
      } catch (e) {
        this.mensajes.push({
          role: 'assistant',
          content: 'Disculpa las molestias, ahora mismo no puedo responder. Escribe por WhatsApp y Estefanía te contestará lo antes posible.',
          whatsapp: true
        })
      } finally {
        // Al llegar al máximo de preguntas, explicarlo y dejar el botón de WhatsApp
        // (si no, la caja de texto se bloquea sin que se sepa por qué)
        if (this.limiteAlcanzado) {
          // Un solo botón: si la última respuesta ya lo traía, se queda solo en el aviso final
          const ultima = this.mensajes[this.mensajes.length - 1]
          if (ultima.role === 'assistant') ultima.whatsapp = false
          this.mensajes.push({
            role: 'assistant',
            content: 'Has llegado al máximo de preguntas de este chat. Para seguir, escribe por WhatsApp.',
            whatsapp: true
          })
          track('chatbot_limit', { origin: this.origen })
        }
        this.cargando = false
        this.bajar()
      }
    },
    bajar () {
      this.$nextTick(() => {
        const el = this.$refs.lista
        if (el) el.scrollTop = el.scrollHeight
      })
    }
  }
}
</script>

<style scoped>
/* Mismo sitio y tamaño que tenía el botón flotante de WhatsApp */
.chatbot {
  position: fixed;
  right: 20px;
  bottom: 20px;
  z-index: 1000;
  font-family: inherit;
}

/* Color teja de la web; late suave para llamar la atención sin molestar */
.chatbot__burbuja {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-left: auto;
  font-size: 26px;
  color: #fff;
  background: var(--accent-terracotta, #b5532f);
  box-shadow: 0 4px 12px rgba(181, 83, 47, 0.45);
  transition: transform 0.3s ease, box-shadow 0.3s ease;
  animation: latido 2s infinite;
}

.chatbot__burbuja--abierta {
  animation: none;
}

.chatbot__burbuja:hover {
  transform: scale(1.08);
  box-shadow: 0 6px 20px rgba(181, 83, 47, 0.6);
}

@keyframes latido {
  0%, 100% { box-shadow: 0 4px 12px rgba(181, 83, 47, 0.45); }
  50% { box-shadow: 0 4px 12px rgba(181, 83, 47, 0.45), 0 0 0 10px rgba(181, 83, 47, 0.15); }
}

@media (prefers-reduced-motion: reduce) {
  .chatbot__burbuja { animation: none; }
}

.chatbot__ventana {
  position: absolute;
  right: 0;
  bottom: 80px;
  width: 340px;
  max-width: calc(100vw - 40px);
  height: 480px;
  max-height: calc(100vh - 120px);
  display: flex;
  flex-direction: column;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.15);
  overflow: hidden;
  animation: subir 0.3s ease-out;
}

@keyframes subir {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}

.chatbot__cabecera {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  padding: 12px 14px;
  background: var(--primary-turquoise, #1f5968);
  color: #fff;
  font-weight: 600;
  font-size: 15px;
}

/* main.css da color gris a todos los span: aquí hay que forzar el blanco */
.chatbot__titulo,
.chatbot__titulo i {
  color: #fff;
}

.chatbot__titulo i {
  margin-right: 6px;
}

.chatbot__acciones {
  display: flex;
  align-items: center;
  gap: 6px;
}

.chatbot__wa-directo,
.chatbot__cerrar {
  width: 30px;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  border: none;
  background: none;
  color: #fff;
  cursor: pointer;
  text-decoration: none;
  transition: background 0.2s;
}

.chatbot__wa-directo { font-size: 20px; }
.chatbot__cerrar { font-size: 22px; line-height: 1; }

.chatbot__wa-directo:hover,
.chatbot__cerrar:hover {
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
}

.chatbot__mensajes {
  flex: 1;
  overflow-y: auto;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.chatbot__msg {
  max-width: 85%;
  padding: 8px 12px;
  border-radius: 12px;
  line-height: 1.4;
  font-size: 14px;
  white-space: pre-wrap;
}

.chatbot__msg--bot {
  background: var(--light-turquoise, #e6f0f2);
  color: #333;
  align-self: flex-start;
}

.chatbot__msg--user {
  background: var(--primary-turquoise, #1f5968);
  color: #fff;
  align-self: flex-end;
}

.chatbot__escribiendo { font-style: italic; color: #666; }

.chatbot__whatsapp {
  display: block;
  margin-top: 8px;
  padding: 8px 10px;
  border-radius: 8px;
  background: #25d366;
  color: #fff;
  text-align: center;
  text-decoration: none;
  font-weight: 600;
  white-space: normal;
}

.chatbot__whatsapp:hover {
  background: #128c7e;
  color: #fff;
}

.chatbot__form {
  display: flex;
  gap: 6px;
  padding: 10px;
  border-top: 1px solid #eee;
}

.chatbot__form input {
  flex: 1;
  min-width: 0;
  padding: 8px 10px;
  border: 1px solid #ccc;
  border-radius: 8px;
  font: inherit;
  font-size: 16px; /* evita el zoom automático de iOS al escribir */
}

.chatbot__form button {
  padding: 8px 14px;
  border: none;
  border-radius: 8px;
  background: var(--primary-turquoise, #1f5968);
  color: #fff;
  cursor: pointer;
}

.chatbot__form button:disabled {
  opacity: 0.5;
  cursor: default;
}

.chatbot__aviso {
  margin: 0;
  padding: 0 10px 8px;
  font-size: 11px;
  color: #777;
  text-align: center;
}

@media screen and (max-width: 768px) {
  .chatbot {
    right: 15px;
    bottom: 15px;
  }

  .chatbot__burbuja {
    width: 50px;
    height: 50px;
    font-size: 22px;
  }

  .chatbot__ventana {
    bottom: 70px;
    max-width: calc(100vw - 30px);
    max-height: calc(100vh - 100px);
  }
}
</style>
