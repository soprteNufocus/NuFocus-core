/* = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = =\
  ||   This script for customer center (Time)                     ||
  ||                                                              ||
  ||  File Name: NS_AMOUNT_TO_WORDS.js                            ||
  ||                                                              ||
  \= = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = */
/**
 * @NModuleScope Public
 * @NApiVersion 2.x
 */
define(["N/log"],

    function(log) {

        function montoLetras(total, currencyTxt) {

            try {
              total = total + '';
              var montoEntero = '';
              var montoDecimal = '';
              var unidades = new Array('MIL', 'MILLONES', 'MIL', 'BILLONES', 'MIL', 'TRILLONES', 'MIL', 'CUATRILLONES');
              var isDecimal = false;
        
              // Separación de Monto Entero y Monto Decimal
              for (var i = 0; i < total.length; i++) {
                var caracterTotal = total.substr(i, 1);
                if (caracterTotal == '.') {
                  isDecimal = true;
                } else {
                  if (!isDecimal) {
                    montoEntero = montoEntero + caracterTotal;
                  } else {
                    montoDecimal = montoDecimal + caracterTotal;
                  }
                }
              }
        
              // Monto Decimal
              switch (montoDecimal.length) {
                case 0: // No hay decimales
                  montoDecimal = '00';
                  break;
                case 1: // Un decimal
                  montoDecimal = montoDecimal + '0';
              }
        
              //log.error('montoDecimal', montoDecimal);
        
              // Monto Entero
              var grupo = new Array();
              var nGrupos = parseInt(montoEntero.length / 3);
        
              // nGrupos: Contiene el Monto Entero en grupos de 3 de derecha a izquierda
              if (nGrupos > 0) {
                for (var j = 1; j <= nGrupos; j++) {
                  grupo[j - 1] = montoEntero.substr((montoEntero.length - 3 * j), 3);
                }
              }
              if (montoEntero.length % 3 != 0) {
                grupo[grupo.length] = montoEntero.substr(0, montoEntero.length % 3);
              }
        
              var txtGrupo = new Array();
              for (var k = 0; k < grupo.length; k++) {
                if (grupo[k].length == 3) {
                  txtGrupo[k] = '';
                  var txt3 = '';
                  var txt2 = '';
                  var txt1 = '';
                  var flag0 = '';
        
                  // Tercer digito del k grupo
                  switch (parseInt(grupo[k].substr(2, 1))) {
                    case 0:
                      flag0 = '1';
                      break;
                    case 1:
                      txt3 = 'UN';
                      break;
                    case 2:
                      txt3 = 'DOS';
                      break;
                    case 3:
                      txt3 = 'TRES';
                      break;
                    case 4:
                      txt3 = 'CUATRO';
                      break;
                    case 5:
                      txt3 = 'CINCO';
                      break;
                    case 6:
                      txt3 = 'SEIS';
                      break;
                    case 7:
                      txt3 = 'SIETE';
                      break;
                    case 8:
                      txt3 = 'OCHO';
                      break;
                    case 9:
                      txt3 = 'NUEVE';
                      break;
                  }
        
                  // Segundo y Tercer digito del k grupo
                  switch (parseInt(grupo[k].substr(1, 2))) {
                    case 10:
                      txt3 = 'DIEZ';
                      break;
                    case 11:
                      txt3 = 'ONCE';
                      break;
                    case 12:
                      txt3 = 'DOCE';
                      break;
                    case 13:
                      txt3 = 'TRECE';
                      break;
                    case 14:
                      txt3 = 'CATORCE';
                      break;
                    case 15:
                      txt3 = 'QUINCE';
                      break;
                    case 16:
                      txt3 = 'DIECISEIS';
                      break;
                    case 17:
                      txt3 = 'DIECISIETE';
                      break;
                    case 18:
                      txt3 = 'DIECIOCHO';
                      break;
                    case 19:
                      txt3 = 'DIECINUEVE';
                      break;
                    case 20:
                      txt3 = 'VEINTE';
                      break;
                    case 21:
                      txt3 = 'VEINTIUN';
                      break;
                    case 22:
                      txt3 = 'VEINTIDOS';
                      break;
                    case 23:
                      txt3 = 'VEINTITRES';
                      break;
                    case 24:
                      txt3 = 'VEINTICUATRO';
                      break;
                    case 25:
                      txt3 = 'VEINTICINCO';
                      break;
                    case 26:
                      txt3 = 'VEINTISEIS';
                      break;
                    case 27:
                      txt3 = 'VEINTISIETE';
                      break;
                    case 28:
                      txt3 = 'VEINTIOCHO';
                      break;
                    case 29:
                      txt3 = 'VEINTINUEVE';
                      break;
                  }
        
                  // Segundo digito del k grupo
                  switch (parseInt(grupo[k].substr(1, 1))) {
                    case 3:
                      txt2 = 'TREINTA';
                      break;
                    case 4:
                      txt2 = 'CUARENTA';
                      break;
                    case 5:
                      txt2 = 'CINCUENTA';
                      break;
                    case 6:
                      txt2 = 'SESENTA';
                      break;
                    case 7:
                      txt2 = 'SETENTA';
                      break;
                    case 8:
                      txt2 = 'OCHENTA';
                      break;
                    case 9:
                      txt2 = 'NOVENTA';
                      break;
                  }
                  // Si el segundo digito del k grupo es mayor a 3, se le agrega la Y
                  if (parseInt(grupo[k].substr(2, 1)) != 0 && txt2 != '') {
                    txt2 = txt2 + ' Y ';
                  }
                  // Primero, Segundo y Tercer digito del k grupo
                  if (parseInt(grupo[k].substr(0, 3)) == 100) {
                    txt3 = 'CIEN';
                  } else {
                    // Primer digito del k grupo
                    switch (parseInt(grupo[k].substr(0, 1))) {
                      case 1:
                        txt1 = 'CIENTO';
                        break;
                      case 2:
                        txt1 = 'DOSCIENTOS';
                        break;
                      case 3:
                        txt1 = 'TRESCIENTOS';
                        break;
                      case 4:
                        txt1 = 'CUATROCIENTOS';
                        break;
                      case 5:
                        txt1 = 'QUINIENTOS';
                        break;
                      case 6:
                        txt1 = 'SEISCIENTOS';
                        break;
                      case 7:
                        txt1 = 'SETECIENTOS';
                        break;
                      case 8:
                        txt1 = 'OCHOCIENTOS';
                        break;
                      case 9:
                        txt1 = 'NOVECIENTOS';
                        break;
                    }
                  }
                  txtGrupo[k] = txt1 + ' ' + txt2 + txt3;
                } else {
                  txtGrupo[k] = '';
                  var txt3 = '';
                  var txt2 = '';
                  var flag0 = '';
        
                  // Si el k grupo tiene UN digito
                  if (grupo[k].length == 1) {
                    switch (parseInt(grupo[k].substr(0, 1))) {
                      case 0:
                        flag0 = '1';
                        break;
                      case 1:
                        txt3 = 'UN';
                        break;
                      case 2:
                        txt3 = 'DOS';
                        break;
                      case 3:
                        txt3 = 'TRES';
                        break;
                      case 4:
                        txt3 = 'CUATRO';
                        break;
                      case 5:
                        txt3 = 'CINCO';
                        break;
                      case 6:
                        txt3 = 'SEIS';
                        break;
                      case 7:
                        txt3 = 'SIETE';
                        break;
                      case 8:
                        txt3 = 'OCHO';
                        break;
                      case 9:
                        txt3 = 'NUEVE';
                        break;
                    }
                    txtGrupo[k] = txt3;
                  } else { // Si el k grupo DOS digitos
                    //Segundo digito del k grupo
                    switch (parseInt(grupo[k].substr(1, 1))) {
                      case 0:
                        flag0 = '1';
                        break;
                      case 1:
                        txt3 = 'UN';
                        break;
                      case 2:
                        txt3 = 'DOS';
                        break;
                      case 3:
                        txt3 = 'TRES';
                        break;
                      case 4:
                        txt3 = 'CUATRO';
                        break;
                      case 5:
                        txt3 = 'CINCO';
                        break;
                      case 6:
                        txt3 = 'SEIS';
                        break;
                      case 7:
                        txt3 = 'SIETE';
                        break;
                      case 8:
                        txt3 = 'OCHO';
                        break;
                      case 9:
                        txt3 = 'NUEVE';
                        break;
                    }
                    //Primer y segundo digito del k grupo
                    switch (parseInt(grupo[k].substr(0, 2))) {
                      case 10:
                        txt3 = 'DIEZ';
                        break;
                      case 11:
                        txt3 = 'ONCE';
                        break;
                      case 12:
                        txt3 = 'DOCE';
                        break;
                      case 13:
                        txt3 = 'TRECE';
                        break;
                      case 14:
                        txt3 = 'CATORCE';
                        break;
                      case 15:
                        txt3 = 'QUINCE';
                        break;
                      case 16:
                        txt3 = 'DIECISEIS';
                        break;
                      case 17:
                        txt3 = 'DIECISIETE';
                        break;
                      case 18:
                        txt3 = 'DIECIOCHO';
                        break;
                      case 19:
                        txt3 = 'DIECINUEVE';
                        break;
                      case 20:
                        txt3 = 'VEINTE';
                        break;
                      case 21:
                        txt3 = 'VEINTIUN';
                        break;
                      case 22:
                        txt3 = 'VEINTIDOS';
                        break;
                      case 23:
                        txt3 = 'VEINTITRES';
                        break;
                      case 24:
                        txt3 = 'VEINTICUATRO';
                        break;
                      case 25:
                        txt3 = 'VEINTICINCO';
                        break;
                      case 26:
                        txt3 = 'VEINTISEIS';
                        break;
                      case 27:
                        txt3 = 'VEINTISIETE';
                        break;
                      case 28:
                        txt3 = 'VEINTIOCHO';
                        break;
                      case 29:
                        txt3 = 'VEINTINUEVE';
                        break;
                    }
                    // Primer Digito del k grupo
                    switch (parseInt(grupo[k].substr(0, 1))) {
                      case 3:
                        txt2 = 'TREINTA';
                        break;
                      case 4:
                        txt2 = 'CUARENTA';
                        break;
                      case 5:
                        txt2 = 'CINCUENTA';
                        break;
                      case 6:
                        txt2 = 'SESENTA';
                        break;
                      case 7:
                        txt2 = 'SETENTA';
                        break;
                      case 8:
                        txt2 = 'OCHENTA';
                        break;
                      case 9:
                        txt2 = 'NOVENTA';
                        break;
                    }
                    if (flag0 != '1' && txt2 != '') {
                      txt2 = txt2 + ' Y ';
                    }
                    txtGrupo[k] = txt2 + txt3;
                  }
                }
              } // Fin For Grupos
        
              var letras = '';
              for (var m = 0; m < txtGrupo.length; m++) {
                if (m == 0) {
                  letras = txtGrupo[m] + letras;
                } else {
                  if (txtGrupo[m] == 'UN' && unidades[m - 1] == 'MILLONES') {
                    letras = txtGrupo[m] + ' MILLON ' + letras;
                  } else {
                    if (txtGrupo[m] == 'UN' && unidades[m - 1] == 'BILLONES') {
                      letras = txtGrupo[m] + ' BILLON ' + letras;
                    } else {
                      if (txtGrupo[m] == 'UN' && unidades[m - 1] == 'TRILLONES') {
                        letras = txtGrupo[m] + ' TRILLON ' + letras;
                      } else {
                        if (txtGrupo[m] == 'UN' && unidades[m - 1] == 'CUATRILLONES') {
                          letras = txtGrupo[m] + ' CUATRILLON ' + letras;
                        } else {
                          if (txtGrupo[m] == ' ') {
                            letras = '' + letras;
                          } else {
                            letras = txtGrupo[m] + ' ' + unidades[m - 1] + ' ' + letras;
                          }
                        }
                      }
                    }
                  }
                }
              }
              letras = letras + ' CON ' + montoDecimal + '/100 ' + currencyTxt.toUpperCase();
        
              return letras;
        
            } catch (e) {
              log.error('NS - Error - montoLetras', e);
            }
          }

        return {
            montoLetras: montoLetras
        };
    });
