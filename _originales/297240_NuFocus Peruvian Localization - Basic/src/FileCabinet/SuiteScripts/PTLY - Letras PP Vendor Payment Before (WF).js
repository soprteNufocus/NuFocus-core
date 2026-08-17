/**
 * @NApiVersion 2.1
 * @NScriptType workflowactionscript
 */
 define([`N/record`,`N/search`],

 function (record, search) {
   
    let nameProcess = `PTLY - Letras PP Vendor Payment Before (WF)`; //Process name for LOGS

    /**
     * Definition of the Suitelet script trigger point.
     *
     * @param {Object} scriptContext
     * @param {Record} scriptContext.newRecord - New recordTransac
     * @param {Record} scriptContext.oldRecord - Old recordTransac
     * @Since 2016.1
     */
    function onAction(scriptContext) {

        log.audit(nameProcess, `onAction - INICIO del proceso`);

        try
        {
            const idSublistC = `apply`;
            const recordTransac = scriptContext.newRecord;
            const recId = recordTransac.id;
            const context = scriptContext.type;
            log.debug(nameProcess,`29. recId: ${recId} - context: ${context}`);
            let arrTransPagar = [];
            let arrTransacciones = [];
            let countLinesCredit = recordTransac.getLineCount({ sublistId: idSublistC });
            log.debug(nameProcess, `33. CountLinesCredit: ${countLinesCredit}`);
    
            for (k = 0; k < countLinesCredit; k++)
            {
                recordTransac.selectLine({
                    sublistId: idSublistC,
                    line: k
                });

                let apply = recordTransac.getCurrentSublistValue({
                    sublistId: idSublistC,
                    fieldId: `apply`
                });

                if (apply)
                {
                    let docNumber = recordTransac.getCurrentSublistValue({
                        sublistId: idSublistC,
                        fieldId: `doc`
                    });

                    let amount = recordTransac.getCurrentSublistValue({
                        sublistId: idSublistC,
                        fieldId: `amount`
                    });

                    let totalAmount = recordTransac.getCurrentSublistValue({
                        sublistId: idSublistC,
                        fieldId: `total`
                    });

                    let type = recordTransac.getCurrentSublistValue({
                        sublistId: idSublistC,
                        fieldId: `type`
                    });
                    
                    let objeto = { docNumber: docNumber, totalAmount: totalAmount, amount: amount, type: type };
                    arrTransPagar.push(objeto);
                    arrTransacciones.push(docNumber);
                }
            }

            let countLinesCredit2 = recordTransac.getLineCount({ sublistId: `credit` });
            log.debug(nameProcess, `102. countLinesCredit2: ${countLinesCredit2}`);

            for (k = 0; k < countLinesCredit2; k++)
            {
                recordTransac.selectLine({
                    sublistId: `credit`,
                    line: k
                });

                let apply = recordTransac.getCurrentSublistValue({
                    sublistId: `credit`,
                    fieldId: `apply`
                });
                log.debug(nameProcess, `138. indice: ${k} - apply: ${apply}`);
                if (apply)
                {
                    let docNumber = recordTransac.getCurrentSublistValue({
                        sublistId: `credit`,
                        fieldId: `doc`
                    });
                    log.debug(nameProcess, `138. indice: ${k} - docNumber: ${docNumber}`);
                    let amount = recordTransac.getCurrentSublistValue({
                        sublistId: `credit`,
                        fieldId: `amount`
                    });
                    log.debug(nameProcess, `138. indice: ${k} - amount: ${amount}`);
                    let totalAmount = recordTransac.getCurrentSublistValue({
                        sublistId: `credit`,
                        fieldId: `total`
                    });
                    log.debug(nameProcess, `138. indice: ${k} - totalAmount: ${totalAmount}`);
                    let objeto = {docNumber: docNumber, totalAmount: totalAmount, amount: amount};

                    arrTransacciones.push(docNumber);
                    arrTransPagar.push(objeto);
                }
            }

            log.debug(nameProcess, `75. arrTransPagar: ${JSON.stringify(arrTransPagar)} - arrTransacciones: ${JSON.stringify(arrTransacciones)}`);

            /*let resultLetras = getLetras(arrTransacciones);
            log.debug(nameProcess, `78. resultLetras: ${JSON.stringify(resultLetras)}`);

            //PAGO DE LETRAS
            if (resultLetras.length > 0)
            {
                for (let j = 0; j < arrTransPagar.length; j++)
                {
                    let resultFilter = resultLetras.filter(element => element.id == arrTransPagar[j].docNumber);
                    log.debug(nameProcess, `86. resultFilter: ${JSON.stringify(resultFilter)}`);
                    if (resultFilter.length > 0)
                    {
                        arrTransPagar[j].type = `Letras por Pagar`;
                    }
                }
            }
            log.debug(nameProcess, `93. arrTransPagar: ${JSON.stringify(arrTransPagar)}`);

            for (let j = 0; j < arrTransPagar.length; j++)
            {
                let type = arrTransPagar[j].type;
                if (type == `Letras por Pagar`)
                {
                    let idLetra = arrTransPagar[j].docNumber;
                    log.debug(nameProcess, `101. Actualizar estado ID Letra: ${idLetra}`);
                    let idUpd = record.submitFields({
                        type: `customtransaction_ns_letraxp`,
                        id: idLetra,
                        values: {
                            transtatus: `D`
                        },
                        options: {
                            enableSourcing: false,
                            ignoreMandatoryFields : true
                        }
                    });

                    if (!isEmpty(idUpd))
                    {
                        log.debug(nameProcess, `116. Estado Actualizado ID Letra: ${idUpd}`);
                    }
                }
            } */           
        
        }
        catch (e)
        {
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

    let getLetras = (arrayId) => {
 
        let data = [];
        //let result = false;
        let ssTransactions = search.load({
            id: `customsearch_ptly_letra_pp_gen`
        });

        let filtroId = search.createFilter({
            name: `internalid`,
            operator: search.Operator.ANYOF,
            values: arrayId
        });
        ssTransactions.filters.push(filtroId);

        let resultSearch = ssTransactions.run();
        let completeResultSet = [];
        let resultIndex = 0;
        let resultStep = 1000; // Number of records returned in one step (maximum is 1000)
        let resultado; // temporary variable used to store the result set

        do {
            // fetch one result set
            resultado = resultSearch.getRange({
                start: resultIndex,
                end: resultIndex + resultStep
            });
            if (!isEmpty(resultado) && resultado.length > 0) {
                if (resultIndex == 0) completeResultSet = resultado;
                else completeResultSet = completeResultSet.concat(resultado);
            }
            // increase pointer
            resultIndex = resultIndex + resultStep;
            // once no records are returned we already got all of them
        } while (!isEmpty(resultado) && resultado.length > 0 && resultado.length == 1000)


        for (let j = 0; j < completeResultSet.length; j++)
        {
            let object = {};
            object.id = completeResultSet[j].getValue(resultSearch.columns[0]);
            object.importeRet = completeResultSet[j].getValue(resultSearch.columns[1]);
            data.push(object);
        }

        return data;

    }

    return {
        onAction : onAction
    };
    
});
