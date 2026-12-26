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
  { id: "Champus", etiqueta: "Champús" },
  { id: "Geles", etiqueta: "Geles" },
  { id: "Sets", etiqueta: "Sets y kits" },
  { id: "Aceites", etiqueta: "Aceites esenciales" },
  { id: "Blends", etiqueta: "Blends andinos" }
];

const ETIQUETAS_LINEA = {
  Agua: "Agua · yaku",
  Aire: "Aire · wayra",
  Fuego: "Fuego · nina",
  Tierra: "Tierra · pacha"
};

const LOGOS_LINEA = {
  Agua: "assets/logos/agua.png",
  Aire: "assets/logos/aire.png",
  Fuego: "assets/logos/fuego.png",
  Tierra: "assets/logos/tierra.png"
};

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
let focoPrevioModal = null;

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
  const desc = normalizarTexto(producto.descripcion);
  const texto = `${nombre} ${desc}`;

  if (categoria === "Cremas") {
    return (
      texto.includes("crema") ||
      texto.includes("cream") ||
      texto.includes("protector solar") ||
      texto.includes("kit facial") ||
      texto.includes("facial")
    );
  }
  if (categoria === "Champus") {
    return (
      texto.includes("champu") ||
      texto.includes("shampoo") ||
      texto.includes("capilar") ||
      texto.includes("acondicionador")
    );
  }
  if (categoria === "Geles") {
    return (
      texto.includes("gel") ||
      texto.includes("ducha") ||
      texto.includes("jabon intimo") ||
      texto.includes("limpiador")
    );
  }
  if (categoria === "Sets") {
    return texto.includes("paquete") || texto.includes("kit") || texto.includes("set");
  }
  if (categoria === "Aceites") {
    return texto.includes("aceite esencial") || texto.includes("aceite");
  }
  if (categoria === "Blends") {
    return texto.includes("blend") || texto.includes("digestivo") || texto.includes("andino");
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
      if (campoBusqueda) campoBusqueda.value = ingrediente;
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
      lineaActiva = "Todas";
      crearFiltros();
      mostrarProductos();
    });
    filaCategorias.appendChild(boton);
  });

  const hayFiltros =
    categoriaActiva !== "Todas" ||
    normalizarTexto(campoBusqueda?.value) !== "";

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

  contenedorFiltros.append(filaCategorias);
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
    if (!lineaSolicitada || !LINEAS.some((l) => l.id === lineaSolicitada)) return;

    elemento.dataset.linea = lineaSolicitada;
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
  foto.addEventListener("click", () => {
    abrirVisorFotografia(foto.currentSrc || foto.src, foto.alt, foto);
  });

  const etiqueta = document.createElement("span");
  etiqueta.className = "insignia-linea";
  etiqueta.textContent = producto.linea
    ? (ETIQUETAS_LINEA[producto.linea] || (producto.quechua ? `${producto.linea} · ${producto.quechua}` : producto.linea))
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

  const enlace = document.createElement("button");
  enlace.type = "button";
  enlace.className = "boton-filtro";
  enlace.textContent = presentaciones.length > 1
    ? "Elegir presentación y pedir"
    : "Consultar por WhatsApp";
  enlace.addEventListener("click", (e) => {
    e.preventDefault();
    abrirModalPedido(producto, enlace);
  });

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

  const mostrarSeparadores =
    lineaActiva === "Todas" && categoriaActiva === "Todas" && termino === "";

  const ordenLineas = ["Agua", "Aire", "Fuego", "Tierra"];
  const listaOrdenada = mostrarSeparadores
    ? [...filtrados].sort((a, b) => {
        const ia = ordenLineas.indexOf(a.linea);
        const ib = ordenLineas.indexOf(b.linea);
        return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
      })
    : filtrados;

  let ultimaLineaVista = null;
  listaOrdenada.forEach((producto) => {
    if (mostrarSeparadores && producto.linea && producto.linea !== ultimaLineaVista) {
      ultimaLineaVista = producto.linea;
      const tituloTexto = ETIQUETAS_LINEA[producto.linea] || producto.quechua || producto.linea;

      const separador = document.createElement("div");
      separador.className = "separador-linea";
      separador.dataset.linea = producto.linea;

      const logo = document.createElement("img");
      logo.className = "separador-linea__logo";
      logo.src = LOGOS_LINEA[producto.linea] || "";
      logo.alt = `Logo ${tituloTexto}`;
      logo.loading = "lazy";
      logo.addEventListener("error", () => logo.remove());

      const titulo = document.createElement("span");
      titulo.className = "separador-linea__titulo";
      titulo.textContent = tituloTexto;

      const barra = document.createElement("span");
      barra.className = "separador-linea__barra";

      separador.append(logo, titulo, barra);
      contenedorCuadricula.appendChild(separador);
    }
    contenedorCuadricula.appendChild(construirTarjetaProducto(producto));
  });
}

