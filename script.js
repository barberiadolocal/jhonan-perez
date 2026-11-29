// 1. INICIALIZACIÓN DE LA TABLA CON LOS DATOS
let filasActuales = 3;
let colsActuales = 3;

window.onload = function () {
    generarTabla(true);
    inicializarTema();
};

function inicializarTema() {
    const btnTema = document.getElementById("btn-tema");
    if (!btnTema) return;
    btnTema.addEventListener("click", function () {
        document.body.classList.toggle("tema-claro");
        if (document.body.classList.contains("tema-claro")) {
            btnTema.innerText = "🌙 Apagar Luz";
        } else {
            btnTema.innerText = "☀️ Encender Luz";
        }
    });
}

function generarTabla(cargarEjemplo = false) {
    const m = Math.min(8, Math.max(2, parseInt(document.getElementById("num-origenes").value) || 3));
    const n = Math.min(8, Math.max(2, parseInt(document.getElementById("num-destinos").value) || 3));
    filasActuales = m;
    colsActuales = n;
    const tabla = document.getElementById("tabla-entrada");
    const origEjemplo = ["TA", "TB", "TC"];
    const destEjemplo = ["MO", "RH", "IL"];
    const costosEjemplo = [
        [4, 6, 8],
        [5, 0, 7],
        [6, 5, 4]
    ];
    const ofertaEjemplo = [40, 35, 25];
    const demandaEjemplo = [30, 40, 30];
    const totalEjemplo = (cargarEjemplo && m === 3 && n === 3) ? 100 : 0;

    let html = `<tr><th>ORIGEN \\ DESTINO</th>`;
    for (let j = 0; j < n; j++) {
        let nomD = (cargarEjemplo && j < 3) ? destEjemplo[j] : `D${j + 1}`;
        html += `<th><input type="text" id="dest-${j}" class="input-nombre" value="${nomD}"></th>`;
    }
    html += `<th>Oferta</th></tr>`;

    for (let i = 0; i < m; i++) {
        let nomO = (cargarEjemplo && i < 3) ? origEjemplo[i] : `O${i + 1}`;
        html += `<tr><th><input type="text" id="orig-${i}" class="input-nombre" value="${nomO}"></th>`;
        for (let j = 0; j < n; j++) {
            let valC = (cargarEjemplo && i < 3 && j < 3) ? costosEjemplo[i][j] : 0;
            html += `<td><input type="number" id="c-${i}-${j}" class="input-costo" value="${valC}"></td>`;
        }
        let valO = (cargarEjemplo && i < 3) ? ofertaEjemplo[i] : 0;
        html += `<td><input type="number" id="o-${i}" class="input-od" value="${valO}" oninput="actualizarTotales()"></td></tr>`;
    }

    html += `<tr><th>Demanda</th>`;
    for (let j = 0; j < n; j++) {
        let valD = (cargarEjemplo && j < 3) ? demandaEjemplo[j] : 0;
        html += `<td><input type="number" id="d-${j}" class="input-od" value="${valD}" oninput="actualizarTotales()"></td>`;
    }
    // Casilla editable igual a las demás para el total / valor modificable
    html += `<td><input type="number" id="total-od" class="input-od" value="${totalEjemplo}"></td></tr>`;
    tabla.innerHTML = html;
    actualizarTotales();
}

function actualizarTotales() {
    let sumO = 0, sumD = 0;
    for (let i = 0; i < filasActuales; i++) {
        const elO = document.getElementById(`o-${i}`);
        if (elO) sumO += parseFloat(elO.value) || 0;
    }
    for (let j = 0; j < colsActuales; j++) {
        const elD = document.getElementById(`d-${j}`);
        if (elD) sumD += parseFloat(elD.value) || 0;
    }
    const elTotal = document.getElementById("total-od");
    if (!elTotal) return;
    if (sumO === sumD) {
        elTotal.value = redondear(sumO);
    } else {
        elTotal.value = redondear(Math.max(sumO, sumD));
    }
}

function imprimirPDF() {
    window.print();
}

// ==========================================
// 2. LECTURA DE IMAGEN PRECISA (GALERÍA O CTRL+V)
// ==========================================
let archivoImagenActual = null;
let urlVistaPreviaActual = null;

document.getElementById("input-imagen").addEventListener("change", function (e) {
    if (e.target.files && e.target.files[0]) {
        cargarVistaPrevia(e.target.files[0]);
    }
});

window.addEventListener("paste", function (e) {
    const items = (e.clipboardData || e.originalEvent.clipboardData).items;
    for (let item of items) {
        if (item.type.indexOf("image") !== -1) {
            cargarVistaPrevia(item.getAsFile());
            break;
        }
    }
});

