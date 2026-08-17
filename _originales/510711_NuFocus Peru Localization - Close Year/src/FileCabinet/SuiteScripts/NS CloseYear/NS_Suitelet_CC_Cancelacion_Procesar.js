/**
 * @NApiVersion 2.x
 * @NScriptType Suitelet
 * @NModuleScope SameAccount
 */
define(['N/record', 'N/search', 'N/task'], function (record, search, task) {
  //ENTRY POINT
  function onRequest(context){
    var body= JSON.parse(context.request.body);
    var action=body.action;
    log.debug('Action', action);

    if (action=='createRecords'){
      return createRecords(context);
      //return true;
    }

    if (action=='procesarSecuencia'){
      procesarSecuencia(context);
      return true;
    }

    if (action=='resetSecuencia'){
      resetSecuencia(context);
      return true;
    }
  }

  function createRecords(context) {
    if (context.request.method === 'POST') {
      try {
  
        const PROCESO_SOLO_ELIMINAR=0; //PARA FINES DE TEST, SOLO ELIMINA CABECERA Y DETALLE, SIN VOLVER A INSERTAR LA SECUENCIA
        const PROCESO_ELIMINAR_TODO=0; //INDICA QUE ANTES DE ACTUALIZAR UN REGISTRO SE DEBE ELIMNAR CABCERA Y DETALLE Y VOLVER A CREAR LA SECUECIA

        //CONSTANTES PARA EL ESTADO DEL PROCESO
        const estado_pendiente=1;
        const estado_procesando=2;
        const estado_finalizado=3;
        const estado_error=4;


        var requestBody = JSON.parse(context.request.body);
        var records = requestBody.records;
        var parentIdValue=requestBody.parentId; //Id de Cabecera de Secuencia
        var subsidiary=requestBody.subsidiary; //Id de Subsidiaria
        var nsAnio=requestBody.nsAnio; //Id Anio en Select del Fomr (listado personalizado) 
        var nsIdAnio=requestBody.nsIdAnio; // Id Periodo Inicio
        var nsUltimoPeriodo=requestBody.nsUltimoPeriodo; // Id Periodo Fin

        
        var response;
    
        log.debug('parentIdValue: ' + parentIdValue + ' subsidiaryValue: ' + subsidiary + ' - nsAnio: ' + nsAnio + ' - nsIdAnio: ' + nsIdAnio + ' - nsUltimoPeriodo: ' + nsUltimoPeriodo, 'test' );

        //return false;
    
        //Previamente se eliminarán todos los registros que coincidan con el ParentId
        //var parentId='1';
        //Eliminar todos  los registros
        /*
        if (PROCESO_ELIMINAR_TODO==1)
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
        */

        if (PROCESO_SOLO_ELIMINAR==0) //GENERAR REGISTROS (CABECERA / DETALLE))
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
            value: estado_pendiente
            });
    
          // Guarda el registro
          parentIdValue = customRecord.save();
          // FIN REGISTRO EN CABECERA
      
          log.debug('recordHeaderId: ' + parentIdValue);

          
        }
            
          // Itera sobre cada registro y extrae los valores de los campos
              for (var i = 0; i < records.length; i++) {
                  var recordSource = records[i]; 
                  //var id = recordSource.field1; //antes de eliminar cabecera se utilizaba el parentId
                  var parentId = parentIdValue; //id cabecera (parent)
                  var orden = recordSource.field2; //ordernamiento
                  var nombre = recordSource.field3; //nombre de item
                  var generaAutomatico = recordSource.field4; //genera asiento automático
                  var habilitada = recordSource.field5; //habilitada

                  log.debug('valores: ', parentId + ' - ' + orden + ' - ' + nombre + ' - ' + generaAutomatico + ' - ' + habilitada);
      
                  if (generaAutomatico==null)
                  generaAutomatico='false';
                  if (habilitada==null)
                  habilitada='false';

                  // Crea el registro en el record type "customrecord_ns_ac_detalle"
                  var customRecord = record.create({
                  type: 'customrecord_ns_ac_detalle',
                  isDynamic: true
                  });
        
                  // Configura los valores de los campos del registro
                  customRecord.setValue({
                  fieldId: 'custrecord_ns_ac_nro',
                  //value: record.field1
                  value: i
                  });
      
                  /**customRecord.setValue({
                   fieldId: 'custrecord_field2',
                  value: record.field2
                  });*/
      
                  customRecord.setValue({
                  fieldId: 'custrecord_ns_ac_gen_aut',
                  //value: record.field3
                  value: JSON.parse(generaAutomatico)
                  });
      
                  customRecord.setValue({
                  fieldId: 'custrecord_ns_ac_parent',
                  //value: record.field3
                  //value: parentIdValue
                  value: parentId
                  });
      
                  customRecord.setValue({
                  fieldId: 'custrecord_ns_ac_detalle',
                  //value: record.field3
                  value:nombre
                  });

                  customRecord.setValue({
                    fieldId: 'custrecord_ns_ac_est',
                    //value: record.field3
                    value: estado_pendiente
                    });
      
    
                  //log.debug('registro nro: ', i + " - " + parentId + ' ' + orden + ' ' + nombre + ' ' + generaAutomatico + ' ' + habilitada);          
      
                  // Guarda el registro
                  try{
                  var recordId = customRecord.save();
                  log.debug('Id Detalle: ' + recordId);
                  }catch(e)
                  {
                    log.debug('Error al crear detalle', e.message);
                    return false;
                  }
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

            //return true;

            var responseObj = {
              success: true,
              message: 'Registros creados exitosamente'
              // Puedes agregar más propiedades si es necesario
          };
          context.response.write({
              output: JSON.stringify(responseObj),
              contentType: 'application/json'
          });
          return true; // Indica que la operación fue exitosa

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

            var errorResponse = {
              success: false,
              error: error.message // O alguna información específica del error
          };
          context.response.write({
              output: JSON.stringify(errorResponse),
              contentType: 'application/json'
          });

            return false;

          }
        }

        return false;
    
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
        //reponse=false;

        //return response;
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

      log.debug('funcion', 'deleteDetailExistingRecords' + ' params: ' + parentId);
    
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
        var astoCancId=requestBody.astoCancId;
        var subsidiary=requestBody.subsidiary;
        var nsAnio=requestBody.nsAnio;
        var nsIdAnio=requestBody.nsIdAnio;
        var nsUltimoPeriodo=requestBody.nsUltimoPeriodo;

        //ACTUALIZAR EL ESTADO DEL PROCESO (CONTROL DE VISUALIZACION DE LOS BOTONES)
        //ACTUALIZAR ESTADO DE CABECERA
        try
        {
        var recordCancelacion = record.load({
          type: 'customrecord_ns_pe_asi_cancel',
          id: astoCancId
        });
        recordCancelacion.setValue({
          fieldId: 'custrecord_ns_pe_estado',
          value:  2
        });
        recordCancelacion.save();
      }
      catch(error)
      {
        log.debug('Actualizando Estado', error.message)
      }
                  

        log.debug(requestBody);

        log.debug('Inicio Procesar... ', subsidiary + ' - ' + nsAnio + ' - ' + nsIdAnio + ' - ' + nsUltimoPeriodo + ' - ' + astoCancId);
        // Crear una nueva tarea programada
       //console.log('Inicio Procesar... ', subsidiary + ' - ' + nsAnio + ' - ' + nsIdAnio + ' - ' + nsUltimoPeriodo + ' - ' + parentIdValue);

        var scriptTask = task.create({
          taskType: task.TaskType.SCHEDULED_SCRIPT,
          scriptId: 'customscript_ns_sched_cc_cancela_procesa',
          deploymentId:'customdeploy_ns_sched_cc_cancela_procesa',
          params: {
            'custscript_ns_cl_subsi': subsidiary,
            'custscript_ns_cl_anio': nsAnio,
            'custscript_ns_cl_id_anio': nsIdAnio,
            'custscript_ns_cl_ultimo_period': nsUltimoPeriodo,
            'custscript_ns_cl_asto_canc_id': astoCancId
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
      var response=[false, error];
      return response;
    };

    
      }
      //GENERAR TAREA DE RESET DE SECUENCIA EN EL SCHEDULED 
    function resetSecuencia(context)
    {
      
      try{
        var requestBody = JSON.parse(context.request.body);
        
        var astoCancId=requestBody.astoCancId;
        var subsidiary=requestBody.subsidiary;
        var nsAnio=requestBody.nsAnio;
        var nsIdAnio=requestBody.nsIdAnio;
        //var nsUltimoPeriodo=requestBody.nsUltimoPeriodo;

        log.debug(requestBody);

        //ACTUALIZAR EL ESTADO DEL PROCESO (CONTROL DE VISUALIZACION DE LOS BOTONES)
        //ACTUALIZAR ESTADO DE CABECERA
        try
        {
        var recordCancelacion = record.load({
          type: 'customrecord_ns_pe_asi_cancel',
          id: astoCancId
        });
        recordCancelacion.setValue({
          fieldId: 'custrecord_ns_pe_estado',
          value:  2
        });
        recordCancelacion.save();
      }
      catch(error)
      {
        log.debug('Actualizando Estado', error.message)
      }


        log.debug('Inicio Reset... ', subsidiary + ' - ' + nsAnio + ' - ' + nsIdAnio + ' - ' +  + astoCancId);
        // Crear una nueva tarea programada

        var scriptTask = task.create({
          taskType: task.TaskType.SCHEDULED_SCRIPT,
          scriptId: 'customscript_ns_sched_cc_cancela_reset',
          deploymentId:'customdeploy_ns_sched_cc_cancela_reset',
          params: {
            'custscript_ns_cl_reset_subsidiary': subsidiary,
            'custscript_ns_cl_reset_anio': nsAnio,
            'custscript_ns_cl_reset_idanio': nsIdAnio,
            'custscript_ns_cli_reset_asto_canc_id': astoCancId
            //'custscript_ns_cl_ultimo_period': nsUltimoPeriodo,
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
      log.debug('Error', error)
      var response=[false, error];
      return response;
    };
  


    }
  return {
  onRequest: onRequest
  };
});
    