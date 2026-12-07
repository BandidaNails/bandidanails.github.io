import {
  configurado, diasHabiles, ocupadosDelDia, horariosLibres, reservar, aHora, fechaLinda, duracionTexto, leerDireccion
} from "./agenda.js";

const $ = s => document.querySelector(s);
const estado = { servicio: null, fecha: null, inicio: null };

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const waLink = texto => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(texto)}`;

export function iniciarReserva() {
  if (!configurado) {
    $("#reserva").innerHTML = `<p class="r-aviso">La reserva online todavía no está activada.
      Escribinos por WhatsApp y coordinamos tu turno.</p>
      <div class="center"><a class="btn" href="${waLink("Hola! Quiero reservar un turno")}" target="_blank" rel="noopener">Reservar por WhatsApp</a></div>`;
    return;
  }
  pintarServicios();
  $("#r-form").addEventListener("submit", confirmar);
}

function chip(texto, activo, extra = "") {
  return `<button type="button" class="chip${activo ? " on" : ""}" ${extra}>${texto}</button>`;
}

function pintarServicios() {
  $("#r-servicios").innerHTML = CONFIG.servicios.map((s, i) =>
    chip(`${esc(s.n)}<small>${duracionTexto(s.min)}</small>`, estado.servicio === i, `data-i="${i}"`)).join("");
  $("#r-servicios").onclick = e => {
    const b = e.target.closest("[data-i]"); if (!b) return;
    estado.servicio = +b.dataset.i; estado.inicio = null;
    pintarServicios(); pintarDias();
  };
}

function pintarDias() {
  $("#r-paso-dia").hidden = false;
  $("#r-dias").innerHTML = diasHabiles().map(f => {
    const [dia, num, mes] = fechaLinda(f).split(" ");
    return chip(`<small>${dia.slice(0, 3)}</small>${num}<small>${mes}</small>`, estado.fecha === f, `data-f="${f}"`);
  }).join("");
  $("#r-dias").onclick = e => {
    const b = e.target.closest("[data-f]"); if (!b) return;
    estado.fecha = b.dataset.f; estado.inicio = null;
    pintarDias(); pintarHoras();
  };
  if (estado.fecha) pintarHoras();
}

async function pintarHoras() {
  const cont = $("#r-horas");
  $("#r-paso-hora").hidden = false;
  $("#r-paso-datos").hidden = true;
  cont.innerHTML = `<p class="r-aviso">Buscando horarios…</p>`;
  const pedido = `${estado.servicio}|${estado.fecha}`;
  try {
    const ocupados = await ocupadosDelDia(estado.fecha);
    if (pedido !== `${estado.servicio}|${estado.fecha}`) return; // cambió la selección mientras cargaba
    const libres = horariosLibres(estado.fecha, CONFIG.servicios[estado.servicio].min, ocupados);
    cont.innerHTML = libres.length
      ? libres.map(t => chip(aHora(t), estado.inicio === t, `data-t="${t}"`)).join("")
      : `<p class="r-aviso">No quedan horarios para ese día. Probá con otro.</p>`;
  } catch (err) {
    console.error(err);
    cont.innerHTML = `<p class="r-aviso">No pudimos cargar los horarios. Revisá tu conexión e intentá de nuevo.</p>`;
  }
  cont.onclick = e => {
    const b = e.target.closest("[data-t]"); if (!b) return;
    estado.inicio = +b.dataset.t;
    cont.querySelectorAll(".chip").forEach(c => c.classList.toggle("on", c === b));
    $("#r-error").textContent = "";
    $("#r-paso-datos").hidden = false;
    $("#r-resumen").textContent =
      `${CONFIG.servicios[estado.servicio].n} · ${fechaLinda(estado.fecha)} · ${aHora(estado.inicio)} hs`;
    $("#r-paso-datos").scrollIntoView({ behavior: "smooth", block: "nearest" });
  };
}

// Manda el aviso al script de Google; si falla no afecta la reserva.
function avisarPorMail(datos) {
  if (!CONFIG.avisoMail) return;
  fetch(CONFIG.avisoMail, { method: "POST", mode: "no-cors", body: JSON.stringify(datos), keepalive: true })
    .catch(err => console.warn("No se pudo enviar el aviso por mail", err));
}

async function confirmar(e) {
  e.preventDefault();
  const f = e.target, btn = f.querySelector("button[type=submit]"), err = $("#r-error");
  const nombre = f.nombre.value.trim(), telefono = f.telefono.value.trim(), nota = f.nota.value.trim();
  err.textContent = "";
  if (nombre.length < 2) return (err.textContent = "Escribí tu nombre.");
  if (telefono.replace(/\D/g, "").length < 8) return (err.textContent = "Revisá tu número de WhatsApp.");
  btn.disabled = true; btn.textContent = "Reservando…";
  const s = CONFIG.servicios[estado.servicio], hora = aHora(estado.inicio);
  try {
    const id = await reservar({
      servicio: s.n, duracion: s.min, fecha: estado.fecha, inicio: estado.inicio, nombre, telefono, nota
    });
    avisarPorMail({ id, servicio: s.n, fecha: estado.fecha, hora, nombre, telefono, nota });
    const direccion = await leerDireccion();
    const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${direccion}, ${CONFIG.ciudad}, Argentina`)}`;
    const texto = `Hola! Soy ${nombre}. Reservé un turno de ${s.n} para el ${fechaLinda(estado.fecha)} a las ${hora} hs.`;
    $("#reserva").innerHTML = `<div class="r-ok">
      <h3>¡Turno reservado!</h3>
      <p>${esc(s.n)}<br><strong>${fechaLinda(estado.fecha)} · ${hora} hs</strong></p>
      ${direccion ? `<p class="r-dir">📍 ${esc(direccion)} · ${esc(CONFIG.ciudad)}<br>
        <a href="${maps}" target="_blank" rel="noopener">Ver en Google Maps →</a></p>` : ""}
      <p class="r-aviso">Avisanos por WhatsApp así te confirmamos.</p>
      <a class="btn" href="${waLink(texto)}" target="_blank" rel="noopener">Avisar por WhatsApp</a>
    </div>`;
    // el formulario se achica al mostrar la confirmación: llevar la vista hasta el cartel
    $("#reserva").scrollIntoView({ behavior: "smooth", block: "center" });
  } catch (e2) {
    console.error(e2);
    btn.disabled = false; btn.textContent = "Confirmar turno";
    err.textContent = "Ese horario se acaba de ocupar o hubo un error de conexión. Elegí otro horario.";
    pintarHoras();
  }
}
