// Enlaces de WhatsApp compartidos por el botón flotante, la portada y los precios
const WHATSAPP_NUMBER = '34616471534'

const whatsappLink = message => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`

export const WHATSAPP_URL = whatsappLink('Hola Estefanía, me gustaría obtener más información sobre las clases de música.')

// Desde el asistente de la web: el mensaje indica de dónde viene el contacto
export const WHATSAPP_CHAT_URL = whatsappLink('Hola Estefanía, vengo del chat de la web y me gustaría obtener información sobre las clases.')

// Reserva de clase de prueba de una clase concreta ("piano", "preparación a las pruebas de acceso…")
export const whatsappTrialUrlFor = classLabel =>
  whatsappLink(`Hola Estefanía, me gustaría reservar una clase de prueba de ${classLabel}.`)