function cargarVistaPrevia(file) {
    archivoImagenActual = file;
    const img = document.getElementById("vista-previa");
    if (urlVistaPreviaActual) {
        URL.revokeObjectURL(urlVistaPreviaActual);
    }
    urlVistaPreviaActual = URL.createObjectURL(file);
    img.src = urlVistaPreviaActual;
    img.style.display = "block";
    document.getElementById("estado-ocr").innerText = "Imagen lista. Presiona 'Extraer Números'.";
}

function limpiarCasillasMatriz(m, n) {
    for (let i = 0; i < m; i++) {
        for (let j = 0; j < n; j++) {
            const elC = document.getElementById(`c-${i}-${j}`);
            if (elC) elC.value = 0;
        }
        const elO = document.getElementById(`o-${i}`);
        if (elO) elO.value = 0;
    }
    for (let j = 0; j < n; j++) {
        const elD = document.getElementById(`d-${j}`);
        if (elD) elD.value = 0;
    }
    const elTotal = document.getElementById("total-od");
    if (elTotal) elTotal.value = 0;
}

// Preprocesa la imagen (escala de grises + alto contraste + escalado) para que OCR no confunda dígitos
function preprocesarImagenParaOCR(file) {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = function (ev) {
            const imagen = new Image();
            imagen.onload = function () {
                const factorEscala = imagen.width < 1200 ? 2 : 1;
                const canvas = document.createElement("canvas");
                canvas.width = imagen.width * factorEscala;
                canvas.height = imagen.height * factorEscala;
                const ctx = canvas.getContext("2d");
                ctx.imageSmoothingEnabled = true;
                ctx.drawImage(imagen, 0, 0, canvas.width, canvas.height);

                const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                const data = imgData.data;
                for (let k = 0; k < data.length; k += 4) {
                    const gris = 0.299 * data[k] + 0.587 * data[k + 1] + 0.114 * data[k + 2];
                    // Aumenta contraste suavemente sin destruir dígitos finos
                    const contrastado = gris > 150 ? Math.min(255, (gris - 128) * 1.45 + 128) : Math.max(0, (gris - 128) * 1.45 + 128);
                    data[k] = contrastado;
                    data[k + 1] = contrastado;
                    data[k + 2] = contrastado;
                }
                ctx.putImageData(imgData, 0, 0);
                resolve(canvas.toDataURL("image/png"));
            };
            imagen.onerror = () => resolve(file);
            imagen.src = ev.target.result;
        };
        reader.onerror = () => resolve(file);
        reader.readAsDataURL(file);
    });
}

// Parsea las palabras detectadas con coordenadas (x, y) y las agrupa por filas reales
function reconstruirFilasDesdePalabrasOCR(words) {
    if (!Array.isArray(words) || words.length === 0) return [];
    const tokens = [];
    for (const w of words) {
        const textoLimpio = (w.text || "").replace(/[^0-9.,-]/g, "").trim();
        const matches = textoLimpio.match(/-?\d+(?:[.,]\d+)?/g);
        if (!matches || !w.bbox) continue;
        const cx = (w.bbox.x0 + w.bbox.x1) / 2;
        const cy = (w.bbox.y0 + w.bbox.y1) / 2;
        const h = Math.max(10, w.bbox.y1 - w.bbox.y0);
        for (const mStr of matches) {
            const val = parseFloat(mStr.replace(",", "."));
            if (!Number.isNaN(val)) {
                tokens.push({ val, cx, cy, h });
            }
        }
    }
    if (tokens.length === 0) return [];

    tokens.sort((a, b) => a.cy - b.cy);
    const filas = [];
    for (const tok of tokens) {
        let filaDestino = null;
        for (const fila of filas) {
            const toleranciaY = Math.max(12, Math.min(fila.avgH, tok.h) * 0.65);
            if (Math.abs(tok.cy - fila.avgY) <= toleranciaY) {
                filaDestino = fila;
                break;
            }
        }
        if (!filaDestino) {
            filas.push({
                avgY: tok.cy,
                avgH: tok.h,
                items: [tok]
            });
        } else {
            filaDestino.items.push(tok);
            filaDestino.avgY = filaDestino.items.reduce((acc, item) => acc + item.cy, 0) / filaDestino.items.length;
            filaDestino.avgH = filaDestino.items.reduce((acc, item) => acc + item.h, 0) / filaDestino.items.length;
        }
    }

    return filas
        .sort((a, b) => a.avgY - b.avgY)
        .map(f => f.items.sort((a, b) => a.cx - b.cx).map(item => item.val));
}

