# Bandida Nails: página + app de turnos

## Qué hay en la carpeta

| Archivo | Para qué sirve |
|---|---|
| `index.html` | La página que ven las clientas, con la reserva de turnos |
| `admin.html` | Tu panel: turnos, cargar turnos a mano, bloquear horarios y **Ajustes** |
| `config.js` | La conexión a Firebase y los valores iniciales. Después de configurar Firebase, todo se cambia desde el panel |
| `firestore.rules` | Reglas de seguridad de la base de datos (se pegan en Firebase) |
| `js/` | El funcionamiento de la página y las reservas (no hace falta tocarlo) |
| `apps-script/aviso-mail.gs` | El script que te manda un mail con cada reserva (se pega en Google Apps Script) |
| `manifest.webmanifest`, `sw.js`, `iconos/` | Lo que permite instalarla como app en el celular |
| `logo.png`, `logo-1024.png`, `fotos/` | Imágenes. `logo-1024.png` es el logo en alta calidad, sirve también para Instagram o carteles |

Usá **la cuenta de Google del salón** para todo: Firebase, Apps Script y GitHub.

## Paso 1: crear la base de datos (Firebase, gratis)

1. Entrá a https://console.firebase.google.com → **Agregar proyecto** → nombre `bandida-nails` → podés desactivar Google Analytics.
2. Menú **Compilación → Firestore Database → Crear base de datos** → ubicación `southamerica-east1 (São Paulo)` → **modo de producción**.
3. Menú **Compilación → Authentication → Comenzar**. En **Método de acceso** habilitá estos dos:
   - **Correo electrónico/contraseña** (para que vos entres al panel)
   - **Anónimo** (para que las clientas reserven sin crear cuenta y puedan ver la dirección después)
4. En **Authentication → Usuarios → Agregar usuario**: poné el mail del salón y una contraseña. Con esos datos vas a entrar al panel.
5. Copiá el **UID** de ese usuario (la columna "UID de usuario").
6. Abrí `firestore.rules`, reemplazá `PEGAR_TU_UID` por ese UID, copiá todo el archivo y pegalo en **Firestore Database → Reglas** → **Publicar**.
7. Andá a ⚙️ **Configuración del proyecto → Tus apps → ícono `</>` (Web)** → registrá la app (sin Hosting). Te muestra un bloque `firebaseConfig`: copiá `apiKey`, `authDomain`, `projectId` y `appId` en la parte `FIREBASE` de `config.js`.

## Paso 2: publicar en GitHub Pages (gratis)

1. Creá una cuenta en https://github.com.
2. Botón **+ → New repository** → nombre `bandida-nails` → **Public** → **Create repository**.
3. Hacé clic en **uploading an existing file** y arrastrá **todo el contenido** de esta carpeta, incluidas las carpetas `js`, `fotos`, `iconos` y `apps-script` → **Commit changes**.
4. En el repositorio: **Settings → Pages** → en "Branch" elegí `main` y `/ (root)` → **Save**.
5. Después de 1 o 2 minutos queda online en `https://TU-USUARIO.github.io/bandida-nails/`.
6. En Firebase → **Authentication → Configuración → Dominios autorizados** → **Agregar dominio** → `TU-USUARIO.github.io`.

## Paso 3: cargar tus datos desde el panel

Entrá a `https://TU-USUARIO.github.io/bandida-nails/admin.html` con tu mail y contraseña → pestaña **Ajustes**:
- **Dirección** 🔒: no aparece en la página. Solo la ve la clienta después de reservar, y va incluida en el mensaje de confirmación que le mandás por WhatsApp desde el panel.
- WhatsApp, Instagram, ciudad y zona.
- Días y horarios de atención.
- Servicios: nombre, descripción, precio (si lo dejás vacío no se muestra) y duración. Podés agregar y quitar servicios.

Tocá **Guardar cambios** y ya se ven en la página. No hace falta volver a subir nada.

## Paso 4: aviso por mail de cada reserva (gratis)

1. Entrá a https://script.google.com con la cuenta del salón → **Nuevo proyecto**.
2. Borrá lo que aparece en el editor, pegá todo el contenido de `apps-script/aviso-mail.gs` y completá:
   - `PROYECTO_FIREBASE`: el mismo `projectId` de `config.js`
   - `LINK_PANEL`: el link a tu `admin.html`
3. Guardá (ícono de disquete). Arriba, en la lista de funciones, elegí `probarMail` → **Ejecutar** → aceptá los permisos que pide Google (en "Google no verificó esta app" tocá *Configuración avanzada → Ir al proyecto*). Te tiene que llegar un mail de prueba.
4. **Implementar → Nueva implementación** → tipo (⚙️) **Aplicación web**:
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquier usuario**
   → **Implementar** → copiá la **URL de la aplicación web** (termina en `/exec`).
5. Pegá esa URL en `avisoMail` dentro de `config.js` y volvé a subir `config.js` a GitHub (**Add file → Upload files**).

Si después cambiás el script, usá **Implementar → Gestionar implementaciones → editar (lápiz) → Versión: Nueva versión**, así la URL sigue siendo la misma.

Antes de mandar el mail, el script comprueba en Firebase que el turno exista de verdad, y tiene un tope de 30 mails por hora. Así nadie puede llenarte la casilla con avisos falsos.

## Paso 5: instalar la app

- **Android (Chrome):** abrí el link → menú ⋮ → **Instalar app** o **Agregar a la pantalla principal**.
- **iPhone (Safari):** abrí el link → botón Compartir → **Agregar a inicio**.
- Tu panel está en `.../admin.html`. Guardalo en favoritos o agregalo a la pantalla principal.

## Cómo funciona

- La clienta elige servicio → día → horario → deja nombre y WhatsApp. El turno queda guardado y esos horarios se bloquean según la duración del servicio, así que nadie más los puede tomar.
- Al terminar ve la dirección con un link a Google Maps, y un botón para avisarte por WhatsApp.
- A vos te llega un mail con los datos del turno (paso 4).
- En el panel ves los próximos turnos. Con **WhatsApp** le mandás la confirmación ya escrita, con la dirección. **Confirmar** lo marca como confirmado y **Cancelar** libera el horario.

## Limitaciones

- Los avisos por mail tienen un límite de Google de 100 por día, más que suficiente para un salón.
- Cualquiera puede reservar sin crear cuenta, y quien reserva ve la dirección. Si aparecen reservas falsas, se cancelan desde el panel.
