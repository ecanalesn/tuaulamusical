<template>
  <div class="home">
            <!-- Hero Section -->
            <section class="home-hero-section">
              <div class="hero-image">
                <img src="/images/hero-cover.jpg" alt="Partitura abierta sobre un piano en Tu Aula Musical, Córdoba" width="1920" height="1280" class="hero-img" fetchpriority="high" loading="eager">
                <div class="hero-text">
                  <h1 class="hero-title">Tu Aula Musical</h1>
                  <h2 class="hero-services">Clases individuales de piano, para niños/as desde 4 años y adultos, y preparación de las pruebas de acceso al Conservatorio en Córdoba.</h2>
                  <p class="hero-result">
                    <i class="fas fa-award" aria-hidden="true"></i>
                    Desde 2012, 100 % de aprobados en las pruebas de acceso a Enseñanzas Básicas y Profesionales
                  </p>
                  <p class="hero-price">
                    <strong>Desde 20 €/hora</strong><span v-if="freeSlotsCount"> · {{ freeSlotsText }}</span>
                  </p>
                  <p class="hero-trial">Clase de prueba: 30 €, que se descuenta de la primera mensualidad</p>
                  <div class="hero-actions">
                    <a href="#pricing" class="hero-btn hero-btn-primary" @click.prevent="scrollToSection('pricing')">Ver precios</a>
                    <a :href="whatsappUrl" class="hero-btn hero-btn-whatsapp" target="_blank" rel="noopener noreferrer" @click="trackWhatsApp">
                      <i class="fab fa-whatsapp" aria-hidden="true"></i> Escríbeme por WhatsApp
                    </a>
                  </div>
                  <a :href="mapsUrl" class="hero-location" target="_blank" rel="noopener noreferrer">
                    <i class="fas fa-map-marker-alt" aria-hidden="true"></i> En Plaza de Andalucía, Córdoba
                  </a>
                </div>
              </div>
            </section>

    <!-- Clases -->
    <section class="clases-section wow fadeInUp" id="clases">
      <div class="container">
        <div class="clases-creativas-section">
          <h2 class="clases-title">Clases</h2>
          <div :class="['clases-grid', { 'show-all': showAllClasses }]">
            <div class="clase-card">
              <router-link to="/piano" class="clase-link">
                <span class="clase-kicker">Instrumento</span>
                <h3>Piano</h3>
                <p>Desde cero o para mejorar tu nivel. Niños/as desde 4 años y adultos.</p>
                <span class="clase-more">Ver clase <span aria-hidden="true">→</span></span>
              </router-link>
            </div>
            <div class="clase-card">
              <router-link to="/pruebas-acceso-conservatorio-profesional" class="clase-link">
                <span class="clase-kicker">Pruebas de acceso</span>
                <h3>Enseñanzas Básicas y Profesionales</h3>
                <p>Cualquier instrumento, Educación Vocal, Canto o Piano.</p>
                <span class="clase-more">Ver clase <span aria-hidden="true">→</span></span>
              </router-link>
            </div>
            <div class="clase-card clase-card-extra">
              <router-link to="/pruebas-acceso-conservatorio-superior" class="clase-link">
                <span class="clase-kicker">Pruebas de acceso</span>
                <h3>Enseñanzas Superiores</h3>
                <p>Análisis, lectura a primera vista, piano o Flamencología.</p>
                <span class="clase-more">Ver clase <span aria-hidden="true">→</span></span>
              </router-link>
            </div>
            <div class="clase-card clase-card-extra">
              <router-link to="/lenguaje-musical" class="clase-link">
                <span class="clase-kicker">Clases de refuerzo</span>
                <h3>Lenguaje Musical</h3>
                <p>Teoría, dictado, ritmo y entonación.</p>
                <span class="clase-more">Ver clase <span aria-hidden="true">→</span></span>
              </router-link>
            </div>
            <div class="clase-card clase-card-extra">
              <router-link to="/bachillerato-artes-evau" class="clase-link">
                <span class="clase-kicker">Clases de refuerzo</span>
                <h3>Bachillerato de Artes y EVAU</h3>
                <p>EVAU (opción Música) y asignaturas de Bachillerato.</p>
                <span class="clase-more">Ver clase <span aria-hidden="true">→</span></span>
              </router-link>
            </div>
          </div>
          <button v-if="!showAllClasses" type="button" class="clases-more-btn" @click="showAllClasses = true">
            Ver más clases <span aria-hidden="true">(3)</span> <i class="fas fa-chevron-down" aria-hidden="true"></i>
          </button>
        </div>
      </div>
    </section>

    <!-- Precios Section -->
    <section class="pricing-section wow fadeInUp" id="pricing">
      <div class="container">
        <div class="section-heading text-center">
        <h2>Precios</h2>
          <p class="section-description pricing-trial">
            <strong>¿Quieres probar?</strong> Clase de prueba por 30 €, que se descuenta de la primera mensualidad.
          </p>
          <p v-if="freeSlotsCount" class="pricing-slots">
            <i class="fas fa-clock" aria-hidden="true"></i>
            {{ freeSlotsTextCapitalized }} ·
            <a href="#horarios" @click.prevent="scrollToSection('horarios')">ver horarios</a>
          </p>
          <p class="pricing-updated">Precios actualizados a {{ updatedAt }}.</p>
        </div>

        <div class="pricing-grid">
          <div
            v-for="plan in pricingPlans"
            :key="plan.id"
            :class="['pricing-card', { 'featured': plan.featured, 'has-badge': plan.badge }]"
          >
            <div v-if="plan.featured" class="corner-ribbon" aria-label="Más popular">Más popular</div>
            <div v-if="plan.badge" class="card-badges">
              <div :class="['new-plan-badge', plan.badgeStyle ? 'badge-' + plan.badgeStyle : '']">{{ plan.badge }}</div>
            </div>
            <h3 class="card-title">{{ plan.name }}<span v-if="plan.subtitle" class="card-subtitle">{{ plan.subtitle }}</span></h3>
            <div v-if="plan.choiceLabel" class="choice-label">{{ plan.choiceLabel }}</div>
            <div class="card-price">
              <span class="price-amount">{{ plan.price }}€</span>
              <span class="price-hours">{{ plan.period }}</span>
              <span v-if="plan.additionalOption" class="price-option">{{ plan.additionalOption }}</span>
            </div>
            <ul class="card-features">
              <!-- En la portada, el resumen de 4 puntos; la lista completa está en /precios -->
              <li v-for="(feature, index) in (plan.summary || plan.features)" :key="index">
                <i class="fas fa-check"></i>
                <span v-if="typeof feature === 'object'" class="feature-text">{{ feature.text }}. <router-link :to="feature.link" class="feature-link">Info aquí</router-link></span>
                <template v-else>{{ feature }}</template>
              </li>
            </ul>
            <!-- Acción principal: reservar la clase de prueba de este plan; la información, como enlace -->
            <div class="card-actions">
              <a :href="trialUrlFor(plan)" class="card-trial-btn" target="_blank" rel="noopener noreferrer" @click="trackTrialClick(plan)">
                <i class="fab fa-whatsapp" aria-hidden="true"></i> Reservar clase de prueba
              </a>
              <router-link :to="plan.link || '/contacto'" class="card-info-link">Más información</router-link>
            </div>
          </div>
        </div>

        <div class="pricing-cta">
          <router-link to="/precios" class="pricing-cta-link">Ver todos los detalles de los precios</router-link>
        </div>
              </div>
    </section>

    <!-- Horarios disponibles -->
    <section v-if="scheduleSlots.length" class="schedule-section wow fadeInUp" id="horarios">
      <div class="container">
        <div class="schedule-panel">
          <div class="schedule-header">
            <h2>Horarios disponibles</h2>
            <p>
              Si ninguna hora te encaja, escríbeme y buscamos otra opción.
            </p>
            <p class="schedule-updated">Horarios actualizados a {{ updatedAt }}.</p>
          </div>

          <div class="schedule-rows">
            <div v-for="slot in scheduleSlots" :key="slot.day" class="schedule-row">
              <span class="schedule-day">{{ slot.day }}</span>
              <div class="schedule-hours">
                <span v-for="hour in slot.hours" :key="hour" class="schedule-hour">
                  <i class="fas fa-clock"></i> {{ hour }}
                </span>
              </div>
            </div>
          </div>

          <div class="schedule-cta">
            <router-link to="/contacto" class="btn-schedule">Contactar</router-link>
          </div>
        </div>
      </div>
    </section>

    <!-- El Aula -->
    <section class="aula-section wow fadeInUp" id="el-aula">
      <div class="container">
        <div class="aula-header">
          <h2 class="aula-title">El Aula</h2>
          <div class="aula-body">
          <div class="aula-description">
            <p>Soy Estefanía, licenciada en Flamencología, Máster en Formación del Profesorado de ESO y Bachillerato, FP e Idiomas, pianista profesional y cantante. Desde 2012 imparto clases de piano, preparo pruebas de acceso al Conservatorio, desde Enseñanzas Básicas hasta Superiores, y ofrezco refuerzo de asignaturas de música como Lenguaje Musical, Análisis Musical o las de Bachillerato de Artes.</p>
            <p>Las clases son individuales y presenciales, en mi aula de Córdoba. Adapto cada clase a tu nivel, a tu ritmo y a tu objetivo: aprender a tocar, aprobar una prueba de acceso o sacar adelante una asignatura.</p>
            <p>En piano sigo los métodos de John Thompson y Bastien, organizados en cinco niveles, y elijo el más adecuado según tu edad y tu nivel. Para los niños y niñas de 4 a 12 años he creado además mi propio método, <em>Aprendiendo música con Allegretto</em>: <router-link to="/#aprendiendo-musica" class="aula-link">te lo cuento más abajo</router-link>.</p>
            <p>Además, tienes acceso a la plataforma con <strong class="aula-highlight">apuntes propios en PDF</strong>, contenido extra para repasar a tu ritmo entre clase y clase. Y he desarrollado yo misma <strong class="aula-highlight">Clavea, una app de seguimiento</strong> para que cada alumno/a siga su progreso desde el móvil: lo trabajado en clase, las tareas, el calendario anual y las fechas de pago. Solo tú y tu familia veis tu información.</p>
          </div>
          <figure class="aula-photo">
            <img src="/images/aula/aula-piano.webp" alt="Aula de Tu Aula Musical en Plaza de Andalucía, Córdoba, con piano vertical" width="878" height="723" loading="lazy" decoding="async">
          </figure>
          </div>
        </div>
      </div>
    </section>

    <!-- Aprendiendo música con Allegretto -->
    <section class="allegretto-section wow fadeInUp" id="aprendiendo-musica">
      <div class="container">
        <div class="allegretto-panel">
          <span class="allegretto-kicker">Método propio para niños y niñas</span>
          <h2 class="allegretto-title">Aprendiendo música con Allegretto</h2>
          <p class="allegretto-text">
            He creado <em>Aprendiendo música</em>, mi propia colección de cuatro libros para que los niños y niñas de 4 a 12 años descubran la música de forma divertida. Les acompaña Allegretto, un zorrito músico que crece con ellos: empieza tocando el xilófono y termina tocando el piano sobre un escenario.
          </p>
          <AllegrettoBooks />
          <div class="allegretto-cta">
            <router-link to="/piano#clases-ninos" class="btn-schedule">Clases para niños/as</router-link>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script>
