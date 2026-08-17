/**
 * @NApiVersion 2.1
 * @NScriptType workflowactionscript
 */
 define([`N/search`],

 function (search) {
   
    let nameProcess = `PTLY - Letras PP Vendor Payment (WF)`; //Process name for LOGS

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
            const recordTransac = scriptContext.newRecord;
            const idSublistLetras = `recmachcustrecord_ptly_letra_pp_canje_d_letraid`;
            const idSublistFacturas = `recmachcustrecord_ptly_letra_pp_canje_vb_let_id`;
            let arrayLetras = [];

            let qtyLetraDet = recordTransac.getLineCount({
                sublistId: idSublistLetras
            });

            let qtyFacturasDet = recordTransac.getLineCount({
                sublistId: idSublistFacturas
            });

            let qtyLetrasGen = recordTransac.getValue({
                fieldId: `custrecord_ptly_letra_pp_canje_let_gen`
            });

            let facturas = recordTransac.getValue({
                fieldId: `custrecord_ptly_letra_pp_canje_facturas`
            });

            let calAuto = recordTransac.getValue({
                fieldId: `custrecord_ptly_letra_pp_canje_aut_aplic`
            });

            let qtyFacturas = facturas.length;
            log.debug(nameProcess,`51 - qtyFacturasDet: ${qtyFacturasDet} - qtyLetraDet: ${qtyLetraDet} - qtyLetrasGen: ${qtyLetrasGen} - facturas: ${facturas} - qtyFacturas: ${qtyFacturas} - calAuto: ${calAuto}`);

            for (k = 0; k < qtyLetraDet; k++)
            {
                recordTransac.selectLine({
                    sublistId: idSublistLetras,
                    line: k
                });

                let id = recordTransac.getCurrentSublistValue({
                    sublistId: idSublistLetras,
                    fieldId: `id`
                });

                let orden = recordTransac.getCurrentSublistValue({
                    sublistId: idSublistLetras,
                    fieldId: `custrecord_ptly_letra_pp_canje_d_orden`
                });

                let importe = recordTransac.getCurrentSublistValue({
                    sublistId: idSublistLetras,
                    fieldId: `custrecord_ptly_letra_pp_canje_d_importe`
                });

                let importePF = parseFloat(importe,10) / parseInt(qtyFacturas)

                let objeto = { id: id, orden: orden, importe: importe, importePF: importePF };
                arrayLetras.push(objeto);
            }

            log.debug(nameProcess,`81. arrayLetras: ${JSON.stringify(arrayLetras)}`);

            if (arrayLetras.length > 0)
            {
                for (k = 0; k < qtyFacturasDet; k++)
                {
                    recordTransac.selectLine({
                        sublistId: idSublistFacturas,
                        line: k
                    });
      
                    let orden = recordTransac.getCurrentSublistValue({
                        sublistId: idSublistFacturas,
                        fieldId: `custrecord_ptly_letra_pp_canje_vb_orden`
                    });
    
                    let montoCanje = recordTransac.getCurrentSublistValue({
                        sublistId: idSublistFacturas,
                        fieldId: `custrecord_ptly_letra_pp_canje_vb_imp_p`
                    });

                    let resultFilter = arrayLetras.filter(element => element.orden == orden);
                    log.debug(nameProcess, `103. K: ${k} - resultFilter: ${JSON.stringify(resultFilter)}`);
                    if (resultFilter.length > 0)
                    {

                        recordTransac.setCurrentSublistValue({
                            sublistId: idSublistFacturas,
                            fieldId: `custrecord_ptly_letra_pp_canje_vb_can_de`,
                            value: resultFilter[0].id
                        });

                        /*if (!calAuto)
                        {
                            let montoCanjeTotal = recordTransac.getCurrentSublistValue({
                                sublistId: idSublistFacturas,
                                fieldId: `custrecord_ptly_letra_pp_canje_vb_canj_t`
                            });

                            log.debug(nameProcess, `120. K: ${k} - montoCanje: ${montoCanje} - montoCanjeTotal: ${montoCanjeTotal}`);
                            let coeficiente = parseFloat(montoCanje,10) / parseFloat(montoCanjeTotal,10);
                            log.debug(nameProcess, `122. K: ${k} - coeficiente: ${coeficiente}`);
    
                            let montoLetraPF = parseFloat(resultFilter[0].importe,10) * parseFloat(coeficiente,10);
                            log.debug(nameProcess, `125. K: ${k} - montoLetraPF: ${montoLetraPF}`);
    
                            recordTransac.setCurrentSublistValue({
                                sublistId: idSublistFacturas,
                                fieldId: `custrecord_ptly_letra_pp_canje_vb_imp_lt`,
                                value: montoLetraPF
                            });
                        }*/

                        recordTransac.commitLine({
                            sublistId: idSublistFacturas
                        });
                    }
                }
            }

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
