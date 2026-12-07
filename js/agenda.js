// Conexión a Firebase, ajustes y cálculo de horarios. Usa CONFIG y FIREBASE de config.js.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, signInAnonymously } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore, collection, doc, query, where, getDocs, getDoc, setDoc, writeBatch, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

export const configurado = !String(FIREBASE.projectId).includes("PEGAR_AQUI");
export const app = configurado ? initializeApp(FIREBASE) : null;
export const db = configurado ? getFirestore(app) : null;
export const auth = configurado ? getAuth(app) : null;

// ---------- Ajustes editables desde el panel ----------
// Campos públicos que se guardan en Firestore (ajustes/publico)
export const CAMPOS_PUBLICOS = ["whatsapp", "instagram", "ciudad", "zona", "agenda", "servicios"];
const CACHE_AJUSTES = "bandida-ajustes";

// Trae los ajustes del panel y los aplica sobre CONFIG. Si no hay conexión,
// usa los últimos guardados en el teléfono; si nunca hubo, los de config.js.
export async function cargarAjustes() {
  try {
    const guardado = localStorage.getItem(CACHE_AJUSTES);
    if (guardado) Object.assign(CONFIG, JSON.parse(guardado));
  } catch {}
  if (!configurado) return;
  try {
    const snap = await getDoc(doc(db, "ajustes", "publico"));
    if (snap.exists()) {
      const datos = {};
      for (const k of CAMPOS_PUBLICOS) if (snap.data()[k] !== undefined) datos[k] = snap.data()[k];
      Object.assign(CONFIG, datos);
      localStorage.setItem(CACHE_AJUSTES, JSON.stringify(datos));
    }
  } catch (err) {
    console.warn("No se pudieron cargar los ajustes; se usan los guardados", err);
  }
}

export async function guardarAjustes(publico, privado) {
  await setDoc(doc(db, "ajustes", "publico"), publico);
  await setDoc(doc(db, "ajustes", "privado"), privado);
  Object.assign(CONFIG, publico);
  localStorage.setItem(CACHE_AJUSTES, JSON.stringify(publico));
}

// Dirección: solo la pueden leer vos y quien ya reservó un turno
export async function leerDireccion() {
  try {
    const snap = await getDoc(doc(db, "ajustes", "privado"));
    return snap.exists() ? snap.data().direccion || "" : "";
  } catch { return ""; }
}

// ---------- Fechas y horarios ----------
export const aMin = h => { const [a, b] = h.split(":").map(Number); return a * 60 + b; };
export const aHora = m => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
export const fechaISO = d =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const slotId = (fecha, min) => `${fecha}_${aHora(min).replace(":", "")}`;
export const duracionTexto = m => m % 60 ? `${Math.floor(m / 60) ? Math.floor(m / 60) + " h " : ""}${m % 60} min` : `${m / 60} h`;

export const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
export function fechaLinda(fecha) {
  const d = new Date(fecha + "T00:00");
  return `${DIAS[d.getDay()]} ${d.getDate()} ${MESES[d.getMonth()]}`;
}

const rangoDe = dia => CONFIG.agenda[dia] || CONFIG.agenda[String(dia)];

// Horarios agrupados para mostrar: [["Lunes a sábado", "8:00 – 20:00"], ["Domingo", "Cerrado"]]
export function horariosTexto() {
  const sinCero = h => h.replace(/^0/, "");
  const orden = [1, 2, 3, 4, 5, 6, 0];
  const grupos = [];
  for (const d of orden) {
    const r = rangoDe(d), txt = r ? `${sinCero(r[0])} – ${sinCero(r[1])}` : "Cerrado";
    const ult = grupos.at(-1);
    if (ult && ult.txt === txt && orden.indexOf(ult.hasta) === orden.indexOf(d) - 1) ult.hasta = d;
    else grupos.push({ desde: d, hasta: d, txt });
  }
  const may = s => s[0].toUpperCase() + s.slice(1);
  return grupos.map(g => [
    g.desde === g.hasta ? may(DIAS[g.desde])
      : `${may(DIAS[g.desde])} ${orden.indexOf(g.hasta) - orden.indexOf(g.desde) === 1 ? "y" : "a"} ${DIAS[g.hasta]}`, g.txt
  ]);
}

// Bloques de agenda (cada CONFIG.intervalo) que ocupa un turno
export function bloques(inicio, duracion) {
  const out = [];
  for (let t = inicio; t < inicio + duracion; t += CONFIG.intervalo) out.push(t);
  return out;
}

// Días en que se puede reservar, desde hoy hasta CONFIG.diasAdelante
export function diasHabiles() {
  const out = [], hoy = new Date();
  for (let i = 0; i <= CONFIG.diasAdelante; i++) {
    const d = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + i);
    if (rangoDe(d.getDay())) out.push(fechaISO(d));
  }
  return out;
}

// Horarios ocupados de un día (Set de minutos)
export async function ocupadosDelDia(fecha) {
  const snap = await getDocs(query(collection(db, "ocupados"), where("fecha", "==", fecha)));
  return new Set(snap.docs.map(d => aMin(d.data().hora)));
}

// Horarios de inicio libres para un servicio de "duracion" minutos
export function horariosLibres(fecha, duracion, ocupados) {
  const rango = rangoDe(new Date(fecha + "T00:00").getDay());
  if (!rango) return [];
  const [abre, cierra] = rango.map(aMin);
  const ahora = new Date();
  const minimo = fecha === fechaISO(ahora)
    ? ahora.getHours() * 60 + ahora.getMinutes() + CONFIG.anticipacionMin : -1;
  const libres = [];
  for (let t = abre; t + duracion <= cierra; t += CONFIG.intervalo) {
    if (t < minimo) continue;
    if (bloques(t, duracion).every(b => !ocupados.has(b))) libres.push(t);
  }
  return libres;
}

// Guarda el turno y bloquea sus horarios en una sola operación.
// Si otra persona tomó el horario un segundo antes, Firestore la rechaza.
// La clienta entra como "anónima" (sin crear cuenta) para poder ver la dirección después.
export async function reservar({ servicio, duracion, fecha, inicio, nombre, telefono, nota }) {
  const user = auth.currentUser || (await signInAnonymously(auth)).user;
  const batch = writeBatch(db);
  const turnoRef = doc(collection(db, "turnos"));
  batch.set(turnoRef, {
    servicio, duracion, fecha, hora: aHora(inicio), nombre, telefono, nota: nota || "",
    estado: "pendiente", uid: user.uid, creado: serverTimestamp()
  });
  for (const b of bloques(inicio, duracion)) {
    batch.set(doc(db, "ocupados", slotId(fecha, b)), { fecha, hora: aHora(b), turno: turnoRef.id });
  }
  batch.set(doc(db, "clientes", user.uid), { turno: turnoRef.id });
  await batch.commit();
  return turnoRef.id;
}
