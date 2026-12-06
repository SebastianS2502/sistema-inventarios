import {
  collection,
  addDoc,
  onSnapshot,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { db } from "./firebase-config.js";
import { $, escaparHtml, comprimirYSubirImagen } from "./utils.js";

// --- Local actual ---
const selectorLocal = $("selector-local");
const localTexto = $("local-actual-texto");

const localGuardado = localStorage.getItem("localActual") || "";
if (localGuardado) selectorLocal.value = localGuardado;
localTexto.textContent = selectorLocal.value || "Selecciona tu local";

selectorLocal.addEventListener("change", () => {
  const valor = selectorLocal.value;
  if (valor) localStorage.setItem("localActual", valor);
  else localStorage.removeItem("localActual");
  localTexto.textContent = valor || "Selecciona tu local";
  renderizarMisPedidos();
});

function localSeleccionado() {
  if (!selectorLocal.value) {
    alert("Primero selecciona tu local.");
    selectorLocal.focus();
    return null;
  }
  return selectorLocal.value;
}

// --- Modo Jefe: alternar entre bodega y local ---
if (localStorage.getItem("rol") === "jefe") {
  const btnIrBodega = $("btn-ir-bodega");
  btnIrBodega.classList.remove("hidden");
  btnIrBodega.addEventListener("click", () => {
    window.location.href = "bodega.html";
  });
}

// --- Pestañas ---
const tabs = Array.from(document.querySelectorAll("[data-tab]"));
const vistas = {
  catalogo: $("vista-catalogo"),
  "mis-pedidos": $("vista-mis-pedidos")
};

function activarTab(nombre) {
  for (const tab of tabs) {
    const activo = tab.dataset.tab === nombre;
    tab.setAttribute("aria-pressed", String(activo));
    tab.classList.toggle("bg-white", activo);
    tab.classList.toggle("text-slate-900", activo);
    tab.classList.toggle("shadow-sm", activo);
    tab.classList.toggle("text-slate-600", !activo);
  }
  for (const [clave, vista] of Object.entries(vistas)) {
    vista.classList.toggle("hidden", clave !== nombre);
  }
  $("barra-no-registrado").classList.toggle("hidden", nombre !== "catalogo");
}

tabs.forEach((tab) => {
  tab.addEventListener("click", () => activarTab(tab.dataset.tab));
});

// --- Aviso flotante ---
let toastTimer;
function mostrarToast(mensaje) {
  const toast = $("toast");
  toast.querySelector("div").textContent = mensaje;
  toast.classList.remove("opacity-0");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.add("opacity-0"), 2500);
}