async function extraerDatosDeImagen() {
    if (!archivoImagenActual) {
        document.getElementById("estado-ocr").innerText = "Primero selecciona o pega una imagen.";
        return;
    }
    const estado = document.getElementById("estado-ocr");
    estado.innerText = "Analizando imagen con precisión, espera unos segundos...";

    const m = filasActuales;
    const n = colsActuales;

    try {
        const imagenProcesada = await preprocesarImagenParaOCR(archivoImagenActual);
        const resultado = await Tesseract.recognize(imagenProcesada, "eng", {
            tessedit_char_whitelist: "0123456789., "
        });

        let filasNumericas = reconstruirFilasDesdePalabrasOCR(resultado.data && resultado.data.words);

        // Respaldo por líneas de texto si no hubo suficientes palabras con bbox
        if (filasNumericas.length < m) {
            const lineasTexto = (resultado.data.text || "")
                .split("\n")
                .map(l => (l.match(/-?\d+(?:[.,]\d+)?/g) || []).map(x => parseFloat(x.replace(",", "."))).filter(x => !Number.isNaN(x)))
                .filter(nums => nums.length >= 2);
            if (lineasTexto.length > filasNumericas.length) {
                filasNumericas = lineasTexto;
            }
        }

        const filasOrigen = filasNumericas.filter(f => f.length >= n + 1);
        const candidatoDemanda = filasNumericas.filter(f => f.length >= n && !filasOrigen.includes(f));

        if (filasOrigen.length < m) {
            estado.innerText = "No se detectaron suficientes filas completas en la imagen. Verifica o ajusta los números en la tabla.";
            return;
        }

        limpiarCasillasMatriz(m, n);

        // Toma las filas de orígenes (costos + oferta)
        for (let i = 0; i < m; i++) {
            const fila = filasOrigen[i].slice(-(n + 1));
            for (let j = 0; j < n; j++) {
                const elC = document.getElementById(`c-${i}-${j}`);
                if (elC) elC.value = fila[j];
            }
            const elO = document.getElementById(`o-${i}`);
            if (elO) elO.value = fila[n];
        }

        // Busca fila de demanda (después de las filas de origen o de longitud >= n)
        let filaDem = null;
        if (candidatoDemanda.length > 0) {
            filaDem = candidatoDemanda[candidatoDemanda.length - 1];
        } else if (filasNumericas.length > m) {
            const extra = filasNumericas[filasNumericas.length - 1];
            if (extra.length >= n) filaDem = extra;
        }

        if (filaDem) {
            const valoresDem = filaDem.slice(0, n);
            for (let j = 0; j < n; j++) {
                const elD = document.getElementById(`d-${j}`);
                if (elD) elD.value = valoresDem[j];
            }
        }

        actualizarTotales();
        estado.innerText = "Números extraídos en la matriz, oferta y demanda. Revisa y presiona 'Resolver Problema'.";
    } catch (err) {
        estado.innerText = "No se pudo leer la imagen con claridad. Puedes escribir los números directamente en la tabla.";
    }
}