function formatearPresentacion(pres) {
  if (!pres) return "Presentación estándar";
  const vol = pres.volumen || "Presentación";
  if (pres.precio !== null && pres.precio !== undefined && pres.precio !== "") {
    return `${vol} — S/ ${pres.precio}`;
  }
  return `${vol} — Consultar`;
}

function normalizarWhatsApp(valor) {
  const digitos = String(valor || "").replace(/\D/g, "");
  return digitos || "51984118322";
}

function construirUrlWhatsAppPedido(producto, presentacionElegida) {
  const numero = normalizarWhatsApp(datos.whatsapp);
  const marca = producto.marca || "Hampiway";
  const linea = producto.linea ? ` (${producto.linea})` : "";
  const formatoTexto = presentacionElegida
    ? formatearPresentacion(presentacionElegida)
    : "Presentación a confirmar";

  const mensaje = [
    "Hola Hampiway, deseo consultar / pedir:",
    `• Producto: ${producto.nombre}${linea}`,
    `• Marca: ${marca}`,
    `• Presentación: ${formatoTexto}`
  ].join("\n");

  return `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`;
}

function asegurarModalPedido() {
  let modal = document.getElementById("modal-pedido-hampiway");
  if (modal) return modal;

  modal = document.createElement("div");
  modal.id = "modal-pedido-hampiway";
  modal.className = "modal-pedido";
  modal.setAttribute("aria-hidden", "true");
  modal.innerHTML = `
    <div class="modal-pedido-dialogo" role="dialog" aria-modal="true" aria-labelledby="modal-pedido-titulo">
      <button type="button" class="modal-pedido-cerrar" aria-label="Cerrar ficha">×</button>
      <div class="modal-pedido-cuerpo">
        <img id="modal-pedido-img" class="modal-pedido-img" alt="" />
        <div class="modal-pedido-info">
          <span id="modal-pedido-linea" class="etiqueta-linea"></span>
          <h2 id="modal-pedido-titulo" class="nombre-producto"></h2>
          <p id="modal-pedido-botanico" class="nombre-botanico"></p>
          <p id="modal-pedido-desc" class="resumen"></p>
          <div class="modal-pedido-selector-wrap">
            <span class="modal-pedido-etiqueta">Elige presentación:</span>
            <div id="modal-pedido-opciones" class="modal-pedido-opciones"></div>
          </div>
          <div class="modal-pedido-acciones">
            <a id="modal-pedido-wa" class="boton-filtro modal-pedido-wa" target="_blank" rel="noopener noreferrer">
              Pedir por WhatsApp
            </a>
            <button type="button" id="modal-pedido-zoom" class="boton-chip">Ver foto completa</button>
          </div>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  const cerrar = () => cerrarModalPedido();
  modal.querySelector(".modal-pedido-cerrar")?.addEventListener("click", cerrar);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) cerrar();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.classList.contains("activo")) cerrar();
  });

  return modal;
}

function cerrarModalPedido() {
  const modal = document.getElementById("modal-pedido-hampiway");
  if (!modal || !modal.classList.contains("activo")) return;
  modal.classList.remove("activo");
  modal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  if (focoPrevioModal && typeof focoPrevioModal.focus === "function") {
    focoPrevioModal.focus();
  }
  focoPrevioModal = null;
}

function abrirModalPedido(producto, origenElemento) {
  const modal = asegurarModalPedido();
  focoPrevioModal = origenElemento || document.activeElement;

  modal.dataset.linea = producto.linea || "";

  const img = modal.querySelector("#modal-pedido-img");
  const lineaEl = modal.querySelector("#modal-pedido-linea");
  const tituloEl = modal.querySelector("#modal-pedido-titulo");
  const botEl = modal.querySelector("#modal-pedido-botanico");
  const descEl = modal.querySelector("#modal-pedido-desc");
  const opcionesEl = modal.querySelector("#modal-pedido-opciones");
  const waBtn = modal.querySelector("#modal-pedido-wa");
  const zoomBtn = modal.querySelector("#modal-pedido-zoom");

  const rutaPorDefecto = `img/${crearSlug(producto.linea || "hampiway")}/${crearSlug(producto.nombre || "producto")}.webp`;
  img.src = producto.imagen || rutaPorDefecto;
  img.alt = producto.nombre || "Producto Hampiway";
  lineaEl.textContent = producto.linea
    ? (ETIQUETAS_LINEA[producto.linea] || (producto.quechua ? `${producto.linea} · ${producto.quechua}` : producto.linea))
    : (producto.marca || "Hampiway");
  tituloEl.textContent = producto.nombre || "Producto";

  if (producto.botanico) {
    botEl.textContent = producto.botanico;
    botEl.hidden = false;
  } else {
    botEl.hidden = true;
  }

  descEl.textContent = producto.descripcion || "";

  const presentaciones = Array.isArray(producto.presentaciones) ? producto.presentaciones : [];
  opcionesEl.innerHTML = "";
  let seleccionada = presentaciones[0] || null;

  const actualizarEnlace = () => {
    waBtn.href = construirUrlWhatsAppPedido(producto, seleccionada);
    waBtn.textContent = seleccionada
      ? `Pedir por WhatsApp · ${formatearPresentacion(seleccionada)}`
      : "Consultar por WhatsApp";
  };

  if (presentaciones.length > 0) {
    presentaciones.forEach((pres, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = idx === 0 ? "opcion-presentacion activa" : "opcion-presentacion";
      btn.textContent = formatearPresentacion(pres);
      btn.addEventListener("click", () => {
        seleccionada = pres;
        opcionesEl.querySelectorAll(".opcion-presentacion").forEach((el) => el.classList.remove("activa"));
        btn.classList.add("activa");
        actualizarEnlace();
      });
      opcionesEl.appendChild(btn);
    });
  } else {
    const aviso = document.createElement("span");
    aviso.className = "resumen";
    aviso.textContent = "Consulta disponibilidad y formatos directamente.";
    opcionesEl.appendChild(aviso);
  }

  actualizarEnlace();
  waBtn.setAttribute("role", "button");
  waBtn.onclick = (e) => {
    e.preventDefault();
    const url = construirUrlWhatsAppPedido(producto, seleccionada);
    if (!url) return;
    waBtn.href = url;
    const win = window.open(url, "_blank", "noopener,noreferrer");
    if (!win) {
      window.location.assign(url);
    }
  };

  zoomBtn.onclick = () => {
    const srcActual = img.currentSrc || img.src;
    cerrarModalPedido();
    abrirVisorFotografia(srcActual, img.alt, origenElemento);
  };

  modal.classList.add("activo");
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  modal.querySelector(".modal-pedido-cerrar")?.focus();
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
  if (campoBusqueda) campoBusqueda.value = "";
  crearFiltros();
  mostrarProductos();
  campoBusqueda?.focus();
});

document.addEventListener("click", (evento) => {
  if (listaResultados && !listaResultados.hidden && !evento.target.closest?.(".buscador-campo")) {
    listaResultados.hidden = true;
  }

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

function sincronizarWhatsAppFlotante() {
  const flotante = document.querySelector(".whatsapp-flotante");
  if (flotante) flotante.href = `https://wa.me/${normalizarWhatsApp(datos.whatsapp)}`;
}

async function iniciarCatalogo() {
  textoContador.textContent = "Cargando productos...";
  try {
    const respuesta = await fetch("./productos.json", { cache: "no-store" });
    if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status} al leer productos.json`);
    const json = await respuesta.json();
    datos = {
      whatsapp: normalizarWhatsApp(json.whatsapp || datos.whatsapp),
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

iniciarCatalogo();