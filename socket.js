const express = require('express');
const { createServer } = require('node:http');
const { Server } = require('socket.io');

const app = express();
const server = createServer(app);
const io = new Server(server);

//importar variables de TableroBarco.js
const { barcos, colocarBarcosRandom } = require('./logicaTablero');

const {
    puntuaciones,
    registrarPuntuacionJugador,
    eliminarPuntuacionJugador,
    registrarBarco,
    obtenerEstadoBarcos,
    comprobarDisparo,
    obtenerPuntuaciones,
    obtenerCeldasTocadas,
    reiniciarLogicaPartida
} = require('./logicaPuntuacion');

app.use(express.static("static"));

server.listen(3000, () => {
  console.log('server running at http://localhost:3000');
});

//STATEFUL -->  EL SERVIDOR GESTIONA UNA LISTA DE NOMBRES DE JUGADORES
const userList = {}; //LE ENTRAMOS POR PALABRA

const partida = {
    ronda: 1, //control de las rondas
    started: false,
    jugadores: {},
    disparos: {},
    turno: null, //guardamos el socket.id dentro para saber quien le toca
    //TABLERO COMPARTIDO ENTRE TODOS LOS JUGADORES 
    tablero: Array.from({ length: 10 }, () => Array(10).fill(0)), //lo mismo que hacer el tablero en tableroBarco
    puntuacion: {},
    celdasTocadas: new Set(),
    finalizada: false,
};


// GENERAMOS LOS BARCOS EN EL TABLERO COMPARTIDO
function generarTablero() {
    // Creamos un tablero vacío
    partida.tablero = Array.from({ length: 10 },() => Array(10).fill(0));

    let idBarco = 1;

    for (let tipoBarco in barcos) {
        for (let i = 0; i < barcos[tipoBarco].cantidad; i++) {
            let tamano = barcos[tipoBarco].tamanoBarco; //saber el tamaño del barco

            colocarBarcosRandom(partida.tablero, tamano, idBarco);
            registrarBarco(idBarco, tamano, tipoBarco); //guardar infomraicond e cada barco d ela aprtida
            idBarco++; 
        }
    }
}

// INICIAR UNA NUEVA PARTIDA
function iniciarNuevaPartida() {
    console.log("Iniciando nueva partida...");
    reiniciarLogicaPartida();

    // Reiniciamos los datos de la partida
    partida.ronda++;
    partida.finalizada = false;
    partida.tablero = Array.from({ length: 10 },() => Array(10).fill(0));
    partida.disparos = {};
    partida.puntuacion = {};
    partida.celdasTocadas = new Set();
    partida.jugadores = {};

    generarTablero();

    // Volvemos a registrar a los jugadores conectados
    let jugadores = Object.keys(userList);

    jugadores.forEach(id => {
        partida.jugadores[id] = {
            nombre: userList[id].name
        };
        partida.disparos[id] = [];
        registrarPuntuacionJugador(id);
    });

    // El primer jugador empieza la nueva partida
    if (jugadores.length > 0) {
        partida.turno = jugadores[0];
    } else {
        partida.turno = null;
    }

    // Avisamos a todos de que comienza una nueva partida
    io.emit("nuevaPartida", {
        ronda: partida.ronda
    });

    // Enviamos la nueva flota
    io.emit("estadoFlota", obtenerEstadoBarcos());

    actualizarPuntuacion();

    // Comunicamos quién tiene el primer turno
    if (partida.turno !== null) {
        io.emit("cambioTurno", {
            id: partida.turno,
            nombre: partida.jugadores[partida.turno].nombre
        });
    }
    console.log("Nueva partida iniciada. Ronda:", partida.ronda);
}

// Generamos la primera partida al iniciar el servidor
generarTablero(); 

//cAMBIO DE TURNO
function siguienteTurno() {
    let jugadores = Object.keys(partida.jugadores); // Obtenemos los IDs de los jugadores
    let indiceActual = jugadores.indexOf(partida.turno); // Buscamos la posición del jugador actual
    let siguiente = (indiceActual + 1) % jugadores.length;  //Calculamos el siguiente jugador

    // Actualizamos el turno
    partida.turno = jugadores[siguiente];
    io.emit("cambioTurno", {
        id: partida.turno,
        nombre: partida.jugadores[partida.turno].nombre
}   ); //avisamos el server que cambia turno para que ponga pantalla de espera de turno
    actualizarPuntuacion();
}

//PUNTUACION
function actualizarPuntuacion() {
    let datosPuntuacion = [];

    for (let id in puntuaciones) {
        if (partida.jugadores[id]) {
            datosPuntuacion.push({
                nombre: partida.jugadores[id].nombre,
                puntos: puntuaciones[id]
            });
        }
    }
    io.emit("actualizarPuntuacion", datosPuntuacion);
}