// ==========================================
// 3. FUNCIÓN PRINCIPAL: RESOLVER TODO
// ==========================================
function mostrarResultados() {
    const mOrig = filasActuales;
    const nOrig = colsActuales;
    let origenes = [], destinos = [], costos = [], oferta = [], demanda = [];

    for (let i = 0; i < mOrig; i++) {
        origenes.push(document.getElementById(`orig-${i}`).value.trim() || `O${i + 1}`);
        oferta.push(parseFloat(document.getElementById(`o-${i}`).value) || 0);
        costos[i] = [];
        for (let j = 0; j < nOrig; j++) {
            costos[i][j] = parseFloat(document.getElementById(`c-${i}-${j}`).value) || 0;
        }
    }
    for (let j = 0; j < nOrig; j++) {
        destinos.push(document.getElementById(`dest-${j}`).value.trim() || `D${j + 1}`);
        demanda.push(parseFloat(document.getElementById(`d-${j}`).value) || 0);
    }

    const totalOferta = oferta.reduce((a, b) => a + b, 0);
    const totalDemanda = demanda.reduce((a, b) => a + b, 0);

    if (totalOferta <= 0 || totalDemanda <= 0) {
        alert("Ingresa valores mayores a 0 en la Oferta y la Demanda.");
        return;
    }

    // --- PASO 1: BALANCEO AUTOMÁTICO ---
    let tipoFicticio = "ninguno"; // "destino" | "origen" | "ninguno"
    let diferencia = 0;
    let msgBalance = "";

    if (totalOferta === totalDemanda) {
        msgBalance = `Modelo BALANCEADO (Oferta = ${redondear(totalOferta)}, Demanda = ${redondear(totalDemanda)}). No se requiere fila ni columna ficticia.`;
    } else if (totalOferta > totalDemanda) {
        tipoFicticio = "destino";
        diferencia = redondear(totalOferta - totalDemanda);
        destinos.push("Destino Ficticio");
        demanda.push(diferencia);
        for (let i = 0; i < origenes.length; i++) costos[i].push(0);
        msgBalance = `Modelo DESBALANCEADO (Oferta ${redondear(totalOferta)} > Demanda ${redondear(totalDemanda)}). Se agregó un <strong>Destino Ficticio</strong> con demanda de <strong>${diferencia}</strong> y costos en <strong>0</strong>.`;
    } else {
        tipoFicticio = "origen";
        diferencia = redondear(totalDemanda - totalOferta);
        origenes.push("Origen Ficticio");
        oferta.push(diferencia);
        costos.push(new Array(destinos.length).fill(0));
        msgBalance = `Modelo DESBALANCEADO (Demanda ${redondear(totalDemanda)} > Oferta ${redondear(totalOferta)}). Se agregó un <strong>Origen Ficticio</strong> con oferta de <strong>${diferencia}</strong> y costos en <strong>0</strong>.`;
    }

    // --- PASO 2: LOS 3 MÉTODOS INICIALES ---
    const resNoroeste = resolverEsquinaNoroeste(costos, oferta, demanda);
    const resCostoMin = resolverCostoMinimo(costos, oferta, demanda);
    const resVogel = resolverVogel(costos, oferta, demanda);

    const metodos = [
        { nombre: "Esquina Noroeste", res: resNoroeste },
        { nombre: "Costo Mínimo", res: resCostoMin },
        { nombre: "Aproximación de Vogel", res: resVogel }
    ];
    let mejorInicial = metodos.reduce((a, b) => (b.res.costoTotal < a.res.costoTotal ? b : a));

    // --- PASO 3: SOLUCIÓN ÓPTIMA (MÉTODO MODI) ---
    const resOptimo = optimizarMODI(costos, mejorInicial.res);

    // --- PASO 4: CONSTRUIR REPORTE EN PANTALLA (CON BOTÓN IMPRIMIR / PDF, ESQUEMA PL E INFORME) ---
    const divResultados = document.getElementById("resultados");
    divResultados.innerHTML = `
        <div class="barra-acciones-pdf">
            <button type="button" class="btn-imprimir-pdf" onclick="imprimirPDF()">🖨️ Imprimir / PDF</button>
        </div>

        <div class="bloque-paso">
            <h2>Esquema de Programación Lineal (Esq. PL)</h2>
            ${construirEsquemaPL(origenes, destinos, costos, oferta, demanda)}
        </div>

        <div class="bloque-paso">
            <h2>Paso 1: Verificación y Balanceo del Modelo</h2>
            <p class="etiqueta-balance">${msgBalance}</p>
            ${construirTablaBalanceada(origenes, destinos, costos, oferta, demanda, tipoFicticio)}
        </div>

        <div class="bloque-paso">
            <h2>Paso 2: Métodos de Solución Inicial</h2>
            
            <h3>1. Método de la Esquina Noroeste (Z = $${resNoroeste.costoTotal})</h3>
            ${construirTablaSolucion(origenes, destinos, costos, oferta, demanda, resNoroeste, tipoFicticio)}
            ${construirDesglose(origenes, destinos, costos, resNoroeste)}
            <hr>

            <h3>2. Método del Costo Mínimo (Z = $${resCostoMin.costoTotal})</h3>
            ${construirTablaSolucion(origenes, destinos, costos, oferta, demanda, resCostoMin, tipoFicticio)}
            ${construirDesglose(origenes, destinos, costos, resCostoMin)}
            <hr>

            <h3>3. Método de Aproximación de Vogel (Z = $${resVogel.costoTotal})</h3>
            ${construirTablaSolucion(origenes, destinos, costos, oferta, demanda, resVogel, tipoFicticio)}
            ${construirDesglose(origenes, destinos, costos, resVogel)}

            <h3>Comparativa de Métodos Iniciales</h3>
            <div class="tabla-scroll">
                <table>
                    <tr><th>Método</th><th>Costo Inicial (Z)</th></tr>
                    <tr><td>Esquina Noroeste</td><td><strong>$${resNoroeste.costoTotal}</strong></td></tr>
                    <tr><td>Costo Mínimo</td><td><strong>$${resCostoMin.costoTotal}</strong></td></tr>
                    <tr><td>Aproximación de Vogel</td><td><strong>$${resVogel.costoTotal}</strong></td></tr>
                </table>
            </div>
        </div>

        <div class="bloque-paso bloque-optimo">
            <h2>Paso 3: Solución Óptima (Método MODI)</h2>
            <p>Partiendo de la mejor solución inicial (<strong>${mejorInicial.nombre}</strong> con Z = $${mejorInicial.res.costoTotal}), ${
                resOptimo.costoTotal < mejorInicial.res.costoTotal
                    ? `se optimizó la tabla en ${resOptimo.iteraciones} iteración(es), reduciendo el costo a <strong>$${resOptimo.costoTotal}</strong>.`
                    : `se comprobó mediante los multiplicadores (u, v) que todos los costos reducidos son ≥ 0, confirmando que <strong>$${resOptimo.costoTotal}</strong> ya es el costo mínimo óptimo.`
            }</p>
            ${construirTablaSolucion(origenes, destinos, costos, oferta, demanda, resOptimo, tipoFicticio)}
            ${construirDesglose(origenes, destinos, costos, resOptimo)}
            <h2>Costo Total Óptimo = $${resOptimo.costoTotal}</h2>
        </div>

        <div class="bloque-paso">
            <h2>Paso 4: Informe del Resultado (Inf. Result.) e Interpretación Final</h2>
            ${construirInformeResultadoPizarra(origenes, destinos, costos, oferta, demanda, resOptimo, tipoFicticio)}
        </div>

        <div class="barra-acciones-pdf">
            <button type="button" class="btn-imprimir-pdf" onclick="imprimirPDF()">🖨️ Imprimir / PDF</button>
        </div>
    `;
    divResultados.style.display = "block";
    divResultados.scrollIntoView({ behavior: "smooth" });
}

