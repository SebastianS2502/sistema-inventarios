import { collection, addDoc } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { db } from "./firebase-config.js";

// Claves de prueba (temporales)
const CLAVES = {
  local: "local123",
  bodega: "bodega123",
  jefe: "jefe123"
};

const DESTINOS = {
  local: "local.html",
  bodega: "bodega.html",
  jefe: "bodega.html" // El jefe puede alternar entre vistas
};

const form = document.getElementById("form-login");
const inputClave = document.getElementById("clave");
const errorClave = document.getElementById("error-clave");

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const clave = inputClave.value.trim();
  const rol = Object.keys(CLAVES).find((r) => CLAVES[r] === clave);

  if (rol) {
    localStorage.setItem("rol", rol);
    window.location.href = DESTINOS[rol];
    return;
  }

  errorClave.classList.remove("hidden");
  inputClave.value = "";
  inputClave.focus();
  alert("Clave incorrecta");
});

inputClave.addEventListener("input", () => errorClave.classList.add("hidden"));

// --- Prueba de conexión a Firestore ---
const btnProbar = document.getElementById("btn-probar-db");
const estadoDb = document.getElementById("estado-db");

btnProbar.addEventListener("click", async () => {
  btnProbar.disabled = true;
  estadoDb.textContent = "Probando conexión...";

  try {
    await addDoc(collection(db, "pruebas"), {
      mensaje: "Conexión exitosa",
      fecha: new Date()
    });
    estadoDb.textContent = "Conexión OK";
    alert("¡Firebase conectado correctamente!");
  } catch (error) {
    console.error("Error al escribir en Firestore:", error);
    estadoDb.textContent = "Error de conexión";
    alert("Error de conexión");
  } finally {
    btnProbar.disabled = false;
  }
});
