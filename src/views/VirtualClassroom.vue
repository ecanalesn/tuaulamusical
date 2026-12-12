<template>
  <div class="virtual-classroom-page">
    <section class="hero-section">
      <div class="hero-banner">
        <h1>Acceso alumnos</h1>
      </div>
    </section>

    <section class="content-section">
      <div class="container">
        <div class="virtual-classroom-container">
          <div class="classroom-info">
            <h1>Tu material y tu seguimiento</h1>

            <p>Esta zona es para quienes ya son alumnos y alumnas de Tu Aula Musical. Las clases son presenciales, en Córdoba; desde aquí accedes a tus apuntes propios en PDF, contenido extra para repasar a tu ritmo entre clase y clase, y a Clavea, tu app de seguimiento de clases.</p>

            <p>Todo el contenido está organizado por niveles y asignaturas, para que encuentres fácilmente lo que necesitas en cada etapa de tu curso y puedas descargarlo cuando quieras.</p>
            
            <div class="access-options access-options-two">
              <div class="access-card">
                <div class="card-icon">
                  <i class="fas fa-book-open" aria-hidden="true"></i>
                </div>
                <h3>Apuntes y material</h3>
                <p>Consulta tus cursos y descarga tus apuntes en PDF.</p>
                <a href="https://campus.tuaulamusical.com" target="_blank" rel="noopener noreferrer" class="btn-access">
                  Entrar
                </a>
              </div>
              <div class="access-card">
                <div class="card-icon">
                  <i class="fas fa-mobile-alt" aria-hidden="true"></i>
                </div>
                <h3>Clavea</h3>
                <p class="access-card-subtitle">App de seguimiento de clases</p>
                <p>Lo trabajado en clase, tus tareas, el calendario anual y tus fechas de pago, desde el móvil.</p>
                <a href="https://clavea.tuaulamusical.com" target="_blank" rel="noopener noreferrer" class="btn-access">
                  Entrar
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script>
import { setPageMeta } from '@/utils/seo'

export default {
  name: 'VirtualClassroom',
  created() {
    setPageMeta(
      'Acceso alumnos | Tu Aula Musical',
      'Acceso para alumnos y alumnas de Tu Aula Musical: apuntes y material en PDF y Clavea, la app de seguimiento de clases.'
    )
  }
}
</script>

<style>
@import '../assets/css/virtual-classroom.css';
</style>