// ==========================================
// 4. ALGORITMOS DE TRANSPORTE
// ==========================================
function resolverEsquinaNoroeste(costos, oferta, demanda) {
    const m = oferta.length, n = demanda.length;
    let alloc = Array.from({ length: m }, () => Array(n).fill(0));
    let isBasic = Array.from({ length: m }, () => Array(n).fill(false));
    let remO = [...oferta], remD = [...demanda];
    let i = 0, j = 0;
    while (i < m && j < n) {
        let cant = Math.min(remO[i], remD[j]);
        alloc[i][j] = cant;
        isBasic[i][j] = true;
        remO[i] -= cant;
        remD[j] -= cant;
        if (i === m - 1 && j === n - 1) break;
        if (remO[i] === 0 && i < m - 1) i++;
        else j++;
    }
    return { alloc, isBasic, costoTotal: calcularZ(costos, alloc) };
}

function resolverCostoMinimo(costos, oferta, demanda) {
    const m = oferta.length, n = demanda.length;
    let alloc = Array.from({ length: m }, () => Array(n).fill(0));
    let isBasic = Array.from({ length: m }, () => Array(n).fill(false));
    let remO = [...oferta], remD = [...demanda];
    let rowDone = Array(m).fill(false), colDone = Array(n).fill(false);
    while (rowDone.includes(false) && colDone.includes(false)) {
        let minC = Infinity, bi = -1, bj = -1;
        for (let i = 0; i < m; i++) {
            if (rowDone[i]) continue;
            for (let j = 0; j < n; j++) {
                if (!colDone[j] && costos[i][j] < minC) {
                    minC = costos[i][j]; bi = i; bj = j;
                }
            }
        }
        if (bi === -1) break;
        asignarYMarcar(bi, bj, alloc, isBasic, remO, remD, rowDone, colDone);
    }
    return { alloc, isBasic, costoTotal: calcularZ(costos, alloc) };
}

function resolverVogel(costos, oferta, demanda) {
    const m = oferta.length, n = demanda.length;
    let alloc = Array.from({ length: m }, () => Array(n).fill(0));
    let isBasic = Array.from({ length: m }, () => Array(n).fill(false));
    let remO = [...oferta], remD = [...demanda];
    let rowDone = Array(m).fill(false), colDone = Array(n).fill(false);
    while (rowDone.includes(false) && colDone.includes(false)) {
        const activeRows = rowDone.map((d, i) => (!d ? i : -1)).filter(i => i !== -1);
        const activeCols = colDone.map((d, j) => (!d ? j : -1)).filter(j => j !== -1);
        let bi = -1, bj = -1;
        if (activeRows.length === 1 || activeCols.length === 1) {
            let minC = Infinity;
            for (let i of activeRows) {
                for (let j of activeCols) {
                    if (costos[i][j] < minC) { minC = costos[i][j]; bi = i; bj = j; }
                }
            }
        } else {
            let maxPen = -1, mejorCosto = Infinity;
            for (let i of activeRows) {
                let vals = activeCols.map(j => ({ c: costos[i][j], j })).sort((a, b) => a.c - b.c);
                let pen = vals[1].c - vals[0].c;
                if (pen > maxPen || (pen === maxPen && vals[0].c < mejorCosto)) {
                    maxPen = pen; mejorCosto = vals[0].c; bi = i; bj = vals[0].j;
                }
            }
            for (let j of activeCols) {
                let vals = activeRows.map(i => ({ c: costos[i][j], i })).sort((a, b) => a.c - b.c);
                let pen = vals[1].c - vals[0].c;
                if (pen > maxPen || (pen === maxPen && vals[0].c < mejorCosto)) {
                    maxPen = pen; mejorCosto = vals[0].c; bi = vals[0].i; bj = j;
                }
            }
        }
        asignarYMarcar(bi, bj, alloc, isBasic, remO, remD, rowDone, colDone);
    }
    return { alloc, isBasic, costoTotal: calcularZ(costos, alloc) };
}

