/**
 * @NApiVersion 2.x
 * @NScriptType ClientScript
 * @NModuleScope SameAccount
 */

define(['N/record', 'N/search', 'N/ui/message', 'N/runtime'], function(record, search, message, runtime) {

  const RESET_DELETE_ASTO_APERTURA=1; //SE ELIMINA ASIENTOS DE APERTURA
  const PROCESAR_ASTO_CIERRE_FINALIZADO=1; //VALIDA QUE ASTO DE CIERRE SE ENCUENTRE FINALIZADO PARA PROCESAR

   //var currentRecordObj;
   var anioSelValue;
   var anioSelText;
   var subsidiary;
   var subsidiaryValue;

    //CONSTANTES PARA EL ESTADO DEL PROCESO
    const estado_pendiente=1;
    const estado_procesando=2;
    const estado_finalizado=3;
    const estado_error=4;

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

   
   function resetSecuencia(anioCiereSelValue, anioCierreSelText, anioApertSelValue, anioApertSelText, subsidiaryValue, internalId)
   {
       var scriptUrl3='https://5091977-sb1.app.netsuite.com/app/site/hosting/scriptlet.nl?script=1014&deploy=1';
       
            var scriptId = 'customscript_ns_suitelet_cc_apert_proces'; // ID del script del servidor
            var scriptDeploymentId = 'customdeploy_ns_suitelet_cc_apert_proces'; // ID del despliegue del script del servidor
            var scriptUrl2 = getServerScriptURL(scriptId, scriptDeploymentId);
 
       console.log('Client Script: ' + anioCiereSelValue + ' - ', anioCierreSelText + ' - ' + anioApertSelValue + ' - ' + anioApertSelText + ' - ' + subsidiaryValue + ' - ' + internalId);
 
       var answer = confirm('¿Desea revertir el proceso de apertura?');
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
                     anioCiereSelValue: anioCiereSelValue, 
                     anioApertSelValue: anioApertSelValue,
                     astoAperId: internalId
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
// FUNCION QUE LLAMA AL SCRIPT SUITELET PARA PROGRAMAR EL INICIO DEL PROCESO (SCHEDULED SCRIPT)
function procesarSecuencia(anioCiereSelValue, anioCierreSelText, anioApertSelValue, anioApertSelText, subsidiaryValue, internalId){

  var answer = confirm('¿Desea realizar el proceso de apertura?');
          if (!answer)
            return false;
  console.log('Client Script - ProcesarSecuencia:' + internalId + ' - ' + anioCiereSelValue + ' - ' + anioCierreSelText + ' - ' + anioApertSelValue + ' - ' + anioApertSelText + ' - ' + subsidiaryValue + ' - ' + internalId);

  //SETEAR URL DEL SCRIPT SUITLET

  //var scriptUrl3='https://5091977-sb1.app.netsuite.com/app/site/hosting/scriptlet.nl?script=996&deploy=2';
  //var scriptUrl3='https://5091977-sb1.app.netsuite.com/app/site/hosting/scriptlet.nl?script=1014&deploy=1';
  var scriptId = 'customscript_ns_suitelet_cc_apert_proces'; // ID del script del servidor
  var scriptDeploymentId = 'customdeploy_ns_suitelet_cc_apert_proces'; // ID del despliegue del script del servidor
  var scriptUrl2 = getServerScriptURL(scriptId, scriptDeploymentId);

  //VALIDAR PARAMETROS REQUERIDOS PARA EL PROCESO DE CIERRE
  if (anioCiereSelValue=='' || subsidiaryValue=='' )
  {
  //console.log('sin seleccion');
  dialog.alert({
      title: 'Mensaje',
      message: 'Debe seleccionar una Subsidiaria y Año a procesar'
  });
  return false;
  }

  //LLAMA A FUNCION PARA OBTENER LOS RANGOS DEL PERIODO
  var resultRango=obtenerRangos(anioApertSelText); 

  console.log(resultRango);

  if (resultRango!=null)
  {
      var nsIdAnio=resultRango[0];
      var nsUltimoPeriodo=resultRango[1];

      if (PROCESAR_ASTO_CIERRE_FINALIZADO==1)
      {

      //OBTENER LOS JOURNALS DEL ASIENTO DE CIERRE
      console.log('AnioCierreSelValue: ' + anioCiereSelValue);
      var astoCierreRecord= getRecordByAnio(anioCiereSelValue);
      //var astoCierreRecord2=obtenerRegistroCierreAnio(anioCiereSelValue);

      console.log('asto cierre: ' +  astoCierreRecord);

      if (astoCierreRecord!=null)// && astoCierreRecord.lenght>0)
      {
            var idAstoCierre = astoCierreRecord[0].getValue({
              name: 'internalid'
          });


        //var recordSelect=astoCierreRecord[0];
        
        //var idAstoCierre = recordSelect.getValue('id');

        console.log('idAstoCierre: ' + idAstoCierre);

        //OBTENER ASIENTO DE CIERRE POR EL AÑO DE PROCESO Y VALIDAR EL ESTADO
        var searchAstoCierreResult= obtenerRegistroCierre(idAstoCierre);

        if (searchAstoCierreResult!=null && searchAstoCierreResult.length > 0) {
          //OBTENER EL ID DE LA CABECERA
          //var result = searchAstoCanResult[0];
          
          var recordCierreId = searchAstoCierreResult[0].getValue({ name: 'id' });
          var estadoCierreValue = searchAstoCierreResult[0].getValue({ name: 'custrecord_ns_ac_estado' });
          //var detalleCancelacionValue = searchAstoCierreResult[0].getValue({ name: 'custrecord_ns_pe_detalle' });

          console.log('IdRecord Asto Cierre: ' + recordCierreId + ' - ' + 'Estado: ' + estadoCierreValue);

          if (PROCESAR_ASTO_CIERRE_FINALIZADO==1)
          {
            if (estadoCierreValue!=estado_finalizado)
            {
              var errorMessage = 'El asiento de Cierre debe estar en estado finalizado para poder procesar el asiento de apertura';
            showMessage(errorMessage, 'error');
            return false;
            }
          }
          //log.debug('IdRecord Asto',idRecord);
        }
        else
        {
          var errorMessage = 'No se encuentra el Asiento de Cierre o no se encuentra en estado finalizado';
            showMessage(errorMessage, 'error');
            return false;
        }
      }
      else
      {
        var errorMessage = 'No se encuentra el Asiento de Cierre o no se encuentra en estado finalizado';
            showMessage(errorMessage, 'error');
            return false;
      }
    }

    
  }
  else
  {
    var errorMessage = 'No existe el periodo creado para el año seleccionado';
              showMessage(errorMessage, 'error');
  /*dialog.alert({
      title: 'Mensaje',
      message: 'No existe el periodo creado para el año seleccionado: ' + anioSelText
  });*/
    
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
      nsIdAnio: nsIdAnio,
      nsUltimoPeriodo: nsUltimoPeriodo,
      anioCiereSelValue: anioCiereSelValue, 
      anioApertSelValue: anioApertSelValue,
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
function obtenerRegistroCierreAnio(idAnioCierre) {
  // Definir los filtros de la búsqueda para buscar el registro de cierre por el ID
  var filters = [
    ['custrecord_ns_ac_anio', 'is', idAnioCierre]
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

function obtenerAstoCierre(idAnioCierre)
  {
      var recordTypeId='customrecord_ns_pe_asi_cierre';

      // Definir los filtros de la búsqueda
      var filters = [
          ['custrecord_ns_ac_anio', 'is', 1]
        ];

      var astoCierre=searchRecord(recordTypeId, filters);

      console.log('obtenerAstoCierre: ' + idAnioCierre + ' - '  + astoCierre.lenght);

      return astoCierre;

  }

  function getRecordByAnio(anioValue) {
    //var anioValue = ''; // Cambia esto al valor que estás buscando

    // Crea un filtro para buscar por el campo 'custrecord_ns_ac_anio'
    var searchFilters = [
        search.createFilter({
            name: 'custrecord_ns_ac_anio',
            operator: search.Operator.IS,
            values: anioValue
        })
    ];

    // Crea una búsqueda para el recordtype 'customrecord_ns_pe_asi_cierre'
    var recordSearch = search.create({
        type: 'customrecord_ns_pe_asi_cierre',
        filters: searchFilters,
        columns: ['internalid'] // Cambia las columnas según tus necesidades
    });

    // Ejecuta la búsqueda y obtén los resultados
    var searchResult = recordSearch.run().getRange({
        start: 0,
        end: 1
    });

    if (searchResult && searchResult.length > 0) {
        var recordId = searchResult[0].getValue({
            name: 'internalid'
        });

        // Carga el registro y realiza las operaciones necesarias
        var customRecord = record.load({
            type: 'customrecord_ns_pe_asi_cierre',
            id: recordId
        });

        // Aquí puedes realizar operaciones en el registro cargado
        // ...

        console.log('Registro cargado:', customRecord);
    } else {
        console.log('No se encontró ningún registro.');
    }

    return searchResult;
  }

  


   // Funciones auxiliares para realizar búsquedas y operaciones de carga y envío de registros.
   function searchRecord(recordType, filters) {
    return search.create({
    type: recordType,
    filters: filters
    }).run().getRange({ start: 0, end: 1000 }); 
}


//FUNCION QUE RECIBE EL AÑO SELECCIONADO Y DEVUELVE EL IDANIOPERIODO Y EL IDPERIODOFIN
function obtenerRangos(anioSelText)
{
  //SUMAR UN AÑO AL ANIO DE CIERRE SELECCIONADO

//OBTENER PERIODO DE APERTURA DEL SIGUIENTE AÑO
var periodYearEndDate=  "31/01/" + anioSelText;
var periodId;
var startDate;
var periodName;
var endDate;
var parentPeriodId;
var lastMonthInternalId;

console.log('Periodo end date: ' + periodYearEndDate);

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
      //"AND",
      //["isyear", "is", "T"]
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
    log.debug('en funcion luego de consulta de periodo: ', accountingPeriodResults.lenght);

    // Realiza las operaciones necesarias con los datos obtenidos del período encontrado

    // Obtener el último mes del período filtrado
    var year = startDate.split("/")[2];
    var lastMonthEndDate = "31/01/" + year;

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
else
console.log('No se encontro el periodo: ' + periodYearEndDate );
//log.debug('en funcion:', periodId + ' ' + lastMonthInternalId);
return [periodId, lastMonthInternalId ];
}

}

  function saveRecord(context) {
    var currentRecordObj = context.currentRecord;
    //OBTENER PARAMETROS REQUERIDOS
    var anioCierreSelValue=currentRecordObj.getValue({
      fieldId: 'custrecord_ns_aa_anio_ac'
    });
    
    //texto del año seleccionado
    var anioCierreSelText=currentRecordObj.getText({
      fieldId: 'custrecord_ns_aa_anio_ac'
    });

    //subsidiaria TEXT
    var subsidiary=currentRecordObj.getText({
      fieldId: 'custrecord_ns_aa_subsidiary'
    });

    //SUBSIDIARIA VALUE
    var subsidiaryValue=currentRecordObj.getValue({
      fieldId: 'custrecord_ns_aa_subsidiary'
    })

          
    console.log(anioCierreSelText + ' - ' + anioCierreSelValue + ' - ' + subsidiaryValue);


    // Realizar una búsqueda para verificar si ya existe un registro con los mismos valores
      var existingRecord = searchExistingRecord(anioCierreSelValue, subsidiaryValue);

      // Si existe un registro con los mismos valores, mostrar un mensaje de error y detener el guardado del registro
      if (existingRecord) {
      var errorMessage = 'Ya existe un registro con el mismo año y subsidiaria.';
      showMessage(errorMessage, 'error');
      return false;
      }

   //BUSCAR PERIOD DE APERTURA DEL SIGUIENTE AÑO
  var anioApert= parseInt(anioCierreSelText) + 1;
  var resultRango=obtenerRangos(anioApert); 

  console.log(resultRango);

  if (resultRango!=null)
  {
      var nsIdAnio=resultRango[0];
      var nsPeriodoApertura=resultRango[1];
  }
  else
  {
      var errorMessage = 'No existe el Periodo de Apertura para el Año Siguiente.';
      showMessage(errorMessage, 'error');
      return false;       
  }


  //BUSCAR EL ID DE AÑO CONTABLE PARA APERTURA
  var recordType = 'customlist_ns_pe_anio'; 
  var searchName = anioApert;

  var resultRecord = searchRecordByName(recordType, searchName);

  if (resultRecord) {
  // Se encontró el registro que coincide con el nombre
  console.log('ID del registro encontrado:', resultRecord.id);
  //SI ES ENCONTRADO ESTABLECER EL VALOR AL RECORDTYPE
  currentRecordObj.setValue({
      fieldId: 'custrecord_ns_aa_anio',
      value: resultRecord.id
    });
    
    currentRecordObj.setValue({
      fieldId: 'custrecord_ns_aa_estado',
      value: estado_pendiente
    });
  // Accede a otros valores del registro según tus necesidades, por ejemplo: resultRecord.getValue('fieldname');
  } else {
  // No se encontró ningún registro que coincida con el nombre
  console.log('No se encontró ningún registro con el nombre:', searchName);
  return false;
  }

   
  
    
   return true; // Continuar con el guardado del registro
  
  }

  
  function searchExistingRecord(anioValue, subsidiaryValue) {
  var existingRecord = null;

  var existingRecordSearch = search.create({
    type: 'customrecord_ns_pe_asi_apertura', 
    columns: [],
    filters: [
      ['custrecord_ns_aa_anio_ac', 'is', anioValue],
      'AND',
      ['custrecord_ns_aa_subsidiary', 'is', subsidiaryValue]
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

function searchRecordByName(recordType, searchName) {
  var filters = [
    search.createFilter({
      name: 'name',
      operator: search.Operator.IS,
      values: searchName
    })
  ];

  var searchObj = search.create({
    type: recordType,
    filters: filters
  });

  var searchResult = searchObj.run().getRange({
    start: 0,
    end: 1
  });

  if (searchResult.length > 0) {
    return searchResult[0];
  } else {
    return null;
  }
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
    procesarSecuencia: procesarSecuencia,
    resetSecuencia: resetSecuencia,
    reloadPage:reloadPage,
    saveRecord: saveRecord
  };
  
});
