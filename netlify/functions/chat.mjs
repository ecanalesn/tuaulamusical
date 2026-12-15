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
- NO se atiende en persona para dar información: la profesora solo está en el aula durante el horario en que imparte clases. Si alguien quiere ir al aula a informarse o hablar con la profesora, di que no se atiende en persona para dar información y que es por WhatsApp. No digas NUNCA que puede pasarse por el aula.
- WhatsApp y teléfono: 616 47 15 34. Si preguntan por el número de WhatsApp o de teléfono, da EXACTAMENTE este; no inventes NUNCA otro número.
- Todas las clases son INDIVIDUALES y PRESENCIALES en el aula de Córdoba. No hay clases online ni en grupo.
- Clases: Piano (niños/as desde 4 años, adolescentes y adultos, desde cero hasta nivel avanzado); preparación de las pruebas de acceso al Conservatorio (Enseñanzas Básicas de cualquier especialidad instrumental, 3.º de Básicas en Educación Vocal, Enseñanzas Profesionales de Canto o Piano, y Enseñanzas Superiores); refuerzo de Lenguaje Musical (Enseñanzas Básicas y Profesionales); Bachillerato de Artes (Lenguaje y Práctica Musical, Análisis Musical, Coro y Técnica Vocal) y EVAU de Música; refuerzo de Análisis Musical de 1.º y 2.º de Enseñanzas Superiores.
- Desde 2012, 100 % de aprobados en las pruebas de acceso a Enseñanzas Básicas y Profesionales.
- Niños/as de 4 a 12 años: método propio "Aprendiendo música con Allegretto", cuatro libros (Nivel 1: 4-6 años, Nivel 2: 6-8, Nivel 3: 8-10, Nivel 4: 10-12) con Allegretto, un zorrito músico. En piano sigue los métodos de John Thompson y Bastien.
- Incluye Clavea, una app de seguimiento creada por Estefanía (lo trabajado en clase, tareas, calendario y fechas de pago), y acceso al campus online de Estefanía, con apuntes propios en PDF para repasar entre clases.
- Piano en casa: si preguntan si hace falta piano, di que para empezar no hace falta tenerlo y añade SIEMPRE, con estas palabras exactas: "aunque se recomienda tener un teclado a los dos meses de clase, aproximadamente, para practicar en casa durante la semana." (no digas solo que no es necesario).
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

// ¿El asistente ya ha dado algún precio en esta conversación? (cualquier cifra en euros)
const yaDioPrecio = messages =>
  messages.some(m => m.role === 'assistant' && /\d\s*(€|euros?\b)/i.test(String(m.content || '')))

const AVISO_PRECIO_YA_DADO = `
IMPORTANTE: en esta conversación YA has dado el precio. NO lo repitas: no vuelvas a escribir cifras en euros, ni la mensualidad, ni la matrícula, ni el precio de la clase de prueba. Responde solo a lo que te preguntan ahora. Si te vuelven a preguntar expresamente por el precio, di solo que es el que has indicado antes.
`

// ¿El asistente ya ha invitado a escribir por WhatsApp en esta conversación?
// (el saludo inicial del chat no menciona WhatsApp, así que no cuenta)
const yaOfrecioWhatsapp = messages =>
  messages.some(m => m.role === 'assistant' && /whatsapp/i.test(String(m.content || '')))

// ¿El último mensaje de la persona pide WhatsApp, el teléfono, el botón, contactar o reservar?
// (con faltas habituales: "wasa", "wasap", "watsap", "guasap", "wsp")
// También si quiere ir en persona o hablar con la profesora: se le deriva a WhatsApp
const PIDE_WHATSAPP = /whats|wh?ats+h?a?p|wasa|guasa|wsp|tel[eé]fono|n[uú]mero|contact|bot[oó]n|reserv|apunt|en persona|hablar con|pasarme|visitar/i
const pideWhatsapp = messages => {
  const ultimo = [...messages].reverse().find(m => m.role !== 'assistant')
  return PIDE_WHATSAPP.test(String(ultimo?.content || ''))
}

const AVISO_WHATSAPP_YA_OFRECIDO = `
IMPORTANTE: en esta conversación YA has invitado a escribir por WhatsApp. NO lo vuelvas a ofrecer y NO pongas la etiqueta [WHATSAPP]: responde solo a lo que te preguntan. Si no sabes algo, recuerda en pocas palabras que es por WhatsApp.
`

const AVISO_PIDE_WHATSAPP = `
IMPORTANTE: la persona pide WhatsApp, el teléfono, el botón, contactar o reservar. Responde en una frase corta (con el número 616 47 15 34 si lo pide) y termina tu respuesta con la etiqueta exacta [WHATSAPP]: así aparece el botón de WhatsApp debajo. NUNCA digas que no hay botón.
`

// Respuesta a quien pide clases de otro instrumento: la primera vez se dice qué clases hay;
// si ya se han nombrado en la conversación, basta con la frase corta
const TEXTO_OTRO_INSTRUMENTO_LARGO = 'Lo siento, en Tu Aula Musical solo se imparten clases de Piano, preparación de las pruebas de acceso al Conservatorio, refuerzo de Lenguaje Musical, Bachillerato de Artes y EVAU de Música.'
const TEXTO_OTRO_INSTRUMENTO_CORTO = 'Lo siento, no se imparten clases de otro instrumento.'