function asignarYMarcar(i, j, alloc, isBasic, remO, remD, rowDone, colDone) {
    let cant = Math.min(remO[i], remD[j]);
    alloc[i][j] = cant;
    isBasic[i][j] = true;
    remO[i] -= cant;
    remD[j] -= cant;
    const filasActivas = rowDone.filter(d => !d).length;
    if (remO[i] === 0 && remD[j] === 0) {
        if (filasActivas > 1) rowDone[i] = true;
        else colDone[j] = true;
    } else if (remO[i] === 0) {
        rowDone[i] = true;
    } else {
        colDone[j] = true;
    }
}

// ==========================================
// 5. OPTIMIZACIÓN MODI (u, v + CICLO CERRADO)
// ==========================================
function optimizarMODI(costos, solInicial) {
    const m = costos.length, n = costos[0].length;
    let alloc = solInicial.alloc.map(f => [...f]);
    let isBasic = solInicial.isBasic.map(f => [...f]);
    let iteraciones = 0;

    for (let iter = 0; iter < 100; iter++) {
        let u = Array(m).fill(null), v = Array(n).fill(null);
        u[0] = 0;
        let cambio = true;
        while (cambio) {
            cambio = false;
            for (let i = 0; i < m; i++) {
                for (let j = 0; j < n; j++) {
                    if (isBasic[i][j]) {
                        if (u[i] !== null && v[j] === null) { v[j] = costos[i][j] - u[i]; cambio = true; }
                        else if (v[j] !== null && u[i] === null) { u[i] = costos[i][j] - v[j]; cambio = true; }
                    }
                }
            }
            if (!cambio) {
                let idxU = u.indexOf(null);
                if (idxU !== -1) {
                    u[idxU] = 0;
                    cambio = true;
                } else {
                    let idxV = v.indexOf(null);
                    if (idxV !== -1) {
                        v[idxV] = 0;
                        cambio = true;
                    }
                }
            }
        }

        let minDelta = 0, enterI = -1, enterJ = -1;
        for (let i = 0; i < m; i++) {
            for (let j = 0; j < n; j++) {
                if (!isBasic[i][j]) {
                    let delta = costos[i][j] - (u[i] + v[j]);
                    if (delta < minDelta - 1e-9) {
                        minDelta = delta; enterI = i; enterJ = j;
                    }
                }
            }
        }
        if (enterI === -1) break;

        const ciclo = encontrarCiclo(enterI, enterJ, isBasic, m, n);
        if (!ciclo) break;

        let theta = Infinity;
        for (let k = 1; k < ciclo.length; k += 2) {
            let [ri, cj] = ciclo[k];
            if (alloc[ri][cj] < theta) theta = alloc[ri][cj];
        }

        let salio = false;
        for (let k = 0; k < ciclo.length; k++) {
            let [ri, cj] = ciclo[k];
            if (k % 2 === 0) {
                alloc[ri][cj] += theta;
            } else {
                alloc[ri][cj] -= theta;
                if (!salio && Math.abs(alloc[ri][cj]) < 1e-9) {
                    alloc[ri][cj] = 0;
                    isBasic[ri][cj] = false;
                    salio = true;
                }
            }
        }
        isBasic[enterI][enterJ] = true;
        iteraciones++;
    }
    return { alloc, isBasic, costoTotal: calcularZ(costos, alloc), iteraciones };
}

function encontrarCiclo(startI, startJ, isBasic, m, n) {
    let camino = [[startI, startJ]];
    function dfs(ci, cj, buscarEnFila) {
        if (buscarEnFila) {
            for (let j = 0; j < n; j++) {
                if (j === cj) continue;
                if (ci === startI && j === startJ && camino.length >= 4) return true;
                if (isBasic[ci][j] && !camino.some(p => p[0] === ci && p[1] === j)) {
                    camino.push([ci, j]);
                    if (dfs(ci, j, false)) return true;
                    camino.pop();
                }
            }
        } else {
            for (let i = 0; i < m; i++) {
                if (i === ci) continue;
                if (i === startI && cj === startJ && camino.length >= 4) return true;
                if (isBasic[i][cj] && !camino.some(p => p[0] === i && p[1] === cj)) {
                    camino.push([i, cj]);
                    if (dfs(i, cj, true)) return true;
                    camino.pop();
                }
            }
        }
        return false;
    }
    return dfs(startI, startJ, true) ? camino : null;
}

function calcularZ(costos, alloc) {
    let total = 0;
    for (let i = 0; i < costos.length; i++) {
        for (let j = 0; j < costos[0].length; j++) {
            total += costos[i][j] * alloc[i][j];
        }
    }
    return redondear(total);
}

function redondear(num) {
    return Math.round((num + Number.EPSILON) * 100) / 100;
}

