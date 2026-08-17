/**
 * @NApiVersion 2.x
 * @NScriptType ClientScript
 * @NModuleScope SameAccount
 */

define(['N/search'], function (search) {
    function saveRecord(context) {
      // Obtener el texto del campo 'custrecord_ns_cuenta_rel'
      var fieldTextValue = context.currentRecord.getText({
        fieldId: 'custrecord_ns_cuenta_rel'
      });
       // Obtener el ID valor del campo 'custrecord_ns_cuenta_dest'
      var fieldValue = context.currentRecord.getValue({
        fieldId: 'custrecord_ns_cuenta_rel'
      });
      //Obtener el texto del campo parent
      var parentFieldTextValue=context.currentRecord.getText({
        fieldId: 'custrecord_ns_pe_parent_config'
      });
      /** Obtener cuenta a 2 dígitos */
      var parentAccount=parentFieldTextValue.substring(1,3)
  
      /** Obtener campo Debe-Haber*/
      var DHFieldTextValue=context.currentRecord.getText({
        fieldId: 'custrecord_ns_deb_hab'
      });
      // Log de valores obtenidos 
      log.debug('fieldTextValue: ' + fieldTextValue.substring(0,10) + ' fieldValue: ' + fieldValue);
      log.debug('parenFieldTextValue: ' + parentFieldTextValue + ' ParentAccount: ' + parentAccount);
      log.debug('DHFieldTextValue: ' + DHFieldTextValue);
  
      // Verificar si se ha ingresado un valor en el campo
      
      if (fieldValue) {
        // Realizar una búsqueda para verificar si el valor ya existe en la tabla personalizada
        var duplicatesExist = searchDuplicates(fieldValue, context.currentRecord.id);
  
        if (duplicatesExist) {
          // Si se encontraron duplicados, muestra un mensaje y evita el guardado del registro
          alert('El valor ingresado para la cuenta origen ya existe en otro registro. No se permiten duplicados en esta configuración. ' + fieldValue + ' - ' + context.currentRecord.id);
          return false;
        }
      }
     
  
      var validParentAccountResult= validParentAccount(fieldTextValue, parentAccount)
  
      if (!validParentAccountResult)
      {
        // La cuenta origen a 2 dígitos coincide con la cuenta padre (destino)
          alert('La cuenta origen (genérica: ' + fieldTextValue + ') no debe coincidir con la cuenta destino (' + parentAccount + ')');
          return false;
      }
  
      if (DHFieldTextValue==null)
      {
          alert('Valor de Debe / Haber no puedes ser Nulo');
          return false;
      }  
      else
      {
        if (!validDebeHaber(DHFieldTextValue))
        {
          alert('Valor de Debe / Haber incorrecto');
          return false;
        }
      }
  
      // Permitir el guardado del registro si no se encontraron duplicados o si no se ingresó un valor en el campo
      return true;
    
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
      
    /**Función que permite validar si la cuenta origen no inicia con la cuenta destino a dos digitos (true / false) */
    function validParentAccount(fieldAccountTextValue, fieldAccountParentTextValue) {
  
      if (fieldAccountTextValue.substring(0,2) === fieldAccountParentTextValue) {
      /**throw new Error('Los valores son iguales. Se ha producido un error.');*/
        return false;
    }
      else return true;
    }
  
    /**return {
      saveRecord: saveRecord
    };*/
  
    /**Función que valida que el campo Debe-Haber contenga un valor correcto (D/H) */
    function validDebeHaber(DHTextValue) {
      
      var DHTextValueCapital=DHTextValue.toUpperCase();
      if (DHTextValueCapital != "D" && DHTextValueCapital!="H" ) {
           return false;
      }
      else return true;
    }
  
    return {
      saveRecord: saveRecord
    };
    
  });
  