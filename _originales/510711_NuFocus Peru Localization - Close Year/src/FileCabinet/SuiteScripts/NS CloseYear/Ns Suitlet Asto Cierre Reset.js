/**
 * @NApiVersion 2.x
 * @NScriptType ScheduledScript
 * @NModuleScope SameAccount
 */
define(['N/file', 'N/record', 'N/runtime', 'N/search', 'N/task',"./ns_library_closeyear_journal_all"], 
  function(file, record, runtime, search, task, libjournal) {

        //CONSTANTES PARA FUNCIONAMIENTO DEL SCRIPT
        const PROCESO_RESET_ASTO_CIERRE_RESET=1; //RESETEA PREVIAMENTE EL ASIENTO DE CIERRE
        const PROCESO_RESET_ASTO_APERTURA_RESET=1; //RESETEA PREVIAMENTE EL ASIENTO DE APERTURA
        //const PROCESO_RESET_STATUS=1; //LIMPIA EL ESTADO DE LOS ITEMS DE LA SECUENCIA ANTES DE PROCESAR
        const PROCESO_RESET_STATUS_DELETE_JOURNALS=1;//ELIMINA PREVIAMENTE LOS JOURNALS RELACIONADOS AL RESETEAR EL STATUS
        
        const PROCESO_CONTINUA_ERROR=1;//INDICA QUE LA SECUENCIA CONTINUA EN CASO HAYA ERROR
        const PROCESO_GENERA_LOG_TXT_CANCELACION=1;//GENERA UN ARCHIVO TXT PARA LAS CANCELACIONES

        //CONSTANTES PARA EL ESTADO DEL PROCESO
        const estado_pendiente=1;
        const estado_procesando=2;
        const estado_finalizado=3;
        const estado_error=4;

        var idSubsidiaria; //ID DE SUBSIDIARIA
        var idAnio; //ID AÑO 
        var anio;//ANIO
        var astocancId;// ID DE ASTO DE CANCELACION

        var filterFormat = null;
        var periodstartdate = '';
        var periodenddate = '';
        var periodname = '';
        var periodForLog;
        var anioperiodoend = '';
        var mesperiodo = '';
        var LOGRECORD_ID = 'customrecord_ns_custrec_gen_logs';
        var scriptObj = runtime.getCurrentScript();


        //FUNCION PRINCIPAL
        function execute(context) {
          /**
           * 1. OBTENER ASIENTO DE CIERRE Y DETALLE
           * 2. ITERAR EN DETALLE
           * 3. ELIMINAR JOURNALS ASOCIADOS
           * 4. ACTUALIZAR ESTADOS EN DETALLE 
           * 5. ACTUALIZAR ESTADOS EN CABECERA
           */
            
              try
              {

                //OBTENER VALORES DE PARAMETROS
                idSubsidiaria = scriptObj.getParameter("custscript_ns_cl_reset_subsidiary");
                idAnio = scriptObj.getParameter({ name: 'custscript_ns_cl_reset_idanio'});
                anio = scriptObj.getParameter({ name: 'custscript_ns_cl_reset_anio' });
                astocancId = scriptObj.getParameter({ name: 'custscript_ns_cli_reset_asto_canc_id'});
                //slparam4 = scriptObj.getParameter({ name: 'custscript_ns_cl_ultimo_period'});

                log.debug('Parametros: ', idSubsidiaria + ' - ' + idAnio + ' - ' + anio + ' - ' + astocancId);
                var resetResult= resetStatusProcess(astocancId);
             
              }
            catch (e) {
                log.error('Error al obtener los parámetros:', e.message);
                return false;
            }

            /*

            //1. OBTENER ASIENTO DE CIERRE Y DETALLE

            var filters = [
                ['internalid', 'is', astocancId]
              ];
        
              // Definir las columnas que queremos obtener en el resultado de la búsqueda del registro de cancelación
              var columns = [
                search.createColumn({ name: 'internalid' }),
                search.createColumn({ name: 'custrecord_ns_pe_estado' }),
                search.createColumn({ name: 'custrecord_ns_subsidiary' }),
                search.createColumn({ name: 'custrecord_ns_pe_anio' })
              ];
        
              // Crear el objeto de búsqueda para obtener el registro de cancelación
              var searchCancelacion = search.create({
                type: 'customrecord_ns_pe_asi_cancel',
                filters: filters,
                columns: columns
              });
        
              // Ejecutar la búsqueda y obtener el resultado
              var resultCancelacion = searchCancelacion.run().getRange({
                start: 0,
                end: 1 // Ajusta el número máximo de resultados que deseas obtener (debe ser 1, ya que estamos buscando por el ID)
              });
        
              // Verificar si se encontró el registro de cancelación
              if (resultCancelacion.length > 0) {

                

                // Obtener los valores de los campos del registro de cancelación encontrado
                var cancelacionId = resultCancelacion[0].getValue({ name: 'internalid' });
                var estadoCancelacion = resultCancelacion[0].getValue({ name: 'custrecord_ns_pe_estado' });
                var subsidiaryId = resultCancelacion[0].getValue({ name: 'custrecord_ns_subsidiary' });
                var anioId = resultCancelacion[0].getValue({ name: 'custrecord_ns_pe_anio' });
        
                // Imprimir en la consola los valores obtenidos para el registro de cancelación
                console.log('ID de la cancelación: ' + cancelacionId);
                console.log('Estado de la cancelación: ' + estadoCancelacion);
                console.log('ID de la subsidiaria: ' + subsidiaryId);
                console.log('ID del año: ' + anioId);
        
                // Definir los filtros de la búsqueda para obtener el detalle del registro de cancelación
                var filtersDetalle = [
                  ['custrecord_ns_pe_parent', 'is', cancelacionId] // Filtrar por el ID de la cancelación
                ];
        
                // Definir las columnas que queremos obtener en el resultado de la búsqueda del detalle
                var columnsDetalle = [
                  search.createColumn({ name: 'custrecord_ns_num' }),
                  search.createColumn({ name: 'custrecord156' }),
                  search.createColumn({ name: 'custrecord157' }),
                  search.createColumn({ name: 'custrecord_ns_estado' }),
                  search.createColumn({ name: 'custrecord_ns_asiento_rel' }),
                  search.createColumn({ name: 'custrecord_ns_pe_parent' }),
                  search.createColumn({ name: 'custrecord_ns_detalle' })
                ];
        
                // Crear el objeto de búsqueda para obtener el detalle
                var searchDetalle = search.create({
                  type: 'customrecord_ns_ac_detalle',
                  filters: filtersDetalle,
                  columns: columnsDetalle
                });
        
                // Ejecutar la búsqueda y obtener los resultados del detalle
                var resultDetalle = searchDetalle.run().getRange({
                  start: 0,
                  end: 1000 // Ajusta el número máximo de resultados que deseas obtener
                });

                // Verificar si se encontró el registro de cancelación
        if (resultCancelacion.length > 0) {
            // Obtener los valores de los campos del registro de cancelación encontrado
            var cancelacionId = resultCancelacion[0].getValue({ name: 'internalid' });
            var estadoCancelacion = resultCancelacion[0].getValue({ name: 'custrecord_ns_pe_estado' });
            var subsidiaryId = resultCancelacion[0].getValue({ name: 'custrecord_ns_subsidiary' });
            var anioId = resultCancelacion[0].getValue({ name: 'custrecord_ns_pe_anio' });

            // Imprimir en la consola los valores obtenidos para el registro de cancelación
            console.log('ID de la cancelación: ' + cancelacionId);
            console.log('Estado de la cancelación: ' + estadoCancelacion);
            console.log('ID de la subsidiaria: ' + subsidiaryId);
            console.log('ID del año: ' + anioId);

            // Definir los filtros de la búsqueda para obtener el detalle del registro de cancelación
            var filtersDetalle = [
            ['custrecord_ns_pe_parent', 'is', cancelacionId] // Filtrar por el ID de la cancelación
            ];

            // Definir las columnas que queremos obtener en el resultado de la búsqueda del detalle
            var columnsDetalle = [
            search.createColumn({ name: 'custrecord_ns_num' }),
            search.createColumn({ name: 'custrecord156' }),
            search.createColumn({ name: 'custrecord157' }),
            search.createColumn({ name: 'custrecord_ns_estado' }),
            search.createColumn({ name: 'custrecord_ns_asiento_rel' }),
            search.createColumn({ name: 'custrecord_ns_pe_parent' }),
            search.createColumn({ name: 'custrecord_ns_detalle' })
            ];

            // Crear el objeto de búsqueda para obtener el detalle
            var searchDetalle = search.create({
            type: 'customrecord_ns_ac_detalle',
            filters: filtersDetalle,
            columns: columnsDetalle
            });

            // Ejecutar la búsqueda y obtener los resultados del detalle
            var resultDetalle = searchDetalle.run().getRange({
            start: 0,
            end: 1000 // Ajusta el número máximo de resultados que deseas obtener
            });

            // Iterar en los resultados del detalle y actualizar el valor del campo "custrecord_ns_estado"
            for (var i = 0; i < resultDetalle.length; i++) {
            var detalleId = resultDetalle[i].getValue({ name: 'internalid' });
            var estadoDetalle = resultDetalle[i].getValue({ name: 'custrecord_ns_estado' });
            var astoRelacionado=resultDetalle[i].getValue({ name: 'custrecord_ns_asiento_rel' });

            // Imprimir en la consola los valores obtenidos para cada registro del detalle
            console.log('ID del detalle: ' + detalleId);
            console.log('Estado del detalle antes de actualizar: ' + estadoDetalle);

            //SI EXISTE JOURNAL RELACIONADO ELIMINAR PREVIAMNETE A LA ACTUALIZACION DE ESTADO
            if (astoRelacionado!=null)
            {
                var estadoEliminacion=libjournal.eliminarJournal(astoRelacionado);
                if (estadoEliminacion==true)
                {
                log.debug('Asiento Relacionado ' + nsAsientoRel + ' Eliminado');
                }
                else
                {
                log.debug('Error al Eliminar el Asiento');
                }
                    
            }
            
            // Actualizar el valor del campo "custrecord_ns_estado" en el detalle
            var recordDetalle = record.load({
                type: 'customrecord_ns_ac_detalle',
                id: detalleId
            });
            recordDetalle.setValue({
                fieldId: 'custrecord_ns_estado',
                value: estado_pendiente
            });
            recordDetalle.save();
            */

          //GENERAR TXT DE LOG

          /*

          log.debug(stringContentReport);

        // Obtener el ID de la carpeta de destino del archivo
        var folderId = scriptObj.getParameter({
          name: 'custscript_ns_filecabinet_id' // Reemplaza 'custscript_folder_id' con el nombre de tu parámetro
        });
      
        //log.debug(folderId);
        var urlPrefix='https://5091977-sb1.app.netsuite.com';
        // Crear un archivo
            
        var fileName='Asiento de Cancelacion - ' + nsDetalle + ' ' + NroRuc + '.txt';

        var fileObj = file.create({
          name: fileName,
          fileType: file.Type.PLAINTEXT,
          contents: stringContentReport,
          encoding: file.Encoding.UTF8,
          folder: folderId,
                            isOnline: true
        });

        
        var fileId = fileObj.save();
                        fileObj.url
                        log.debug({
                            title: 'Proceso',
                            details: 'FINALIZANDO SCHEDULED ASIENTO CANCELACION - ' + nsDetalle + ' FILE GENERADO CON ID: ' + fileId
                        });

                        var fileAux = file.load({
                          id: fileId
                      });

        var fileUrl=''
        if (fileUrl!=null)
         fileUrl= urlPrefix + fileAux.url;
         */
        

          //ACTUALIZAR ESTADO DE CABECERA
          var recordCancelacion = record.load({
            type: 'customrecord_ns_pe_asi_cancel',
            id: astocancId
          });
          recordCancelacion.setValue({
            fieldId: 'custrecord_ns_pe_estado',
            value:  estado_pendiente
          });
          recordCancelacion.save();
          
        }
    


function resetStatusProcess(astocancId)
{
  //2. OBTENER REGISTRO DE NS AC DETALLE Y ACTUALIZAR 
  var searchName = 'customrecord_ns_ac_detalle';

  // Crea el objeto de búsqueda
  var mySearch = search.create({
    type: searchName,
    //columns: [], // Define las columnas que deseas recuperar en la consulta
    columns: [
    'custrecord_ns_num', //NUMERO
    'custrecord156', //NS DETALLE
    'custrecord157', //NS GENERACION AUTOMATICA
    'custrecord_ns_estado',//ESTADO (ACTUALIZAR)
    'custrecord_ns_asiento_rel', //NS ASIENTO RELACIONADO
    'custrecord_ns_pe_parent',//NS PARENT
    'custrecord_ns_detalle' //DETALLE (ACTUALIZAR)

  ],

    filters: [
      ['custrecord_ns_pe_parent', 'anyof', [astocancId]], // Filtra por el campo 'custrecord_ns_pe_parent' usando un valor específico
    ],
  });

  // Agregar columna de ordenamiento
  mySearch.sortColumns = [
    search.createColumn({ name: 'custrecord_ns_num' }) // Ordenar por el campo 'custrecord_ns_num'
  ];

  // Ejecuta la búsqueda y obtén los resultados
  var searchResults = mySearch.run().getRange({
    start: 0,
    end: 50, // Define la cantidad máxima de resultados que deseas obtener
  });

  //var salir=false;

   // CADA REGISTRO ES UN ITEM DE LA SECUENCIA DEL PROCESO DE CANCELACION
   searchResults.forEach(function (result) {
    {

      var idSecuencia=result.id;
      var internalId=result.getValue({name: 'custrecord_ns_pe_parent'});
      var numero=result.getValue({name: 'custrecord_ns_num'});
      var nsDetalle=result.getValue({name: 'custrecord156'}); //id de secuencia a procesar
      var nsGeneracionAuto=result.getValue({name: 'custrecord157'});
      var nsEstado=result.getValue({name: 'custrecord_ns_estado'});
      var nsAsientoRel=result.getValue({name: 'custrecord_ns_asiento_rel'});
      var nsParent=result.getValue({name: 'custrecord_ns_pe_parent'});
      var nsDetalleValidacion=result.getValue({name: 'custrecord_ns_detalle'});             

      log.debug('Reset Status', idSecuencia + ' - ' + numero + ' - ' + nsDetalle );

      // Cargar el registro para actualizarlo
      var secuenciaRecord = record.load({
      type: 'customrecord_ns_ac_detalle',
      id: idSecuencia
      });

      if(PROCESO_RESET_STATUS_DELETE_JOURNALS==1 && nsAsientoRel!=null && nsAsientoRel!='')
      {
        log.debug('Reset Status - Eliminar Journal Relacionado', nsAsientoRel);
        var estadoEliminacion=libjournal.eliminarJournal(nsAsientoRel);
        
      }

      actualizaEstadoProceso(estado_pendiente, secuenciaRecord, '', '');

      
    }


  });
}


  function actualizaEstadoProceso(estado, record, urlLog, astoRel)
  {
    //ACTUALIZA ESTADO DE PROCESO (DETALLE)

    record.setValue({
      fieldId: 'custrecord_ns_estado', // ID del campo a actualizar
      value: estado // Nuevo valor del campo
      //value: null
    });

    if (urlLog!='undefined' &&  urlLog!=null)
    {
      record.setValue({
        fieldId: 'custrecord_ns_detalle',
        value: urlLog
        //value: '<a href="' + urlPrefix + fileAux.url + '">' + 'Descargar' + '</a>'
      });
    }

    if (astoRel!='undefined' && astoRel!=null)
    {
      record.setValue({
        fieldId: 'custrecord_ns_asiento_rel',
        value: astoRel
        //value: '<a href="' + urlPrefix + fileAux.url + '">' + 'Descargar' + '</a>'
      });
      
    }

    var updatedRecordId = record.save({
      enableSourcing: true,
      ignoreMandatoryFields: false
    });

    return updatedRecordId;
}
    
    

      // Devolver la función principal para que se ejecute automáticamente
      return {
        execute: execute
      };
    
    });