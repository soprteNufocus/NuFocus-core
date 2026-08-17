/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 * @NModuleScope SameAccount
 */
define([`N/record`, `N/transaction`, `N/config`],

function(record, transaction, config) {
   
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

        const nameProcess = `afterSubmit`;
        log.audit(nameProcess, `INICIO`);

        try
        {
            const recId = scriptContext.newRecord.id;
            const recType = scriptContext.newRecord.type;
            log.debug(nameProcess, `54.  recId: ${recId} - recType: ${recType}`);

            if (!isEmpty(recId))
            {
                if (recType == `journalentry`)
                {
                    const recordTransac = record.load({
                        type: record.Type.JOURNAL_ENTRY,
                        id: recId,
                        isDynamic: true
                    });
    
                    log.debug(nameProcess, `66.  recordTransac: ${JSON.stringify(recordTransac)}`);

                    if (!isEmpty(recordTransac))
                    {
                        const createdFrom = recordTransac.getValue({
                            fieldId: `createdfrom`
                        });

                        log.debug(nameProcess, `74.  createdFrom: ${createdFrom}`);

                        if (!isEmpty(createdFrom))
                        {
                            const recordPayment = record.load({
                                type: record.Type.VENDOR_PAYMENT,
                                id: createdFrom,
                                isDynamic: true
                            });

                            log.debug(nameProcess, `84.  recordPayment: ${JSON.stringify(recordPayment)}`);

                            if (!isEmpty(recordPayment))
                            {
                                let idCR = recordPayment.getValue({
                                    fieldId: `custbody_ptly_letra_pp_comp_ret`
                                });

                                if (!isEmpty(idCR))
                                {
                                    let resultVoid = voidTrans(idCR);
                                    log.debug(nameProcess, `95.  resultVoid: ${JSON.stringify(resultVoid)}`);
                                }
                            }
                        }
                    }
                }
                else
                {
                        const recordPayment = record.load({
                            type: record.Type.VENDOR_PAYMENT,
                            id: recId,
                            isDynamic: true
                        });

                        log.debug(nameProcess, `109.  recordPayment: ${JSON.stringify(recordPayment)}`);

                        if (!isEmpty(recordPayment))
                        {
                            const voided = recordPayment.getValue({
                                fieldId: `voided`
                            });
    
                            log.debug(nameProcess, `117.  voided: ${voided}`);
    
                            if (isEmpty(voided))
                                voided = `F`;

                            log.debug(nameProcess, `122.  voided: ${voided}`);

                            if (voided == `T`)
                            {
                                let idCR = recordPayment.getValue({
                                    fieldId: `custbody_ptly_letra_pp_comp_ret`
                                });
    
                                if (!isEmpty(idCR))
                                {
                                    let resultVoid = voidTrans(idCR);
                                    log.debug(nameProcess, `133.  resultVoid: ${JSON.stringify(resultVoid)}`);
                                }
                            }
                        }
                }
            }

        } catch (e) {
            log.error(nameProcess, `Netsuite Exception onAction - Details ` + e.message);
        }

        log.audit(nameProcess, `FIN`);
    }

    let voidTrans = (idCR) => {

        let responseObj = { error: false, mensaje: ``, idRec: null };

        try
        {
            let preferenceRV = getAccountPreferenceRV();

            if (!preferenceRV.reversalVoiding)//SI LA PREFERENCIA CONTABLE INICIALMENTE ERA FALSE, SE ACTIVA PARA PODER EJECUTAR EL SCRIPT
            {
                let resultUpd = updAccountPreference(true);
                log.debug(`158`, `resultUpd-active: ${JSON.stringify(resultUpd)}`);
            }

            let id = transaction.void({
                type: `customtransaction_ns_comp_ret`, //disable Void Transactions Using Reversing Journals in Account Pref
                id: idCR
            });

            if (!preferenceRV.reversalVoiding)//SI LA PREFERENCIA CONTABLE INICIALMENTE ERA FALSE, SE REESTABLECE A FALSE
            {
                resultUpd = updAccountPreference(false);
                log.debug(`169`, `resultUpd-desactive: ${JSON.stringify(resultUpd)}`);
            }

            responseObj.idRec = id;  
        }
        catch(e)
        {
            responseObj.error = true;
            responseObj.mensaje = `Excepcion inesperada al anular transacción de Comprobante de Retencion ID: ${idCR} - Detalles: ${JSON.stringify(e.message)}`;
        }

        return responseObj;			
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

    let updAccountPreference = (value) => {

        let responseObj = { error: false, mensaje: `` };

        try
        {
            const accountingConfig = config.load({
                type: config.Type.ACCOUNTING_PREFERENCES
            });

            let reversalVoiding = accountingConfig.getValue({
                fieldId: 'REVERSALVOIDING'
            });

            log.debug(`227`, `value: ${value} - reversalVoiding: ${reversalVoiding}`);

            accountingConfig.setValue({
                fieldId: 'REVERSALVOIDING',
                value: value
            });

            accountingConfig.save();
        }
        catch(e)
        {
            responseObj.error = true;
            responseObj.mensaje = `Excepcion inesperada al actualizar preferencia contable funcion "updAccountPreference" - Detalles: ${JSON.stringify(e)}`;
        }

        return responseObj;			
    }

    let getAccountPreferenceRV = () => {

        let responseObj = { error: false, mensaje: ``, reversalVoiding: false  };

        try
        {
            const accountingConfig = config.load({
                type: config.Type.ACCOUNTING_PREFERENCES
            });

            let reversalVoiding = accountingConfig.getValue({
                fieldId: 'REVERSALVOIDING'
            });

            responseObj.reversalVoiding = reversalVoiding;
        }
        catch(e)
        {
            responseObj.error = true;
            responseObj.mensaje = `Excepcion inesperada al actualizar preferencia contable funcion "updAccountPreference" - Detalles: ${JSON.stringify(e)}`;
        }

        return responseObj;			
    }

    return {
        afterSubmit: afterSubmit
    };
    
});
