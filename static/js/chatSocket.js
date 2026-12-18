const socket = io();

// PANTALLA PARA INTRODUCIR EL NOMBRE
let username = "";

const pantallaNombre = document.getElementById("pantallaNombre");
const formNombre = document.getElementById("formNombre");
const nombreUsuario = document.getElementById("nombreUsuario");

// REGISTRAR EL NOMBRE DEL JUGADOR
formNombre.addEventListener("submit", (e) => {
    e.preventDefault();
    username = nombreUsuario.value.trim();
    if (username === "") {     // Comprobamos que no esté vacío
        return;
    }
    socket.emit("registerUsername", username); // Registramos al jugador en el servidor
    pantallaNombre.style.display = "none";  // Ocultamos la pantalla de nombre
});


//CHAT GLOBAL
const form = document.getElementById('form');
const input = document.getElementById('input');
const messages = document.getElementById('messages');


// ENVIAR MENSAJES
form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (input.value) {
        socket.emit('chat message', input.value); //enviar algo al form --> socket.emit (a usuario) | tipo de mensake, que envia
        input.value = '';
    }
    });
    // RECIBIR MENSAJES
    socket.on('server message', (msg) => {
        const item = document.createElement('li');
        item.textContent = msg;
        messages.appendChild(item);
        messages.scrollTop = messages.scrollHeight; //para que cuando avs mandando mensaje, va bajando la pantalla
    });