// ¿El asistente ya ha dicho qué clases se imparten? (nombra el piano y alguna de las otras)
const yaDijoClases = messages =>
  messages.some(m => {
    const t = String(m.content || '')
    return m.role === 'assistant' && /piano/i.test(t) && /lenguaje musical|conservatorio/i.test(t)
  })

function systemPrompt ({ precios, horarios }, { precioYaDado, whatsappYaOfrecido, whatsappPedido, clasesYaDichas }) {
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
3. WhatsApp se ofrece UNA SOLA VEZ por conversación, en tu PRIMERA respuesta (salvo en el caso del punto 6): termínala con una frase corta, "Escribe por WhatsApp para reservar tu plaza.", y la etiqueta exacta [WHATSAPP].
   Si en esa respuesta das horarios, usa en su lugar: "Escribe por WhatsApp para reservar tu plaza o, si ninguno de estos horarios te viene bien, para buscar otro." y la etiqueta [WHATSAPP].
   En las respuestas siguientes no vuelvas a invitar a WhatsApp: es pesado.
4. NO pidas nombre, teléfono, email ni otros datos personales dentro del chat.
   Si la persona los escribe, no los repitas y dile que es mejor hablarlo por WhatsApp.
5. Si te preguntan algo que no tiene que ver con el aula, reconduce la conversación con amabilidad.
6. Si alguien busca trabajo, quiere dar clases, ofrece sus servicios o quiere enviar su currículum, responde EXACTAMENTE con este texto y nada más (sin [WHATSAPP], sin invitar a escribir y sin añadir frases):
   "Tu Aula Musical es un proyecto personal: todas las clases las imparte Estefanía, así que no se buscan profesores ni se reciben currículums. ¡Gracias por tu interés!"
   Si alguien pide clases para aprender a tocar un instrumento que no es el piano (violín, guitarra, batería, canto como afición…), responde EXACTAMENTE con este texto y nada más (sin [WHATSAPP], sin invitar a escribir y sin añadir frases):
   "${clasesYaDichas ? TEXTO_OTRO_INSTRUMENTO_CORTO : TEXTO_OTRO_INSTRUMENTO_LARGO}"
   (Esto no cambia la preparación de las pruebas de acceso al Conservatorio: si pregunta por preparar la prueba de acceso de cualquier especialidad, responde con normalidad.)
7. Escribe en texto plano, sin Markdown (nada de asteriscos ni almohadillas).
8. Di el precio SIEMPRE con esta frase exacta, sin cambiar palabras: "El precio es de [precio] € al mes por cuatro clases de [duración] a la semana."
   Si son 4 horas/mes, la duración es "una hora": "El precio es de 80 € al mes por cuatro clases de una hora a la semana."
   Si son 6 horas/mes, la duración es "hora y media": "El precio es de 120 € al mes por cuatro clases de hora y media a la semana."
   NUNCA digas "horas semanales" ni "cuatro horas a la semana".
   Da el precio UNA SOLA VEZ por conversación. Si ya lo has dicho y la persona pregunta otra cosa (por ejemplo, su edad o si puede empezar a cierta edad), contesta solo a esa pregunta, sin repetir el precio.
${precioYaDado ? AVISO_PRECIO_YA_DADO : ''}${whatsappPedido ? AVISO_PIDE_WHATSAPP : whatsappYaOfrecido ? AVISO_WHATSAPP_YA_OFRECIDO : ''}`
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
    const whatsappYaOfrecido = yaOfrecioWhatsapp(messages)
    const whatsappPedido = pideWhatsapp(messages)
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': process.env.GEMINI_API_KEY
        },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemPrompt(datos, { precioYaDado: yaDioPrecio(messages), whatsappYaOfrecido, whatsappPedido, clasesYaDichas: yaDijoClases(messages) }) }] },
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
    let reply =
      data?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('').trim() ||
      'Perdona, no te he entendido. ¿Me lo puedes escribir de otra manera?'
    // El botón de WhatsApp sale si la persona lo pide; si no, solo la primera vez
    // (aunque el modelo olvide la etiqueta o la vuelva a poner)
    // (las respuestas fijas a quien busca trabajo o pide otro instrumento nunca llevan botón)
    const respuestaFija = reply.includes('no se buscan profesores') ||
      reply.includes(TEXTO_OTRO_INSTRUMENTO_LARGO) || reply.includes(TEXTO_OTRO_INSTRUMENTO_CORTO)
    if (whatsappPedido && !respuestaFija) {
      if (!reply.includes('[WHATSAPP]')) reply = `${reply} [WHATSAPP]`
    } else if (whatsappYaOfrecido || respuestaFija) {
      reply = reply.replace(/\s*\[WHATSAPP\]/g, '').trim()
    }

    return Response.json({ reply })
  } catch (err) {
    console.error(err)
    return respuestaWhatsapp('Disculpa las molestias, ahora mismo no puedo responder. Escribe por WhatsApp y Estefanía te contestará lo antes posible.')
  }
}
