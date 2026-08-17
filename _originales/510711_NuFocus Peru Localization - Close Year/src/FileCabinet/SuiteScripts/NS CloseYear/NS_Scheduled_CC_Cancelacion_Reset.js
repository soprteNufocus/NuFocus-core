/**
 * @NApiVersion 2.x
 * @NScriptType ScheduledScript
 * @NModuleScope SameAccount
 */
define(['N/file', 'N/record', 'N/runtime', 'N/search', 'N/task',"./ns_library_closeyear_journal_all"], 
  function(file, record, runtime, search, task, libjournal) {

        const PROCESO_SOLO_LOG=0;//SI ES=1 NO MODIFICA REGISTROS, SOLO MUESTRA LE LOG DE PROCESOS CON RESULTADOS

        //CONSTANTES PARA FUNCIONAMIENTO DEL SCRIPT
        const PROCESO_RESET_ASTO_CIERRE_RESET=1; //RESETEA PREVIAMENTE EL ASIENTO DE CIERRE
        const PROCESO_RESET_ASTO_APERTURA_RESET=1; //RESETEA PREVIAMENTE EL ASIENTO DE APERTURA
        //const PROCESO_RESET_STATUS=1; //LIMPIA EL ESTADO DE LOS ITEMS DE LA SECUENCIA ANTES DE PROCESAR
        const PROCESO_RESET_STATUS_DELETE_JOURNALS=1;//ELIMINA PREVIAMENTE LOS JOURNALS RELACIONADOS AL RESETEAR EL STATUS
        const PROCESO_RESET_REGENERAR_SECUENCIA=1;//REGENERA LA SECUENCIA DE ASIENTOS DE CANCELACION DESDE LA CONFIGURACION

        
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

                //OBTENER LOS PARAMETROS
                //OBTENER VALORES DE PARAMETROS
                idSubsidiaria = scriptObj.getParameter("custscript_ns_cl_reset_subsidiary");
                idAnio = scriptObj.getParameter({ name: 'custscript_ns_cl_reset_idanio'});
                anio = scriptObj.getParameter({ name: 'custscript_ns_cl_reset_anio' });
                astocancId = scriptObj.getParameter({ name: 'custscript_ns_cli_reset_asto_canc_id'});
                //slparam4 = scriptObj.getParameter({ name: 'custscript_ns_cl_ultimo_period'});

                log.debug('Parametros: ', idSubsidiaria + ' - ' + idAnio + ' - ' + anio + ' - ' + astocancId);


                //ACTUALIZAR ESTADO A PROCESANDO
                if (PROCESO_SOLO_LOG!=1)
                  {
                    //ACTUALIZAR ESTADO DE CABECERA
                  var recordCancelacion = record.load({
                    type: 'customrecord_ns_pe_asi_cancel',
                    id: astocancId
                  });
                  recordCancelacion.setValue({
                    fieldId: 'custrecord_ns_pe_estado',
                    value:  estado_procesando
                  });
                  recordCancelacion.save();
                }


                
                var resetResult= resetStatusProcess(astocancId, idSubsidiaria);

                if (PROCESO_SOLO_LOG!=1)
                  {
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
             
              }
            catch (e) {
                log.error('Error al obtener los parámetros:', e.message);
                return false;
            }

          
          
        }

        function resetStatusProcess(astocancId, idSubsidiaria)
        {
          //2. OBTENER REGISTRO DE NS AC DETALLE Y ACTUALIZAR 
          var searchName = 'customrecord_ns_ac_detalle';

          // Crea el objeto de búsqueda
          var mySearch = search.create({
            type: searchName,
            //columns: [], // Define las columnas que deseas recuperar en la consulta
            columns: [
            'custrecord_ns_ac_nro', //NUMERO
            'custrecord_ns_ac_detalle', //NS DETALLE
            'custrecord_ns_ac_gen_aut', //NS GENERACION AUTOMATICA
            'custrecord_ns_ac_est',//ESTADO (ACTUALIZAR)
            'custrecord_ns_ac_asiento_rel', //NS ASIENTO RELACIONADO
            'custrecord_ns_ac_parent',//NS PARENT
            'custrecord_ns_ac_det', //DETALLE (ACTUALIZAR)
            'custrecord_ns_ac_motivo' //MOTIVO (ACTUALIZAR)

          ],

            filters: [
              ['custrecord_ns_ac_parent', 'anyof', [astocancId]], // Filtra por el campo 'custrecord_ns_pe_parent' usando un valor específico
            ],
          });

          // Agregar columna de ordenamiento
          mySearch.sortColumns = [
            search.createColumn({ name: 'custrecord_ns_ac_nro' }) // Ordenar por el campo 'custrecord_ns_num'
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
              var internalId=result.getValue({name: 'custrecord_ns_ac_parent'});
              var numero=result.getValue({name: 'custrecord_ns_ac_nro'});
              var nsDetalle=result.getValue({name: 'custrecord_ns_ac_detalle'}); //id de secuencia a procesar
              var nsGeneracionAuto=result.getValue({name: 'custrecord_ns_ac_gen_aut'});
              var nsEstado=result.getValue({name: 'custrecord_ns_ac_est'});
              var nsAsientoRel=result.getValue({name: 'custrecord_ns_ac_asiento_rel'});
              var nsParent=result.getValue({name: 'custrecord_ns_ac_parent'});
              var nsDetalleValidacion=result.getValue({name: 'custrecord_ns_ac_det'});             
              var nsMotivo=result.getValue({name: 'custrecord_ns_ac_motivo'});         

              log.debug('Reset Status', idSecuencia + ' - ' + numero + ' - ' + nsDetalle );

              // Cargar el registro para actualizarlo
              var secuenciaRecord = record.load({
              type: 'customrecord_ns_ac_detalle',
              id: idSecuencia
              });

              if(PROCESO_RESET_STATUS_DELETE_JOURNALS==1 && nsAsientoRel!=null && nsAsientoRel!='')
              {
                log.debug('Reset Status - Eliminar Journal Relacionado', nsAsientoRel);
                
                if (PROCESO_SOLO_LOG!=1)
                {
                  var estadoEliminacion=libjournal.eliminarJournal(nsAsientoRel);
                }
                
              }

              //actualizaEstadoProceso(estado_pendiente, secuenciaRecord, '', '');

              

              
            }

          });

          regenerarSecuencia(astocancId, idSubsidiaria);
        }

        //ELIMINAR REGISTROS PARA UNA SUCURSAL Y EL AÑO SELECCIONADO
  function deleteAllDetailRecords(parentId) {
    //DETALLE - SE ELIMINA EL DETALLE ANTES DE LA CABECERA 
    log.debug('deleteAllDetailRecords - antes de eliminar detalles: ' + parentId);
    
    try {
      // Buscar registros relacionados al parentId
      var recordSearch = search.create({
        type: 'customrecord_ns_ac_detalle',
        filters: [['custrecord_ns_ac_parent', 'is', parentId]],
      });

      // Obtener un rango de resultados y eliminar los registros encontrados
      var searchResults = recordSearch.run().getRange({ start: 0, end: 1000 }); // Ajusta el rango según tus necesidades
      log.debug('nro detalle', searchResults.length);
      for (var i = 0; i < searchResults.length; i++) {

        var recordId = searchResults[i].id;

        log.debug('Eliminar: ', recordId);
        if (PROCESO_SOLO_LOG!=1)
        {
          record.delete({ type: 'customrecord_ns_ac_detalle', id: recordId });
        }
      }

      return true; // Eliminación exitosa
    } catch (error) {
      log.debug('Error al eliminar registros', error);
      return false; // Error al eliminar registros
    }
    
  }


