/* =====================================================
   Valores iniciales. Una vez configurado Firebase, todo esto
   (salvo FIREBASE) se cambia desde el panel → Ajustes, y lo
   que guardes ahí tiene prioridad sobre este archivo.
   ⚠ La dirección NO va acá (este archivo es público): se carga
   en el panel y solo la ven las clientas que reservaron.
   ===================================================== */
const CONFIG = {
  nombre: "BANDIDA NAILS",
  ciudad: "Rosario",
  zona: "Zona oeste",
  whatsapp: "5493412654562",        // con código de país, sin + ni espacios
  mensajeWA: "Hola! Quiero hacer una consulta",
  instagram: "https://www.instagram.com/ban.didanails/",

  // Días y horarios en que se toman turnos (0 = domingo ... 6 = sábado).
  // Si un día no está, ese día está cerrado.
  agenda: {
    1: ["08:00", "20:00"],
    2: ["08:00", "20:00"],
    3: ["08:00", "20:00"],
    4: ["08:00", "20:00"],
    5: ["08:00", "20:00"],
    6: ["08:00", "20:00"]
  },
  intervalo: 30,          // cada cuántos minutos puede arrancar un turno
  diasAdelante: 30,       // hasta cuántos días adelante se puede reservar
  anticipacionMin: 120,   // minutos mínimos de anticipación para reservar

  // p = precio (vacío = no se muestra), min = duración en minutos
  servicios: [
    { n: "Estética de Manos", d: "Limado, cutícula y esmaltado clásico.", p: "", min: 60 },
    { n: "Esmaltado Semipermanente", d: "Dura 2 a 3 semanas sin chipear.", p: "", min: 60 },
    { n: "Capping + Semipermanente", d: "Refuerzo en gel sobre tu uña natural con color de larga duración.", p: "", min: 90 },
    { n: "Nail Art", d: "Francesita, degradé y diseños personalizados. Traé tu referencia.", p: "", min: 90 },
    { n: "Esculpidas / Acrílico", d: "Extensión y diseño a medida.", p: "", min: 120 },
    { n: "Pedicura", d: "Tratamiento completo de pies con cutícula, limado y esmaltado prolijo.", p: "", min: 60 }
  ],

  fotos: ["fotos/trabajo1.jpg", "fotos/trabajo2.jpg", "fotos/trabajo3.jpg", "fotos/trabajo4.jpg"],

  // Link del script de Google que te avisa por mail cada reserva (ver LEEME.md).
  // Vacío = no se manda mail.
  avisoMail: "https://script.google.com/macros/s/AKfycbzU42jv_s4x47JeoAb3Gf6gqNFnyCLl48Kj3sA4JFTUB6gHiSaguQdx66twS2MMPxdU/exec"
};

/* Datos de Firebase: se copian desde la consola de Firebase
   (Configuración del proyecto → Tus apps → App web). Ver LEEME.md */
const FIREBASE = {
  apiKey: "AIzaSyApeiHonmfu5W2Wm-d_Ir9gnExbntwHJhM",
  authDomain: "bandidanails-fc0ad.firebaseapp.com",
  projectId: "bandidanails-fc0ad",
  appId: "1:435524594046:web:50f82acc91090803082b2f"
};