// --- Modales ---
function abrirModal(id) {
  $(id).classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function cerrarModal(id) {
  $(id).classList.add("hidden");
  if (!document.querySelector('[id^="modal-"]:not(.hidden)')) {
    document.body.style.overflow = "";
  }
}

document.querySelectorAll("[data-cerrar]").forEach((el) => {
  el.addEventListener("click", () => cerrarModal(el.dataset.cerrar));
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  document.querySelectorAll('[id^="modal-"]:not(.hidden)').forEach((m) => cerrarModal(m.id));
});

// --- Catálogo en tiempo real ---
const lista = $("lista-zapatos");
const vacio = $("vacio");
const contador = $("contador");
const buscador = $("buscar-zapatos");
const filtroTalla = $("filtro-talla");

// Tallas 18 a 46 disponibles en el filtro.
for (let talla = 18; talla <= 46; talla++) {
  const opcion = document.createElement("option");
  opcion.value = String(talla);
  opcion.textContent = `Talla ${talla}`;
  filtroTalla.appendChild(opcion);
}

let todosLosZapatos = [];
let zapatoSeleccionado = null;
const zapatosPorId = new Map();

function normalizarTexto(texto) {
  return String(texto ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function filtrarZapatos() {
  const termino = normalizarTexto(buscador.value);
  const talla = filtroTalla.value;

  return todosLosZapatos.filter((zapato) => {
    const coincideTexto =
      !termino || normalizarTexto(`${zapato.marca || ""} ${zapato.color || ""}`).includes(termino);
    const coincideTalla = !talla || Number(zapato.tallas?.[talla]) > 0;
    return coincideTexto && coincideTalla;
  });
}

function tarjetaHtml(zapato) {
  const tallas = zapato.tallas || {};
  const entradas = Object.entries(tallas);
  const total = entradas.reduce((suma, [, cantidad]) => suma + (Number(cantidad) || 0), 0);

  const badges = entradas
    .map(([talla, cantidad]) => {
      const disponible = Number(cantidad) > 0;
      const clases = disponible
        ? "bg-slate-100 text-slate-700"
        : "bg-slate-50 text-slate-300 line-through";
      return `<span class="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium ${clases}">
                <span class="font-bold">${escaparHtml(talla)}</span>
                <span class="opacity-60">×</span>
                <span>${escaparHtml(cantidad)}</span>
              </span>`;
    })
    .join("");

  const foto = zapato.fotoUrl
    ? `<img src="${escaparHtml(zapato.fotoUrl)}" alt="Zapato ${escaparHtml(zapato.marca)}" loading="lazy" class="h-44 w-full object-cover bg-slate-200">`
    : `<div class="flex h-44 w-full items-center justify-center bg-slate-200 text-4xl">👟</div>`;

  const sinStock = total <= 0;

  return `
    <article class="overflow-hidden rounded-2xl bg-white shadow-sm">
      ${foto}
      <div class="space-y-3 p-4">
        <div>
          <h3 class="font-bold leading-tight">${escaparHtml(zapato.marca)}</h3>
          <p class="text-sm text-slate-500">${escaparHtml(zapato.color)}</p>
        </div>
        <div class="flex flex-wrap gap-1.5">${badges || '<span class="text-xs text-slate-400">Sin tallas</span>'}</div>
        <button
          type="button"
          data-pedir="${escaparHtml(zapato.id)}"
          ${sinStock ? "disabled" : ""}
          class="w-full rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition active:scale-[0.98] active:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          ${sinStock ? "Sin stock" : "Pedir"}
        </button>
      </div>
    </article>`;
}

function renderizarCatalogo() {
  const zapatosVisibles = filtrarZapatos();

  contador.textContent = String(zapatosVisibles.length);

  if (todosLosZapatos.length === 0) {
    vacio.textContent = "La bodega aún no ha subido zapatos.";
  } else if (zapatosVisibles.length === 0) {
    vacio.textContent = "No se encontraron zapatos con esa búsqueda o talla.";
  }
  vacio.classList.toggle("hidden", zapatosVisibles.length > 0);

  lista.querySelectorAll("article").forEach((el) => el.remove());
  const fragmento = document.createDocumentFragment();
  for (const zapato of zapatosVisibles) {
    const contenedor = document.createElement("div");
    contenedor.innerHTML = tarjetaHtml(zapato).trim();
    fragmento.appendChild(contenedor.firstElementChild);
  }
  lista.appendChild(fragmento);
}

// El filtrado es local: no se hacen consultas extra a Firestore.
buscador.addEventListener("input", renderizarCatalogo);
filtroTalla.addEventListener("change", renderizarCatalogo);

lista.addEventListener("click", (event) => {
  const boton = event.target.closest("[data-pedir]");
  if (!boton) return;
  const zapato = zapatosPorId.get(boton.dataset.pedir);
  if (zapato) abrirPedido(zapato);
});

onSnapshot(
  collection(db, "zapatos"),
  (snapshot) => {
    todosLosZapatos = snapshot.docs
      .map((doc) => ({ id: doc.id, ...doc.data() }))
      .filter((zapato) => zapato.activo !== false)
      .sort((a, b) => (b.creadoEn?.toMillis?.() || 0) - (a.creadoEn?.toMillis?.() || 0));

    zapatosPorId.clear();
    for (const zapato of todosLosZapatos) zapatosPorId.set(zapato.id, zapato);

    renderizarCatalogo();
    renderizarMisPedidos();
  },
  (error) => {
    console.error("Error escuchando zapatos:", error);
    vacio.textContent = "No se pudo cargar el catálogo. Revisa tu conexión.";
    vacio.classList.remove("hidden");
  }
);

// --- Mis pedidos en tiempo real ---
const listaMisPedidos = $("lista-mis-pedidos");
const vacioMisPedidos = $("vacio-mis-pedidos");
const contadorMisPedidos = $("contador-mis-pedidos");
const contadorPedidosLocal = $("contador-pedidos-local");

const ESTADOS = {
  pendiente: {
    texto: "Pendiente",
    clases: "bg-amber-100 text-amber-800 ring-1 ring-amber-200"
  },
  bajando: {
    texto: "Bajando",
    clases: "bg-blue-100 text-blue-800 ring-1 ring-blue-200"
  },
  entregado: {
    texto: "Entregado",
    clases: "bg-green-100 text-green-800 ring-1 ring-green-200"
  },
  agotado: {
    texto: "Agotado",
    clases: "bg-red-100 text-red-800 ring-1 ring-red-200"
  }
};

const PRIORIDAD_ESTADO = { pendiente: 0, bajando: 1, entregado: 2, agotado: 3 };

let pedidos = [];

function formatearFecha(valor) {
  const fecha = valor?.toDate?.();
  if (!fecha) return "";
  return fecha.toLocaleString("es", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function tarjetaMiPedidoHtml(pedido) {
  const zapato = pedido.zapatoId ? zapatosPorId.get(pedido.zapatoId) : null;
  const fotoUrl = zapato?.fotoUrl || pedido.fotoUrl || "";
  const marca = zapato?.marca || "Zapato no registrado";
  const color = zapato?.color || "Pedido con foto";

  const estado = ESTADOS[pedido.estado] || {
    texto: pedido.estado || "Pendiente",
    clases: "bg-slate-100 text-slate-700 ring-1 ring-slate-200"
  };

  const foto = fotoUrl
    ? `<img src="${escaparHtml(fotoUrl)}" alt="Foto del pedido" loading="lazy" class="h-20 w-20 shrink-0 rounded-xl bg-slate-200 object-cover">`
    : `<div class="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-slate-200 text-3xl">👟</div>`;

  const fecha = formatearFecha(pedido.creadoEn);

  return `
    <article class="overflow-hidden rounded-2xl bg-white shadow-sm">
      <div class="flex gap-3 p-3">
        ${foto}
        <div class="min-w-0 flex-1 space-y-1">
          <div class="flex items-center justify-between gap-2">
            <h3 class="truncate font-bold leading-tight">${escaparHtml(marca)}</h3>
            <span class="shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${estado.clases}">${escaparHtml(estado.texto)}</span>
          </div>
          <p class="truncate text-sm text-slate-500">${escaparHtml(color)}</p>
          <p class="text-sm font-semibold text-slate-800">
            Talla ${escaparHtml(pedido.talla || "—")}
            <span class="font-normal text-slate-400">·</span>
            ${escaparHtml(pedido.cantidad)} ${Number(pedido.cantidad) === 1 ? "par" : "pares"}
          </p>
          ${fecha ? `<p class="text-xs text-slate-400">Pedido: ${escaparHtml(fecha)}</p>` : ""}
        </div>
      </div>
    </article>`;
}

function renderizarMisPedidos() {
  const local = selectorLocal.value;
  const visibles = local
    ? pedidos
        .filter((pedido) => pedido.local === local)
        .sort((a, b) => {
          const prioridadA = PRIORIDAD_ESTADO[a.estado] ?? 4;
          const prioridadB = PRIORIDAD_ESTADO[b.estado] ?? 4;
          if (prioridadA !== prioridadB) return prioridadA - prioridadB;
          return (b.creadoEn?.toMillis?.() || 0) - (a.creadoEn?.toMillis?.() || 0);
        })
    : [];

  contadorMisPedidos.textContent = String(visibles.length);
  contadorPedidosLocal.textContent = String(visibles.length);

  if (!local) {
    vacioMisPedidos.textContent = "Selecciona tu local para ver tus pedidos.";
  } else if (visibles.length === 0) {
    vacioMisPedidos.textContent = "Aún no has hecho pedidos desde este local.";
  }
  vacioMisPedidos.classList.toggle("hidden", visibles.length > 0);

  listaMisPedidos.querySelectorAll("article").forEach((el) => el.remove());
  const fragmento = document.createDocumentFragment();
  for (const pedido of visibles) {
    const contenedor = document.createElement("div");
    contenedor.innerHTML = tarjetaMiPedidoHtml(pedido).trim();
    fragmento.appendChild(contenedor.firstElementChild);
  }
  listaMisPedidos.appendChild(fragmento);
}

onSnapshot(
  collection(db, "pedidos"),
  (snapshot) => {
    pedidos = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    renderizarMisPedidos();
  },
  (error) => {
    console.error("Error escuchando pedidos:", error);
    vacioMisPedidos.textContent = "No se pudieron cargar tus pedidos. Revisa tu conexión.";
    vacioMisPedidos.classList.remove("hidden");
  }
);

// --- Modal de pedido ---
const selectTalla = $("pedido-talla");
const inputCantidad = $("pedido-cantidad");
const stockTexto = $("pedido-stock");
const btnConfirmar = $("btn-confirmar");
const resumen = $("pedido-resumen");

function stockDeTalla(talla) {
  return Number(zapatoSeleccionado?.tallas?.[talla]) || 0;
}

function ajustarCantidadMaxima() {
  const max = Math.max(1, stockDeTalla(selectTalla.value));
  inputCantidad.max = String(max);
  if (Number(inputCantidad.value) > max) inputCantidad.value = String(max);
  stockTexto.textContent = `Disponibles: ${stockDeTalla(selectTalla.value)} pares en talla ${selectTalla.value}`;
}

function abrirPedido(zapato) {
  if (!localSeleccionado()) return;

  zapatoSeleccionado = zapato;
  resumen.textContent = `${zapato.marca} · ${zapato.color}`;

  const disponibles = Object.entries(zapato.tallas || {}).filter(([, cantidad]) => Number(cantidad) > 0);
  selectTalla.innerHTML = disponibles
    .map(([talla, cantidad]) => `<option value="${escaparHtml(talla)}">Talla ${escaparHtml(talla)} (${escaparHtml(cantidad)})</option>`)
    .join("");

  inputCantidad.value = "1";
  ajustarCantidadMaxima();
  abrirModal("modal-pedido");
}

selectTalla.addEventListener("change", ajustarCantidadMaxima);

$("btn-menos").addEventListener("click", () => {
  inputCantidad.value = String(Math.max(1, Number(inputCantidad.value) - 1));
});

$("btn-mas").addEventListener("click", () => {
  const max = Number(inputCantidad.max) || 1;
  inputCantidad.value = String(Math.min(max, Number(inputCantidad.value) + 1));
});

$("form-pedido").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!zapatoSeleccionado) return;

  const local = localSeleccionado();
  if (!local) return;

  const talla = selectTalla.value;
  const cantidad = Number(inputCantidad.value);
  const stock = stockDeTalla(talla);

  if (!talla) return alert("Selecciona una talla.");
  if (!Number.isInteger(cantidad) || cantidad <= 0) return alert("Ingresa una cantidad válida.");
  if (cantidad > stock) return alert(`Solo hay ${stock} pares en talla ${talla}.`);

  btnConfirmar.disabled = true;
  btnConfirmar.textContent = "Enviando...";

  try {
    await addDoc(collection(db, "pedidos"), {
      local,
      zapatoId: zapatoSeleccionado.id,
      talla,
      cantidad,
      estado: "pendiente",
      creadoEn: serverTimestamp(),
      actualizadoEn: serverTimestamp()
    });

    cerrarModal("modal-pedido");
    mostrarToast(`Pedido enviado: ${zapatoSeleccionado.marca} talla ${talla} ×${cantidad}`);
  } catch (error) {
    console.error("Error al crear el pedido:", error);
    alert("No se pudo enviar el pedido: " + error.message);
  } finally {
    btnConfirmar.disabled = false;
    btnConfirmar.textContent = "Confirmar Pedido";
  }
});

// --- Zapato no registrado ---
const inputNrFoto = $("nr-foto");
const nrPreviewWrap = $("nr-preview-wrap");
const nrPreview = $("nr-preview");
const btnConfirmarNr = $("btn-confirmar-nr");
const estadoNr = $("estado-nr");

inputNrFoto.addEventListener("change", () => {
  const file = inputNrFoto.files?.[0];
  if (!file) {
    nrPreviewWrap.classList.add("hidden");
    nrPreview.removeAttribute("src");
    return;
  }
  nrPreview.src = URL.createObjectURL(file);
  nrPreviewWrap.classList.remove("hidden");
});

$("btn-no-registrado").addEventListener("click", () => {
  if (!localSeleccionado()) return;
  estadoNr.textContent = "";
  abrirModal("modal-no-registrado");
});

$("form-no-registrado").addEventListener("submit", async (event) => {
  event.preventDefault();

  const local = localSeleccionado();
  if (!local) return;

  const file = inputNrFoto.files?.[0];
  const talla = $("nr-talla").value.trim();
  const cantidad = Number($("nr-cantidad").value);

  if (!file) return alert("Toma o selecciona una foto del zapato.");
  if (!talla) return alert("Ingresa la talla.");
  if (!Number.isInteger(cantidad) || cantidad <= 0) return alert("Ingresa una cantidad válida.");

  btnConfirmarNr.disabled = true;
  btnConfirmarNr.textContent = "Subiendo foto...";
  estadoNr.textContent = "Comprimiendo y subiendo la imagen...";

  try {
    const fotoUrl = await comprimirYSubirImagen(file);

    btnConfirmarNr.textContent = "Enviando...";
    estadoNr.textContent = "Creando el pedido...";

    await addDoc(collection(db, "pedidos"), {
      local,
      zapatoId: null,
      talla,
      cantidad,
      estado: "pendiente",
      fotoUrl,
      creadoEn: serverTimestamp(),
      actualizadoEn: serverTimestamp()
    });

    $("form-no-registrado").reset();
    nrPreviewWrap.classList.add("hidden");
    nrPreview.removeAttribute("src");
    estadoNr.textContent = "";
    cerrarModal("modal-no-registrado");
    mostrarToast("Pedido de zapato no registrado enviado");
  } catch (error) {
    console.error("Error al crear el pedido no registrado:", error);
    estadoNr.textContent = "No se pudo enviar.";
    alert("Error al enviar el pedido: " + error.message);
  } finally {
    btnConfirmarNr.disabled = false;
    btnConfirmarNr.textContent = "Enviar Pedido";
  }
});

// --- Cerrar sesión ---
$("btn-salir").addEventListener("click", () => {
  localStorage.removeItem("rol");
  window.location.href = "index.html";
});
