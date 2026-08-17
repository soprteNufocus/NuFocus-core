/**
 * @NApiVersion 2.x
 * @NScriptType ClientScript
 * @NModuleScope SameAccount
 */

define(['N/search'], function (search) {
    function saveRecord(context) {

      //log.debug(anioSelText + ' - ' + anioSelValue + ' - ' + subsidiaryValue);
      log.debug('saveRecord');
      console.log('saveRecord');
      /*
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
      })*/
      //console.log(anioSelText + ' - ' + anioSelValue + ' - ' + subsidiaryValue);
    
    }
      
    
    /**Método que permite validar si existen valores de cuentas duplicados (true / false) */
    function searchDuplicates(fieldValue, currentRecordId) {
      var filters = [
        ['custrecord_ns_cuenta_rel', 'is', fieldValue]
      ];
  
      if (currentRecordId) {
        filters.push('AND', ['internalid', 'noneof', currentRecordId]);
      }
  
      var duplicates = search.create({
        type: 'customrecord_ns_pe_config_as_canc_det',
        filters: filters,
        columns: [
          search.createColumn({ name: 'custrecord_ns_cuenta_rel' }) // Agregar las columnas necesarias para la búsqueda
        ]
      }).run();
  
      return duplicates.getRange({ start: 0, end: 1 }).length > 0;
    }
  
    /**return {
      saveRecord: saveRecord
    };*/
      
    
  
    return {
      saveRecord: saveRecord
    };
    
  });
  