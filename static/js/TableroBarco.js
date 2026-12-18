
const tamanoCelda = 50;
const columnas = 10;
const filas = 10;

const tableroContenedor = document.getElementById("tablero");
const pantallaEspera = document.getElementById("pantallaEspera");
const juego = document.getElementById("juego");
const contadorPartida = document.getElementById("contadorPartida");

//creamoa tablero
for(let i = 0; i < columnas; i++){
    for(let j = 0; j < filas; j++){
        //creo un div por cada celda 
        let celda = document.createElement("div");
        tableroContenedor.appendChild(celda);

        //le damos a cada celda un id(su posicion) => fila x columa
        celda.id = `${j}-${i}`;
        let posicionArriba = j * tamanoCelda; //distancia desde el centro hasta arriba
        let posicionIzq = i * tamanoCelda; //distancia desde el centro hasta izq

        celda.style.top = posicionArriba + 'px';
        celda.style.left = posicionIzq + 'px';
    }
}

let disparos = 0;

// escucha todo loc click que se hacen en el tablero, ejecuta la funcion disparar cuando una celda se clicka
tableroContenedor.addEventListener("click", disparar, false);

function disparar(e) {
    if (e.target !== e.currentTarget) {

        // Sacamos la fila y columna de su id HTML
        let posicion = e.target.id.split("-");
        let fila = Number(posicion[0]);
        let columna = Number(posicion[1]);

        // Enviamos las coordenadas al servidor
        socket.emit("disparar", {
            fila: fila,
            columna: columna
        });

    }
    e.stopPropagation();
}

//le decimos al servidor que debe pintar
socket.on("resultadoDisparo", (datos) => {

    let celda = document.getElementById(`${datos.fila}-${datos.columna}`); // Buscamos la celda del disparo

    // Cambiamos el color según el resultado
    if (datos.resultado == "agua") {
        celda.style.background = '#8dd0f4';

    } else if (datos.resultado == "barco") {
        celda.style.background = 'red';

    } else if (datos.resultado == "repetido") {
        alert("Ya has disparado a esta celda");
    }
});

// RECIBIR LAS CELDAS DE BARCOS QUE YA HAN SIDO DESCUBIERTAS
socket.on("celdasDescubiertas", (datos) => {
    datos.forEach(posicion => {
        let celda = document.getElementById(`${posicion.fila}-${posicion.columna}`);

        if (celda) {
            celda.style.background = 'red';
        }
    });
});

const turnoActual = document.getElementById("turnoActual");

//pantalla de espera de turno del contrnciante
socket.on("cambioTurno", (turno) => {
    turnoActual.textContent = `Turno de: ${turno.nombre}`;

    if (turno.id === socket.id) {
        pantallaEspera.style.display = "none";
        juego.classList.remove("esperando");
    } else {
        pantallaEspera.style.display = "flex";
        juego.classList.add("esperando");
    }
});

//PUNTUACIONES
const listaPuntos = document.getElementById("listaPuntos");

socket.on("actualizarPuntuacion", (datos) => {
    listaPuntos.innerHTML = ""; //se vacia la lista

    datos.forEach(jugador => { //reocrremos todos los jugadores para ponerle los puntos al indicado
        let jugadorPuntos = document.createElement("li");
        jugadorPuntos.textContent = `${jugador.nombre}: ${jugador.puntos} puntos`;
        listaPuntos.appendChild(jugadorPuntos);
    });

});

// fIN DE la partida
const pantallaFinal = document.getElementById("pantallaFinal");
const mensajeFinal = document.getElementById("mensajeFinal");

// JUGADOR QUE SE CONECTA CUANDO LA PARTIDA HA TERMINADO
socket.on("partidaTerminadaEsperando", () => {
    pantallaFinal.style.display = "flex";
    mensajeFinal.textContent = "Partida terminada";
    pantallaFinal.classList.remove("victoria", "derrota");
    pantallaEspera.style.display = "none";
    juego.classList.add("finalizado");
    contadorPartida.textContent = "Esperando nueva partida...";
});

socket.on("finPartida", (datos) => {
    pantallaFinal.style.display = "flex";

    if (datos.ganadores.includes(username)) {
        mensajeFinal.textContent = "¡HAS GANADO!";
        pantallaFinal.classList.add("victoria");
        pantallaFinal.classList.remove("derrota");

    } else {
        mensajeFinal.textContent = `¡HAS PERDIDO! Ha ganado ${datos.ganadores.join(", ")}`;
        pantallaFinal.classList.add("derrota");
        pantallaFinal.classList.remove("victoria");
    }

    // Ocultamos la pantalla de espera
    pantallaEspera.style.display = "none";

    // Bloqueamos visualmente el tablero
    juego.classList.add("finalizado");
});

// CONTADOR PARA LA NUEVA PARTIDA
socket.on("actualizarContador", (segundos) => {
    contadorPartida.textContent = `Nueva partida en ${segundos} segundos...`;
});

// NUEVA PARTIDA
socket.on("nuevaPartida", (datos) => {
    console.log("Comienza la ronda:", datos.ronda);
    pantallaFinal.style.display = "none";
    pantallaFinal.classList.remove("victoria", "derrota");
    juego.classList.remove("finalizado", "esperando");
    pantallaEspera.style.display = "none";
    contadorPartida.textContent = "";

    // Limpiamos todas las celdas del tablero
    for (let i = 0; i < filas; i++) {
        for (let j = 0; j < columnas; j++) {
            let celda = document.getElementById(`${i}-${j}`);
            if (celda) {
                celda.style.background = "#fafafa";
            }
        }
    }
    listaPuntos.innerHTML = "";
    turnoActual.textContent = "Turno de: esperando...";
});

// SOLICITAMOS LAS CELDAS DESCUBIERTAS AL SERVIDOR
socket.emit("solicitarCeldasDescubiertas");

// DIBUJAR LA FLOTA
const flota = document.getElementById("flota");

// Dibujamos todos los barcos
function dibujarFlota(barcos) {
    flota.innerHTML = "";

    barcos.forEach(barco => {
        let elementoBarco = document.createElement("div");
        elementoBarco.classList.add("barcoFlota");

        // Si el barco está hundido, lo ponemos en rojo
        if (barco.hundido) {
            elementoBarco.classList.add("hundido");
        }

        // Dibujamos las partes del barco
        for (let i = 0; i < barco.tamano; i++) {
            let parte = document.createElement("div");
            parte.classList.add("parteBarco");
            elementoBarco.appendChild(parte);
        }

        flota.appendChild(elementoBarco);
    });
}

// Estado inicial de la flota
socket.on("estadoFlota", (barcos) => {
    dibujarFlota(barcos);
});

// Actualización cuando se hunde un barco
socket.on("actualizarFlota", (barcos) => {
    dibujarFlota(barcos);
});