// ==========================================
// 6. FUNCIONES PARA GENERAR TABLAS, ESQUEMA PL E INFORME
// ==========================================
function construirEsquemaPL(origenes, destinos, costos, oferta, demanda) {
    const m = origenes.length;
    const n = destinos.length;

    let termsFO = [];
    for (let i = 0; i < m; i++) {
        for (let j = 0; j < n; j++) {
            termsFO.push(`${costos[i][j]}X_${i + 1}${j + 1}`);
        }
    }

    let restOfertaHtml = "";
    for (let i = 0; i < m; i++) {
        let varsFila = [];
        for (let j = 0; j < n; j++) varsFila.push(`X_${i + 1}${j + 1}`);
        restOfertaHtml += `<span class="formula-linea">${varsFila.join(" + ")} ≤ ${redondear(oferta[i])}  (${origenes[i]})</span>`;
    }

    let restDemandaHtml = "";
    for (let j = 0; j < n; j++) {
        let varsCol = [];
        for (let i = 0; i < m; i++) varsCol.push(`X_${i + 1}${j + 1}`);
        restDemandaHtml += `<span class="formula-linea">${varsCol.join(" + ")} ≥ ${redondear(demanda[j])}  (${destinos[j]})</span>`;
    }

    return `
        <div class="esquema-pl">
            <p><strong>1. Variables de Decisión (X<sub>ij</sub>):</strong> Cantidad de unidades enviadas desde el origen <em>i</em> hacia el destino <em>j</em>.</p>
            <p><strong>2. Función Objetivo (FO):</strong></p>
            <span class="formula-linea">Minimizar Z = ${termsFO.join(" + ")}</span>
            <p><strong>3. Restricciones de Oferta / Capacidad (Rest.):</strong></p>
            ${restOfertaHtml}
            <p><strong>4. Restricciones de Demanda (Rest.):</strong></p>
            ${restDemandaHtml}
            <p><strong>5. Condición de No Negatividad:</strong> <span class="formula-linea">X<sub>ij</sub> ≥ 0  ∀ i, j</span></p>
        </div>
    `;
}

function construirTablaBalanceada(origenes, destinos, costos, oferta, demanda, tipoFicticio) {
    const m = origenes.length;
    const n = destinos.length;
    const total = redondear(oferta.reduce((a, b) => a + b, 0));
    let html = `<div class="tabla-scroll"><table><tr><th>ORIGEN \\ DESTINO</th>`;
    for (let j = 0; j < n; j++) {
        const esFict = tipoFicticio === "destino" && j === n - 1;
        html += `<th class="${esFict ? "celda-ficticia" : ""}">${destinos[j]}</th>`;
    }
    html += `<th>Oferta</th></tr>`;

    for (let i = 0; i < m; i++) {
        const esFictFila = tipoFicticio === "origen" && i === m - 1;
        html += `<tr><th class="${esFictFila ? "celda-ficticia" : ""}">${origenes[i]}</th>`;
        for (let j = 0; j < n; j++) {
            const esFict = esFictFila || (tipoFicticio === "destino" && j === n - 1);
            html += `<td class="${esFict ? "celda-ficticia" : ""}">${costos[i][j]}</td>`;
        }
        html += `<td class="${esFictFila ? "celda-ficticia" : ""}"><strong>${oferta[i]}</strong></td></tr>`;
    }

    html += `<tr><th>Demanda</th>`;
    for (let j = 0; j < n; j++) {
        const esFictCol = tipoFicticio === "destino" && j === n - 1;
        html += `<td class="${esFictCol ? "celda-ficticia" : ""}"><strong>${demanda[j]}</strong></td>`;
    }
    html += `<td><strong>${total}</strong></td></tr></table></div>`;
    return html;
}

function construirTablaSolucion(origenes, destinos, costos, oferta, demanda, sol, tipoFicticio) {
    const m = origenes.length;
    const n = destinos.length;
    const total = redondear(oferta.reduce((a, b) => a + b, 0));
    let html = `<div class="tabla-scroll"><table><tr><th>ORIGEN \\ DESTINO</th>`;
    for (let j = 0; j < n; j++) {
        const esFict = tipoFicticio === "destino" && j === n - 1;
        html += `<th class="${esFict ? "celda-ficticia" : ""}">${destinos[j]}</th>`;
    }
    html += `<th>Oferta</th></tr>`;

    for (let i = 0; i < m; i++) {
        const esFictFila = tipoFicticio === "origen" && i === m - 1;
        html += `<tr><th class="${esFictFila ? "celda-ficticia" : ""}">${origenes[i]}</th>`;
        for (let j = 0; j < n; j++) {
            const val = redondear(sol.alloc[i][j]);
            const esFict = esFictFila || (tipoFicticio === "destino" && j === n - 1);
            let clase = "";
            if (esFict) clase = "celda-ficticia";
            else if (val > 0) clase = "celda-activa";
            html += `<td class="${clase}">
                <span class="costo">${costos[i][j]}</span>
                <span class="asignacion-celda">${val > 0 ? val : "-"}</span>
            </td>`;
        }
        html += `<td class="${esFictFila ? "celda-ficticia" : ""}"><strong>${oferta[i]}</strong></td></tr>`;
    }

    html += `<tr><th>Demanda</th>`;
    for (let j = 0; j < n; j++) {
        const esFictCol = tipoFicticio === "destino" && j === n - 1;
        html += `<td class="${esFictCol ? "celda-ficticia" : ""}"><strong>${demanda[j]}</strong></td>`;
    }
    html += `<td><strong>${total}</strong></td></tr></table></div>`;
    return html;
}

