/**
 * @NApiVersion 2.x
 * @NScriptType Suitelet
 * @NModuleScope SameAccount
 */
//define(['N/record'], function (record) {
//define(['N/record', 'N/search', 'N/task'], function (record, search, task, parentId, subsidiary, nsAnio, nsIdAnio, nsUltimoPeriodo  ) {
  define(['N/record', 'N/search', 'N/task'], function (record, search, task) {
    //ENTRY POINT
    function onRequest(context){
      var body= JSON.parse(context.request.body);
      var action=body.action;
      log.debug(action);
      //console.log(action);
  
      if (action=='createRecords'){
        createRecords(context);
      }
  
      if (action=='procesarSecuencia'){
        procesarSecuencia(context);
      }

      if (action=='resetSecuencia'){
        resetSecuencia(context);
      }
    }
  
    function createRecords(context) {
      if (context.request.method === 'POST') {
        try {
          var soloEliminar=0; // permite eliminar sin agregar registros posteriormente
          var eliminarTodo=0; // se utiliza para limpiar la tabla detalle y cabecera
          var requestBody = JSON.parse(context.request.body);
          var records = requestBody.records;
          //var parentIdValue=requestBody.parentId; //Id de Cabecera de Secuencia
          var subsidiary=requestBody.subsidiary; //Id de Subsidiaria
          var nsAnio=requestBody.nsAnio; //Id Anio en Select del Fomr (listado personalizado) 
          var nsIdAnio=requestBody.nsIdAnio; // Id Periodo Inicio
          var nsUltimoPeriodo=requestBody.nsUltimoPeriodo; // Id Periodo Fin
  
          
          var response;
      
          log.debug('parentIdValue: ' + parentIdValue + ' subsidiaryValue: ' + subsidiary + ' nsAnio ' + nsAnio + ' nsIdAnio ' + nsIdAnio + ' nsUltimoPeriodo ' + nsUltimoPeriodo );
      
          //Previamente se eliminarán todos los registros que coincidan con el ParentId
          //var parentId='1';
          //Eliminar todos  los registros
          if (eliminarTodo==1)
          {
            deleteAllRecords();
            parentIdValue=null;
          }
          else
          {
            // SI EXISTE PARENTID NO SE AGREGA CABECERA - SE ELIMINAN LOS DETALLES PARA VOLVER A CREARLOS
            // Eliminar registros existentes (detalle) con el parentId especificado
            if (parentIdValue!=null && parentIdValue>0)
              deleteDetailExistingRecords(parentIdValue);
          }
  
          if (soloEliminar==0) //GENERAR REGISTROS (CABECERA / DETALLE))
          {
            //CABECERA
            //se debe agregar un registro en la cabecera con el parentId recibido
            // Crea el registro en el record type "customrecord_ns_pe_asi_cancel"
  
            //SOLO SE CREA EN CASO QUE EL PARENTID = NULL
            if (parentIdValue==null || parentIdValue==0)
            {
              log.debug('Antes de crear cabecera');
            var customRecord = record.create({
                    type: 'customrecord_ns_pe_asi_cancel',
                    isDynamic: true
                  });
      
            // Configura los valores de los campos del registro
            //subsidiaria
            customRecord.setValue({
            fieldId: 'custrecord_ns_subsidiary',
            value: subsidiary
            });
  
            //ns año
            customRecord.setValue({
            fieldId: 'custrecord_ns_pe_anio',
            value: nsAnio
            });
        
            //ns id año
            customRecord.setValue({
            fieldId: 'custrecord_ns_anio',
            value: nsIdAnio
            });
        
            //ns Ultimo Periodo
            customRecord.setValue({
            fieldId: 'custrecord_ns_pe_last_period',
            value: nsUltimoPeriodo
            });

            //ns Estado
            customRecord.setValue({
              fieldId: 'custrecord_ns_pe_estado',
              value: 1 //PENDIENTE
              });
      
            // Guarda el registro
            parentIdValue = customRecord.save();
            // FIN REGISTRO EN CABECERA
        
            log.debug('recordHeaderId:' + parentIdValue);
          }
              
            // Itera sobre cada registro y extrae los valores de los campos
                for (var i = 0; i < records.length; i++) {
                    var recordSource = records[i]; 
                    //var id = recordSource.field1; //antes de eliminar cabecera se utilizaba el parentId
                    var id = parentIdValue;
                    var field2Value = recordSource.field2;
                    var field3Value = recordSource.field3;
                    var field4Value = recordSource.field4;
                    var field5Value = recordSource.field5; //habilitada
        
                    if (field4Value==null)
                    field4Value='false';
                    if (field5Value==null)
                    field5Value='false';
  
                    // Crea el registro en el record type "customrecord_ns_ac_detalle"
                    var customRecord = record.create({
                    type: 'customrecord_ns_ac_detalle',
                    isDynamic: true
                    });
          
                    // Configura los valores de los campos del registro
                    customRecord.setValue({
                    fieldId: 'custrecord_ns_num',
                    //value: record.field1
                    value: i+1
                    });
        
                    /**customRecord.setValue({
                     fieldId: 'custrecord_field2',
                    value: record.field2
                    });*/
        
                    customRecord.setValue({
                    fieldId: 'custrecord156',
                    //value: record.field3
                    value: field3Value
                    });
        
                    customRecord.setValue({
                    fieldId: 'custrecord_ns_pe_parent',
                    //value: record.field3
                    //value: parentIdValue
                    value: id
                    });
        
                    customRecord.setValue({
                    fieldId: 'custrecord157',
                    //value: record.field3
                    value: JSON.parse(field4Value)
                    });

                    customRecord.setValue({
                      fieldId: 'custrecord_ns_estado',
                      //value: record.field3
                      value: 1 //ESTADO PENDIENTE
                      });
        
      
                    log.debug('registro nro: ' + i , id + ' ' + field2Value + ' ' + field3Value + ' ' + field4Value + ' ' + field5Value);          
        
                    // Guarda el registro
                    var recordId = customRecord.save();
                    //log.debug('Registro creado con ID:', recordId + ' ParentId: ' + parentIdValue);
                
                }
              }
      
              // Llamar a la función que procesa la secuencia de asientos de cancelación
              // Devuelve la respuesta con éxito
              //log.debug ('Server - ejecutado con exito');
              /**response.write({
                body: JSON.stringify({
                  success: true,
                  recordIds: []
                })
              });*/
  
              return true;
  
              //log.debug(response);
  
              //return response;
            } catch (error) {
              // Captura y maneja cualquier error que ocurra durante la ejecución
              log.debug('Error al crear los registros', error);
      
              // Devuelve la respuesta con el error
              //reponse=false;
              
              /**response.code = 500;
              response.setContentType({
                type: 'JSON'
              });
              response.body = JSON.stringify({
                success: false,
                error: error
              });*/
  
  
              return false;
  
            }
          }
      
          // Si se recibe una solicitud de método diferente a POST, devuelve un mensaje de error
          // Devuelve la respuesta con el error
          /*response.code = 405;
          response.setContentType({
            type: 'JSON'
          });
          response.body = JSON.stringify({
            success: false,
            error: 'Method Not Allowed'
          })*/
          reponse=false;
  
          return response;
        }
  
        //ELIMINAR REGISTROS PARA UNA SUCURSAL Y EL AÑO SELECCIONADO
        function deleteAllDetailRecords() {
          //DETALLE - SE ELIMINA EL DETALLE ANTES DE LA CABECERA 
          log.debug('deleteAllDetailRecords - antes de eliminar detalles');
          try { 
          /**
             var searchFilters = [
              search.createFilter({
                name: 'custrecord_ns_pe_parent',
                //fieldId: 'custrecord_parent_id',
                operator: search.Operator.IS,
                values: [parentId]
              })
            ];
        */
        //log.debug('Filtro creado');
          
            var searchObj = search.create({
              type: 'customrecord_ns_ac_detalle'//,
              //filters: searchFilters
            });
            if (searchResult.length > 0)
            {
            searchObj.run().each(function (result) {
              var recordId = result.id;
              log.debug(recordId);
              record.delete({
                type: 'customrecord_ns_ac_detalle',
                id: recordId
              });
              log.debug('Registro Detalle eliminado con ID:', recordId);
              return true;
            });
          }
              } catch (error) {
            //log.debug('Error al crear el filtro de búsqueda:', error.message);
            return false;
          }
        
          //log.debug('despues de eliminar detalle. Parent Id: ' + parentId);
          
        }
  
        function deleteAllHeaderRecords()
        {
          // ELIMINAR CABECERA
          try { 
            /**var searchFilters = [
                search.createFilter({
                  name: 'id',
                  //fieldId: 'custrecord_parent_id',
                  operator: search.Operator.IS,
                  values: [parentId]
                })
              ];*/
          
              log.debug('deleteAllDetailRecords - antes de eliminar cabeceras');
            
              var searchObj = search.create({
                type: 'customrecord_ns_pe_asi_cancel'//,
                //filters: searchFilters
              });
  
              if (searchResult.length > 0)
              {
              searchObj.run().each(function (result) {
                var recordId = result.id;
                record.delete({
                  type: 'customrecord_ns_pe_asi_cancel',
                  id: recordId
                });
                log.debug('Registro Cabecera eliminado con ID:', recordId);
                return true;
              });
            }
                } catch (error) {
              //log.debug('Error al crear el filtro de búsqueda:', error.message);
              return false;
            
          }
        }
  
      function deleteAllRecords()
      {
        deleteAllDetailRecords();
        deleteAllHeaderRecords();
      }
        
  
      function deleteHeader(parentId){
      // ELIMINAR CABECERA
      try { 
        var searchFilters = [
            search.createFilter({
              name: 'id',
              //fieldId: 'custrecord_parent_id',
              operator: search.Operator.IS,
              values: [parentId]
            })
          ];
  
      //log.debug('Filtro creado');
        
          var searchObj = search.create({
            type: 'customrecord_ns_pe_asi_cancel',
            filters: searchFilters
          });
  
          searchObj.run().each(function (result) {
            var recordId = result.id;
            record.delete({
              type: 'customrecord_ns_pe_asi_cancel',
              id: recordId
            });
            log.debug('Registro eliminado con ID:', recordId);
            return true;
          });
            } catch (error) {
          //log.debug('Error al crear el filtro de búsqueda:', error.message);
          return false;
        }
      }
  
      function deleteDetailExistingRecords(parentId) {
      
        //DETALLE - SE ELIMINA EL DETALLE ANTES DE LA CABECERA 
        //log.debug('antes de Filtro creado' + parentId);
         try { 
        var searchFilters = [
            search.createFilter({
              name: 'custrecord_ns_pe_parent',
              //fieldId: 'custrecord_parent_id',
              operator: search.Operator.IS,
              values: [parentId]
            })
          ];
      
      //log.debug('Filtro creado');
        
          var searchObj = search.create({
            type: 'customrecord_ns_ac_detalle',
            filters: searchFilters
          });
      
          searchObj.run().each(function (result) {
            var recordId = result.id;
            record.delete({
              type: 'customrecord_ns_ac_detalle',
              id: recordId
            });
            log.debug('Registro eliminado con ID:', recordId);
            return true;
          });
             } catch (error) {
          //log.debug('Error al crear el filtro de búsqueda:', error.message);
           return false;
        }
      
        log.debug('despues de eliminar detalle. Parent Id: ' + parentId);
        
        
      }
  
      
  
        //GENERA LA TAREA EN EL SCHEDULED PARA PROCESAR LA SECUENCIA
        function procesarSecuencia(context) {
          //log.debug('inicio procesarSecuencia');

          
          try{
          var requestBody = JSON.parse(context.request.body);
          //var astoCancId=requestBody.astoCancId;
          var subsidiary=requestBody.subsidiary;
          //var nsAnio=requestBody.nsAnio;
          var nsIdAnio=requestBody.nsIdAnio;
          var nsUltimoPeriodo=requestBody.nsUltimoPeriodo;
          var anioCiereSelValue=requestBody.anioCiereSelValue;
          var anioApertSelValue=requestBody.anioApertSelValue;
          var internalId=requestBody.internalId;

          log.debug(requestBody);
  
          log.debug('Inicio Procesar... ', subsidiary + ' - ' + nsIdAnio + ' - ' + nsUltimoPeriodo + ' - ' + anioCiereSelValue + ' - ' + anioApertSelValue + ' - ' + internalId);
         
  //ACTUALIZAR EL ESTADO DEL PROCESO (CONTROL DE VISUALIZACION DE LOS BOTONES)
        //ACTUALIZAR ESTADO DE CABECERA
        try
        {
        var recordCancelacion = record.load({
          type: 'customrecord_ns_pe_asi_apertura',
          id: internalId
        });
        recordCancelacion.setValue({
          fieldId: 'custrecord_ns_aa_estado',
          value:  2
        });
        recordCancelacion.save();
      }
      catch(error)
      {
        log.debug('Actualizando Estado', error.message)
      }
          
          var scriptTask = task.create({
            taskType: task.TaskType.SCHEDULED_SCRIPT,
            scriptId: 'customscript_ns_sched_cc_apertur_procesa',
            deploymentId:'customdeploy_ns_sched_cc_apertur_procesa',
            params: {
              'custscript_ns_ape_subsi': subsidiary,
              'custscript_ns_aper_id_anio': nsIdAnio,
              'custscript_ns_aper_ultimo_period': nsUltimoPeriodo,
              'custscript_ns_id_anio_cierre': anioCiereSelValue,
              'custscript_ns_id_anio_apert': anioApertSelValue,
              'custscript_ns_asto_aper_id': internalId
            }
        });
  
        var params = scriptTask.params;
        log.debug('params', params);
  
          // Ejecutar la tarea programada
          var taskId = scriptTask .submit();
          // Devolver la respuesta al cliente
          //context.response.write('Tarea programada creada. ID de la tarea: ' + taskId);
          log.debug('task Id: ', taskId);
          var response= [true, taskId];
          return response;
          
         
      }
      catch(error){
        log.debug('error: ', error );
        var response=[false, error];
        return response;
      };
    }
    function resetSecuencia(context)
    {
      try{
        var requestBody = JSON.parse(context.request.body);
        
        var astoAperId=requestBody.astoAperId;
        var subsidiary=requestBody.subsidiary;
        var anioCierre= requestBody.anioCiereSelValue;
        var anioAper=requestBody.anioApertSelValue;

        //var nsUltimoPeriodo=requestBody.nsUltimoPeriodo;

        log.debug(requestBody);

        log.debug('Inicio Reset... ', subsidiary + ' - ' + anioCierre + ' - ' + anioAper + ' - ' + astoAperId);

        //ACTUALIZAR EL ESTADO DEL PROCESO (CONTROL DE VISUALIZACION DE LOS BOTONES)
        //ACTUALIZAR ESTADO DE CABECERA
        try
        {
        var recordCancelacion = record.load({
          type: 'customrecord_ns_pe_asi_apertura',
          id: astoAperId
        });
        recordCancelacion.setValue({
          fieldId: 'custrecord_ns_aa_estado',
          value:  2
        });
        recordCancelacion.save();
      }
      catch(error)
      {
        log.debug('Actualizando Estado', error.message)
      }

        
        // Crear una nueva tarea programada

        var scriptTask = task.create({
          taskType: task.TaskType.SCHEDULED_SCRIPT,
          scriptId: 'customscript_ns_sched_cc_apertura_reset',
          deploymentId:'customdeploy_ns_sched_cc_apertura_reset',
          params: {
            'custscript_ns_aper_reset_subsidiary': subsidiary,
            'custscript_ns_aper_reset_idaniocie': anioCierre,
            'custscript_ns_aper_reset_idanioaper': anioAper,
            'custscript_ns_aper_reset_asto_aper_id': astoAperId
            //'custscript_ns_cl_ultimo_period': nsUltimoPeriodo,
          }
      });

      //ACTUALIZAR EL ESTADO DEL PROCESO (CONTROL DE VISUALIZACION DE LOS BOTONES)
        //ACTUALIZAR ESTADO DE CABECERA
        try
        {
        var recordCancelacion = record.load({
          type: 'customrecord_ns_pe_asi_cierre',
          id: astoAperId
        });
        recordCancelacion.setValue({
          fieldId: 'custrecord_ns_ac_estado',
          value:  2
        });
        recordCancelacion.save();
      }
      catch(error)
      {
        log.debug('Actualizando Estado', error.message)
      }


      var params = scriptTask.params;
      log.debug('params', params);

        // Ejecutar la tarea programada
        var taskId = scriptTask .submit();
        // Devolver la respuesta al cliente
        //context.response.write('Tarea programada creada. ID de la tarea: ' + taskId);
        log.debug('task Id: ', taskId);
        var response= [true, taskId];
        

        return response;
    }
    catch(error){
      log.debug('Error', error)
      var response=[false, error];
      return response;
    };


    }
        
    return {
    onRequest: onRequest
    };
  });
      