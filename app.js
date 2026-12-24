const LINEAS = [
  { id: "Todas", etiqueta: "Todas" },
  { id: "Agua", etiqueta: "Agua · yaku" },
  { id: "Aire", etiqueta: "Aire · wayra" },
  { id: "Tierra", etiqueta: "Tierra · pacha" },
  { id: "Fuego", etiqueta: "Fuego · nina" },
  { id: "Cannandia", etiqueta: "Cannandia" }
];

const contenedorFiltros = document.getElementById("filtros");
const contenedorCuadricula = document.getElementById("cuadricula");
const textoContador = document.getElementById("contador");
const campoBusqueda = document.getElementById("busqueda-productos");
const botonLimpiar = document.getElementById("limpiar-busqueda");
const estadoBusqueda = document.getElementById("estado-busqueda");
let datos = { whatsapp: "51984118322", productos: [] };
let lineaActiva = "Todas";
function normalizarTexto(texto) {
  return String(texto ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}
function crearFiltros() {
  contenedorFiltros.innerHTML = "";
  LINEAS.forEach(({ id, etiqueta }) => {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.textContent = etiqueta;
    boton.className = id === lineaActiva ? "boton-filtro activo" : "boton-filtro";
    boton.addEventListener("click", () => {
      lineaActiva = id;
      crearFiltros();
      mostrarProductos();
    });
    contenedorFiltros.appendChild(boton);
  });
}
function conectarLineasPortada() {
  const botonesLineas = document.querySelectorAll(".linea");

  botonesLineas.forEach((boton) => {
    boton.addEventListener("click", () => {
      lineaActiva = boton.dataset.linea;

      crearFiltros();
      mostrarProductos();

      document.querySelector(".catalogo").scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    });
  });
}
function crearSlug(texto) {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function mostrarProductos() {
  const termino = normalizarTexto(campoBusqueda.value);

const filtrados = datos.productos.filter((producto) => {
  const coincideLinea =
    lineaActiva === "Todas" || producto.linea === lineaActiva;

  const contenido = normalizarTexto([
    producto.nombre,
    producto.descripcion,
    producto.marca,
    producto.linea,
    producto.quechua
  ].join(" "));

  const coincideBusqueda =
    termino === "" || contenido.includes(termino);

  return coincideLinea && coincideBusqueda;
});

contenedorCuadricula.innerHTML = "";

const palabra = filtrados.length === 1 ? "producto" : "productos";

textoContador.textContent =
  `${filtrados.length} ${palabra} encontrados`;

botonLimpiar.hidden = termino === "";

estadoBusqueda.textContent = termino
  ? `${filtrados.length} resultados para «${campoBusqueda.value}»`
  : "Explora nuestra cosmética orgánica andina.";
// BUSCADOR: mostrar coincidencias seleccionables
const listaResultados = document.getElementById("resultados-busqueda");

listaResultados.innerHTML = "";

if (termino !== "" && filtrados.length > 0) {
  filtrados.slice(0, 8).forEach((producto) => {
    const opcion = document.createElement("button");

    opcion.type = "button";
    opcion.className = "resultado-item";
    opcion.textContent = `${producto.nombre} · ${producto.linea}`;

    opcion.addEventListener("click", () => {
      const tarjeta = document.getElementById(
        `producto-${crearSlug(producto.nombre)}`
      );

      if (tarjeta) {
        tarjeta.scrollIntoView({
          behavior: "smooth",
          block: "center"
        });
      }

      listaResultados.hidden = true;
    });

    listaResultados.appendChild(opcion);
  });

  listaResultados.hidden = false;
} else {
  listaResultados.hidden = true;
}
  filtrados.forEach((producto) => {
    const tarjeta = document.createElement("article");
    tarjeta.className = "tarjeta";
    tarjeta.dataset.linea = producto.linea;
tarjeta.id = `producto-${crearSlug(producto.nombre)}`;
    const foto = document.createElement("img");
    foto.className = "foto-producto";
   foto.src = `img/${crearSlug(producto.linea)}/${crearSlug(producto.nombre)}.webp`;
    foto.alt = producto.nombre;
    foto.loading = "lazy";
    foto.addEventListener("error", () => foto.remove());
foto.style.cursor = "zoom-in";

foto.addEventListener("pointerup", () => {
  const visor = document.getElementById("visor-fotografias");
  const imagenAmpliada = document.getElementById("visor-imagen");

  imagenAmpliada.src = foto.src;
  imagenAmpliada.alt = foto.alt;

  visor.classList.add("activo");
  visor.setAttribute("aria-hidden", "false");

  document.body.style.overflow = "hidden";
});
    const etiqueta = document.createElement("span");
    etiqueta.className = "etiqueta-linea";
    etiqueta.textContent = producto.quechua
      ? `${producto.linea} · ${producto.quechua}`
      : producto.marca;

    const nombre = document.createElement("h2");
    nombre.className = "nombre-producto";
    nombre.textContent = producto.nombre;

    const desc = document.createElement("p");
    desc.className = "resumen";
    desc.textContent = producto.descripcion;

    const detalle = producto.presentaciones
      .map((p) => (p.precio !== null ? `${p.volumen}: S/ ${p.precio}` : `${p.volumen}: Consultar`))
      .join(" · ");

    const volumen = document.createElement("p");
    volumen.className = "volumen-producto";
    volumen.textContent = detalle;

    const mensaje = encodeURIComponent(
      `Hola, deseo consultar por ${producto.nombre} (${producto.marca}).`
    );
    const enlace = document.createElement("a");
    enlace.className = "boton-filtro";
   enlace.href = `https://wa.me/${datos.whatsapp}?text=${mensaje}`;
    enlace.target = "_blank";
    enlace.rel = "noopener noreferrer";
    enlace.textContent = "Consultar por WhatsApp";

    tarjeta.append(foto, etiqueta, nombre, desc, volumen, enlace);
    contenedorCuadricula.appendChild(tarjeta);
  });
}
// Cerrar visor de fotografías
function cerrarVisorFotografias() {
  const visor = document.getElementById("visor-fotografias");

  visor.classList.remove("activo");
  visor.setAttribute("aria-hidden", "true");

  document.body.style.overflow = "";
}

// Cerrar mediante el botón
document.querySelector(".visor-cerrar").addEventListener("click", cerrarVisorFotografias);

// Cerrar al pulsar Escape
document.addEventListener("keydown", (evento) => {
  if (evento.key === "Escape") {
    cerrarVisorFotografias();
  }
});// BUSCADOR: detectar lo que escribe el usuario
campoBusqueda.addEventListener("input", () => {
  mostrarProductos();
});

// BUSCADOR: limpiar el campo
botonLimpiar.addEventListener("click", () => {
  campoBusqueda.value = "";
  mostrarProductos();
  campoBusqueda.focus();
});
async function iniciarCatalogo() {
  try {
    const respuesta = await fetch("productos.json");
    if (!respuesta.ok) throw new Error("No se pudo leer productos.json");
    datos = await respuesta.json();
   conectarLineasPortada();
    crearFiltros();
    mostrarProductos();
  } catch (error) {
    textoContador.textContent = "No se pudo cargar el catálogo";
    contenedorCuadricula.innerHTML =
      '<p class="aviso-error">Abre index.html usando Live Server en VS Code.</p>';
  }
}

iniciarCatalogo();
