/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
 define([`N/currentRecord`, 'N/ui/message', `N/ui/dialog`, `N/search`],

 function(currentRecord, message, dialog, search) {
 
     let isEmpty = (value) => {
 
         if (value === ``)
         {
             return true;
         }
 
         if (value === null)
         {
             return true;
         }
 
         if (value === undefined)
         {
             return true;
         }
         
         if (value === `undefined`)
         {
             return true;
         }
 
         if (value === `null`)
         {
             return true;
         }
 
         return false;
     }
    

 
     /**
      * Function to be executed when field is changed.
      *
      * @param {Object} scriptContext
      * @param {Record} scriptContext.currentRecord - Current form record
      * @param {string} scriptContext.sublistId - Sublist name
      * @param {string} scriptContext.fieldId - Field name
      * @param {number} scriptContext.lineNum - Line number. Will be undefined if not a sublist or matrix field
      * @param {number} scriptContext.columnNum - Line number. Will be undefined if not a matrix field
      *
      * @since 2015.2
      */
     let fieldChanged = (scriptContext) => {
  
     }
 
     /**
      * Validation function to be executed when record is saved.
      *
      * @param {Object} scriptContext
      * @param {Record} scriptContext.currentRecord - Current form record
      * @returns {boolean} Return true if record is valid
      *
      * @since 2015.2
      */
      let saveRecord = (scriptContext) => 
      {
          
      }
 
     let enviarLetraCliente = () =>
     {
        let record = currentRecord.get();

        record.setValue({
            fieldId : `custpage_accion`,
            value : `PROCESAR`
        });

        document.forms['main_form'].submitter.click();
    }
     
 
     return {
         fieldChanged: fieldChanged,
         enviarLetraCliente: enviarLetraCliente
     };
     
 });