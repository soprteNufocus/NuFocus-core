/**
 * @NApiVersion 2.1
 * @NScriptType workflowactionscript
 */
 define([`N/runtime`, `N/redirect`],

 function (runtime, redirect) {
   
    let nameProcess = `PTLY - LPL Invoke MapReduce (WF)`; //Process name for LOGS

    /**
     * Definition of the Suitelet script trigger point.
     *
     * @param {Object} scriptContext
     * @param {Record} scriptContext.newRecord - New record
     * @param {Record} scriptContext.oldRecord - Old record
     * @Since 2016.1
     */
    function onAction(scriptContext) {

        log.audit(nameProcess, `onAction - INICIO del proceso`);

        try
        {
            const rec = scriptContext.newRecord;
            const recId = rec.id;
            log.debug(nameProcess,`26. recId: ${recId} - rec: ${JSON.stringify(rec)}`);

            const entity = rec.getValue({
                fieldId: `entity`
            });
            log.debug(nameProcess,`31. entity: ${entity}`);

            const currScript = runtime.getCurrentScript();
            log.debug(nameProcess,`34. currScript: ${JSON.stringify(currScript)}`);

            let paramUrl = currScript.getParameter(`custscript_ptly_letras_nd_redirect_1`);
            log.debug(nameProcess,`37. paramUrl: ${paramUrl}`);

            let urlFragmento = paramUrl.toString();
            log.debug(nameProcess,`40. urlFragmento: ${urlFragmento}`);

            let urlCrearCliente = urlFragmento.replace(`custscript_ptly_letras_nd_redirect_1`,entity)
            log.debug(nameProcess,`43. urlCrearCliente: ${urlCrearCliente}`);

            let result = redirect.redirect({
                url: urlCrearCliente,
                parameters: {
                    custbody_ptly_letra_relacionada_tr: recId
                }
            });

            log.debug(nameProcess,`49. result: ${JSON.stringify(result)}`);
        
        } catch (e) {
            log.error(nameProcess, `Netsuite Exception onAction - Details ` + e.message);
        }

        log.audit(nameProcess, `onAction - FIN del nameProcess`);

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
        onAction : onAction
    };
    
});
