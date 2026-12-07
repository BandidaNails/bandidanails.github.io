// Arma la página con los ajustes (del panel, o los de config.js si todavía no hay).
import { cargarAjustes, horariosTexto } from "./agenda.js";
import { iniciarReserva } from "./reserva.js";

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function pintar() {
  const wa = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(CONFIG.mensajeWA)}`;
  document.querySelectorAll("[data-t]").forEach(el => { if (CONFIG[el.dataset.t]) el.textContent = CONFIG[el.dataset.t]; });
  document.querySelectorAll("[data-link]").forEach(el => {
    el.href = el.dataset.link === "wa" ? wa : CONFIG.instagram;
  });
  document.getElementById("servicios-grid").innerHTML = CONFIG.servicios.map(s =>
    `<div class="card"><h3>${esc(s.n)}</h3><p>${esc(s.d)}</p>
      ${s.p ? `<div class="price">${esc(s.p)}</div>` : ""}</div>`).join("");
  document.getElementById("hours").innerHTML = horariosTexto()
    .map(h => `<div><span>${h[0]}</span><span>${h[1]}</span></div>`).join("");
  document.getElementById("gallery").innerHTML = CONFIG.fotos.map((f, i) =>
    `<div class="ph"><img src="${esc(f)}" alt="Trabajo de uñas ${i + 1}" loading="lazy"></div>`).join("");
}

pintar();                // primero con lo que hay (rápido)
await cargarAjustes();   // después con lo último que guardaste en el panel
pintar();
iniciarReserva();