function regenerarSecuencia(astocancId, idSubsidiaria)
  {
    //PRE REQUISITO: ELIMINAR JOURNALS GENERADO Y RELACIONADOS DE UN PROCESO PREVIO
    //ELIMINA EL DETALLE DE LA SECUENCIA Y VUELVE A INSERTAR EL DETALLE DESDE LA CONFIGURACION 

    var resultDelete= deleteAllDetailRecords(astocancId)

    if (resultDelete==true)
    {
      //OBTENER LA RELACIÓN DE CONFIGURACIÓN DE ASIENTOS DE CANCELACION
      //FILTRAR POR SUBSIDIARIA Y CAMPO HABILITADO = TRUE
      //ITERAR Y AGREGAR AL DETALLE DEL ASIENTO
      try {
        var parentId = astocancId; // Coloca aquí el valor del parentId a filtrar
    
        // Realizar la búsqueda de registros del recordtype "NS AC Detalle" filtrados y ordenados
        var recordSearch = search.create({
          type: 'customrecord_ns_pe_config_as_canc',
          filters: [
            //['custrecord_ns_anio', 'is', fieldValue],
            ['custrecord_ns_subsi', 'is', idSubsidiaria],
            'AND', 
            ['custrecord_ns_habilitado', 'is', true]
          ],
          columns: [
            'custrecord_ns_orden', 
            'name',
            'custrecord_ns_subsi', 
            'custrecord_ns_habilitado', 
            'custrecord_ns_gen_aut',
            'custrecord_ns_cuenta_dest', 
            'custrecord_ns_depart', 
            'custrecord_ns_class', 
            'custrecord_ns_ubicacion'
          ],
        });

        // Agregar columna de ordenamiento por el campo "custrecord_ns_orden" de forma ascendente
          recordSearch.sortColumns = [
            search.createColumn({ name: 'custrecord_ns_orden', sort: search.Sort.ASC })
          ];

        // Obtener los resultados ordenados por "custrecord_ns_ac_nro"
        var searchResults = recordSearch.run().getRange({ start: 0, end: 1000 }); // Ajusta el rango según tus necesidades

        // Ordenar los resultados por el campo "custrecord_ns_orden" de forma ascendente
        searchResults.sort(function(a, b) {
          var ordenA = a.getValue({ name: 'custrecord_ns_orden' });
          var ordenB = b.getValue({ name: 'custrecord_ns_orden' });
          return ordenA - ordenB;
        });
    
        // Iterar sobre los resultados y crear nuevos registros en "customrecord_ns_ac_detalle"
        for (var i = 0; i < searchResults.length; i++) {

          //SI ES = 0 SE AGREGA EL REGISTRO "VALIDACIÓN DE CONFIGURACIÓN"
          if (i==0)
            {
              //SE AGREGA PREVIAMENTE EL REGISTRO DE "VALIDACIÓN DE CONFIGURACION"
              custrecord_ns_ac_detalle='Validación de Configuración';
              custrecord_ns_ac_gen_aut=false;
              // Crear un nuevo registro en el recordtype "customrecord_ns_ac_detalle"
              var newCustomRecord = record.create({
                type: 'customrecord_ns_ac_detalle',
                isDynamic: true,
              });

              // Configurar los valores de los campos del nuevo registro
              newCustomRecord.setValue({ fieldId: 'custrecord_ns_ac_nro', value:  i });
              newCustomRecord.setValue({ fieldId: 'custrecord_ns_ac_detalle', value: 'Validación de Configuración' });
              newCustomRecord.setValue({ fieldId: 'custrecord_ns_ac_gen_aut', value: true });
              newCustomRecord.setValue({ fieldId: 'custrecord_ns_ac_est', value: estado_pendiente });
              //newCustomRecord.setValue({ fieldId: 'custrecord_ns_ac_asiento_rel', value: custrecord_ns_ac_asiento_rel });
              newCustomRecord.setValue({ fieldId: 'custrecord_ns_ac_parent', value: astocancId });
              //newCustomRecord.setValue({ fieldId: 'custrecord_ns_ac_det', value: custrecord_ns_ac_det });
              //newCustomRecord.setValue({ fieldId: 'custrecord_ns_ac_motivo', value: custrecord_ns_ac_motivo });
          
              // Guardar el nuevo registro
              var newRecordId = newCustomRecord.save();
              log.debug('Nuevo registro creado con ID:', newRecordId); 
            }

            log.debug('Registro Detalle', custrecord_ns_ac_nro + ' - ' + custrecord_ns_ac_detalle + ' - ' + custrecord_ns_ac_gen_aut + ' - ' + custrecord_ns_ac_est + ' - ' + custrecord_ns_ac_asiento_rel + ' - ' +  custrecord_ns_ac_parent + ' - ' + custrecord_ns_ac_det + ' - ' +  custrecord_ns_ac_motivo );


          var recordResult = searchResults[i];

          //OBTENER VALORES DE LOS CAMPOS DE RECORD
            var recordname=recordResult.getValue({ name: 'name' });
            var custrecord_ns_orden= recordResult.getValue({ name: 'custrecord_ns_orden' });
            var custrecord_ns_subsi= recordResult.getValue({ name: 'custrecord_ns_subsi' });
            var custrecord_ns_habilitado=recordResult.getValue({ name: 'custrecord_ns_habilitado' });
            var custrecord_ns_gen_aut=JSON.parse(recordResult.getValue({ name: 'custrecord_ns_gen_aut' }));
            var custrecord_ns_cuenta_dest=recordResult.getValue({ name: 'custrecord_ns_cuenta_dest' });
            var custrecord_ns_depart=recordResult.getValue({ name: 'custrecord_ns_depart' });
            var custrecord_ns_class=recordResult.getValue({ name: 'custrecord_ns_class' });
            var custrecord_ns_ubicacion=recordResult.getValue({ name: 'custrecord_ns_ubicacion' });

          //ASIGNAR A VARIABLES DE DETALLE DE CONFIGURACION
            var custrecord_ns_ac_nro=i+1;
            var custrecord_ns_ac_detalle=recordname;
            var custrecord_ns_ac_gen_aut=custrecord_ns_gen_aut;
            var custrecord_ns_ac_est=estado_pendiente;
            var custrecord_ns_ac_asiento_rel=null;
            var custrecord_ns_ac_parent=astocancId;
            var custrecord_ns_ac_det=null;
            var custrecord_ns_ac_motivo=null;

            if (custrecord_ns_ac_gen_aut==null)
              custrecord_ns_ac_gen_aut=false;

            log.debug('Registro Detalle', custrecord_ns_ac_nro + ' - ' + custrecord_ns_ac_detalle + ' - ' + custrecord_ns_ac_gen_aut + ' - ' + custrecord_ns_ac_est + ' - ' + custrecord_ns_ac_asiento_rel + ' - ' +  custrecord_ns_ac_parent + ' - ' + custrecord_ns_ac_det + ' - ' +  custrecord_ns_ac_motivo );

            if (PROCESO_SOLO_LOG!=1)
            {
           
                // Crear un nuevo registro en el recordtype "customrecord_ns_ac_detalle"
              var newCustomRecord = record.create({
                type: 'customrecord_ns_ac_detalle',
                isDynamic: true,
              });

              // Configurar los valores de los campos del nuevo registro
              newCustomRecord.setValue({ fieldId: 'custrecord_ns_ac_nro', value: custrecord_ns_ac_nro });
              newCustomRecord.setValue({ fieldId: 'custrecord_ns_ac_detalle', value: custrecord_ns_ac_detalle });
              newCustomRecord.setValue({ fieldId: 'custrecord_ns_ac_gen_aut', value: JSON.parse(custrecord_ns_ac_gen_aut) });
              newCustomRecord.setValue({ fieldId: 'custrecord_ns_ac_est', value: custrecord_ns_ac_est });
              newCustomRecord.setValue({ fieldId: 'custrecord_ns_ac_asiento_rel', value: custrecord_ns_ac_asiento_rel });
              newCustomRecord.setValue({ fieldId: 'custrecord_ns_ac_parent', value: custrecord_ns_ac_parent });
              newCustomRecord.setValue({ fieldId: 'custrecord_ns_ac_det', value: custrecord_ns_ac_det });
              newCustomRecord.setValue({ fieldId: 'custrecord_ns_ac_motivo', value: custrecord_ns_ac_motivo });
          
    
              // Guardar el nuevo registro
              var newRecordId = newCustomRecord.save();
              log.debug('Nuevo registro creado con ID:', newRecordId); 
            }
          

        }
    
        return true; // Inserción exitosa
      } catch (error) {
        log.error('Error al obtener e insertar registros', error);
        return false; // Error al obtener e insertar registros
      }

    }
  }

  

      // Devolver la función principal para que se ejecute automáticamente
      return {
        execute: execute
      };
    
    });