io.on('connection', (socket) => {
    console.log('a user connected: ' + socket.id); //se le asigna un id cuando iniciaa sesion
    socket.on('disconnect', () => {
        console.log('user disconnected');
        if(userList[socket.id]){
            io.emit('server message', userList[socket.id].name + " salió del chat");
        }
        delete partida.jugadores[socket.id];  // Eliminamos al jugador de la partida
        delete userList[socket.id]; //eliminamos su nombre
        delete partida.disparos[socket.id]; //eliminamos sus disparos
        eliminarPuntuacionJugador(socket.id); //eliminar su puntuacion

        // Si era su turno, pasa al siguiente jugador
        if (partida.turno === socket.id) {
            if (Object.keys(partida.jugadores).length > 0) {
                siguienteTurno();
            } else {
                partida.turno = null;
            }

        }
    });

    socket.on('chat message', (msg) => { //usuario manda mensake
        let user = userList[socket.id];
        if(!user){
            return;
        }
        console.log('chat message: ' + userList[socket.id].name + " : " + msg);
        io.emit('server message', `${user.name} : ${msg}`); //el servidor emite un mensaje que lo redirige a todo el mundo
    });

    socket.on("registerUsername", (name) => {
        userList[socket.id] = { name }; //nombre asociado a cada id

        // Si la partida ha terminado, el jugador debe esperar
        if (partida.finalizada) {
            socket.emit("partidaTerminadaEsperando");
            return;
        }

        partida.disparos[socket.id] = []; // cada jugador tiene su porpio registro de disparos
        registrarPuntuacionJugador(socket.id); //puntuacion de cada jugador

        // Registramos al jugador en la partida
        partida.jugadores[socket.id] = {
            nombre: name
        };

        // Si es el primer jugador, empieza su turno
        if (partida.turno === null) {
            partida.turno = socket.id;
        }
        
        // Enviamos el estado inicial al jugador que se conecta
        socket.emit("estadoFlota", obtenerEstadoBarcos());
        socket.emit("celdasDescubiertas", obtenerCeldasTocadas());

        // Avisamos a todos de quién tiene el turno
        io.emit("cambioTurno", {
            id: partida.turno,
            nombre: partida.jugadores[partida.turno].nombre
        });

        actualizarPuntuacion();
    });

    socket.on("solicitarCeldasDescubiertas", () => {
        socket.emit("celdasDescubiertas", obtenerCeldasTocadas());
    });

    // RECIBIR DISPARO DE CADA JUGADOR
    socket.on("disparar", (datos) => {
        let fila = datos.fila;
        let columna = datos.columna;
        let resultado;

        // Comprobamos el turno
        if (partida.turno !== socket.id || partida.finalizada) {
            return;
        }

        // Comprobamos que las coordenadas sean válidas
        if (!Number.isInteger(fila) || !Number.isInteger(columna) || fila < 0 || fila >= 10 || columna < 0 || columna >= 10) {
            return;
        }

        // Si ese jugador ya ha tocado esa celda || porque otro jugador pued ehaberlo hehco y crea bug
        if (partida.disparos[socket.id].some(disparo =>disparo.fila == fila && disparo.columna == columna)) {
            resultado = "repetido";

        } else {
            // Si toca agua
            if (partida.tablero[fila][columna] == 0) {
                resultado = "agua";

            } else {
                let idBarco = partida.tablero[fila][columna]; //identificamos que barco a tocado -> para saber su puntuacion

                // Comprobamos el impacto
                let datosDisparo = comprobarDisparo(fila, columna, socket.id, idBarco);

                resultado = datosDisparo.resultado;

                if (resultado == "barco") {
                    io.emit("resultadoDisparo", { // Avisamos a todos del barco tocado
                        fila: fila,
                        columna: columna,
                        resultado: "barco"
                    });

                    // Si ha hundido el barco
                    if (datosDisparo.hundido) {
                        io.emit("server message",
                            `${partida.jugadores[socket.id].nombre} ha hundido un barco y gana ${datosDisparo.puntos} puntos!`
                        );
                        // Actualizamos la flota de todos los jugadores
                        io.emit("actualizarFlota", obtenerEstadoBarcos());
                        actualizarPuntuacion();
                    }

                    // Si se han hundido todos los barcos
                    if (datosDisparo.partidaTerminada) {
                        partida.finalizada = true;

                        let maxPuntos = Math.max(...Object.values(puntuaciones));
                        let ganadores = Object.keys(puntuaciones)
                            .filter(id => puntuaciones[id] == maxPuntos)
                            .map(id => partida.jugadores[id].nombre);

                        // Avisamos a todos del resultado
                        io.emit("finPartida", {
                            ganadores: ganadores,
                            puntos: maxPuntos
                        });

                        // Esperamos 10 segundos antes de iniciar otra partida y el servidor lo muestra en pantalla
                        let contador = 10;

                        io.emit("actualizarContador", contador);

                        const intervalo = setInterval(() => {
                            contador--;
                            io.emit("actualizarContador", contador);
                            if (contador <= 0) {
                                clearInterval(intervalo);
                                iniciarNuevaPartida();
                            }
                        }, 1000);
                    }
                }
            }

            // Guardamos el disparo del jugador
            if (resultado != "repetido") {
                partida.disparos[socket.id].push({
                    fila: fila,
                    columna: columna
                });
            }
        }

        // Enviamos su disparo al jugador
        socket.emit("resultadoDisparo", {
            fila: fila,
            columna: columna,
            resultado: resultado
        });

        // Si toca agua
        if (resultado == "agua") {
            siguienteTurno();
        }
    });
});