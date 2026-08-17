/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 * @NModuleScope SameAccount
 */
define([`N/runtime`],

function(runtime) {
   
    /**
     * Function definition to be triggered before record is loaded.
     *
     * @param {Object} scriptContext
     * @param {Record} scriptContext.newRecord - New record
     * @param {string} scriptContext.type - Trigger type
     * @param {Form} scriptContext.form - Current form
     * @Since 2015.2
     */
    function beforeLoad(scriptContext) {

        const proceso = `PTLY - Letras PP Imprimir CR (UE) - beforeLoad`;
        try
        {
            if (scriptContext.type == scriptContext.UserEventType.VIEW)
            {
                let recVendorPayment = scriptContext.newRecord;

                let comprobanteRetencion = recVendorPayment.getValue({
                    fieldId: `custbody_ptly_letra_pp_comp_ret`
                });

                log.audit(proceso, `32. comprobanteRetencion: ${comprobanteRetencion}`);

                if (!isEmpty(comprobanteRetencion))
                {
                    let userObj = runtime.getCurrentUser();
                    let language = userObj.getPreference({
                        name: "LANGUAGE"
                    });
                    log.audit(proceso, `40. language: ${language}`);
                    let labelButton = '';
                    language = language.substring(0, 2);
    
                    if (language == 'es')
                        labelButton = 'Imprimir Comprobante Retencion';
                    else
                        labelButton = 'Print WHT Voucher';
    
                    let form = scriptContext.form;
                    form.clientScriptModulePath = `./PTLY - Letras PP Imprimir CR (CL).js`;
    
                    form.addButton({
                        id: `custpage_call_print`,
                        label: labelButton,
                        functionName: `print()`
                    });
                }

                log.audit(proceso, `FIN`);
            }
        }
        catch(e)
        {
            log.error(proceso,`Excepcion en beforeload - Detalles ${JSON.stringify(e)}`);
        }
    }

    /**
     * Function definition to be triggered before record is loaded.
     *
     * @param {Object} scriptContext
     * @param {Record} scriptContext.newRecord - New record
     * @param {Record} scriptContext.oldRecord - Old record
     * @param {string} scriptContext.type - Trigger type
     * @Since 2015.2
     */
    function beforeSubmit(scriptContext) {

    }

    /**
     * Function definition to be triggered before record is loaded.
     *
     * @param {Object} scriptContext
     * @param {Record} scriptContext.newRecord - New record
     * @param {Record} scriptContext.oldRecord - Old record
     * @param {string} scriptContext.type - Trigger type
     * @Since 2015.2
     */
    function afterSubmit(scriptContext) {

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
        beforeLoad: beforeLoad
    };
    
});
