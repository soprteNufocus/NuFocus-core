/**
 * @NApiVersion 2.x
 * @NModuleScope Public
 */

define(['./NS_Library_Validate_Long1','./NS_Library_Validate_Long4','./NS_Library_Validate_Long20'],

    function (library1,library4,library20) {


        function RunValidates(document,serie,number){
            if(document == 1 || document == 12 || document == 13 || document == 14
                || document == 15 || document == 16 || document == 17 || document == 18 || document == 19
                || document == 20 || document == 22 || document == 25 || document == 27 || document == 28
                || document == 29 || document == 30 || document == 31 || document == 33 || document == 38
                || document == 41 || document == 42 || document == 43 || document == 44 || document == 47
                || document == 56 ){

                var respuesta = library20.validar(serie,number);
                return respuesta;

            }
            else if(document == 2 || document == 4 || document == 5 || document == 7
                || document == 24 || document == 26 || document == 35 || document == 36 || document == 37
                || document == 46 || document == 54){
                var respuesta = library4.validar(serie,number);
                return respuesta;
            }else{
                var respuesta = library1.RunValidator(document,serie,number)
                return respuesta;
            }
        }

        function RunValidatesSerie(document,serie,number){
            if(document == 1 || document == 12 || document == 13 || document == 14
                || document == 15 || document == 16 || document == 17 || document == 18 || document == 19
                || document == 20 || document == 22 || document == 25 || document == 27 || document == 28
                || document == 29 || document == 30 || document == 31 || document == 33 || document == 38
                || document == 41 || document == 42 || document == 43 || document == 44 || document == 47
                || document == 56 ){

                var respuesta = library20.validarSerie(serie);
                return respuesta;

            }
            else if(document == 2 || document == 4 || document == 5 || document == 7
                || document == 24 || document == 26 || document == 35 || document == 36 || document == 37
                || document == 46 || document == 54){
                var respuesta = library4.validarSerie(serie);
                return respuesta;
            }else{
                var respuesta = library1.RunValidator(document,serie,number)
                return respuesta;
            }
        }

        function RunValidatesNumero(document,serie,number){
            if(document == 1 || document == 12 || document == 13 || document == 14
                || document == 15 || document == 16 || document == 17 || document == 18 || document == 19
                || document == 20 || document == 22 || document == 25 || document == 27 || document == 28
                || document == 29 || document == 30 || document == 31 || document == 33 || document == 38
                || document == 41 || document == 42 || document == 43 || document == 44 || document == 47
                || document == 56 ){

                var respuesta = library20.validarNumero(number);
                return respuesta;

            }
            else if(document == 2 || document == 4 || document == 5 || document == 7
                || document == 24 || document == 26 || document == 35 || document == 36 || document == 37
                || document == 46 || document == 54){
                var respuesta = library4.validarNumero(number);
                return respuesta;
            }else{
                var respuesta = library1.RunValidator(document,serie,number)
                return respuesta;
            }
        }
        return {
            RunValidates:RunValidates,
            RunValidatesSerie:RunValidatesSerie,
            RunValidatesNumero:RunValidatesNumero
        }
    });