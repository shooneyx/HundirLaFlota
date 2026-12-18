const puntuaciones = {};
const barcosPartida = {};
const celdasTocadas = new Set();

// Inicializamos un jugador
function registrarPuntuacionJugador(idJugador) {
    puntuaciones[idJugador] = 0;
}

// Eliminamos un jugador
function eliminarPuntuacionJugador(idJugador) {
    delete puntuaciones[idJugador];
}

// Registramos los barcos de la partida
function registrarBarco(idBarco, tamano, tipo) {
    barcosPartida[idBarco] = {
        tamano: tamano,
        tipo: tipo,
        impactos: 0,
        hundido: false
    };
}

// Obtenemos el estado de todos los barcos
function obtenerEstadoBarcos() {
    return Object.entries(barcosPartida).map(([id, barco]) => ({
        id: Number(id),
        tamano: barco.tamano,
        tipo: barco.tipo,
        hundido: barco.hundido
    }));
}

// Comprobamos los impactos de un disparo
function comprobarDisparo(fila, columna, idJugador, idBarco) {
    let posicion = `${fila}-${columna}`;

    // Comprobamos si esa parte ya ha sido tocada
    if (celdasTocadas.has(posicion)) {
        return {
            resultado: "repetido",
            puntos: 0,
            hundido: false,
            partidaTerminada: false
        };
    }

    // Registramos el impacto
    celdasTocadas.add(posicion);

    // Sumamos un impacto al barco
    let barco = barcosPartida[idBarco];
    barco.impactos++;

    let puntos = 0;

    // Comprobamos si el barco está hundido
    if (barco.impactos === barco.tamano) {
        barco.hundido = true;

        // Repartimos los puntos
        puntos = barco.tamano;
        puntuaciones[idJugador] += puntos;
    }

    // Comprobamos si quedan barcos
    let quedanBarcos = Object.values(barcosPartida).some(barco => !barco.hundido);

    return {
        resultado: "barco",
        puntos: puntos,
        hundido: barco.hundido,
        partidaTerminada: !quedanBarcos
    };
}

// Obtenemos las puntuaciones
function obtenerPuntuaciones() {
    return puntuaciones;
}

// Obtenemos las celdas de barcos que ya han sido descubiertas
function obtenerCeldasTocadas() {
    return Array.from(celdasTocadas).map(posicion => {
        let [fila, columna] = posicion.split("-").map(Number);

        return {
            fila: fila,
            columna: columna
        };
    });
}

// Reiniciamos los datos de la partida
function reiniciarLogicaPartida() {
    // Vaciamos las puntuaciones
    Object.keys(puntuaciones).forEach(id => {
        delete puntuaciones[id];
    });

    // Eliminamos los barcos anteriores
    Object.keys(barcosPartida).forEach(id => {
        delete barcosPartida[id];
    });

    // Vaciamos las celdas tocadas
    celdasTocadas.clear();
}

// Exportamos las funciones
module.exports = {
    puntuaciones,
    registrarPuntuacionJugador,
    eliminarPuntuacionJugador,
    registrarBarco,
    obtenerEstadoBarcos,
    comprobarDisparo,
    obtenerPuntuaciones,
    obtenerCeldasTocadas,
    reiniciarLogicaPartida
};
