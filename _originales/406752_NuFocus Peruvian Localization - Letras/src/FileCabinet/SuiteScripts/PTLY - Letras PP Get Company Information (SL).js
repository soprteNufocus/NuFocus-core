/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 * @NModuleScope SameAccount
 */

 define([`N/config`, `N/runtime`],

 function(config, runtime) {

     const proceso = `PTLY - Letras PP Get Company Information (SL)`;
     /**
      * Definition of the Suitelet script trigger point.
      *
      * @param {Object} context
      * @param {ServerRequest} context.request - Encapsulation of the incoming request
      * @param {ServerResponse} context.objeto - Encapsulation of the Suitelet objeto
      * @Since 2015.2
      */
     let onRequest = (context) => {
        
        const script = runtime.getCurrentScript();
        log.audit(proceso, `23. Method: ${context.request.method} - Remaining usage: ${script.getRemainingUsage()} - time ${new Date()}`);

        try
        {
            let data = { sub_ar: null };

            let companyInfo = config.load({
                type: config.Type.COMPANY_INFORMATION
            });
    
            if (!isEmpty(companyInfo))
            {
              	log.debug(proceso, `companyInfo : ${JSON.stringify(companyInfo)}`);
                let sub_ar = companyInfo.getValue({
                    fieldId: `custrecord_ns_is_wht_agent`
                });
    
                if (isEmpty(sub_ar))
                {
                    sub_ar = false
                }
    
                data.sub_ar = sub_ar;
            }

            return context.response.write({ output: JSON.stringify(data) });;
         }
         catch (excepcion)
         {
             log.error(proceso, `Excepcion general del proceso - Excepcion : ${JSON.stringify(excepcion)}`);
         }
     }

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

     return {
         onRequest: onRequest
     };
 });