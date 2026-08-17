/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 * @NModuleScope SameAccount
 */
define(['N/ui/serverWidget', 'N/record'],

function(serverWidget, record) {
   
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

        const proceso = 'Letras Functionalities - beforeLoad';
        try
        {
            if (scriptContext.type == 'create' || scriptContext.type == 'edit')
            {
                log.audit(proceso, 'INICIO - scriptContext: ');

                let form = scriptContext.form;

                form.clientScriptModulePath = './PTLY - Letras Functionalities (CL).js';

                form.addButton({
                    id: 'custpage_call_search',
                    label: 'Buscar Facturas',
                    functionName: 'buscarInvoices()'
                });

                form.addButton({
                    id: 'custpage_call_cal',
                    label: 'Calcular Letra',
                    functionName: 'calcularLetras()'
                });
            
                form.addTab({
                    id: 'custpage_tabfacturas',
                    label: 'Listado Facturas'
                });

                form.addSubtab({
                    id: 'custpage_subtabfacturas',
                    label: 'Facturas Pendientes',
                    tab: 'custpage_tabfacturas'
                });

                let sublistFacturas = form.addSublist({
                    id: 'custpage_sublistfacturas',
                    type: serverWidget.SublistType.INLINEEDITOR,
                    label: 'Facturas1',
                    tab: 'custpage_subtabfacturas'
                });

                sublistFacturas.addField({
                    id: 'custrecord_id',
                    label: 'ID',
                    type: serverWidget.FieldType.INTEGER
                }).updateDisplayType({
                    displayType: serverWidget.FieldDisplayType.HIDDEN
                });
            
                sublistFacturas.addField({
                    id: 'custrecord_checkbox',
                    label: 'SELECCIONAR',
                    type: serverWidget.FieldType.CHECKBOX
                }).updateDisplayType({
                    displayType: serverWidget.FieldDisplayType.ENTRY
                });

                sublistFacturas.addField({
                    id: 'custrecord_tranid',
                    label: 'REF',
                    type: serverWidget.FieldType.TEXT
                }).updateDisplayType({
                    displayType: serverWidget.FieldDisplayType.DISABLED
                }).isMandatory = true;

                sublistFacturas.addField({
                    id: 'custrecord_date',
                    label: 'FECHA',
                    type: serverWidget.FieldType.TEXT
                }).updateDisplayType({
                    displayType: serverWidget.FieldDisplayType.DISABLED
                });

                sublistFacturas.addField({
                    id: 'custrecord_pendingamount',
                    label: 'IMPORTE PENDIENTE',
                    type: serverWidget.FieldType.FLOAT
                }).updateDisplayType({
                    displayType: serverWidget.FieldDisplayType.DISABLED
                });

                sublistFacturas.addField({
                    id: 'custrecord_retamount',
                    label: 'IMPORTE RETENCION',
                    type: serverWidget.FieldType.FLOAT
                }).updateDisplayType({
                    displayType: serverWidget.FieldDisplayType.DISABLED
                });

                sublistFacturas.addField({
                    id: 'custrecord_dispamount',
                    label: 'IMPORTE DISPONIBLE',
                    type: serverWidget.FieldType.FLOAT
                }).updateDisplayType({
                    displayType: serverWidget.FieldDisplayType.DISABLED
                });

                log.audit(proceso, 'FIN');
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

        const nameProcess = `afterSubmit`;
        log.audit(nameProcess, `INICIO`);

        try
        {
            const recId = scriptContext.newRecord.id;
            const idSublistLetras = `recmachcustrecord_ptly_letra_det_letra_id`;
            const idSublistFacturas = `recmachcustrecord_ptly_letra_det_fact_id`;
            let arrayFacturasSum = [];

            if (!isEmpty(recId))
            {
                const recordTransac = record.load({
                    type: `customrecord_ptly_letra`,
                    id: recId,
                    isDynamic: true
                });

                if (!isEmpty(recordTransac))
                {
                    let arrayLetras = [];

                    let qtyLetraDet = recordTransac.getLineCount({
                        sublistId: idSublistLetras
                    });
        
                    let qtyFacturasDet = recordTransac.getLineCount({
                        sublistId: idSublistFacturas
                    });

                    let importeTotalFacturas = recordTransac.getValue({
                        fieldId: `custrecord_ptly_letra_imp_total_fact`
                    });
        
                    log.debug(nameProcess,`169 - qtyFacturasDet: ${qtyFacturasDet} - qtyLetraDet: ${qtyLetraDet} - importeTotalFacturas: ${importeTotalFacturas}`);
        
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
                            fieldId: `custrecord_ptly_letra_det_orden`
                        });

                        let idLetra = recordTransac.getCurrentSublistValue({
                            sublistId: idSublistLetras,
                            fieldId: `custrecord_ptly_letra_det_letra_trans`
                        });

                        let importeLetra = recordTransac.getCurrentSublistValue({
                            sublistId: idSublistLetras,
                            fieldId: `custrecord_ptly_letra_det_importe`
                        });
        
                        let objeto = { id: id, orden: orden, idLetra: idLetra, importeLetra: importeLetra };
                        arrayLetras.push(objeto);
                    }
        
                    log.debug(nameProcess,`202. arrayLetras: ${JSON.stringify(arrayLetras)}`);
        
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
                                fieldId: `custrecord_ptly_letra_det_fact_orden`
                            });
            
                            let resultFilter = arrayLetras.filter(element => element.orden == orden);
                            log.debug(nameProcess, `219. K: ${k} - resultFilter: ${JSON.stringify(resultFilter)}`);
                            if (resultFilter.length > 0)
                            {
                                recordTransac.setCurrentSublistValue({
                                    sublistId: idSublistFacturas,
                                    fieldId: `custrecord_ptly_letra_det_fact_l_det`,
                                    value: resultFilter[0].id
                                });

                                if (!isEmpty(resultFilter[0].idLetra))
                                {
                                    recordTransac.setCurrentSublistValue({
                                        sublistId: idSublistFacturas,
                                        fieldId: `custrecord_ptly_letra_det_fact_letra`,
                                        value: resultFilter[0].idLetra
                                    });
                                }

                                let idFactura = recordTransac.getCurrentSublistValue({
                                    sublistId: idSublistFacturas,
                                    fieldId: `custrecord_ptly_letra_det_fact_imp_fact`
                                });

                                let importePendFactura = recordTransac.getCurrentSublistValue({
                                    sublistId: idSublistFacturas,
                                    fieldId: `custrecord_ptly_letra_det_fact_imp_pend`
                                });

                                let coeficiente = parseFloat(importePendFactura,10) / parseFloat(importeTotalFacturas,10);
                                let importePorLetra = parseFloat(resultFilter[0].importeLetra,10) * parseFloat(coeficiente,10);
                                
                                log.debug(nameProcess, `247. K: ${k} - importePendFactura: ${importePendFactura} - coeficiente: ${coeficiente} - importePorLetra: ${importePorLetra}`);

                                recordTransac.setCurrentSublistValue({
                                    sublistId: idSublistFacturas,
                                    fieldId: `custrecord_ptly_letra_det_fact_imp_letra`,
                                    value: importePorLetra
                                });

                                recordTransac.commitLine({
                                    sublistId: idSublistFacturas
                                });

                                log.debug(nameProcess, `259. K: ${k} - arrayFacturasSum: ${JSON.stringify(arrayFacturasSum)}`);
                                let resultFilter2 = arrayFacturasSum.filter(element => element.idFactura == idFactura);
                                if (resultFilter2.length == 0)
                                {
                                    let result = 0.00;
                                    result = parseFloat(importePendFactura,10) - parseFloat(importePorLetra,10);
                                    let objeto = { idFactura: idFactura, montoPendiente: importePendFactura, importeAplicar: result.toFixed(2), indiceKey: k };
                                    arrayFacturasSum.push(objeto);
                                }
                                else
                                {
                                    for (let n = 0; n < arrayFacturasSum.length; n++)
                                    {
                                        if (arrayFacturasSum[n].idFactura == idFactura)
                                        {
                                            let result = parseFloat(arrayFacturasSum[n].importeAplicar,10) - parseFloat(importePorLetra,10);
                                            arrayFacturasSum[n].importeAplicar = result.toFixed(2);
                                            arrayFacturasSum[n].indiceKey = k;
                                        }
                                    }
                                }
                                log.debug(nameProcess, `280. K: ${k} - arrayFacturasSum: ${JSON.stringify(arrayFacturasSum)}`);
                            }
                        }

                        qtyFacturasDet = recordTransac.getLineCount({
                            sublistId: idSublistFacturas
                        });
        
                        if (qtyFacturasDet > 0 && arrayFacturasSum.length > 0)
                        {
                            for (let j = 0; j < qtyFacturasDet; j++)
                            {
                                let montoAplicar = 0.00
        
                                let result = arrayFacturasSum.filter(element => element.indiceKey == j && (element.importeAplicar != 0.00 || element.importeAplicar != -0.00));
                                log.debug(nameProcess, `297. J: ${j} - result: ${JSON.stringify(result)}`);
        
                                if (result.length > 0)
                                {
                                    recordTransac.selectLine({
                                        sublistId: idSublistFacturas,
                                        line: j
                                    });
        
                                    //IMPORTE A APLICAR EN FACTURA POR LETRA (ACTUAL)
                                    montoAplicar = recordTransac.getCurrentSublistValue({
                                        sublistId: idSublistFacturas,
                                        fieldId: 'custrecord_ptly_letra_det_fact_imp_letra'
                                    });
        
                                    montoAplicar = parseFloat(montoAplicar,10) + parseFloat(result[0].importeAplicar,10);
        
                                    //IMPORTE A APLICAR EN FACTURA POR LETRA (NUEVA)
                                    recordTransac.setCurrentSublistValue({
                                        sublistId: idSublistFacturas,
                                        fieldId: 'custrecord_ptly_letra_det_fact_imp_letra',
                                        value: montoAplicar
                                    });
        
                                    recordTransac.commitLine({
                                        sublistId: idSublistFacturas
                                    });
                                }
                            }//END FOR
                        }
                        recordTransac.save();
                    }
                }
            }

        } catch (e) {
            log.error(nameProcess, `Netsuite Exception onAction - Details ` + e.message);
        }

        log.audit(nameProcess, `FIN`);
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
        beforeLoad: beforeLoad,
        afterSubmit: afterSubmit
    };
    
});