function construirDesglose(origenes, destinos, costos, sol) {
    let terminos = [];
    for (let i = 0; i < origenes.length; i++) {
        for (let j = 0; j < destinos.length; j++) {
            const val = redondear(sol.alloc[i][j]);
            if (val > 0) {
                terminos.push(`(${val} × ${costos[i][j]})`);
            }
        }
    }
    return `<p><strong>Cálculo de Z:</strong> ${terminos.join(" + ")} = <strong>$${sol.costoTotal}</strong></p>`;
}

function construirInformeResultadoPizarra(origenes, destinos, costos, oferta, demanda, sol, tipoFicticio) {
    const m = origenes.length;
    const n = destinos.length;
    const totalO = redondear(oferta.reduce((a, b) => a + b, 0));
    const totalD = redondear(demanda.reduce((a, b) => a + b, 0));

    let rutasActivas = [];
    let filasResumen = [];

    for (let i = 0; i < m; i++) {
        for (let j = 0; j < n; j++) {
            const val = redondear(sol.alloc[i][j]);
            const costoUnit = redondear(costos[i][j]);
            const subtotal = redondear(val * costoUnit);
            const esFictOrigen = tipoFicticio === "origen" && i === m - 1;
            const esFictDestino = tipoFicticio === "destino" && j === n - 1;

            filasResumen.push(`
                <tr>
                    <td><strong>X<sub>${i + 1}${j + 1}</strong></td>
                    <td>${origenes[i]} → ${destinos[j]}</td>
                    <td>${val} uds</td>
                    <td>$${costoUnit.toFixed(2)}</td>
                    <td>$${subtotal.toFixed(2)}</td>
                    <td>${val > 0 ? "Ruta Activa" : "Sin envío"}</td>
                </tr>
            `);

            if (val > 0) {
                if (esFictDestino) {
                    rutasActivas.push(`<li>En <strong>${origenes[i]}</strong> quedan <strong>${val} unidades</strong> sin enviar (excedente de oferta).</li>`);
                } else if (esFictOrigen) {
                    rutasActivas.push(`<li>A <strong>${destinos[j]}</strong> le faltan <strong>${val} unidades</strong> por cubrir (demanda insatisfecha).</li>`);
                } else {
                    rutasActivas.push(`<li>Asignar <strong>${val} unidades</strong> desde <strong>${origenes[i]}</strong> hacia <strong>${destinos[j]}</strong> a un costo unitario de <strong>$${costoUnit.toFixed(2)}</strong> (Subtotal: <strong>$${subtotal.toFixed(2)}</strong>).</li>`);
                }
            }
        }
    }

    return `
        <div class="informe-resultado">
            <p><strong>Grupo:</strong> DI12C  |  <strong>Estudiante:</strong> JHONAN ERNESTO PEREZ TORUÑO</p>
            <p><strong>1. Equilibrio del Modelo:</strong> Oferta total: <strong>${totalO} uds</strong> | Demanda total: <strong>${totalD} uds</strong>.</p>
            <p><strong>2. Plan Óptimo de Distribución (${rutasActivas.length} rutas activas):</strong></p>
            <ul>${rutasActivas.join("")}</ul>
            <div class="tabla-scroll">
                <table>
                    <tr>
                        <th>Variable</th>
                        <th>Ruta (Origen → Destino)</th>
                        <th>Valor (X<sub>ij</sub>)</th>
                        <th>Costo Unitario</th>
                        <th>Subtotal</th>
                        <th>Estado</th>
                    </tr>
                    ${filasResumen.join("")}
                </table>
            </div>
            <p><strong>3. Conclusión Financiera:</strong> Cumpliendo todas las restricciones de oferta y demanda, el costo mínimo total de la operación de transporte es de <strong>$${sol.costoTotal}</strong>.</p>
        </div>
    `;
}

// ==========================================
// 7. REGISTRO DE SERVICE WORKER (PWA)
// ==========================================
if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("./service-worker.js")
            .then((reg) => console.log("Service Worker registrado:", reg.scope))
            .catch((err) => console.error("Error al registrar Service Worker:", err));
    });
} 