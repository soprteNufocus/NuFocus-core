/**
 * @NApiVersion 2.x
 * @NScriptType ClientScript
 * @param {Object} context
 */
define(['N/search','N/record','N/runtime', 'N/ui/message', 'N/ui/dialog', 'N/currentRecord', 'N/http', 'N/url'], 
       function (search, record, runtime, message, dialog, currentRecord, http, url ) {

        //var currentRecordObj;
        var internalId;
        var anioSelValue;
        var anioSelText;
        var subsidiary;
        var subsidiaryValue;

        //CONSTANTES PARA SAVE
        const PROCESO_VALIDA_REPETIDOS=1;// SI VALIDA REPETIDOS NO PERMITE GUARDAR UNA COMBINACIÓN DE AÑO Y SUBSIDIARIA QUE EXISTA PREVIAMENTE
        const PROCESO_SOLO_DETALLE_HABILITADO=1; //SOLO INSERTA AL DETALLE LOS REGISTROS CON EL CAMPO NS HABILITADO=TRUE

        //CONSTANTES PARA PROCESO
        const PROCESAR_ESTADO_PENDIENTE=true;
        const PROCESAR_ESTADO_PROCESANDO=true;
        const PROCESAR_ESTADO_ERROR=true;
        const PROCESAR_ESTADO_FINALIZADO=true;

        //CONSTANTES PARA RESET
        const RESET_ESTADO_PENDIENTE=true;
        const RESET_ESTADO_PROCEANDO=true;
        const RESET_ESTADO_ERROR=true;
        const RESET_ESTADO_FINALIZADO=true;

        const RESET_VALIDA_ASTO_CIERRE=1; //ANTES DEL RESET VALIDAR QUE NO EXISTAN ASIENTOS DE CIERRE
        const RESET_VALIDA_ASTO_APERTURA=1; //ANTES DEL RESET VALIDAR QUE NO EXISTAN ASIENTOS DE APERTURA
        const RESET_DELETE_ASTO_CIERRE=1; //SE ELIMINA ASIENTOS DE CANCELACION
        const RESET_DELETE_ASTO_APERTURA=1; //SE ELIMINAN ASIENTOS DE APERTURA

        //CONSTANTES PARA EL ESTADO DEL PROCESO
        const estado_pendiente=1;
        const estado_procesando=2;
        const estado_finalizado=3;
        const estado_error=4;

        

        function obtenerRegistroCancelacion(anioId, subsidiaryId) {
          // Definir los filtros de la búsqueda
          var filters = [
            ['custrecord_ns_pe_anio', 'is', anioId],
            'AND',
            ['custrecord_ns_subsidiary', 'is', subsidiaryId]
          ];
    
          // Definir las columnas que queremos obtener en el resultado de la búsqueda
          var columns = [
            search.createColumn({ name: 'internalid' }),
            search.createColumn({ name: 'custrecord_ns_pe_estado' }),
            search.createColumn({ name: 'custrecord_ns_pe_detalle' })
          ];
    
          // Crear el objeto de búsqueda
          var searchObj = search.create({
            type: 'customrecord_ns_pe_asi_cancel',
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
            var estadoValue = searchResults[0].getValue({ name: 'custrecord_ns_pe_estado' });
            var detalleValue = searchResults[0].getValue({ name: 'custrecord_ns_pe_detalle' });
    
            console.log('ID del registro: ' + recordId);
            console.log('Estado: ' + estadoValue);
            console.log('Detalle: ' + detalleValue);
    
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

        function obtenerRegistroCierre(anioId, subsidiaryId) {
          // Definir los filtros de la búsqueda
          var filters = [
            ['custrecord_ns_ac_anio', 'is', anioId],
            'AND',
            ['custrecord_ns_ac_subsidiary', 'is', subsidiaryId]
          ];
    
          // Definir las columnas que queremos obtener en el resultado de la búsqueda
          var columns = [
            search.createColumn({ name: 'internalid' }),
            search.createColumn({ name: 'custrecord_ns_ac_estado' }),
            //search.createColumn({ name: 'custrecord_ns_pe_detalle' })
          ];
    
          // Crear el objeto de búsqueda
          var searchObj = search.create({
            type: 'customrecord_ns_pe_asi_cierre',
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
            var estadoValue = searchResults[0].getValue({ name: 'custrecord_ns_ac_estado' });
    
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
            console.log('No existe asiento de Cierre para el año y subsidiaria');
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

        function resetSecuencia(anioSelText, anioSelValue, subsidiaryValue)
        {
            var scriptUrl3='https://5091977-sb1.app.netsuite.com/app/site/hosting/scriptlet.nl?script=996&deploy=2';
            var scriptId = 'customscript_ns_suitelet_cc_cancel_proce'; // ID del script del servidor
            var scriptDeploymentId = 'customdeploy_ns_suitelet_cc_cancel_proce'; // ID del despliegue del script del servidor
            var scriptUrl2 = getServerScriptURL(scriptId, scriptDeploymentId);
          
          

            //console.log(internalId + ' - ' +  anioSelText + ' - ' + anioSelValue + ' - ' + subsidiaryValue);
            console.log(anioSelText + ' - ' + anioSelValue + ' - ' + subsidiaryValue);

            var answer = confirm('¿Desea revertir el proceso de Cancelación?');
            if (answer) {

                var reset=true;

                //VALIDAR 
                //VALIDA AÑO Y SUBSIDIARIA
                if (anioSelValue=='' || subsidiaryValue=='' )
                {
                    var errorMessage = 'Debe seleccionar una Subsidiaria y Año a Procesar';
                    showMessage(errorMessage, 'error');
                    /*
                    dialog.alert({
                        title: 'Mensaje',
                        message: 'Debe seleccionar una Subsidiaria y Año a procesar'
                    });*/
                return false;
                }

                

                var resultRango=obtenerRangos(anioSelText);

                
                if (resultRango!=null)
                {
                    var nsIdAnio=resultRango[0];
                    var nsUltimoPeriodo=resultRango[1];

                    //OBTENER EL LA SECUENCIA DE ASIENTOS DE CANCELACIÓN PARA EL PERIODO Y LA SUBSIDIARIA
                    var searchAstoCanResult= obtenerRegistroCancelacion(anioSelValue, subsidiaryValue) 
            
                    if (searchAstoCanResult!=null && searchAstoCanResult.length > 0) {
                        //OBTENER EL ID DE LA CABECERA
                        //var result = searchAstoCanResult[0];
                        var recordCancelacionId = searchAstoCanResult[0].getValue({ name: 'internalid' });
                        var estadoCancelacionValue = searchAstoCanResult[0].getValue({ name: 'custrecord_ns_pe_estado' });
                        var detalleCancelacionValue = searchAstoCanResult[0].getValue({ name: 'custrecord_ns_pe_detalle' });

                        console.log('IdRecord Asto Cancelacion: ' + recordCancelacionId + ' - ' + 'Estado: ' + estadoCancelacionValue);
                        //log.debug('IdRecord Asto',idRecord);
                    }
                    else
                    {
                        var errorMessage = 'No se ha creado la secuencia para la subsidiaria y el año seleccionado';
                        showMessage(errorMessage, 'error');
                        return false;
                    }

                    
                }

                //VALIDAR EL ESTADO DE LA SECUENCIA DE ASIENTOS DE CANCELACION (CABECERA)
                //var estadoAstoCanc=result.getValue('custrecord_ns_pe_estado');
                console.log('estadoAtoCanc: ' + estadoCancelacionValue);

                var resetear=validarResetPorEstado(estadoCancelacionValue);
                console.log(resetear);
                if (!resetear)
                {
                  var errorMessage = 'El estado actual del asiento de cancelacion (' + estadoCancelacionValue + ') no permite su reversión';
                      showMessage(errorMessage, 'error');
                      return false;
                }

                if (RESET_VALIDA_ASTO_CIERRE==1)
                {
                    //OBTENER EL LA SECUENCIA DE ASIENTOS DE CIERRE PARA EL PERIODO Y LA SUBSIDIARIA
                    var searchAstoCierreResult= obtenerRegistroCierre(anioSelValue, subsidiaryValue) 
                    var estadoCierreValue=null;
              
                    if (searchAstoCierreResult!=null && searchAstoCierreResult.length > 0) {
                        //OBTENER EL ID DE LA CABECERA
                        //var result = searchAstoCanResult[0];
                        var recordCierreId = searchAstoCierreResult[0].getValue({ name: 'internalid' });
                        estadoCierreValue = searchAstoCierreResult[0].getValue({ name: 'custrecord_ns_ac_estado' });

                        console.log('IdRecord Asto Cierre: ' + recordCierreId+ ' - ' + 'Estado: ' + estadoCierreValue);
                        //log.debug('IdRecord Asto',idRecord);

                        //VALIDAR QUE NO EXISTEN ASIENTOS DE CIERRE 
                        //if (estadoCancelacionValue=!null && estadoCancelacionValue==estado_finalizado)
                        if (estadoCierreValue=!null && estadoCierreValue!=estado_pendiente)
                        {
                            var errorMessage = 'Ya existe un Asiento de Cierre Generado. Debe revertir el Asiento de Cierre previamente';
                            showMessage(errorMessage, 'error');
                            return false;
                        }
                    }
                    
                }

                
                if (RESET_VALIDA_ASTO_APERTURA==1)
                {
                    //OBTENER EL LA SECUENCIA DE ASIENTOS DE APERTURA PARA EL PERIODO Y LA SUBSIDIARIA
                    var searchAstoAperResult= obtenerRegistroApertura(anioSelValue, subsidiaryValue) 
                    var estadoAperturaValue =null;
              
                    if (searchAstoAperResult!=null && searchAstoAperResult.length > 0) {
                        //OBTENER EL ID DE LA CABECERA
                        //var result = searchAstoCanResult[0];
                        var recordAperturaId = searchAstoAperResult[0].getValue({ name: 'internalid' });
                        estadoAperturaValue = searchAstoAperResult[0].getValue({ name: 'custrecord_ns_aa_estado' });

                        console.log('IdRecord Asto Apertura: ' + recordAperturaId+ ' - ' + 'Estado: ' + estadoAperturaValue);
                        //log.debug('IdRecord Asto',idRecord);

                        //VALIDAR QUE NO EXISTEN ASIENTOS DE CANCELACION
                        if (estadoAperturaValue=!null && estadoAperturaValue!=estado_pendiente)
                        {
                            var errorMessage = 'Ya existe un Asiento de Apertura Generado. Debe ejecutar el Reset para el Asiento de Apertura previamente';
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
                          astoCancId: recordCancelacionId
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
                        return true;;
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
        function procesarSecuencia(anioSelText, anioSelValue, subsidiaryValue){
          var answer = confirm('¿Desea realizar el proceso de cancelaciones?');
          if (!answer)
            return false;
          console.log(anioSelText + ' - ' + anioSelValue + ' - ' + subsidiaryValue);
        

          //console.log("entra");
          //alert('test');
          //var scriptUrl = 'https://5091977-sb1.app.netsuite.com/app/site/hosting/scriptlet.nl?script=995&deploy=1'; // Reemplaza con la URL correcta del script de servidor en el servidor
          //var scriptUrl='https://5091977-sb1.app.netsuite.com/app/site/hosting/scriptlet.nl?script=996&deploy=1';
          var scriptId = 'customscript_ns_suitelet_cc_cancel_proce'; // ID del script del servidor
          var scriptDeploymentId = 'customdeploy_ns_suitelet_cc_cancel_proce'; // ID del despliegue del script del servidor
          var scriptUrl2 = getServerScriptURL(scriptId, scriptDeploymentId);
          console.log(scriptUrl2);
          var scriptUrl3='https://5091977-sb1.app.netsuite.com/app/site/hosting/scriptlet.nl?script=996&deploy=2';
          //console.log('test');
          //console.log("scriptUrl3",scriptUrl3);
          //log.debug('scriptUrl3',scriptUrl3);  

          //console.log('Parameters', anioSelValue + ' ' + anioSelText + ' ' + subsidiary + ' ' + subsidiaryValue );
          //console.log('Parameters', anioSelValue + ' ' + anioSelText + ' ' + subsidiary + ' ' + subsidiaryValue );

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

          //console.log(anioSelText);
          //OBTENER EL IDANIOPERIODO Y EL IDPERIODOFIN DESDE EL AÑO SELECCIONADO
          var resultRango=obtenerRangos(anioSelText);
          console.log(resultRango);

          //OBTENER EL LA SECUENCIA DE ASIENTOS DE CANCELACIÓN PARA EL PERIODO Y LA SUBSIDIARIA
          if (resultRango!=null)
          {
              var nsIdAnio=resultRango[0];
              var nsUltimoPeriodo=resultRango[1];
              //console.log('procesarSecuencia - obtenerRangos: ' + resultRango + ' ' + nsIdAnio + ' ' + nsUltimoPeriodo);

                var duplicateSearch = search.create({
                type: 'customrecord_ns_pe_asi_cancel', // Reemplaza 'your_record_type' por el tipo de registro que deseas buscar
                filters: [
                  //['custrecord_ns_anio', 'is', fieldValue],
                  ['custrecord_ns_pe_anio', 'is', anioSelValue],
                  'AND', 
                  ['custrecord_ns_subsidiary', 'is', subsidiaryValue]// Reemplaza 'custrecord155' por el ID del campo en la tabla
                ],
                columns: ['id',
                'custrecord_ns_pe_estado'
              ]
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
                estado=result.getValue('custrecord_ns_pe_estado');
                console.log('IdRecord Asto: ' + idRecord);
                //log.debug('IdRecord Asto',idRecord);

                //OBTENER EL ESTADO - SOLO SE PROCESA SI EL ESTADO ES PENDIENTE
                if (estado!=estado_pendiente)
                {
                  var procesar=validarProcesamientoPorEstado(estado);
                  if (!procesar)
                  {
                    var errorMessage = 'El estado actual del asiento de cancelacion (' + estado + ') no permite su procesamiento';
                    showMessage(errorMessage, 'error');
                    return false;
                  }
                }



              }
              else
              {
                var errorMessage = 'No se ha creado la secuencia para la subsidiaria y eL año seleccionado';
                showMessage(errorMessage, 'error');
                return false;                  
              }
          }
          else
          {
            var errorMessage = 'No existen periodos creados para el año seleccionado';
            showMessage(errorMessage, 'error');              
            return false;
          }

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
              astoCancId: idRecord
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
            //console.log(response.body);
            return false;
          });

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
              var scriptUrl  = urlDeploy+"/app/site/hosting/scriptlet.nl?script="+idScript+"&deploy=2";
              
              return scriptUrl;
            }

            function validarProcesamientoPorEstado(estado) {
              switch (parseInt(estado)) {
                case estado_pendiente:
                  return PROCESAR_ESTADO_PENDIENTE;
                case estado_procesando:
                  return PROCESAR_ESTADO_PROCESANDO;
                case estado_error:
                  return PROCESAR_ESTADO_ERROR;
                case estado_finalizado:
                  return PROCESAR_ESTADO_FINALIZADO;
                default:
                  return false; // Estado desconocido, no se procesa
              }
            }

            function validarResetPorEstado(estado) {
              switch (parseInt(estado)) {
                case estado_pendiente:
                  return RESET_ESTADO_PENDIENTE;
                case estado_procesando:
                  return RESET_ESTADO_PROCEANDO;
                case estado_error:
                  return RESET_ESTADO_ERROR;
                case estado_finalizado:
                  return RESET_ESTADO_FINALIZADO;
                default:
                  return false; // Estado desconocido, no se procesa
              }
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
            //FUNCION QUE GENERA LA SECUENCIA DE PROCESO PARA UNA SUBSIDIARIA Y EL AÑO SELECCIONADO
          function saveRecord(context) {

            //return false;

            //1.1 Obtener el Id del Registro (Cabecera) -- Permite verificar si es nuevo o se va a modificar
            var idRecord=context.currentRecord.getValue({
              fieldId: 'Id'
            });
            //log.debug(idRecord);
            //1. Obtener valores del formulario
            //1.1  Obtener el texto del campo Id Anio 
            var fieldValue = context.currentRecord.getValue({
              fieldId: 'custrecord_ns_anio'
            });
          /**
            //1.2 Obtener el ParentId que se debe enviar a la tabla de detalle
            var parentIdValue = context.currentRecord.getValue({
              fieldId: 'customrecord_ns_pe_asi_cancel'
            });*/

            //1.3 el value del año se utilizar como parentId del detalle
            var anioSelValue=context.currentRecord.getValue({
              fieldId: 'custrecord_ns_pe_anio'
            });
            //log.debug('anioSelValue: ' + anioSelValue);

            //1.4 año seleccionado
            var anioSelText=context.currentRecord.getText({
              fieldId: 'custrecord_ns_pe_anio'
            });

            //1.5 subsidiaria TEXT
            var subsidiary=context.currentRecord.getText({
              fieldId: 'custrecord_ns_subsidiary'
            });

            //1.6 SUBSIDIARIA VALUE
            var subsidiaryValue=context.currentRecord.getValue({
              fieldId: 'custrecord_ns_subsidiary'
            })
            
            //2. VALIDACIONES
            //PARAMETROS REQUERIDOS
            // NS AÑO (VALIDACION EN FORMULARIO)
            // NS ID AÑO (VALIDAR)
            // NS ULTIMO PERIODO (VALIDAR)
            // SUBSIDIARIA (VALIDAR)
            // SECUENCIA PARA AÑO SELECCIONADO
            if (subsidiaryValue==null || subsidiaryValue==''){
              //alert('Debe seleccionar una Subsidiaria');
              
              var errorMessage = 'Debe seleccionar una Subsidiaria';
              showMessage(errorMessage, 'error');
              /*dialog.alert({
                title: 'Error de Validación',
                message: 'Debe seleccionar una Subsidiaria'
              });*/
              return false; // Evitar que se guarde el registro
            }

            if (anioSelValue==null || anioSelValue==''){
              //alert('Debe seleccionar una Año Contable');
              var errorMessage = 'Debe seleccionar una Año Contable';
              showMessage(errorMessage, 'error');
              /*dialog.alert({
                title: 'Error de Validación',
                message: 'Debe seleccionar una Año Contable'
              });*/
              return false; // Evitar que se guarde el registro
            }
            
            var resultRango=obtenerRangos(anioSelText);
            
            
            if (resultRango==null) {
                var errorMessage = 'No existe Periodo creado para la subsidiaria y el año selccionado: ' + anioSelText;
                showMessage(errorMessage, 'error');
            /*dialog.alert({
                title: 'Mensaje',
                message: 'No se ha creado la secuencia para la subsidiaria y elaño selccionado' + anioSelText
              });*/
              //alert('No existe último periodo creado para el año ' + anioSelText);
              return false;
            };

            var nsIdAnio=resultRango[0];
            var nsUltimoPeriodo=resultRango[1];
            
            if (nsUltimoPeriodo==null || nsUltimoPeriodo=='')
            {
                var errorMessage = 'No existe Periodo final para el Año: ' + anioSelText
                showMessage(errorMessage, 'error');
              /*dialog.alert({
                title: 'Error de Validación',
                message: 'No existe Periodo final para el Año: ' + anioSelText
              });*/
            }

            log.debug(idRecord + ' - ' + anioSelText + ' - ' + anioSelValue + ' - ' + subsidiaryValue + ' - ' + nsIdAnio + ' - ' + nsUltimoPeriodo  );
            log.debug('subsidiary: ' + subsidiary + ' value: ' + subsidiaryValue);
            
            // Log de valores obtenidos 
            //log.debug('customrecord_ns_pe_asi_cancel: ' + parentIdValue);
            
            //Verificar si el año ya se encuentra registrado

            //2.2 Realizar una búsqueda para verificar si ya hay registros coincidentes
            //log.debug('custrecord_ns_anio: ' + fieldValue);
            var duplicateSearch = search.create({
              type: 'customrecord_ns_pe_asi_cancel', 
              filters: [
                //['custrecord_ns_anio', 'is', fieldValue],
                ['custrecord_ns_pe_anio', 'is', anioSelValue],
                'AND', 
                ['custrecord_ns_subsidiary', 'is', subsidiaryValue]
              ],
              columns: ['id']
            });

            var searchResults = duplicateSearch.run().getRange({
              start: 0,
              end: 1
            });

            //2.2. Verificar si se encontraron registros duplicados
            log.debug('validacion repetido', searchResults.length);
            if (searchResults.length > 0) {
              //OBTENER EL ID DE LA CABECERA
              var result = searchResults[0];
              //var cabeceraID =  result.id;
              idRecord = result.getValue('id');
              if (PROCESO_VALIDA_REPETIDOS==1)
              {
                //alert('La secuencia para el año: ' + anioSelText + ' y la subsidiaria: ' + subsidiary + ' ya se encuentra generada con el ID: ' + anioSelValue);
                var errorMessage = 'La secuencia para el año: ' + anioSelText + ' y la subsidiaria: ' + subsidiary + ' ya se encuentra generada con el ID: ' + idRecord;
                showMessage(errorMessage, 'error');
              /*  dialog.alert({
                  title: 'Error de Validación',
                  message: 'La secuencia para el año: ' + anioSelText + ' y la subsidiaria: ' + subsidiary + ' ya se encuentra generada con el ID: ' + idRecord
                });*/
                return false; // Evitar que se guarde el registro
              }
            }

            //3. Obtener el listado de registros de 'customrecord_ns_pe_config_as_canc'
            // Realizar una búsqueda de registros del tipo 'customrecord_ns_pe_config_as_canc'
            var recordSearch = search.create({
              type: 'customrecord_ns_pe_config_as_canc',
              columns: [
                search.createColumn({ name: 'internalid'}),
                search.createColumn({ name: 'custrecord_ns_orden', sort: search.Sort.ASC }),
                search.createColumn({ name: 'name' }),
                search.createColumn({ name: 'custrecord_ns_habilitado'}),
                search.createColumn({ name: 'custrecord_ns_gen_aut'})
              ] // Ordenar por el Internal ID de forma ascendente y agregar la columna "name"
            });

            var searchResults = recordSearch.run().getRange({
              start: 0,
              end: 1000 // Especifica el número máximo de registros que deseas obtener
            });

            //3.1 Array para almacenar los registros que se enviarán al servidor
            var records = [];
            //El primer Registro esta en 'hardcode'
            //var record;
            var record={
              field1:'0', 
              field2: '0', 
              field3:'Validación de Configuración',
              field4:'false',
              field5: 'true'
            };
            records.push(record);

            
            
            //3.2 Recorrer los resultados de la búsqueda
            for (var i = 0; i < searchResults.length; i++) {
              var result = searchResults[i];
              
              // CARGAR LOS VALORES A INSERTAR
              var id = result.id; // ID del primer campo
              var internalId = result.getValue({ name: 'internalid' }); // Internal Id (se ordena por este campo)
              var orden=result.getValue({ name: 'custrecord_ns_orden' }); // NsOrden
              var name = result.getValue({ name: 'name' }); // Name (Nombre de la cuenta)
              var generaAutomatico= result.getValue({ name: 'custrecord_ns_gen_aut' }); // generaAutomatico (Genera Automatica)
              var habilitada=result.getValue({ name: 'custrecord_ns_habilitado' });
              // Mostrar en el log
              if (PROCESO_SOLO_DETALLE_HABILITADO==1 && habilitada==true || PROCESO_SOLO_DETALLE_HABILITADO==0)
              {
                log.debug('Registro ' + (i + 1) + ': fieldId = ' + id + ', orden = ' + orden + ', name: ' + name + ', generaAutomatico ' + generaAutomatico + ' Habilitada: ' + habilitada );

                  record={
                    field1: id,
                    field2: orden,
                    field3: name,
                    field4: generaAutomatico,
                    field5: habilitada
                  };
                  
                  records.push(record);
                }

              }
                try
                {
                  
                    //log.debug('antes de llamar al mentodo insert');
                    log.debug(anioSelValue + ' ' + subsidiaryValue + ' ' + anioSelValue + ' ' + nsIdAnio + ' ' + nsUltimoPeriodo);
                    var response= insertRecordOnServer(records, idRecord, subsidiaryValue, anioSelValue, nsIdAnio, nsUltimoPeriodo);
                    //log.debug('en funcion principal' + response);
                    /**var responseSucess=response[0];
                    var responseMessage=response[1];
                    

                    if (response.code === 200) {
                      log.debug('Respuesta al Cliente Antes de Parseada');
                      var responseBody = response.body;
                      var parsedResponse = JSON.parse(responseBody);
                      log.debug('Respuesta al Cliente Parseada');
                      if (parsedResponse.success) {
                        var recordIds = parsedResponse.recordIds;
                        // Realiza las acciones necesarias con los IDs de los registros
                        console.log(recordIds);
                      } else {
                        // El servidor devolvió un error
                        console.log('Error en el servidor:', parsedResponse.error);
                      }
                    } else {
                      // Error de comunicación con el servidor
                      console.log('Error de comunicación con el servidor');
                    }*/
                    /**if (response)
                    {
                      dialog.alert({
                        title: 'Status',
                        message: 'Se creó la Secuencia con Éxito'
                      });
                    }
                    else
                    {
                      dialog.alert({
                        title: 'Status',
                        message: 'Error al crear la Secuencia'
                      });

                    }*/
                    
                    /*dialog.alert({
                      title: 'Mensaje',
                      message: 'Proceso finalizado'
                    });*/
                    return true;

                } catch(error)
                {
                  log.debug(error.message);
                  return false;
                }
            }

            //LLAMAR A SCRIPT DE SERVIDOR PARA OPERACIONES CRUD
          function insertRecordOnServer(records, parentId, subsidiaryValue, nsAnio, nsIdAnio, nsUltimoPeriodo ) {
            //var scriptUrl = 'https://5091977-sb1.app.netsuite.com/app/site/hosting/scriptlet.nl?script=995&deploy=1'; // Reemplaza con la URL correcta del script de servidor en el servidor
            //var scriptUrl='https://5091977-sb1.app.netsuite.com/app/site/hosting/scriptlet.nl?script=996&deploy=1';
            var scriptId = 'customscript_ns_suitelet_cc_cancel_proce'; // ID del script del servidor
            var scriptDeploymentId = 'customdeploy_ns_suitelet_cc_cancel_proce'; // ID del despliegue del script del servidor
            var scriptUrl2 = getServerScriptURL(scriptId, scriptDeploymentId);
            //log.debug(scriptUrl2);
            //var scriptUrl3= 'https://5091977-sb1.app.netsuite.com/app/site/hosting/scriptlet.nl?script=996&deploy=1';
            var scriptUrl3='https://5091977-sb1.app.netsuite.com/app/site/hosting/scriptlet.nl?script=996&deploy=2';
            //log.debug(scriptUrl3);
          
            //log.debug(parentId + ' ' + subsidiaryValue + ' ' + anioSelValue + ' ' + nsIdAnio + ' ' + nsUltimoPeriodo );

            //return false;
            
            fetch(scriptUrl2, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({
                action: 'createRecords',
                records: records,
                parentId: parentId,
                subsidiary: subsidiaryValue,
                nsAnio: nsAnio,
                nsIdAnio: nsIdAnio,
                nsUltimoPeriodo: nsUltimoPeriodo
              })
            }).then(function (response) {
              
              console.log(response.body);
              log.debug(response.body);
              if (response.ok) {
                return response.json();
              } else {
                throw new Error('Error de comunicación con el servidor');
              }
              //return false;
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
              //console.log(response.body);
              return false;
            });
          }

  
  return {
    procesarSecuencia: procesarSecuencia,
    resetSecuencia: resetSecuencia,
    reloadPage:reloadPage,
    saveRecord: saveRecord
  };
});