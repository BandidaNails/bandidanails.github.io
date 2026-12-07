/**
 * Aviso por mail de turnos nuevos — Bandida Nails
 * Se pega en https://script.google.com (ver LEEME.md, paso "Aviso por mail").
 * Te manda un mail a la cuenta de Google con la que publiques este script.
 */

// ID del proyecto de Firebase (el mismo "projectId" de config.js)
const PROYECTO_FIREBASE = "bandidanails-fc0ad";

// Link a tu panel (opcional, aparece en el mail)
const LINK_PANEL = "https://bandidanails.github.io/admin.html";

const MAX_POR_HORA = 30; // tope de mails por hora, por si alguien abusa

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    const corto = (v, n) => String(v || "").slice(0, n);
    const turno = {
      id: corto(d.id, 40), servicio: corto(d.servicio, 80), fecha: corto(d.fecha, 10),
      hora: corto(d.hora, 5), nombre: corto(d.nombre, 80), telefono: corto(d.telefono, 30), nota: corto(d.nota, 300)
    };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(turno.fecha) || !/^\d{2}:\d{2}$/.test(turno.hora)) return ok_();
    if (!turnoExiste_(turno)) return ok_();
    if (superaTope_()) return ok_();
    enviar_(turno);
  } catch (err) {
    console.error(err);
  }
  return ok_();
}

// Comprueba en Firebase que el horario esté realmente reservado por ese turno
function turnoExiste_(t) {
  const id = t.fecha + "_" + t.hora.replace(":", "");
  const url = "https://firestore.googleapis.com/v1/projects/" + PROYECTO_FIREBASE +
    "/databases/(default)/documents/ocupados/" + id;
  const r = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return false;
  const campos = JSON.parse(r.getContentText()).fields || {};
  return campos.turno && campos.turno.stringValue === t.id;
}

function superaTope_() {
  const cache = CacheService.getScriptCache();
  const n = Number(cache.get("mails") || 0) + 1;
  cache.put("mails", String(n), 3600);
  return n > MAX_POR_HORA;
}

function enviar_(t) {
  const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const tel = t.telefono.replace(/\D/g, "");
  const wa = "https://wa.me/" + (tel.indexOf("54") === 0 ? tel : "549" + tel.replace(/^0/, ""));
  const fecha = Utilities.formatDate(new Date(t.fecha + "T12:00:00"), "America/Argentina/Buenos_Aires", "dd/MM/yyyy");
  MailApp.sendEmail({
    to: Session.getEffectiveUser().getEmail(),
    subject: "💅 Nuevo turno: " + t.nombre + " — " + fecha + " " + t.hora + " hs",
    htmlBody:
      "<h2 style='margin:0 0 12px'>Nuevo turno reservado</h2>" +
      "<p><b>" + esc(t.servicio) + "</b><br>" + fecha + " a las " + esc(t.hora) + " hs</p>" +
      "<p>" + esc(t.nombre) + "<br>WhatsApp: <a href='" + wa + "'>" + esc(t.telefono) + "</a></p>" +
      (t.nota ? "<p>Nota: “" + esc(t.nota) + "”</p>" : "") +
      "<p><a href='" + LINK_PANEL + "'>Abrir el panel de turnos</a></p>"
  });
}

function ok_() {
  return ContentService.createTextOutput("ok");
}

// Para probar desde el editor: elegí "probarMail" y tocá Ejecutar.
// Te llega un mail de prueba (no revisa Firebase).
function probarMail() {
  enviar_({ id: "prueba", servicio: "Esmaltado Semipermanente", fecha: "2026-12-20", hora: "10:00",
    nombre: "Clienta de prueba", telefono: "1123456789", nota: "Esto es una prueba" });
}
