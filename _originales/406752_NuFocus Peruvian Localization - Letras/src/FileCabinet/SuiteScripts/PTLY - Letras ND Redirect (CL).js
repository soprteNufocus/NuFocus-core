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
     let pageInit = (scriptContext) => {
  
        const valores = window.location.search;
        log.debug(`54`,`valores: ${valores}`);
        
        if (!isEmpty(valores))
        {
            const urlParams = new URLSearchParams(valores);
            log.debug(`59`,`urlParams: ${urlParams}`);

            if (!isEmpty(urlParams))
            {
                let idLetraOrigen = urlParams.get('custbody_ptly_letra_relacionada_tr');
                log.debug(`64`,`idLetraOrigen: ${idLetraOrigen}`);

                if (!isEmpty(idLetraOrigen))
                {
                    const record = scriptContext.currentRecord;
                    const recType = record.type;
                    log.debug(`70`,`record: ${JSON.stringify(record)}`);
    
                    if (!isEmpty(record))
                    {
                        if (recType == `invoice`)
                        {
                            record.setValue({
                                fieldId: `custbody_ptly_letra_relacionada_tr`,
                                value: idLetraOrigen
                            });
                        }

                        if (recType == `vendorbill`)
                        {
                            record.setValue({
                                fieldId: `custbody_ptly_letra_pp_relacionada_tr`,
                                value: idLetraOrigen
                            });
                        }
                    }
                }
            }
        }
     }
 
     return {
         pageInit: pageInit
     };
     
 });