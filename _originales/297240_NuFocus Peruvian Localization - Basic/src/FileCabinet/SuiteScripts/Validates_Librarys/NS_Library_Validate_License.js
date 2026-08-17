/**
 * @NApiVersion 2.x
 * @NModuleScope Public
 */

define([],

    function () {

        function RunValidator(document, licencia) {
          try {
            var caracteres = /[A-Z]\d*/;
            var validar = caracteres.test(licencia)
            if(document != '' || licencia != ''){
            if (document == 1) {
                if (validar) {
                    if (licencia.length > 0 && licencia.length <= 15) {
                        return {response: true, message: ''}
                    } else {
                        return {
                            response: false,
                            message: "La longitud del numero es de maximo 15 caracteres y mayor a 0 en el campo NS NUMERO DOCUMENTO CONDUCTOR"
                        }
                    }
                } else {
                    return {response: false, message: "Se debe introducir al menos una letra mayuscula o un número en el campo NS NUMERO DOCUMENTO CONDUCTOR"}
                }

            }
            if (document == 2) {
                if (!isNaN(licencia)) {
                    if (licencia.length == 8) {
                        return {response: true, message: ''}
                    } else {
                        return {response: false, message: "La longitud de la licencia debe de ser 8 caracteres en el campo NS NUMERO DOCUMENTO CONDUCTOR"}
                    }
                } else {
                    return {response: false, message: "El valor de la licencia solo debe contener numeros en el campo NS NUMERO DOCUMENTO CONDUCTOR"}
                }

            }
            if (document == 3 || document == 5) {
                if (validar) {
                    if (licencia.length > 0 && licencia.length <= 12) {
                        return {response: true, message: ''}
                    } else {
                        return {
                            response: false,
                            message: "La longitud del numero es de maximo 12 caracteres y mayor a 0 en el campo NS NUMERO DOCUMENTO CONDUCTOR"
                        }
                    }
                } else {
                    return {response: false, message: "Se debe introducir al menos una letra mayuscula o un número en el campo NS NUMERO DOCUMENTO CONDUCTORNS NUMERO DOCUMENTO CONDUCTOR"}
                }
            }
            if (document == 4) {
                if (!isNaN(licencia)) {
                    if (licencia.length == 11) {
                        return {response: true, message: ''}
                    } else {
                        return {response: false, message: "La longitud de la licencia debe de ser 11 caracteres en el campo NS NUMERO DOCUMENTO CONDUCTORNS NUMERO DOCUMENTO CONDUCTOR"}
                    }
                } else {
                    return {response: false, message: "Solo se permiten numeros en el campo en el campo NS NUMERO DOCUMENTO CONDUCTORNS NUMERO DOCUMENTO CONDUCTOR"}
                }
            }
            if (document == 6) {
                if (!isNaN(licencia)) {
                    if (licencia.length == 15) {
                        return {response: true, message: ''}
                    } else {
                        return {response: false, message: "La longitud de la licencia debe de ser 11 caracteres en el campo NS NUMERO DOCUMENTO CONDUCTOR"}
                    }
                } else {
                    return {response: false, message: "Solo se permiten numeros en el campo en el campo NS NUMERO DOCUMENTO CONDUCTOR"}
                }
            }
           }else{
              return {response: false, message: "Se debe ingresar NS DRIVER'S DOCUMENT TYPE o En NS NUMERO DOCUMENTO CONDUCTOR"}
           }
          }catch (e) {
            return {response: false, message: e}
          }
        }

        function validarDocumentDriver(licencia){
            var ceros = /^[A-Z]+[0]{9}$/
            var caracteres = /[A-Z]\d*/;
           if(licencia.length != 0){
               if(licencia.length >= 9 && licencia.length <=10){
                if(!ceros.test(licencia)){
                    if(caracteres.test(licencia)){
                        return {
                            response: true,
                            message: ''
                        }
                    }else{
                        return {response: false, message: "Se debe introducir al menos una letra o un número"}
                    }
                }else{
                    return {
                        response: false,
                        message: "La licencia no puede contener solo el numero 0 (cero) "
                    }
                }
               }else{
                   return {
                       response: false,
                       message: "La longitud de la licencia debe estar entre el rango de 9 a 10 caracteres"
                   }
               }
           }else{
               return {
                   response: false,
                   message: "Debe ingresar valores para el campo NS LICENCIA CONDUCIR"
               }
           }
        }

        function validarPlateDriver(placa) {
          var formato = /[A-Z]{1,3}[0-9]{3,5}/
          var ceros = /^[A-Z]+[0]{6,8}$/
          if(placa.length != 0){
               if(placa.length >= 6 && placa.length <=8){
                if(formato.test(placa)){
                  if(!ceros.test(placa)){
                       return {
                            response: true,
                            message: ''
                        }
                  }else{
                    return {
                        response: false,
                        message: "La Placa no puede contener solo el numero 0 (cero)"
                    }
                  }         
                }else{
                    return {
                        response: false,
                        message: "La Placa debe contener letras y numeros, no puede contener caracteres especiales, letras en minusculas y/o espacios"
                    }
                }
               }else{
                 return {
                        response: false,
                        message: "La Placa de la licencia debe estar entre el rango de 6 a 8 caracteres"
                    }             
               }
           }else{
               return {
                   response: false,
                   message: "Debe ingresar valores para el campo NS PLACA VEHICULO"
               }
           }
        }

        function validarRegistroMtc(registro) {
          //var formato = /[A-Z]\d*{1,20}[0-9]{1,20}/
          //var formato = /([0-9]|[A-Z]){1,20}/
          var formato = /[A-Z]\d*/;
          var ceros = /[0]{20}$/
          if(registro.length != 0){
               if(registro.length <= 20){
                if(!ceros.test(registro)){
                  if(formato.test(registro)){
                       return {
                            response: true,
                            message: ''
                        }
                  }else{
                    return {
                        response: false,
                        message: "La Registro MTC debe contener letras y numeros," +
                          "no puede contener caracteres especiales, letras en minusculas y/o espacios"
                    }
                  }         
                }else{
                    return {
                        response: false,
                        message: "El Registro MTC no puede contener solo el numero 0 (cero)"
                    }
                }
               }else{
                 return {
                        response: false,
                        message: "La Registro MTC de la licencia debe tener 20 caracteres"
                    }             
               }
           }else{
               return {
                   response: false,
                   message: "Debe ingresar valores para el campo NS REGISTRO MTC"
               }
           }
        }
      
       /*return str.replace(/[A-Z]|[0-9]/g, "") === "";
       function filterAlpha(str) {
            if (typeof str !== "string") return false;
            return str.replace(/[A-Z0-9]/g, "") === "";
        }*/
      
        return {
            RunValidator: RunValidator,
            validarDocumentDriver: validarDocumentDriver,
            validarPlateDriver: validarPlateDriver,
            validarRegistroMtc: validarRegistroMtc
        }
    });