import { setPageMeta } from '@/utils/seo'
import { track } from '@/utils/track'
import { currentMonthYear } from '@/utils/date'
import { WHATSAPP_URL, whatsappTrialUrlFor } from '@/utils/whatsapp'
import AllegrettoBooks from '@/components/AllegrettoBooks.vue'

const APP_FEATURE = 'Incluye Clavea, mi app de seguimiento de clases'

export default {
  name: 'Home',
  components: { AllegrettoBooks },
  data() {
    return {
      pricingPlans: [],
      scheduleSlots: [],
      pricingObserver: null,
      updatedAt: currentMonthYear(),
      whatsappUrl: WHATSAPP_URL,
      // Móvil: solo las dos clases principales hasta pulsar "Ver más clases"
      showAllClasses: false,
      // Misma dirección que en el pie y en Contacto
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Plaza de Andalucía, 7, 14013 Córdoba')
    }
  },
  computed: {
    // Número de huecos libres según schedule.json (se actualiza solo al cambiar los horarios)
    freeSlotsCount() {
      return this.scheduleSlots.reduce((total, slot) => total + (slot.hours ? slot.hours.length : 0), 0)
    },
    freeSlotsText() {
      return this.freeSlotsCount === 1
        ? 'queda 1 horario libre'
        : `quedan ${this.freeSlotsCount} horarios libres`
    },
    freeSlotsTextCapitalized() {
      return this.freeSlotsText.charAt(0).toUpperCase() + this.freeSlotsText.slice(1)
    }
  },
  created() {
    setPageMeta(
      'Clases de piano y preparación a las pruebas de acceso al Conservatorio en Córdoba | Tu Aula Musical',
      'Clases individuales de piano en Córdoba para niños/as desde 4 años, jóvenes y adultos, y preparación a las pruebas de acceso al Conservatorio. También Lenguaje Musical, Bachillerato de Artes y EVAU.'
    )
  },
  mounted() {
    // Initialize WOW.js for animations
    if (typeof window !== 'undefined' && window.WOW) {
      new window.WOW().init()
    }
    // Carga dinámica desde JSON público
    fetch('/data/pricing.json')
      .then(r => r.json())
      // Los planes con listed: false solo se muestran en la página de su clase
      .then(data => { this.pricingPlans = data.filter(plan => plan.listed !== false && plan.showOnHome !== false) })
      .catch(() => {
        // fallback mínimo por si falla la carga
        this.pricingPlans = [
          { id: 1, link: '/piano', name: 'Piano', subtitle: 'Desde iniciación · niños/as y adultos', price: 80, period: '4 horas/mes · 20€/hora', featured: true, features: ['Matrícula 15 €: incluye un libro de piano y un libro de iniciación al Lenguaje Musical', { text: 'Niños/as de 4 a 12 años: libro de piano y libro de Aprendiendo música con Allegretto', link: '/piano#clases-ninos' }, 'Clases individuales de Piano de una hora a la semana', 'Incluye iniciación al Lenguaje Musical', 'Desde nivel inicial hasta avanzado', 'Para niños/as, adolescentes o adultos', { text: 'Clases de refuerzo de Lenguaje Musical de Enseñanzas Profesionales disponibles', link: '/lenguaje-musical' }, 'Incluye mi app de seguimiento de clases'] },
          { id: 2, link: '/pruebas-acceso-conservatorio-profesional', name: 'Preparación a las pruebas de acceso al Conservatorio', subtitle: 'Enseñanzas Básicas y Profesionales', price: 120, period: '6 horas/mes · 20€/hora', featured: false, badge: '100 % de aprobados', features: ['Matrícula: 20€ (Básicas) / 35€ (Profesionales), incluye uno o dos libros físicos propios según la preparación', 'Clases individuales de la preparación elegida de una hora y media a la semana', 'También en 4 horas/mes: 80 €/mes', 'Opciones: pruebas de acceso a Enseñanzas Básicas de cualquier especialidad instrumental, pruebas de acceso a 3.º de Enseñanzas Básicas de Educación Vocal o pruebas de acceso a Enseñanzas Profesionales de Canto o Piano', 'Recomendable para niños/as de 8 a 16 años', 'Acceso a la plataforma con dos libros online gratuitos (2.º y 3.er mes)', APP_FEATURE] }
        ]
      })

    // Horarios libres: en un JSON aparte para poder cambiarlos sin tocar el código
    fetch('/data/schedule.json')
      .then(r => r.json())
      .then(data => { this.scheduleSlots = data })
      .catch(() => { this.scheduleSlots = [] })

    this.observePricingSection()
  },
  beforeUnmount() {
    if (this.pricingObserver) {
      this.pricingObserver.disconnect()
    }
  },
  methods: {
    // Desplazamiento suave a una sección de la portada (Precios, Horarios)
    scrollToSection(id) {
      const target = document.getElementById(id)
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' })
      if (id === 'pricing') track('hero_prices_click', { origin: 'Home' })
    },
    // Nombre de la clase para el mensaje de WhatsApp de la clase de prueba
    trialLabel(plan) {
      return plan.id === 1 ? 'piano' : `${plan.name.toLowerCase()}${plan.subtitle ? ' (' + plan.subtitle + ')' : ''}`
    },
    trialUrlFor(plan) {
      return whatsappTrialUrlFor(this.trialLabel(plan))
    },
    trackTrialClick(plan) {
      track('whatsapp_click', { origin: 'Home precios: clase de prueba', plan: plan.name, plan_id: plan.id })
    },
    trackWhatsApp() {
      track('whatsapp_click', { origin: 'Home hero' })
    },
    observePricingSection() {
      if (typeof window === 'undefined' || !('IntersectionObserver' in window)) return

      const target = document.getElementById('pricing')
      if (!target) return

      this.pricingObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            track('pricing_view', { origin: 'Home' })
            this.pricingObserver.disconnect()
          }
        })
      }, { threshold: 0.3 })

      this.pricingObserver.observe(target)
    }
  }
}
</script>

<style>
@import '../assets/css/home.css';
@import '../assets/css/pricing.css';
</style>
