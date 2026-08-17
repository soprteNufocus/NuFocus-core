/**
 * @NApiVersion 2.x
 * @NModuleScope Public
 */

define(['./NS_Library_DocumentType.js'],

    function (liberiaPrincipal) {

        function validar(serie, numero) {
            var respuestaSerie = validarSerie(serie)
            var respuestaNumero = validarNumero(numero)
            return {
                responseSerie: respuestaSerie,
                responseNumero: respuestaNumero
            }


        }

        function validarSerie(serie) {
            //var caracteres = /[a-zA-Z0-9]/;
            if (serie.length <= 4) {
                if (!isNaN(serie)) {
                    if (serie <= 9999 && serie >= 0000) {
                        return {response: true, message: ''}
                    } else {
                        return {response: false, message: 'La serie debe estar en un rango numero de 0000 a 9999'}
                    }
                } else if (validarAlfaNumeric(serie)) {
                    var primerValor = serie.charAt(0);
                    if (serie == 'E001' || serie == 'EB01') {
                        return {response: true, message: ''}
                    } else if (primerValor == 'F' || primerValor == 'B') {
                        if (validarAlfaNumeric(serie.substring(1, serie.length))) {
                            return {response: true, message: ''}
                        } else {
                            return {
                                response: false, message: 'Se debe introducir al menos una letra o ' +
                                    'un número a continuacion de la letre F en la serie'
                            }
                        }
                    } else {
                        return {
                            response: false,
                            message: 'La serie introducida es incorrecta debe comenzar con la letra F'
                        }
                    }
                } else {
                    return {response: false, message: 'Se debe introducir al menos una letra o un número'}
                }
            } else {
                return {response: false, message: 'La longitud de la seria es de maximo 4 caracteres'}
            }

        }

        function validarNumero(numero) {
            //var caracteres = /[a-zA-Z0-9]/;
            if (numero.length <= 8) {
                if (!isNaN(numero)) {
                    if (numero <= 9999 && numero >= 0000) {
                        console.log('Válido', numero);
                        return {response: true, message: ''}
                    } else {
                        return {response: false, message: 'La serie debe estar en un rango numero de 0000 a 9999'}
                    }
                } else if (validarAlfaNumeric(numero)) {
                    var primerValor = numero.charAt(0);
                    if (numero == 'E001' || numero == 'EB01') {
                        return {response: true, message: ''}
                    } else if (primerValor == 'F' || primerValor == 'B') {
                        if (validarAlfaNumeric(numero.substring(1, numero.length))) {
                            return {response: true, message: ''}
                        } else {
                            return {
                                response: false, message: 'Se debe introducir al menos una letra o ' +
                                    'un número a continuacion de la letre F en la serie'
                            }
                        }
                    } else {
                        return {
                            response: false,
                            message: 'La serie introducida es incorrecta debe comenzar con la letra F'
                        }
                    }
                } else {
                    return {response: false, message: 'Se debe introducir al menos una letra o un número'}
                }
            } else {
                return {response: false, message: 'La longitud del numero es de maximo 4 caracteres'}
            }

        }

        function validarAlfaNumeric(valor) {
          var numero = /[0-9]/.test(valor);
          var letras = /[a-zA-Z]/.test(valor);
          if(numero && letras){
            return true;
          }else{
            return false;
          }
        }


        return {
            validar: validar,
            validarSerie: validarSerie,
            validarNumero: validarNumero
        }
    });