# Asistente de captación con IA · Tu Aula Musical

Chat con IA en tuaulamusical.com que resuelve dudas sobre clases, precios y horarios y, cuando detecta interés, lleva a WhatsApp. Sustituye al antiguo botón flotante de WhatsApp, que sigue disponible como acceso directo en la cabecera del chat. Cada paso del embudo se mide en GA4 a través de GTM.

## Arquitectura

```
Vue 3 (src/components/ChatBot.vue)  →  Netlify Function (netlify/functions/chat.mjs)  →  API de Gemini
        │                                        │
        │                                        └── lee public/data/pricing.json y schedule.json
        └── dataLayer (src/utils/track.js) → GTM → GA4
```

- **Front:** componente Vue 3 (Options API), sin librerías extra. Reutiliza `track()` y el número de `src/utils/whatsapp.js`.
- **Back:** Netlify Function (plan gratuito). La clave va en la variable de entorno `GEMINI_API_KEY` y nunca llega al navegador.
- **Modelo:** Gemini Flash-Lite con la cuota gratuita, configurable con `GEMINI_MODEL` sin tocar código.
- **Coste: 0 €.** La clave es de un proyecto de Google sin facturación: si se agota la cuota gratuita, la API devuelve 429 y el chat ofrece WhatsApp en lugar de generar cargos.

## Una sola fuente de verdad

precios y horarios disponibles no están escritos en el prompt: la función los lee de los mismos JSON que pinta la web (con caché de 10 minutos). Al cambiar un precio o un horario, el asistente lo sabe sin tocar su código. El resto de la información (tipo de clases, pago, faltas, clase de prueba) está sacada del texto de la web y las preguntas frecuentes.

## Embudo medido

| Evento | Qué significa |
|---|---|
| `chatbot_open` | Abre el chat |
| `chatbot_first_message` | Hace su primera pregunta |
| `chatbot_whatsapp_offer` | El asistente detecta interés y ofrece WhatsApp |
| `chatbot_whatsapp` | Pulsa WhatsApp (conversión); `source` indica si fue desde una respuesta o desde la cabecera |

Todos llevan `origin` (la página). Detalle en [plan-medicion.md](plan-medicion.md).

## Decisiones de diseño

- **Datos personales:** el asistente no pide nombre, teléfono ni email, y avisa de que no se escriban. El contacto se recoge en WhatsApp, fuera del modelo. La cuota gratuita de Gemini puede usar las conversaciones para mejorar el producto, así que por el chat no pasa nada sensible.
- **Control de uso:** máximo 10 preguntas por conversación, 500 caracteres por mensaje, 400 tokens por respuesta y solo los últimos 10 mensajes viajan al modelo.
- **Respuestas fiables:** el asistente responde solo con la información del aula y de la web (por ejemplo, que las clases son individuales y presenciales en Córdoba). Si no sabe algo, no lo supone: ofrece WhatsApp.
- **Errores:** si falta la clave, la API falla o se supera la cuota, el usuario recibe el botón de WhatsApp en lugar de un error.

## Puesta en marcha

1. Crear la API key en Google AI Studio, en un proyecto **sin facturación**.
2. Netlify → Site configuration → Environment variables → `GEMINI_API_KEY`.
3. Probar en local con `netlify dev` (Netlify CLI), que levanta la web y la función juntas.
4. En GTM: un activador de evento personalizado por cada evento de la tabla, con la comprobación de consentimiento `analytics_storage`, y su etiqueta GA4.
