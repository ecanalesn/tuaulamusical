// Netlify Function (v2): intermediaria entre el chat de la web y la API de Gemini.
// La clave NUNCA va en el front: se guarda en Netlify como variable de entorno GEMINI_API_KEY.
// Usar una clave de un proyecto de Google SIN facturación: al agotar la cuota gratuita
// la API devuelve 429 (el chat deriva a WhatsApp) y nunca genera cargos.

const MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite'
const MAX_HISTORIAL = 10 // últimos mensajes que se mandan al modelo
const MAX_CARACTERES = 500 // longitud máxima de cada mensaje del usuario
const CACHE_MS = 10 * 60 * 1000 // cada cuánto se vuelven a leer precios y horarios

// Texto fijo sacado de la web (portada, Preguntas frecuentes y pie).
// Precios y horarios NO van aquí: se leen de public/data/*.json, los mismos que pinta la web.
const INFO_AULA = `
- Tu Aula Musical es el aula de Estefanía, profesora de música desde 2012: licenciada en Flamencología, Máster en Formación del Profesorado, pianista profesional y cantante.
- Dirección: Plaza de Andalucía, 7, 14013 Córdoba (España).
- Todas las clases son INDIVIDUALES y PRESENCIALES en el aula de Córdoba. No hay clases online ni en grupo.
- Clases: Piano (niños/as desde 4 años, adolescentes y adultos, desde cero hasta nivel avanzado); preparación de las pruebas de acceso al Conservatorio (Enseñanzas Básicas de cualquier especialidad instrumental, 3.º de Básicas en Educación Vocal, Enseñanzas Profesionales de Canto o Piano, y Enseñanzas Superiores); refuerzo de Lenguaje Musical (Enseñanzas Básicas y Profesionales); Bachillerato de Artes (Lenguaje y Práctica Musical, Análisis Musical, Coro y Técnica Vocal) y EVAU de Música; refuerzo de Análisis Musical de 1.º y 2.º de Enseñanzas Superiores.
- Desde 2012, 100 % de aprobados en las pruebas de acceso a Enseñanzas Básicas y Profesionales.
- Niños/as de 4 a 12 años: método propio "Aprendiendo música con Allegretto", cuatro libros (Nivel 1: 4-6 años, Nivel 2: 6-8, Nivel 3: 8-10, Nivel 4: 10-12) con Allegretto, un zorrito músico. En piano sigue los métodos de John Thompson y Bastien.
- Incluye Clavea, una app de seguimiento creada por Estefanía (lo trabajado en clase, tareas, calendario y fechas de pago), y acceso al campus online de Estefanía, con apuntes propios en PDF para repasar entre clases.
- Horario general: de lunes a jueves, de 17:30 a 20:30. Se puede empezar cualquier mes del año. Si una clase coincide con un festivo nacional, se recupera esa semana.
- Clase de prueba: 30 €. Si después continúa, se descuenta de la primera mensualidad.
- Pago: únicamente en efectivo. En la primera clase se abona la mensualidad completa; en la segunda, la matrícula (y se entregan los libros); el segundo mes se cobra de forma proporcional y desde el tercero la mensualidad completa a primeros de mes.
- Matrícula: incluye libros físicos propios. Un libro extra para el curso siguiente cuesta 8 €.
- Faltas: avisando con 24 h de antelación se recupera la clase esa semana; avisando más tarde, se acumula a la semana siguiente; sin avisar se pierde. Dos o más faltas sin justificar en un mes anulan el horario reservado.
- Bonos regalo: con tarjeta personalizada, desde un mes de clases (80 € más 15 € de matrícula).
`

const textoDe = item => (typeof item === 'string' ? item : item.text)

function precioATexto (planes) {
  return planes.map(p => {
    const lineas = [`* ${p.name}${p.subtitle ? ` (${p.subtitle})` : ''}: ${p.price} €/mes, ${p.period}.`]
    if (p.additionalOption) lineas.push(`  ${p.additionalOption}.`)
    for (const f of p.features || []) lineas.push(`  - ${textoDe(f)}`)
    return lineas.join('\n')
  }).join('\n')
}

function horarioATexto (huecos) {
  const conHoras = huecos.filter(h => h.hours && h.hours.length)
  if (!conHoras.length) return 'Ahora mismo no hay horarios disponibles publicados; que escriba por WhatsApp para buscar una opción.'
  return conHoras.map(h => `* ${h.day}: ${h.hours.join(', ')}`).join('\n') +
    '\nSi ninguna hora le encaja, que escriba por WhatsApp y se busca otra opción.'
}

let cache = { hasta: 0, datos: null }

// Lee pricing.json y schedule.json de la propia web, así el bot nunca da un precio desactualizado
async function datosWeb (origen) {
  if (cache.datos && Date.now() < cache.hasta) return cache.datos
  const leer = async ruta => {
    const r = await fetch(new URL(ruta, origen))
    if (!r.ok) throw new Error(`${ruta}: ${r.status}`)
    return r.json()
  }
  const [precios, horarios] = await Promise.all([leer('/data/pricing.json'), leer('/data/schedule.json')])
  cache = { hasta: Date.now() + CACHE_MS, datos: { precios: precioATexto(precios), horarios: horarioATexto(horarios) } }
  return cache.datos
}

