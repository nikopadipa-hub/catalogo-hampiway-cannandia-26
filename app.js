const LINEAS = [
  { id: "Todas", etiqueta: "Todas" },
  { id: "Agua", etiqueta: "Agua · yaku" },
  { id: "Aire", etiqueta: "Aire · wayra" },
  { id: "Tierra", etiqueta: "Tierra · pacha" },
  { id: "Fuego", etiqueta: "Fuego · nina" }
];

const CATEGORIAS_USO = [
  { id: "Todas", etiqueta: "Todo" },
  { id: "Cremas", etiqueta: "Cuidado de la piel / Cremas" },
  { id: "Sets", etiqueta: "Sets y kits" },
  { id: "Capilar", etiqueta: "Capilar y ducha" },
  { id: "Aceites", etiqueta: "Aceites esenciales" },
  { id: "Blends", etiqueta: "Blends andinos" },
  { id: "Cuidado", etiqueta: "Cuidado diario" }
];

const INGREDIENTES_RAPIDOS = ["Muña", "Molle", "Eucalipto", "Romero", "Lavanda"];

const contenedorFiltros = document.getElementById("filtros");
const contenedorCuadricula = document.getElementById("cuadricula");
const textoContador = document.getElementById("contador");
const campoBusqueda = document.getElementById("busqueda-productos");
const botonLimpiar = document.getElementById("limpiar-busqueda");
const estadoBusqueda = document.getElementById("estado-busqueda");
const listaResultados = document.getElementById("resultados-busqueda");
const visor = document.getElementById("visor-fotografias");
const imagenAmpliada = document.getElementById("visor-imagen");
const botonCerrarVisor = document.querySelector(".visor-cerrar");

let datos = { whatsapp: "51984118322", productos: [] };
let lineaActiva = "Todas";
let categoriaActiva = "Todas";
let ultimoElementoConFoco = null;

