import {
  collection,
  addDoc,
  doc,
  updateDoc,
  onSnapshot,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { db } from "./firebase-config.js";
import { $, escaparHtml, comprimirYSubirImagen } from "./utils.js";

// --- Tallas: inputs numéricos de la 18 a la 46 (bebés, niños y adultos) ---
const TALLA_MIN = 18;
const TALLA_MAX = 46;

const tallasGrid = $("tallas-grid");

for (let talla = TALLA_MIN; talla <= TALLA_MAX; talla++) {
  const celda = document.createElement("label");
  celda.className =
    "flex flex-col items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-1 py-2";
  celda.innerHTML = `
    <span class="text-[11px] font-semibold text-slate-500">Talla ${talla}</span>
    <input
      type="number"
      inputmode="numeric"
      min="0"
      step="1"
      placeholder="0"
      data-talla="${talla}"
      aria-label="Cantidad de pares en talla ${talla}"
      class="w-full rounded-lg border border-slate-300 bg-white px-1 py-2 text-center text-base font-semibold outline-none transition focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
    >
  `;
  tallasGrid.appendChild(celda);
}

function leerTallas() {
  const tallas = {};

  for (const input of tallasGrid.querySelectorAll("input[data-talla]")) {
    if (input.value.trim() === "") continue;

    const cantidad = Number(input.value);
    if (!Number.isInteger(cantidad) || cantidad < 0) {
      throw new Error(`Cantidad inválida en la talla ${input.dataset.talla}. Usa números enteros.`);
    }
    if (cantidad > 0) tallas[input.dataset.talla] = cantidad;
  }

  if (Object.keys(tallas).length === 0) {
    throw new Error("Ingresa al menos una talla con cantidad mayor a cero.");
  }

  return tallas;
}

// --- Formulario ---
const form = $("form-zapato");
const inputFoto = $("foto");
const inputMarca = $("marca");
const inputColor = $("color");
const btnGuardar = $("btn-guardar");
const estadoForm = $("estado-form");
const previewWrap = $("preview-wrap");
const preview = $("preview");

inputFoto.addEventListener("change", () => {
  const file = inputFoto.files?.[0];
  if (!file) {
    previewWrap.classList.add("hidden");
    preview.removeAttribute("src");
    return;
  }
  preview.src = URL.createObjectURL(file);
  previewWrap.classList.remove("hidden");
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const file = inputFoto.files?.[0];
  const marca = inputMarca.value.trim();
  const color = inputColor.value.trim();

  if (!file) return alert("Selecciona o toma una foto del zapato.");
  if (!marca) return alert("Ingresa la marca.");
  if (!color) return alert("Ingresa el color.");

  let tallas;
  try {
    tallas = leerTallas();
  } catch (error) {
    return alert(error.message);
  }

  btnGuardar.disabled = true;
  btnGuardar.textContent = "Subiendo foto...";
  estadoForm.textContent = "Comprimiendo y subiendo la imagen...";

  try {
    const fotoUrl = await comprimirYSubirImagen(file);

    btnGuardar.textContent = "Guardando...";
    estadoForm.textContent = "Guardando zapato...";

    await addDoc(collection(db, "zapatos"), {
      marca,
      color,
      tallas,
      fotoUrl,
      activo: true,
      creadoEn: serverTimestamp()
    });

    form.reset();
    previewWrap.classList.add("hidden");
    preview.removeAttribute("src");
    estadoForm.textContent = "Zapato guardado correctamente.";
    setTimeout(() => {
      if (estadoForm.textContent === "Zapato guardado correctamente.") estadoForm.textContent = "";
    }, 3000);
  } catch (error) {
    console.error("Error al guardar el zapato:", error);
    estadoForm.textContent = "No se pudo guardar.";
    alert("Error al guardar el zapato: " + error.message);
  } finally {
    btnGuardar.disabled = false;
    btnGuardar.textContent = "Guardar Zapato";
  }
});

// --- Lista en tiempo real ---
const lista = $("lista-zapatos");
const vacio = $("vacio");
const contador = $("contador");

function tarjetaHtml(zapato) {
  const tallas = zapato.tallas || {};
  const entradas = Object.entries(tallas);
  const total = entradas.reduce((suma, [, cantidad]) => suma + (Number(cantidad) || 0), 0);

  const badges = entradas
    .map(
      ([talla, cantidad]) =>
        `<span class="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700">
           <span class="font-bold">${escaparHtml(talla)}</span>
           <span class="text-slate-400">×</span>
           <span>${escaparHtml(cantidad)}</span>
         </span>`
    )
    .join("");

  const foto = zapato.fotoUrl
    ? `<img src="${escaparHtml(zapato.fotoUrl)}" alt="Zapato ${escaparHtml(zapato.marca)}" loading="lazy" class="h-44 w-full object-cover bg-slate-200">`
    : `<div class="flex h-44 w-full items-center justify-center bg-slate-200 text-4xl">👟</div>`;

  return `
    <article class="overflow-hidden rounded-2xl bg-white shadow-sm">
      ${foto}
      <div class="space-y-2 p-4">
        <div class="flex items-start justify-between gap-3">
          <div>
            <h3 class="font-bold leading-tight">${escaparHtml(zapato.marca)}</h3>
            <p class="text-sm text-slate-500">${escaparHtml(zapato.color)}</p>
          </div>
          <span class="shrink-0 rounded-lg bg-slate-900 px-2 py-1 text-xs font-semibold text-white">${total} pares</span>
        </div>
        <div class="flex flex-wrap gap-1.5">${badges || '<span class="text-xs text-slate-400">Sin tallas</span>'}</div>
      </div>
    </article>`;
}

let zapatos = [];
const zapatosPorId = new Map();

function renderizar() {
  contador.textContent = String(zapatos.length);
  vacio.classList.toggle("hidden", zapatos.length > 0);

  lista.querySelectorAll("article").forEach((el) => el.remove());
  const fragmento = document.createDocumentFragment();
  for (const zapato of zapatos) {
    const contenedor = document.createElement("div");
    contenedor.innerHTML = tarjetaHtml(zapato).trim();
    fragmento.appendChild(contenedor.firstElementChild);
  }
  lista.appendChild(fragmento);

  // Los datos del zapato (foto, marca, color) también alimentan las tarjetas de pedidos.
  renderizarPedidos();
}

onSnapshot(
  collection(db, "zapatos"),
  (snapshot) => {
    zapatos = snapshot.docs
      .map((doc) => ({ id: doc.id, ...doc.data() }))
      .filter((zapato) => zapato.activo !== false)
      .sort((a, b) => (b.creadoEn?.toMillis?.() || 0) - (a.creadoEn?.toMillis?.() || 0));

    zapatosPorId.clear();
    for (const zapato of zapatos) zapatosPorId.set(zapato.id, zapato);

    renderizar();
  },
  (error) => {
    console.error("Error escuchando zapatos:", error);
    vacio.textContent = "No se pudieron cargar los zapatos. Revisa tu conexión.";
    vacio.classList.remove("hidden");
  }
);

// --- Pedidos de locales en tiempo real ---
const listaPedidos = $("lista-pedidos");
const vacioPedidos = $("vacio-pedidos");
const contadorPedidos = $("contador-pedidos");
const audioAlerta = $("alerta-sonido");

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

const BOTONES_ESTADO = [
  { estado: "bajando", texto: "Bajando", clases: "border-blue-200 bg-blue-50 text-blue-700 active:bg-blue-100" },
  { estado: "entregado", texto: "Entregado", clases: "border-green-200 bg-green-50 text-green-700 active:bg-green-100" },
  { estado: "agotado", texto: "Agotado", clases: "border-red-200 bg-red-50 text-red-700 active:bg-red-100" }
];

const PRIORIDAD_ESTADO = { pendiente: 0, bajando: 1, entregado: 2, agotado: 3 };

let pedidos = [];
let primeraCargaPedidos = true;

function reproducirAlerta() {
  try {
    audioAlerta.currentTime = 0;
    const reproduccion = audioAlerta.play();
    if (reproduccion?.catch) {
      reproduccion.catch((error) => console.warn("No se pudo reproducir la alerta:", error));
    }
  } catch (error) {
    console.warn("No se pudo reproducir la alerta:", error);
  }
}

// Los navegadores bloquean el audio hasta que el usuario interactúa.
// Con el primer toque habilitamos el sonido sin que se escuche nada.
document.addEventListener(
  "pointerdown",
  () => {
    audioAlerta.muted = true;
    audioAlerta
      .play()
      .then(() => {
        audioAlerta.pause();
        audioAlerta.currentTime = 0;
      })
      .catch(() => {})
      .finally(() => {
        audioAlerta.muted = false;
      });
  },
  { once: true }
);

function tarjetaPedidoHtml(pedido) {
  const zapato = pedido.zapatoId ? zapatosPorId.get(pedido.zapatoId) : null;
  const fotoUrl = zapato?.fotoUrl || pedido.fotoUrl || "";
  const marca = zapato?.marca || "Zapato no registrado";
  const color = zapato?.color || "Pedido con foto";

  const estado = ESTADOS[pedido.estado] || {
    texto: pedido.estado || "Pendiente",
    clases: "bg-slate-100 text-slate-700 ring-1 ring-slate-200"
  };

  const foto = fotoUrl
    ? `<img src="${escaparHtml(fotoUrl)}" alt="Foto del pedido" loading="lazy" class="h-24 w-24 shrink-0 rounded-xl bg-slate-200 object-cover">`
    : `<div class="flex h-24 w-24 shrink-0 items-center justify-center rounded-xl bg-slate-200 text-3xl">👟</div>`;

  const botones = BOTONES_ESTADO.map((boton) => {
    const actual = pedido.estado === boton.estado;
    return `<button
        type="button"
        data-pedido="${escaparHtml(pedido.id)}"
        data-estado="${escaparHtml(boton.estado)}"
        ${actual ? "disabled" : ""}
        class="flex-1 rounded-lg border px-2 py-2 text-xs font-semibold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 ${boton.clases}"
      >
        ${boton.texto}
      </button>`;
  }).join("");

  return `
    <article class="overflow-hidden rounded-2xl bg-white shadow-sm">
      <div class="flex gap-3 p-3">
        ${foto}
        <div class="min-w-0 flex-1 space-y-1">
          <div class="flex items-center justify-between gap-2">
            <span class="truncate text-xs font-semibold uppercase tracking-wide text-slate-500">${escaparHtml(pedido.local || "Local")}</span>
            <span class="shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${estado.clases}">${escaparHtml(estado.texto)}</span>
          </div>
          <h3 class="truncate font-bold leading-tight">${escaparHtml(marca)}</h3>
          <p class="truncate text-sm text-slate-500">${escaparHtml(color)}</p>
          <p class="text-sm font-semibold text-slate-800">
            Talla ${escaparHtml(pedido.talla || "—")}
            <span class="font-normal text-slate-400">·</span>
            ${escaparHtml(pedido.cantidad)} ${Number(pedido.cantidad) === 1 ? "par" : "pares"}
          </p>
        </div>
      </div>
      <div class="flex gap-2 border-t border-slate-100 p-3">
        ${botones}
      </div>
    </article>`;
}

function renderizarPedidos() {
  contadorPedidos.textContent = String(pedidos.length);
  vacioPedidos.textContent = "Aún no hay pedidos de los locales.";
  vacioPedidos.classList.toggle("hidden", pedidos.length > 0);

  listaPedidos.querySelectorAll("article").forEach((el) => el.remove());
  const fragmento = document.createDocumentFragment();
  for (const pedido of pedidos) {
    const contenedor = document.createElement("div");
    contenedor.innerHTML = tarjetaPedidoHtml(pedido).trim();
    fragmento.appendChild(contenedor.firstElementChild);
  }
  listaPedidos.appendChild(fragmento);
}

listaPedidos.addEventListener("click", async (event) => {
  const boton = event.target.closest("[data-estado]");
  if (!boton) return;

  const id = boton.dataset.pedido;
  const nuevoEstado = boton.dataset.estado;
  const pedido = pedidos.find((p) => p.id === id);
  if (!pedido || pedido.estado === nuevoEstado) return;

  boton.disabled = true;
  boton.textContent = "Guardando...";

  try {
    await updateDoc(doc(db, "pedidos", id), {
      estado: nuevoEstado,
      actualizadoEn: serverTimestamp()
    });
  } catch (error) {
    console.error("Error al actualizar el pedido:", error);
    alert("No se pudo actualizar el pedido: " + error.message);
    boton.disabled = false;
    boton.textContent = BOTONES_ESTADO.find((b) => b.estado === nuevoEstado)?.texto || nuevoEstado;
  }
});

onSnapshot(
  collection(db, "pedidos"),
  (snapshot) => {
    pedidos = snapshot.docs
      .map((doc) => ({ id: doc.id, ...doc.data() }))
      .sort((a, b) => {
        const prioridadA = PRIORIDAD_ESTADO[a.estado] ?? 4;
        const prioridadB = PRIORIDAD_ESTADO[b.estado] ?? 4;
        if (prioridadA !== prioridadB) return prioridadA - prioridadB;
        return (b.creadoEn?.toMillis?.() || 0) - (a.creadoEn?.toMillis?.() || 0);
      });

    // En la primera carga los documentos existentes también llegan como "added":
    // no queremos sonar solo por abrir la página.
    if (!primeraCargaPedidos) {
      const hayNuevo = snapshot.docChanges().some((change) => change.type === "added");
      if (hayNuevo) reproducirAlerta();
    }
    primeraCargaPedidos = false;

    renderizarPedidos();
  },
  (error) => {
    console.error("Error escuchando pedidos:", error);
    vacioPedidos.textContent = "No se pudieron cargar los pedidos. Revisa tu conexión.";
    vacioPedidos.classList.remove("hidden");
  }
);

// --- Modo Jefe: alternar entre bodega y local ---
if (localStorage.getItem("rol") === "jefe") {
  const btnIrLocal = $("btn-ir-local");
  btnIrLocal.classList.remove("hidden");
  btnIrLocal.addEventListener("click", () => {
    window.location.href = "local.html";
  });
}

// --- Cerrar sesión ---
$("btn-salir").addEventListener("click", () => {
  localStorage.removeItem("rol");
  window.location.href = "index.html";
});
