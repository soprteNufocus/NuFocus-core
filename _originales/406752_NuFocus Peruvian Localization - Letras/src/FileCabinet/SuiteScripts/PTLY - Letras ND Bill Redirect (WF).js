/**
 * @NApiVersion 2.1
 * @NScriptType workflowactionscript
 */
 define([`N/runtime`, `N/redirect`],

 function (runtime, redirect) {
   
    let nameProcess = `PTLY - Letras ND Bill Redirect (WF)`; //Process name for LOGS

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
            log.debug(nameProcess,`27. recId: ${recId} - rec: ${JSON.stringify(rec)}`);

            const vendor = rec.getValue({
                fieldId: `custbody_ns_lt_cr_prov`
            });
            log.debug(nameProcess,`32. vendor: ${vendor}`);

            const currScript = runtime.getCurrentScript();
            log.debug(nameProcess,`35. currScript: ${JSON.stringify(currScript)}`);

            let paramUrl = currScript.getParameter(`custscript_ptly_letras_nd_bill_redir_1`);
            log.debug(nameProcess,`38. paramUrl: ${paramUrl}`);

            let urlFragmento = paramUrl.toString();
            log.debug(nameProcess,`41. urlFragmento: ${urlFragmento}`);

            let urlCrearCliente = urlFragmento.replace(`custscript_ptly_letras_nd_bill_redir_1`,vendor)
            log.debug(nameProcess,`44. urlCrearCliente: ${urlCrearCliente}`);

            let result = redirect.redirect({
                url: urlCrearCliente,
                parameters: {
                    custbody_ptly_letra_relacionada_tr: recId
                }
            });

            log.debug(nameProcess,`53. result: ${JSON.stringify(result)}`);
        
        } catch (e) {
            log.error(nameProcess, `Netsuite Exception onAction - Details ` + e.message);
        }

        log.audit(nameProcess, `onAction - FIN del nameProcess`);

    }

    return {
        onAction : onAction
    };
    
});
