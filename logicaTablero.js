//separamos esta logica para usarla en socket y no podiamos hacerlo en tablerobarco porque se ejecuta desde html
const columnas = 10;
const filas = 10;

const barcos = {
    portaviones: {
        tamanoBarco: 4,
        cantidad: 1
    },
    buque: {
        tamanoBarco: 3,
        cantidad: 2
    },
    submarino: {
        tamanoBarco: 2,
        cantidad: 3
    },
    barquito: {
        tamanoBarco: 1,
        cantidad: 4
    }
};

let vertical = 0;
let horizontal = 1;

//matriz vacia
let tablero = [
				[0,0,0,0,0,0,0,0,0,0],
				[0,0,0,0,0,0,0,0,0,0],
				[0,0,0,0,0,0,0,0,0,0],
				[0,0,0,0,0,0,0,0,0,0],
				[0,0,0,0,0,0,0,0,0,0],
				[0,0,0,0,0,0,0,0,0,0],
				[0,0,0,0,0,0,0,0,0,0],
				[0,0,0,0,0,0,0,0,0,0],
				[0,0,0,0,0,0,0,0,0,0],
				[0,0,0,0,0,0,0,0,0,0]
			]

// 0 = agua, 1 = una parte del barco

function colocarBarcosRandom(tablero, tamanoBarco, idBarco) {
    let colocado = false;

    while (!colocado) {
        // Generamos una posición y dirección aleatorias
        let filaAleatoria = Math.floor(Math.random() * filas);
        let columnaAleatoria = Math.floor(Math.random() * columnas);
        let direccionAleatoria = Math.floor(Math.random() * 2);

        // Comprobamos que el barco cabe dentro del tablero
        if (direccionAleatoria == horizontal) {
            if (columnaAleatoria + tamanoBarco > columnas) {
                continue;
            }
        } else {
            if (filaAleatoria + tamanoBarco > filas) {
                continue;
            }
        }

        let espacioLibre = true;

        // Comprobamos que todas las posiciones están libres
        for (let i = 0; i < tamanoBarco && espacioLibre; i++) {
            if (direccionAleatoria == horizontal) {
                if (tablero[filaAleatoria][columnaAleatoria + i] != 0) {
                    espacioLibre = false;
                }
            } else {
                if (tablero[filaAleatoria + i][columnaAleatoria] != 0) {
                    espacioLibre = false;
                }
            }
        }

        // Colocamos el barco completo si hay espacio
        if (espacioLibre) {
            for (let i = 0; i < tamanoBarco; i++) {
                if (direccionAleatoria == horizontal) {
                    tablero[filaAleatoria][columnaAleatoria + i] = idBarco;
                } else {
                    tablero[filaAleatoria + i][columnaAleatoria] = idBarco;
                }
            }

            colocado = true;
        }
    }
}


// Exportamos la lógica
module.exports = {
    barcos,
    colocarBarcosRandom
};
