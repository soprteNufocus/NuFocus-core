/**
 * @NApiVersion 2.x
 * @NModuleScope Public
 */

define(['./NS_Library_DocumentType.js'],

    function (liberiaPrincipal) {


        function validar(serie,numero){
            var respuestaSerie = validarSerie(serie)
            var respuestaNumero = validarNumero(numero)
            return { responseSerie: respuestaSerie,
                     responseNumero: respuestaNumero }
        }

        function validarSerie(serie) {
            if(serie.length <= 20){
                //var caracteres = /[a-zA-Z0-9]/;
                //var validar = caracteres.test(serie);
                var validar = validarAlfaNumeric(serie);
                if (!validar) {
                    return { response: false, message: 'Se debe introducir al menos una letra o un número' }
                }else{
                    return { response: true, message: '' }
                }
            }else{
                return { response: false, message: 'La longitud de la seria es de maximo 20 caracteres' }
            }

        }

        function validarNumero(numero) {
            if(numero.length <= 20){
                //var caracteres = /[a-zA-Z0-9]/;
                //var validar = caracteres.test(numero);
                var validar = validarAlfaNumeric(numero);
                if (!validar) {
                    return { response: false, message: 'Se debe introducir al menos una letra o un número' }
                }else{
                    return { response: true, message: '' }
                }
            }else {
                return { response: false, message: 'La longitud del numero es de maximo 20 caracteres' }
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