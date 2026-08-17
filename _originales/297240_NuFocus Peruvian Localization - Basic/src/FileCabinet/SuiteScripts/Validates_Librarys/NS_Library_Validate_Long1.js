/**
 * @NApiVersion 2.x
 * @NModuleScope Public
 */

define([],

    function () {


        function RunValidator(document,serie,number){
           var respuesta = validarSerie(serie)
           return respuesta
        }
        function validarSerie(serie) {
            if(serie.length == 1){
                if (serie <= 5) {
                    return { response: true, message: '' }
                }else{
                    return { response: false, message: 'El numero introducido debe ser menor o igual a 5' }
                }
            }else{
                return { response: false, message: 'La longitud de la seria es de maximo 1 caracteres' }
            }

        }
        return {
            RunValidator:RunValidator
        }
    });