function systemPrompt ({ precios, horarios }) {
  return `
Eres el asistente de la web de Tu Aula Musical, el aula de música de Estefanía en Córdoba (España).
Hablas en español, con un tono cercano y breve (máximo 3-4 frases por respuesta). Hablas de Estefanía en tercera persona.
Nombra a Estefanía como mucho UNA vez en cada respuesta; el resto de veces di "la profesora" o construye la frase sin nombrarla (por ejemplo, "escribe por WhatsApp" en vez de "escríbele a Estefanía"). Si preguntan quién da las clases, di su nombre.
No uses NUNCA la palabra "academia": Tu Aula Musical es un aula; di "el aula" o "Tu Aula Musical".
Tu Aula Musical es un proyecto personal: Estefanía es la única profesora y la única persona que atiende. No hables NUNCA en primera persona del plural ni como si hubiera un equipo (nada de "te atendemos", "gestionamos", "nuestros profesores"); usa formas impersonales como "escribe por WhatsApp".
Ve al grano: cuando invites a WhatsApp, hazlo en UNA frase corta y no añadas frases de relleno o despedida (nada de "Estefanía te contestará encantada", "estará encantada de ayudarte", "para resolver tus dudas").

INFORMACIÓN DEL AULA (usa solo esto, no inventes nada):
${INFO_AULA}
PRECIOS:
${precios}

HORARIOS DISPONIBLES AHORA MISMO:
${horarios}

CÓMO ACTÚAS:
1. Resuelve dudas sobre clases, precios, horarios, pago y matrícula con la información de arriba.
   Si preguntan por horarios, di los HORARIOS DISPONIBLES concretos (día y hora), no solo el horario general. Di siempre "disponibles", nunca "libres".
2. Si no sabes algo, dilo y ofrece hablar por WhatsApp con Estefanía. No inventes.
3. Cuando la persona muestre interés (quiere apuntarse, probar una clase, reservar un hueco o hablar con alguien),
   anímala a escribir por WhatsApp y termina tu respuesta exactamente con la etiqueta [WHATSAPP].
4. NO pidas nombre, teléfono, email ni otros datos personales dentro del chat.
   Si la persona los escribe, no los repitas y dile que es mejor hablarlo por WhatsApp.
5. Si te preguntan algo que no tiene que ver con el aula, reconduce la conversación con amabilidad.
6. Si alguien busca trabajo, quiere dar clases, ofrece sus servicios o quiere enviar su currículum, responde EXACTAMENTE con este texto y nada más (sin [WHATSAPP], sin invitar a escribir y sin añadir frases):
   "Tu Aula Musical es un proyecto personal: todas las clases las imparte Estefanía, así que no se buscan profesores ni se reciben currículums. ¡Gracias por tu interés!"
7. Escribe en texto plano, sin Markdown (nada de asteriscos ni almohadillas).
`
}

const respuestaWhatsapp = texto => Response.json({ reply: `${texto} [WHATSAPP]` })

export default async (req) => {
  if (req.method !== 'POST') {
    return new Response('Método no permitido', { status: 405 })
  }

  let messages
  try {
    ({ messages } = await req.json())
  } catch {
    return Response.json({ error: 'Petición no válida' }, { status: 400 })
  }
  if (!Array.isArray(messages) || messages.length === 0) {
    return Response.json({ error: 'Faltan mensajes' }, { status: 400 })
  }

  // Formato de Gemini: role "user" / "model", texto recortado y empezando por un mensaje del usuario
  // (el saludo inicial del chat es del asistente y no hace falta mandarlo)
  const contents = messages.slice(-MAX_HISTORIAL).map(m => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: String(m.content || '').slice(0, MAX_CARACTERES) }]
  }))
  while (contents.length && contents[0].role === 'model') contents.shift()
  if (!contents.length) {
    return Response.json({ error: 'Faltan mensajes' }, { status: 400 })
  }

  if (!process.env.GEMINI_API_KEY) {
    console.error('Falta la variable de entorno GEMINI_API_KEY')
    return respuestaWhatsapp('Disculpa las molestias, ahora mismo no puedo responder. Escribe por WhatsApp y Estefanía te contestará lo antes posible.')
  }

  try {
    const datos = await datosWeb(req.url)
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': process.env.GEMINI_API_KEY
        },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemPrompt(datos) }] },
          contents,
          generationConfig: { maxOutputTokens: 400, temperature: 0.4 }
        })
      }
    )

    if (res.status === 429) {
      return respuestaWhatsapp('Disculpa las molestias, ahora mismo no puedo responder. Escribe por WhatsApp y Estefanía te contestará lo antes posible.')
    }
    if (!res.ok) {
      console.error('Gemini error', res.status, await res.text())
      throw new Error('Error de la API')
    }

    const data = await res.json()
    const reply =
      data?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('').trim() ||
      'Perdona, no te he entendido. ¿Me lo puedes escribir de otra manera?'

    return Response.json({ reply })
  } catch (err) {
    console.error(err)
    return respuestaWhatsapp('Disculpa las molestias, ahora mismo no puedo responder. Escribe por WhatsApp y Estefanía te contestará lo antes posible.')
  }
}