function normalizarTexto(texto) {
  return String(texto ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function aplanarCampoTexto(valor) {
  if (Array.isArray(valor)) return valor.map(aplanarCampoTexto).join(" ");
  if (valor && typeof valor === "object") return Object.values(valor).map(aplanarCampoTexto).join(" ");
  return String(valor ?? "");
}

function crearSlug(texto) {
  return normalizarTexto(texto)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function obtenerTextoBusquedaProducto(producto) {
  return normalizarTexto([
    producto.nombre,
    producto.descripcion,
    producto.marca,
    producto.linea,
    producto.quechua,
    producto.botanico,
    aplanarCampoTexto(producto.ingredientes),
    aplanarCampoTexto(producto.activos),
    aplanarCampoTexto(producto.aceitesEsenciales),
    aplanarCampoTexto(producto.tags)
  ].join(" "));
}

function coincideCategoriaUso(producto, categoria) {
  if (categoria === "Todas") return true;
  const nombre = normalizarTexto(producto.nombre);
  const linea = producto.linea;
if (categoria === "Cremas") {
    return (
      linea === "Tierra" ||
      nombre.includes("crema") ||
      nombre.includes("cream") ||
      nombre.includes("protector solar") ||
      nombre.includes("kit facial")
    );
  }
  if (categoria === "Sets") return nombre.includes("paquete") || nombre.includes("kit");
  if (categoria === "Blends") return nombre.includes("blend") || nombre.includes("digestivo");
  if (categoria === "Aceites") return nombre.includes("aceite esencial");
  if (categoria === "Capilar") {
    return linea === "Agua" || nombre.includes("tonico capilar");
  }
  if (categoria === "Cuidado") {
    return linea === "Aire" || linea === "Tierra";
  }
  return true;
}

function crearChipsIngredientes() {
  if (document.getElementById("chips-ingredientes")) return;
  const contenedorBuscador = document.querySelector(".buscador-contenedor");
  if (!contenedorBuscador) return;

  const barra = document.createElement("div");
  barra.id = "chips-ingredientes";
  barra.className = "chips-ingredientes";
  barra.setAttribute("aria-label", "Búsquedas rápidas por ingrediente");

  const etiqueta = document.createElement("span");
  etiqueta.className = "chips-etiqueta";
  etiqueta.textContent = "Explorar por planta:";
  barra.appendChild(etiqueta);

  INGREDIENTES_RAPIDOS.forEach((ingrediente) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip-ingrediente";
    btn.textContent = ingrediente;
    btn.addEventListener("click", () => {
      campoBusqueda.value = ingrediente;
      lineaActiva = "Todas";
      categoriaActiva = "Todas";
      crearFiltros();
      mostrarProductos();
      document.querySelector(".catalogo")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    barra.appendChild(btn);
  });

  contenedorBuscador.appendChild(barra);
}

function crearFiltros() {
  if (!contenedorFiltros) return;
  contenedorFiltros.innerHTML = "";

  // Fila 1: Líneas elementales
  const filaLineas = document.createElement("div");
  filaLineas.className = "filtros-fila";
  LINEAS.forEach(({ id, etiqueta }) => {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.textContent = etiqueta;
    boton.className = id === lineaActiva ? "boton-filtro activo" : "boton-filtro";
    boton.setAttribute("aria-pressed", String(id === lineaActiva));
boton.addEventListener("click", () => {
      lineaActiva = id;
      categoriaActiva = "Todas";
      crearFiltros();
      mostrarProductos();
    });
    filaLineas.appendChild(boton);
  });

  // Fila 2: Categorías de uso
  const filaCategorias = document.createElement("div");
  filaCategorias.className = "filtros-fila filtros-uso";
  CATEGORIAS_USO.forEach(({ id, etiqueta }) => {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.textContent = etiqueta;
    boton.className = id === categoriaActiva ? "boton-chip activo" : "boton-chip";
    boton.setAttribute("aria-pressed", String(id === categoriaActiva));
    boton.addEventListener("click", () => {
      categoriaActiva = id;
      crearFiltros();
      mostrarProductos();
    });
    filaCategorias.appendChild(boton);
  });

  // Botón limpiar todo si hay algún filtro activo
  const hayFiltros = lineaActiva !== "Todas" || categoriaActiva !== "Todas" || normalizarTexto(campoBusqueda?.value) !== "";
  if (hayFiltros) {
    const limpiarTodo = document.createElement("button");
    limpiarTodo.type = "button";
    limpiarTodo.className = "boton-limpiar-filtros";
    limpiarTodo.textContent = "Limpiar filtros";
    limpiarTodo.addEventListener("click", () => {
      lineaActiva = "Todas";
      categoriaActiva = "Todas";
      if (campoBusqueda) campoBusqueda.value = "";
      crearFiltros();
      mostrarProductos();
    });
    filaCategorias.appendChild(limpiarTodo);
  }

  contenedorFiltros.append(filaLineas, filaCategorias);
}

function detectarLineaDesdeElemento(el) {
  const directo = el.dataset?.linea || el.closest?.("[data-linea]")?.dataset?.linea;
  if (directo) return directo;

  const texto = normalizarTexto(el.textContent);
  if (texto.includes("agua") || texto.includes("yaku")) return "Agua";
  if (texto.includes("aire") || texto.includes("wayra")) return "Aire";
  if (texto.includes("tierra") || texto.includes("pacha")) return "Tierra";
  if (texto.includes("fuego") || texto.includes("nina")) return "Fuego";
  return null;
}

 function detectarLineaDesdeElemento(el) {
  const directo = el.dataset?.linea || el.closest?.("[data-linea]")?.dataset?.linea;
  if (directo) return directo;

  const texto = normalizarTexto(el.textContent);
  if (texto.includes("agua") || texto.includes("yaku")) return "Agua";
  if (texto.includes("aire") || texto.includes("wayra")) return "Aire";
  if (texto.includes("tierra") || texto.includes("pacha")) return "Tierra";
  if (texto.includes("fuego") || texto.includes("nina")) return "Fuego";
  return null;
}

function conectarLineasPortada() {
  const selectores = ".linea, .tarjeta-linea, .lineas-grid > *, .explora-lineas > *, [data-linea]";
  const candidatos = Array.from(document.querySelectorAll(selectores));
  const unicos = Array.from(new Set(candidatos));

  unicos.forEach((elemento) => {
    const lineaSolicitada = detectarLineaDesdeElemento(elemento);
    if (!lineaSolicitada) return;
    if (!LINEAS.some((l) => l.id === lineaSolicitada)) return;

    elemento.style.cursor = "pointer";
    elemento.setAttribute("role", "button");
    elemento.setAttribute("tabindex", "0");

    const activar = () => {
      lineaActiva = lineaSolicitada;
      categoriaActiva = "Todas";
      crearFiltros();
      mostrarProductos();
      document.querySelector(".catalogo, #catalogo, #cuadricula")?.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    };

    elemento.addEventListener("click", activar);
    elemento.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        activar();
      }
    });
  });
}

function abrirVisorFotografia(src, alt, origenElemento) {
  if (!visor || !imagenAmpliada) return;
  ultimoElementoConFoco = origenElemento || document.activeElement;
  imagenAmpliada.src = src;
  imagenAmpliada.alt = alt;
  visor.classList.add("activo");
  visor.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  botonCerrarVisor?.focus();
}

function cerrarVisorFotografias() {
  if (!visor || !visor.classList.contains("activo")) return;
  visor.classList.remove("activo");
  visor.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  if (imagenAmpliada) {
    imagenAmpliada.src = "";
    imagenAmpliada.alt = "";
  }
  if (ultimoElementoConFoco && typeof ultimoElementoConFoco.focus === "function") {
    ultimoElementoConFoco.focus();
  }
  ultimoElementoConFoco = null;
}

function construirTarjetaProducto(producto) {
  const tarjeta = document.createElement("article");
  tarjeta.className = "tarjeta";
  tarjeta.dataset.linea = producto.linea || "";
  tarjeta.id = `producto-${crearSlug(producto.nombre || "sin-nombre")}`;

  const foto = document.createElement("img");
  foto.className = "foto-producto";
  const rutaPorDefecto = `img/${crearSlug(producto.linea || "hampiway")}/${crearSlug(producto.nombre || "producto")}.webp`;
  foto.src = producto.imagen || rutaPorDefecto;
  foto.alt = producto.nombre || "Producto Hampiway";
  foto.loading = "lazy";
  foto.style.cursor = "zoom-in";
  foto.addEventListener("error", () => {
    if (producto.imagen && foto.src !== new URL(rutaPorDefecto, window.location.href).href) {
      foto.src = rutaPorDefecto;
      return;
    }
    foto.remove();
  });
  foto.addEventListener("pointerup", () => {
    abrirVisorFotografia(foto.currentSrc || foto.src, foto.alt, foto);
  });

  const etiqueta = document.createElement("span");
  etiqueta.className = "etiqueta-linea";
  etiqueta.textContent = producto.quechua
    ? `${producto.linea} · ${producto.quechua}`
    : (producto.marca || "Hampiway");

  const nombre = document.createElement("h2");
  nombre.className = "nombre-producto";
  nombre.textContent = producto.nombre || "Producto sin nombre";

  const desc = document.createElement("p");
  desc.className = "resumen";
  desc.textContent = producto.descripcion || "";

  const presentaciones = Array.isArray(producto.presentaciones) ? producto.presentaciones : [];
  const detalle = presentaciones
    .map((p) => (p.precio !== null && p.precio !== undefined
      ? `${p.volumen}: S/ ${p.precio}`
      : `${p.volumen}: Consultar`))
    .join(" · ");

  const volumen = document.createElement("p");
  volumen.className = "volumen-producto";
  volumen.textContent = detalle;

  const marcaParaMensaje = producto.marca || "Hampiway";
  const mensaje = encodeURIComponent(
    `Hola, deseo consultar por ${producto.nombre} (${marcaParaMensaje}).`
  );
  const enlace = document.createElement("a");
  enlace.className = "boton-filtro";
  enlace.href = `https://wa.me/${datos.whatsapp}?text=${mensaje}`;
  enlace.target = "_blank";
  enlace.rel = "noopener noreferrer";
  enlace.textContent = "Consultar por WhatsApp";

  tarjeta.append(foto, etiqueta, nombre);
  if (producto.botanico) {
    const bot = document.createElement("p");
    bot.className = "nombre-botanico";
    bot.textContent = producto.botanico;
    tarjeta.append(bot);
  }
  tarjeta.append(desc);
  if (detalle) tarjeta.append(volumen);
  tarjeta.append(enlace);

  return tarjeta;
}

function mostrarProductos() {
  const termino = normalizarTexto(campoBusqueda?.value);
  const productosCatalogo = Array.isArray(datos.productos) ? datos.productos : [];

  const coincidenciasGlobales = productosCatalogo.filter((producto) => {
    if (producto.linea === "Cannandia") return false;
    if (termino === "") return true;
    return obtenerTextoBusquedaProducto(producto).includes(termino);
  });

  const filtrados = coincidenciasGlobales.filter((producto) => {
    const okLinea = lineaActiva === "Todas" || producto.linea === lineaActiva;
    const okCat = coincideCategoriaUso(producto, categoriaActiva);
    return okLinea && okCat;
  });

  contenedorCuadricula.innerHTML = "";
  const palabra = filtrados.length === 1 ? "producto" : "productos";
  textoContador.textContent = `${filtrados.length} ${palabra} encontrados`;

  if (botonLimpiar) botonLimpiar.hidden = termino === "";

  if (!termino) {
    estadoBusqueda.textContent = "Explora nuestra cosmética orgánica andina.";
  } else if (filtrados.length === 0 && coincidenciasGlobales.length > 0) {
    estadoBusqueda.textContent =
      `0 con los filtros actuales, pero hay ${coincidenciasGlobales.length} coincidencia(s) en otras líneas.`;
  } else {
    estadoBusqueda.textContent = `${filtrados.length} resultados para «${campoBusqueda.value}»`;
  }

  if (listaResultados) {
    listaResultados.innerHTML = "";
    const opciones = filtrados.length > 0 ? filtrados : coincidenciasGlobales;
    if (termino !== "" && opciones.length > 0) {
      opciones.slice(0, 8).forEach((producto) => {
        const opcion = document.createElement("button");
        opcion.type = "button";
        opcion.className = "resultado-item";
        opcion.textContent = `${producto.nombre} · ${producto.linea || "Hampiway"}`;
        opcion.addEventListener("click", () => {
          lineaActiva = producto.linea || "Todas";
          categoriaActiva = "Todas";
          crearFiltros();
          mostrarProductos();
          document.getElementById(`producto-${crearSlug(producto.nombre || "sin-nombre")}`)
            ?.scrollIntoView({ behavior: "smooth", block: "center" });
          listaResultados.hidden = true;
        });
        listaResultados.appendChild(opcion);
      });
      listaResultados.hidden = false;
    } else {
      listaResultados.hidden = true;
    }
  }

  if (filtrados.length === 0) {
    const vacio = document.createElement("p");
    vacio.className = "aviso-vacio";
    vacio.textContent = termino
      ? "No encontramos productos con ese nombre, planta o ingrediente."
      : "No hay productos disponibles en esta combinación de filtros.";
    contenedorCuadricula.appendChild(vacio);
    return;
  }

  filtrados.forEach((producto) => {
    contenedorCuadricula.appendChild(construirTarjetaProducto(producto));
  });
}

botonCerrarVisor?.addEventListener("click", cerrarVisorFotografias);
visor?.addEventListener("click", (evento) => {
  if (evento.target === visor) cerrarVisorFotografias();
});
document.addEventListener("keydown", (evento) => {
  if (evento.key === "Escape") cerrarVisorFotografias();
});

campoBusqueda?.addEventListener("input", () => {
  crearFiltros();
  mostrarProductos();
});
botonLimpiar?.addEventListener("click", () => {
  campoBusqueda.value = "";
  crearFiltros();
  mostrarProductos();
  campoBusqueda.focus();
});
document.addEventListener("click", (evento) => {
  if (!listaResultados || listaResultados.hidden) return;
  if (!evento.target.closest?.(".buscador-campo")) listaResultados.hidden = true;
});

function sincronizarWhatsAppFlotante() {
  const flotante = document.querySelector(".whatsapp-flotante");
  if (flotante && datos.whatsapp) flotante.href = `https://wa.me/${datos.whatsapp}`;
}

async function iniciarCatalogo() {
  textoContador.textContent = "Cargando productos...";
  try {
    const respuesta = await fetch("./productos.json", { cache: "no-store" });
    if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status} al leer productos.json`);
    const json = await respuesta.json();
    datos = {
      whatsapp: json.whatsapp || datos.whatsapp,
      productos: Array.isArray(json.productos) ? json.productos : []
    };
    sincronizarWhatsAppFlotante();
    crearChipsIngredientes();
    conectarLineasPortada();
    crearFiltros();
    mostrarProductos();
  } catch (error) {
    console.error("Error al cargar el catálogo de Hampiway:", error);
    textoContador.textContent = "No se pudo cargar el catálogo";
    contenedorCuadricula.innerHTML = `
      <div class="aviso-error">
        <p>No se pudo cargar <code>productos.json</code>.</p>
        <button type="button" class="boton-filtro" id="reintentar-carga">Reintentar</button>
      </div>
    `;
    document.getElementById("reintentar-carga")?.addEventListener("click", iniciarCatalogo);
  }
}
document.addEventListener("click", (evento) => {
  const tarjetaLinea = evento.target.closest(
    ".linea, .tarjeta-linea, .carta-linea, [data-linea], a[href*='agua'], a[href*='aire'], a[href*='tierra'], a[href*='fuego']"
  );
  if (!tarjetaLinea || tarjetaLinea.closest("#filtros")) return;

  const lineaDetectada = detectarLineaDesdeElemento(tarjetaLinea);
  if (!lineaDetectada) return;

  evento.preventDefault();
  lineaActiva = lineaDetectada;
  categoriaActiva = "Todas"; // Evita quedar atrapado en "Sets y kits" con 0 resultados
  if (campoBusqueda) campoBusqueda.value = "";
  crearFiltros();
  mostrarProductos();
  document.querySelector(".catalogo, #catalogo, #cuadricula")?.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
});document.addEventListener("click", (evento) => {
  const accesoCategoria = evento.target.closest("[data-categoria]");
  if (accesoCategoria) {
    evento.preventDefault();
    lineaActiva = "Todas";
    categoriaActiva = accesoCategoria.dataset.categoria || "Cremas";
    if (campoBusqueda) campoBusqueda.value = "";
    crearFiltros();
    mostrarProductos();
    document.querySelector(".catalogo, #catalogo, #cuadricula")?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
    return;
  }

  const tarjetaLinea = evento.target.closest(
    ".linea, .tarjeta-linea, .carta-linea, [data-linea], a[href*='agua'], a[href*='aire'], a[href*='tierra'], a[href*='fuego']"
  );
  if (!tarjetaLinea || tarjetaLinea.closest("#filtros")) return;

  const lineaDetectada = detectarLineaDesdeElemento(tarjetaLinea);
  if (!lineaDetectada) return;

  evento.preventDefault();
  lineaActiva = lineaDetectada;
  categoriaActiva = "Todas";
  if (campoBusqueda) campoBusqueda.value = "";
  crearFiltros();
  mostrarProductos();
  document.querySelector(".catalogo, #catalogo, #cuadricula")?.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
});
iniciarCatalogo();