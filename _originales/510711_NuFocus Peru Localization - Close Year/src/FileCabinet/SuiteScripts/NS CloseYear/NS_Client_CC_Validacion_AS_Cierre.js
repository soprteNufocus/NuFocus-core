/**
 * @NApiVersion 2.x
 * @NScriptType ClientScript
 * @NModuleScope SameAccount
 */

define(['N/record', 'N/search', 'N/ui/message','N/runtime'], function(record, search, message, runtime) {

  //var currentRecordObj;
  var anioSelValue;
  var anioSelText;
  var subsidiary;
  var subsidiaryValue;

  //const RESET_VALIDA_ASTO_CIERRE=1; //ANTES DEL RESET VALIDAR QUE NO EXISTAN ASIENTOS DE CIERRE
  const RESET_VALIDA_ASTO_APERTURA=1; //ANTES DEL RESET VALIDAR QUE NO EXISTAN ASIENTOS DE APERTURA
  const RESET_DELETE_ASTO_CIERRE=1; //SE ELIMINA ASIENTOS DE CIERRE
  const PROCESAR_VALIDA_ASTO_CANCELACION_FINALIZADO=0; //VALIDA SI EL ESTADO DEL ASIENTO DE CANCELACION ESTA FINALIZADO ANTES DE PROCESAR
  const PROCESAR_VALIDA_ASTO_APERTURA=0; //VALIDA SI EXISTE ASIENTO DE APERTURA ANTES DE PROCESAR

  //const RESET_DELETE_ASTO_APERTURA=1; //SE ELIMINAN ASIENTOS DE APERTURA

  //CONSTANTES PARA EL ESTADO DEL PROCESO
  const estado_pendiente=1;
  const estado_procesando=2;
  const estado_finalizado=3;
  const estado_error=4;

  //function callProcesarSecuencia(anioSelText, anioSelValue, subsidiary, subsidiaryValue) {
    //function callProcesarSecuencia(anioSelText, anioSelValue, subsidiary) {
      function callProcesarSecuencia(anioSelText, anioSelValue, subsidiaryValue) {

    //console.log(anioSelText + ' - ' + anioSelValue + ' - ' + subsidiary + ' - ' + subsidiaryValue);
    //console.log(anioSelText + ' - ' + anioSelValue + ' - ' + subsidiary);
    console.log(anioSelText + ' - ' + anioSelValue + ' - ' + subsidiaryValue);
    
  }

  //FUNCION QUE PERMITE OBTENER LA URL DEL SCRIPT DINAMICAMENTE 
  function getServerScriptURL(scriptId, scriptDeploymentId) {
    //var scriptId = 'customscriptns_asto_cancelacion_form_v2'; // ID del script del servidor
    //var scriptDeploymentId = 'customdeploy_ns_suitlet_asto_canc'; // ID del despliegue del script del servidor
  
    var myFilter = search.createFilter({
      name: 'scriptid',
      operator: search.Operator.IS,
      values: scriptDeploymentId
    });
    var mySearchScript = search.create({
      type: search.Type.SCRIPT_DEPLOYMENT,
        columns: ['script'],
        filters: myFilter
      });
    var idScript = ''
    mySearchScript.run().each(function(result) {
      idScript = result.getValue({
        name: 'script'
      });
      return true;
    });
    var scriptObj = runtime.getCurrentScript();
    var urlDeploy = scriptObj.getParameter({name: 'custscript_ns_url_deployments'});
    var scriptUrl  = urlDeploy+"/app/site/hosting/scriptlet.nl?script="+idScript+"&deploy=1";
    
    return scriptUrl;
  }

  function resetSecuencia(anioSelText, anioSelValue, subsidiaryValue, internalId)
  {
      //var scriptUrl3='https://5091977-sb1.app.netsuite.com/app/site/hosting/scriptlet.nl?script=1010&deploy=1';
      //customscript_ns_suitlet_asto_cierre_proc
      var scriptId = 'customscript_ns_suitelet_cc_cierre_proce'; // ID del script del servidor
          var scriptDeploymentId = 'customdeploy_ns_suitelet_cc_cierre_proce'; // ID del despliegue del script del servidor
          var scriptUrl2 = getServerScriptURL(scriptId, scriptDeploymentId);

      console.log(internalId + ' - ', anioSelText + ' - ' + anioSelValue + ' - ' + subsidiaryValue);

      var answer = confirm('¿Desea revertir el proceso de cierre?');
      
      if (answer) {

          var reset=true;

          //VALIDAR 
          //VALIDA AÑO Y SUBSIDIARIA
          if (anioSelValue=='' || subsidiaryValue=='' )
          {
              var errorMessage = 'Debe seleccionar una Subsidiaria y Año a procesar';
              showMessage(errorMessage, 'error');
              /*
              dialog.alert({
                  title: 'Mensaje',
                  message: 'Debe seleccionar una Subsidiaria y Año a procesar'
              });*/
          return false;
          }

          var searchAstoCierreResult= obtenerRegistroCierre(internalId);

          if (searchAstoCierreResult!=null && searchAstoCierreResult.length > 0) {
            //OBTENER EL ID DE LA CABECERA
            //var result = searchAstoCanResult[0];
            
            var recordCierreId = searchAstoCierreResult[0].getValue({ name: 'id' });
            var estadoCierreValue = searchAstoCierreResult[0].getValue({ name: 'custrecord_ns_ac_estado' });
            //var detalleCancelacionValue = searchAstoCierreResult[0].getValue({ name: 'custrecord_ns_pe_detalle' });

            console.log('IdRecord Asto Cierre: ' + recordCierreId + ' - ' + 'Estado: ' + estadoCierreValue);
            //log.debug('IdRecord Asto',idRecord);
        }
        else
        {
            var errorMessage = 'No se encuentra el Asiento de Cierre a procesar: ' + internalId;
            showMessage(errorMessage, 'error');
            return false;
        }

          
          if (RESET_VALIDA_ASTO_APERTURA==1)
          {
              //OBTENER EL LA SECUENCIA DE ASIENTOS DE APERTURA PARA EL PERIODO Y LA SUBSIDIARIA
              var searchAstoAperResult= obtenerRegistroApertura(anioSelValue, subsidiaryValue) 
        
              if (searchAstoAperResult!=null && searchAstoAperResult.length > 0) {
                  //OBTENER EL ID DE LA CABECERA
                  //var result = searchAstoCanResult[0];
                  
                  var recordAperturaId = searchAstoAperResult[0].getValue({ name: 'internalid' });
                  var estadoAperturaValue = searchAstoAperResult[0].getValue({ name: 'custrecord_ns_aa_estado' });

                  console.log('IdRecord Asto Apertura: ' + recordAperturaId + ' - ' + 'Estado: ' + estadoAperturaValue);
                  //log.debug('IdRecord Asto',idRecord);
              
              //VALIDAR QUE NO EXISTEN ASIENTOS DE CANCELACION
              //if (estadoAperturaValue=!null && estadoAperturaValue==estado_finalizado)
              if (estadoAperturaValue=!null && estadoAperturaValue!=parseInt(estado_pendiente))
              {
                  var errorMessage = 'Ya existe un Asiento de Apertura Generado. Debe revertir el Asiento de Apertura previamente';
                  showMessage(errorMessage, 'error');
                  return false;
              }
            }

          }

          if (reset)
          {
              //LLAMAR AL SUITELET
              //var errorMessage = 'Ingresó a resetSecuencia';
              //showMessage(errorMessage, 'error');

              fetch(scriptUrl2, {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json'
                  },
                  body: JSON.stringify({
                    action: 'resetSecuencia',
                    subsidiary: subsidiaryValue,
                    nsAnio: anioSelText,
                    nsIdAnio: anioSelValue,
                    //nsUltimoPeriodo: nsUltimoPeriodo,
                    astoCieId: internalId
                  })
                }).then(function (response) {
                  /**
                  console.log(response.body);
                  if (response.ok) {
                    return response.json();
                  } else {
                    throw new Error('Error de comunicación con el servidor');
                  }*/
                  reloadPage();
                  return response;
                }) /**.then(function (parsedResponse) {
                  if (parsedResponse.success) {
                    var recordIds = parsedResponse.recordIds;
                    // Realiza las acciones necesarias con los IDs de los registros
                    console.log(recordIds);
                  } else {
                    // El servidor devolvió un error
                    console.log('Error en el servidor:', parsedResponse.error);
                  }
                })*/
                .catch(function (error) {
                  // Error en la comunicación con el servidor
                  console.log(response.body);
                  return false;
                });

          }

      }
 
  }

  function obtenerRegistroCierre(idCierre) {
    // Definir los filtros de la búsqueda para buscar el registro de cierre por el ID
    var filters = [
      ['internalid', 'is', idCierre]
    ];

    // Definir las columnas que queremos obtener en el resultado de la búsqueda
    var columns = [
      search.createColumn({ name: 'id' }),
      search.createColumn({ name: 'custrecord_ns_ac_estado' })
    ];

    // Crear el objeto de búsqueda para buscar el registro de cierre
    var searchCierre = search.create({
      type: 'customrecord_ns_pe_asi_cierre',
      filters: filters,
      columns: columns
    });

    // Ejecutar la búsqueda y obtener el resultado
    var resultCierre = searchCierre.run().getRange({
      start: 0,
      end: 1 // Ajusta el número máximo de resultados que deseas obtener (debe ser 1, ya que estamos buscando por el ID)
    });

    // Verificar si se encontró el registro de cierre
    if (resultCierre.length > 0) {
      // Obtener el valor del campo "custrecord_ns_ac_estado" del registro de cierre encontrado
      //var estadoCierre = resultCierre[0].getValue({ name: 'custrecord_ns_ac_estado' });

      // Imprimir en la consola el valor del campo "custrecord_ns_ac_estado"
      //console.log('Estado del cierre: ' + estadoCierre);

      // Retornar el valor del campo "custrecord_ns_ac_estado"
      return resultCierre;
    } else {
      // Si no se encontró el registro de cierre, retornar null o realizar otra acción
      return null;
    }
  }

  
  function obtenerRegistroApertura(anioId, subsidiaryId) {
    // Definir los filtros de la búsqueda
    var filters = [
      ['custrecord_ns_aa_anio_ac', 'is', anioId],
      'AND',
      ['custrecord_ns_aa_subsidiary', 'is', subsidiaryId]
    ];

    // Definir las columnas que queremos obtener en el resultado de la búsqueda
    var columns = [
      search.createColumn({ name: 'internalid' }),
      search.createColumn({ name: 'custrecord_ns_aa_estado' }),
      //search.createColumn({ name: 'custrecord_ns_pe_detalle' })
    ];

    // Crear el objeto de búsqueda
    var searchObj = search.create({
      type: 'customrecord_ns_pe_asi_apertura',
      filters: filters,
      columns: columns
    });

    // Ejecutar la búsqueda y obtener los resultados
    var searchResults = searchObj.run().getRange({
      start: 0,
      end: 1 // Ajusta el número máximo de resultados que deseas obtener
    });

    // Verificar si se encontró algún registro
    if (searchResults.length > 0) {
      // Obtener los valores de los campos del primer registro encontrado
      var recordId = searchResults[0].getValue({ name: 'internalid' });
      var estadoValue = searchResults[0].getValue({ name: 'custrecord_ns_aa_estado' });

      // Puedes hacer lo que necesites con los valores obtenidos, por ejemplo, mostrarlos en la consola
      console.log('ID del registro: ' + recordId);
      console.log('Estado: ' + estadoValue);
      //console.log('Detalle: ' + detalleValue);

      // También puedes retornar los valores si necesitas utilizarlos en otra parte del script
      return searchResults;
        //{
        //id: recordId,
        //estado: estadoValue,
        //detalle: detalleValue
        //};

    } else {
      // Si no se encontraron registros, puedes retornar null o realizar otra acción
      return null;
    }
  }


// FUNCION QUE LLAMA AL SCRIPT SUITELET PARA PROGRAMAR EL INICIO DEL PROCESO (SCHEDULED SCRIPT)
function procesarSecuencia(anioSelText, anioSelValue, subsidiaryValue, internalId){
  var answer = confirm('¿Desea realizar el proceso de cierre?');
          if (!answer)
            return false;

 console.log(anioSelText + ' - ' + anioSelValue + ' - ' + subsidiaryValue + ' - ' + internalId);

 //SETEAR URL DEL SCRIPT SUITLET

 //var scriptUrl3='https://5091977-sb1.app.netsuite.com/app/site/hosting/scriptlet.nl?script=996&deploy=2';
 //var scriptUrl3='https://5091977-sb1.app.netsuite.com/app/site/hosting/scriptlet.nl?script=1010&deploy=1';
 var scriptId = 'customscript_ns_suitelet_cc_cierre_proce'; // ID del script del servidor
 var scriptDeploymentId = 'customdeploy_ns_suitelet_cc_cierre_proce'; // ID del despliegue del script del servidor
 var scriptUrl2 = getServerScriptURL(scriptId, scriptDeploymentId);

 //VALIDAR PARAMETROS REQUERIDOS PARA EL PROCESO DE CIERRE
 if (anioSelValue=='' || subsidiaryValue=='' )
 {
 //console.log('sin seleccion');
 dialog.alert({
     title: 'Mensaje',
     message: 'Debe seleccionar una Subsidiaria y Año a procesar'
 });
 return false;
 }

 //LLAMA A FUNCION PARA OBTENER LOS RANGOS DEL PERIODO
 var resultRango=obtenerRangos(anioSelText); 

 console.log(resultRango);

 if (resultRango!=null)
 {
     var nsIdAnio=resultRango[0];
     var nsUltimoPeriodo=resultRango[1];
     //console.log('procesarSecuencia - obtenerRangos: ' + resultRango + ' ' + nsIdAnio + ' ' + nsUltimoPeriodo);

     /*COMENTADO - NO SE REQUIERE VALIDAR LA SECUENCIA DE CANCELACIONES*/

     var duplicateSearch = search.create({
     type: 'customrecord_ns_pe_asi_cancel', 
     filters: [
         //['custrecord_ns_anio', 'is', fieldValue],
         ['custrecord_ns_pe_anio', 'is', anioSelValue],
         'AND', 
         ['custrecord_ns_subsidiary', 'is', subsidiaryValue]// Reemplaza 'custrecord155' por el ID del campo en la tabla
     ],
     columns: ['id','custrecord_ns_pe_estado']
     
     });

     var searchResults = duplicateSearch.run().getRange({
     start: 0,
     end: 1
     });

     //2.2. Verificar si existe la secuencia para la subsidiaria y el año
     //log.debug(searchResults);
     if (searchResults!=null && searchResults.length > 0) {
         //OBTENER EL ID DE LA CABECERA
         var result = searchResults[0];
         //var cabeceraID =  result.id;
         idRecord = result.getValue('id');
         console.log('IdRecord Asto: ' + idRecord);
         //log.debug('IdRecord Asto',idRecord);
         if (PROCESAR_VALIDA_ASTO_CANCELACION_FINALIZADO==1)
         {
          var estado_cancelacion=result.getValue('custrecord_ns_pe_estado');
          if (estado_cancelacion!= estado_finalizado)
          {
            var errorMessage = 'El proceso de cancelacion no se encuentra finalizado. No se puede continuar';
            showMessage(errorMessage, 'error');
            return false;
          }


         }

         if (PROCESAR_VALIDA_ASTO_APERTURA==1)
          {
              //OBTENER EL LA SECUENCIA DE ASIENTOS DE APERTURA PARA EL PERIODO Y LA SUBSIDIARIA
              var searchAstoAperResult= obtenerRegistroApertura(anioSelValue, subsidiaryValue) 
        
              if (searchAstoAperResult!=null && searchAstoAperResult.length > 0) {
                  //OBTENER EL ID DE LA CABECERA
                  //var result = searchAstoCanResult[0];
                  
                  var recordAperturaId = searchAstoAperResult[0].getValue({ name: 'internalid' });
                  var estadoAperturaValue = searchAstoAperResult[0].getValue({ name: 'custrecord_ns_aa_estado' });

                  console.log('IdRecord Asto Apertura: ' + recordAperturaId+ ' - ' + 'Estado: ' + estadoAperturaValue);
                  //log.debug('IdRecord Asto',idRecord);
              }
              //VALIDAR QUE NO EXISTEN ASIENTOS DE CANCELACION
              //if (estadoAperturaValue=!null && estadoAperturaValue==estado_finalizado)
              if (estadoAperturaValue=!null && estadoAperturaValue!=estado_pendiente)
              {
                  var errorMessage = 'Ya existe un Asiento de Apertura Generado. Debe revertir el Asiento de Apertura previamente';
                  showMessage(errorMessage, 'error');
                  return false;
              }

          }
     }
     else
     {
        var errorMessage = 'No se ha creado la secuencia para la subsidiaria y el año seleccionado';
            showMessage(errorMessage, 'error')
         return false;
     }
     
 }
 else
 {
  var errorMessage = 'No existe el periodo creado para el año seleccionado';
            showMessage(errorMessage, 'error')
     return false;
 }

 
 //LLAMADA A SCRIPT SUITLET
 
 var records;
 fetch(scriptUrl2, {
 method: 'POST',
 headers: {
     'Content-Type': 'application/json'
 },
 body: JSON.stringify({
     action: 'procesarSecuencia',
     subsidiary: subsidiaryValue,
     nsAnio: anioSelValue,
     nsIdAnio: nsIdAnio,
     nsUltimoPeriodo: nsUltimoPeriodo,
     internalId: internalId
 })
 }).then(function (response) {
  reloadPage();
 return response;
 }) 
 .catch(function (error) {
 // Error en la comunicación con el servidor
 //console.log(response.body);
 return false;
 
 });
 
}

//FUNCION QUE RECIBE EL AÑO SELECCIONADO Y DEVUELVE EL IDANIOPERIODO Y EL IDPERIODOFIN
function obtenerRangos(anioSelText)
{
//OBTENER IDANIO Y ID ULTIMO PERIODO
var periodYearEndDate=  "31/12/" + anioSelText;
var periodId;
var startDate;
var periodName;
var endDate;
var parentPeriodId;
var lastMonthInternalId;

 var accountingPeriodSearch = search.create({
   type: search.Type.ACCOUNTING_PERIOD,
   columns: [
     "internalid",
     "periodname",
     "startdate",
     "enddate",
     "parent"
   ],
   filters: [
     //["internalid", "is", "188"], // Filtro para el ID específico
     ["enddate", "on", periodYearEndDate],
     "AND",
     ["isyear", "is", "T"]
   ]
 });

 var accountingPeriodResults = accountingPeriodSearch.run().getRange({
   start: 0,
   end: 1 
 });

 if (accountingPeriodResults.length > 0) {
   var result = accountingPeriodResults[0];
   periodId = result.getValue("internalid");
   periodName = result.getValue("periodname");
   startDate = result.getValue("startdate");
   endDate = result.getValue("enddate");
   parentPeriodId = result.getValue("parent");

   console.log(periodId);
   //log.debug('en funcion luego de consulta de periodo: ', accountingPeriodResults.lenght);

   // Realiza las operaciones necesarias con los datos obtenidos del período encontrado

   // Obtener el último mes del período filtrado
   var year = startDate.split("/")[2];
   var lastMonthEndDate = "31/12/" + year;

   var lastMonthSearch = search.create({
     type: search.Type.ACCOUNTING_PERIOD,
     columns: [
       search.createColumn({
         name: "internalid",
         sort: search.Sort.DESC
       })
     ],
     filters: [
       ["parent", "is", periodId],
       "AND",
       ["enddate", "on", lastMonthEndDate]
     ]
   });

   var lastMonthResults = lastMonthSearch.run().getRange({
     start: 0,
     end: 1 
   });

   if (lastMonthResults.length > 0) {
     lastMonthInternalId = lastMonthResults[0].getValue("internalid");
}
//log.debug('en funcion:', periodId + ' ' + lastMonthInternalId);
return [periodId, lastMonthInternalId ];
}

}

 function saveRecord(context) {
   var currentRecordObj = context.currentRecord;
   //OBTENER PARAMETROS REQUERIDOS
   var anioSelValue=currentRecordObj.getValue({
     fieldId: 'custrecord_ns_ac_anio'
   });
   
   //texto del año seleccionado
   var anioSelText=currentRecordObj.getText({
     fieldId: 'custrecord_ns_ac_anio'
   });

   //subsidiaria TEXT
   var subsidiary=currentRecordObj.getText({
     fieldId: 'custrecord_ns_ac_subsidiary'
   });

   //SUBSIDIARIA VALUE
   var subsidiaryValue=currentRecordObj.getValue({
     fieldId: 'custrecord_ns_ac_subsidiary'
   })
   
   console.log(anioSelText + ' - ' + anioSelValue + ' - ' + subsidiaryValue);

   // Realizar una búsqueda para verificar si ya existe un registro con los mismos valores
 var existingRecord = searchExistingRecord(anioSelValue, subsidiaryValue);

 // Si existe un registro con los mismos valores, mostrar un mensaje de error y detener el guardado del registro
 if (existingRecord) {
   var errorMessage = 'Ya existe un registro con el mismo año y subsidiaria.';
   showMessage(errorMessage, 'error');
   return false;
 }

 
   // Establecer el valor por defecto para el campo 'custrecord_ns_ac_estado'
   var valorPorDefecto = '1'; 
   currentRecordObj.setValue({
     fieldId: 'custrecord_ns_ac_estado',
     value: valorPorDefecto
   });
 
   
  return true; // Continuar con el guardado del registro
 
 }

   function searchExistingRecord(anioValue, subsidiaryValue) {
 var existingRecord = null;

 var existingRecordSearch = search.create({
   type: 'customrecord_ns_pe_asi_cierre', 
   columns: [],
   filters: [
     ['custrecord_ns_ac_anio', 'is', anioValue],
     'AND',
     ['custrecord_ns_ac_subsidiary', 'is', subsidiaryValue]
   ]
 }).run().getRange({
   start: 0,
   end: 1
 });

 if (existingRecordSearch.length > 0) {
   existingRecord = existingRecordSearch[0];
 }

 return existingRecord;
}
 
 function showMessage(messageText, type) {
 var myMessage = message.create({
   title: type === 'error' ? 'Error' : 'Información',
   message: messageText,
   type: type === 'error' ? message.Type.ERROR : message.Type.INFORMATION
 });
 myMessage.show({ duration: 5000 });
}
   
function reloadPage() {
  window.location.reload(true); // Recargar la página forzando una recarga desde el servidor
}

 return {
  callProcesarSecuencia: callProcesarSecuencia,
   procesarSecuencia: procesarSecuencia,
   resetSecuencia: resetSecuencia,
   reloadPage:reloadPage,
   saveRecord: saveRecord
 };
 
});
