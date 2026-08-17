/**
 * @NApiVersion 2.x
 * @NScriptType ScheduledScript
 * @NModuleScope SameAccount
 */
define(['N/file', 'N/record', 'N/runtime', 'N/search', 'N/task',"./ns_library_closeyear_journal_all"], 
  function(file, record, runtime, search, task, libjournal) {

        //CONSTANTES PARA FUNCIONAMIENTO DEL SCRIPT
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
        var anioCierre; //ID AÑO CIERRE
        var anioAper;//ID AÑO APERTURA
        var astoAperId;// ID DE ASTO DE APERTURA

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
                idSubsidiaria = scriptObj.getParameter({ name: 'custscript_ns_aper_reset_subsidiary'});
                anioCierre = scriptObj.getParameter({ name: 'custscript_ns_aper_reset_idaniocie'});
                anioAper = scriptObj.getParameter({ name: 'custscript_ns_aper_reset_idanioaper' });
                astoAperId = scriptObj.getParameter({ name: 'custscript_ns_aper_reset_asto_aper_id'});
                //slparam4 = scriptObj.getParameter({ name: 'custscript_ns_cl_ultimo_period'});

                log.debug('Parametros: ', idSubsidiaria + ' - ' + anioCierre + ' - ' + anioAper + ' - ' + astoAperId);
                var resetResult= resetStatusProcess(astoAperId);
             
              }
            catch (e) {
                log.error('Error al obtener los parámetros:', e.message);
                return false;
            }

            
          //ACTUALIZAR ESTADO DE CABECERA
          var recordCancelacion = record.load({
            type: 'customrecord_ns_pe_asi_apertura',
            id: astoAperId
          });
          recordCancelacion.setValue({
            fieldId: 'custrecord_ns_aa_estado',
            value:  estado_pendiente
          });
          recordCancelacion.save();
          
        }
    


function resetStatusProcess(astoAperId)
{
  //2. OBTENER REGISTRO DE NS AC DETALLE, ELIMINAR JOURNALS RELACIONADOS Y ELIMINAR LINEAS DE DETALLE 
  
  var searchName = 'customrecord_ns_pe_aa_det';

  // Crea el objeto de búsqueda
  var mySearch = search.create({
    type: searchName,
    //columns: [], // Define las columnas que deseas recuperar en la consulta
    columns: [
    //'id', //NUMERO
    'custrecord_ns_pe_aa_det_estado',//ESTADO 
    'custrecord_ns_pe_aa_det_gen', //NS ASIENTO RELACIONADO
    'custrecord_ns_pe_aa_parent',//NS PARENT
    'custrecord_ns_pe_aa_det_detalle' //DETALLE 

  ],

    filters: [
      ['custrecord_ns_pe_aa_parent', 'anyof', [astoAperId]], // Filtra por el campo 'custrecord_ns_pe_parent' usando un valor específico
    ],
  });

  /*
  // Agregar columna de ordenamiento
  mySearch.sortColumns = [
    search.createColumn({ name: 'custrecord_ns_num' }) // Ordenar por el campo 'custrecord_ns_num'
  ];*/

  // Ejecuta la búsqueda y obtén los resultados
  var searchResults = mySearch.run().getRange({
    start: 0,
    end: 50, // Define la cantidad máxima de resultados que deseas obtener
  });

  //var salir=false;

   // CADA REGISTRO ES UN ITEM DE LA SECUENCIA DEL PROCESO DE CANCELACION
   searchResults.forEach(function (result) {
    {

      
      //var nsEstado=result.getValue({name: 'custrecord_ns_pe_ac_det_estado'});
      var nsAsientoRel=result.getValue({name: 'custrecord_ns_pe_aa_det_gen'});
      //var nsParent=result.getValue({name: 'custrecord_ns_pe_ac_det_parent'});
      //var nsDetalleValidacion=result.getValue({name: 'custrecord_ns_pe_ac_det_detalle'});             

      if(PROCESO_RESET_STATUS_DELETE_JOURNALS==1 && nsAsientoRel!=null && nsAsientoRel!='')
      {
        log.debug('Reset Status - Eliminar Journal Relacionado', nsAsientoRel);
        var estadoEliminacion=libjournal.eliminarJournal(nsAsientoRel);
        
      }

    }

    deleteDetailExistingRecords(astoAperId)


  });
}

function deleteDetailExistingRecords(parentId) {
      
    //DETALLE - SE ELIMINA EL DETALLE ANTES DE LA CABECERA 
    //log.debug('antes de Filtro creado' + parentId);
     try { 
    var searchFilters = [
        search.createFilter({
          name: 'custrecord_ns_pe_aa_parent',
          //fieldId: 'custrecord_parent_id',
          operator: search.Operator.IS,
          values: [parentId]
        })
      ];
  
  //log.debug('Filtro creado');
    
      var searchObj = search.create({
        type: 'customrecord_ns_pe_aa_det',
        filters: searchFilters
      });
  
      searchObj.run().each(function (result) {
        var recordId = result.id;
        record.delete({
          type: 'customrecord_ns_pe_aa_det',
          id: recordId
        });
        log.debug('Registro eliminado con ID:', recordId);
        return true;
      });
         } catch (error) {
      log.debug('Error', error.message);
       return false;
    }
  
    log.debug('despues de eliminar detalle. Parent Id: ' + parentId);
    
    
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