/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
define([`N/currentRecord`, 'N/ui/message', `N/ui/dialog`, `N/search`],

    function (currentRecord, message, dialog, search) {


        let buscarInvoices = () => {

            const proceso = `Buscar facturas `;
            const idSublist = `custpage_sublistfacturas`;
            let fieldId = ``;
            let record = currentRecord.get();
            let esOneworld = false;
            let subsidiary = null;
            let config = getConfig();
            let myMsg = null;

            log.debug(`21.`, `config: ${JSON.stringify(config)}`);

            if (config.length > 0) {
                esOneworld = true;
            }

            if (esOneworld) {
                //SUBSIDIARIA
                fieldId = `custrecord_ptly_letra_subsidiaria`;
                subsidiary = record.getValue({
                    fieldId: fieldId
                });

                if (isEmpty(subsidiary)) {
                    isMandatory(proceso, fieldId);
                    return false;
                }
            }

            //CLIENTE
            fieldId = `custrecord_ptly_letra_cliente`;
            let customer = record.getValue({
                fieldId: fieldId
            });

            if (isEmpty(customer)) {
                isMandatory(proceso, fieldId);
                return false;
            }

            //MONEDA
            fieldId = `custrecord_ptly_letra_moneda`;
            let currency = record.getValue({
                fieldId: fieldId
            });

            if (isEmpty(currency)) {
                isMandatory(proceso, fieldId);
                return false;
            }

            //FECHA DESDE
            fieldId = `custrecord_ptly_letra_fecha_desde`;
            let fromDate = record.getText({
                fieldId: fieldId
            });

            if (isEmpty(fromDate)) {
                isMandatory(record, fieldId);
                return false;
            }

            //FECHA HASTA
            fieldId = `custrecord_ptly_letra_fecha_hasta`;
            let endDate = record.getText({
                fieldId: fieldId
            });

            if (isEmpty(endDate)) {
                isMandatory(proceso, fieldId);
                return false;
            }

            myMsg = message.create({
                title: `Información`,
                message: `Consultando datos...`,
                type: message.Type.INFORMATION,
            });
            myMsg.show({
                duration: 3000
            });

            log.debug(`100.`, `${proceso} - subsidiary: ${subsidiary} - customer: ${customer} - currency: ${currency} - fromDate: ${fromDate} - endDate: ${endDate}`);

            let resultadoLP = getLetrasPendientes(subsidiary, customer, currency);
            let letrasPendProc = [];

            log.debug(`105.`, `${proceso} - resultadoLP: ${resultadoLP.toString()} - resultadoLP(replace): ${resultadoLP.toString().replace(`"`, ``)}`);

            if (resultadoLP.length > 0) {
                letrasPendProc = resultadoLP.toString().split(",");
            }

            //FACTURAS
            fieldId = `custrecord_ptly_letra_facturas`;
            let facturas = record.getValue({
                fieldId: fieldId
            });
            let arrayFactSel = [];
            if (!isEmpty(facturas.toString())) {
                log.debug(`120.`, `${proceso} - facturas: ${facturas} - arrayFactSel: ${JSON.stringify(arrayFactSel)} - letrasPendProc: ${JSON.stringify(letrasPendProc)}`);
                arrayFactSel = facturas.toString().split(`,`);
                for (let i = 0; i < arrayFactSel.length; i++) {
                    let result = letrasPendProc.filter(element => element != arrayFactSel[i]);
                    if (result.length > 0) {
                        letrasPendProc = result;
                    }
                }
            }

            let resultadoLProcesadas = getLetrasProcesadas(subsidiary, customer, currency);
            log.debug(`133.`, `${proceso} - resultadoLProcesadas: ${JSON.stringify(resultadoLProcesadas)}`);

            log.debug(`135.`, `${proceso} - facturas: ${facturas} - arrayFactSel: ${JSON.stringify(arrayFactSel)}- letrasPendProc: ${JSON.stringify(letrasPendProc)}`);

            let nsWhtConfig = getConfigWHT(subsidiary);
            log.debug(proceso, `nsWHSConfig Results (${nsWhtConfig.length}): ${JSON.stringify(nsWhtConfig)}`);

            if (nsWhtConfig.length > 0) {

                let porcentajeRetencion = parseFloat(nsWhtConfig[0].custrecord148);
                let montoLimiteRetencion = parseFloat(nsWhtConfig[0].custrecord_ns_pe_amount_wht);
                log.debug(proceso, `136. Subsidiary WHT Config Index | Porcentaje Retencion: ${porcentajeRetencion} | Monto Retencion: ${montoLimiteRetencion}`);

                let data = loadInvoices(subsidiary, customer, currency, fromDate, endDate, letrasPendProc);
                let dataSublist = [];
                log.debug(`138.`, `${proceso} - data: ${JSON.stringify(data)} - record: ${JSON.stringify(record)}`);

                let qtyInvoices = record.getLineCount({
                    sublistId: idSublist
                });
                log.debug(`143.`, ` ${proceso} - qtyInvoices: ${qtyInvoices}`);

                for (let i = qtyInvoices; i > 0; i--) {
                    record.removeLine({
                        sublistId: idSublist,
                        line: 0,
                        ignoreRecalc: false
                    });
                }

                if (data.length > 0) {
                    let myMsg = message.create({
                        title: `Información`,
                        message: `Por favor dirijase la solapa "Listado Facturas" para ver los resultados`,
                        type: message.Type.INFORMATION,
                    });

                    for (let j = 0; !isEmpty(data) && j < data.length; j++) {
                        let resultFilter = resultadoLProcesadas.filter(element => data[j].id == element.facturaId);
                        log.debug(`165.`, ` ${proceso} - resultFilter: ${JSON.stringify(resultFilter)} - resultFilter.length: ${resultFilter.length}`);
                        log.debug(proceso, `166. Line ${j} | Index: ${JSON.stringify(data[j])}`);

                        let montoPendienteSoles = parseFloat(data[j].pendingAmountSoles);
                        let montoPendiente =  parseFloat(data[j].pendingAmount);
                        let aplicaRetencion = data[j].aplicaRet;

                        //SE VALIDA SI LA FACTURA NO TIENE UN REGISTRO DE LETRA EN ESTADO PROCESADO
                        if (resultFilter.length == 0) {
                            log.debug(`170.`, ` ${proceso} - data[j].id: ${data[j].id}`);
                            let resultFilter2 = letrasPendProc.filter(element => data[j].id == element);
                            log.debug(`172.`, ` ${proceso} - data[j].id: ${data[j].id} - resultFilter2: ${JSON.stringify(resultFilter2)} - resultFilter2.length: ${resultFilter2.length}`);
                            //SE VALIDA SI LA FACTURA NO TIENE UN REGISTRO DE LETRA PENDIENTE / ERROR
                            if (resultFilter2.length == 0) {
                                let objInvoice = new Object();
                                objInvoice.id = data[j].id;
                                objInvoice.trandate = data[j].trandate;
                                objInvoice.tranid = data[j].tranid;
                                objInvoice.pendingAmount = montoPendiente;

                                log.debug(proceso, `Monto Pendiente Soles: ${montoPendienteSoles}`);

                                if (aplicaRetencion == 'T' || aplicaRetencion == true) {
                                    if (montoPendienteSoles > montoLimiteRetencion) {
                                        objInvoice.montoRetencion = montoPendiente * porcentajeRetencion / 100;
                                        objInvoice.montoDisponible = montoPendiente - objInvoice.montoRetencion;
                                    }
                                    else {
                                        objInvoice.montoRetencion = 0
                                        objInvoice.montoDisponible = objInvoice.pendingAmount
                                    }
                                }
                                else {
                                    objInvoice.montoRetencion = 0
                                    objInvoice.montoDisponible = objInvoice.pendingAmount
                                }
                                log.debug(proceso, `180. Objeto: ${JSON.stringify(objInvoice)}`);
                                dataSublist.push(objInvoice);
                            }
                        }
                        else {
                            //let resultFilter3 = resultadoLProcesadas.filter(element => data[j].id == element.facturaId && (element.facturaAmountRemaining == element.facturaImporteXLetra && element.letraAmountRemaining < 1));
                            let resultFilter3 = resultadoLProcesadas.filter(element => data[j].id == element.facturaId);
                            log.debug(`188.`, ` ${proceso} - data[j].id: ${data[j].id} - resultFilter3: ${JSON.stringify(resultFilter3)} - resultFilter3.length: ${resultFilter3.length}`);
                            //SI LA LETRA TIENE UN REGISTRO EN ESTADO PROCESADO PERO ESTA DISPONIBLE PARA TRANSACCIONAR
                            if (resultFilter3.length > 0) {
                                log.debug(`192.`, ` ${proceso} - resultFilter3[0]: ${JSON.stringify(resultFilter3[0])}`);
                                //if ((data[j].id = resultFilter3[0].facturaId) && (parseFloat(resultFilter3[0].facturaAmountRemaining,10) == parseFloat(resultFilter3[0].facturaImporteXLetra,10) && parseFloat(resultFilter3[0].letraAmountRemaining,10) < 1))
                                if ((data[j].id = resultFilter3[0].facturaId) && (((parseFloat(resultFilter3[0].facturaAmountRemaining, 10) == parseFloat(resultFilter3[0].facturaImporteXLetra, 10) && parseFloat(resultFilter3[0].letraAmountRemaining, 10) < 1)) || (parseFloat(resultFilter3[0].facturaAmountRemaining, 10) > parseFloat(resultFilter3[0].facturaImporteXLetra, 10) && parseFloat(resultFilter3[0].letraAmountRemaining, 10) < 1))) {
                                    let objInvoice = new Object();
                                    objInvoice.id = data[j].id;
                                    objInvoice.trandate = data[j].trandate;
                                    objInvoice.tranid = data[j].tranid;
                                    objInvoice.pendingAmount = montoPendiente;

                                    if (aplicaRetencion == 'T' || aplicaRetencion == true) {
                                        if (montoPendienteSoles > montoLimiteRetencion) {
                                            objInvoice.montoRetencion = montoPendiente * porcentajeRetencion / 100;
                                            objInvoice.montoDisponible = montoPendiente - objInvoice.montoRetencion;
                                        }
                                        else {
                                            objInvoice.montoRetencion = 0
                                            objInvoice.montoDisponible = objInvoice.pendingAmount
                                        }
                                    }
                                    else {
                                        objInvoice.montoRetencion = 0
                                        objInvoice.montoDisponible = objInvoice.pendingAmount
                                    }

                                    log.debug(proceso, `199. Objeto: ${JSON.stringify(objInvoice)}`);
                                    dataSublist.push(objInvoice);
                                }
                            }
                        }
                    }
                    log.debug(`201.`, ` ${proceso} - dataSublist: ${JSON.stringify(dataSublist)}`);

                    if (dataSublist.length > 0) {
                        myMsg.show({
                            duration: 4000
                        });

                        for (let j = 0; !isEmpty(dataSublist) && j < dataSublist.length; j++) {
                            record.setCurrentSublistValue({
                                sublistId: idSublist,
                                fieldId: `custrecord_checkbox`,
                                value: false,
                                ignoreFieldChange: false
                            });

                            record.setCurrentSublistValue({
                                sublistId: idSublist,
                                fieldId: `custrecord_id`,
                                value: dataSublist[j].id,
                                ignoreFieldChange: false
                            });

                            record.setCurrentSublistValue({
                                sublistId: idSublist,
                                fieldId: `custrecord_tranid`,
                                value: dataSublist[j].tranid,
                                ignoreFieldChange: false
                            });

                            record.setCurrentSublistValue({
                                sublistId: idSublist,
                                fieldId: `custrecord_date`,
                                value: dataSublist[j].trandate,
                                ignoreFieldChange: false
                            });

                            record.setCurrentSublistValue({
                                sublistId: idSublist,
                                fieldId: `custrecord_pendingamount`,
                                value: dataSublist[j].pendingAmount,
                                ignoreFieldChange: false
                            });

                            record.setCurrentSublistValue({
                                sublistId: idSublist,
                                fieldId: `custrecord_retamount`,
                                value: dataSublist[j].montoRetencion,
                                ignoreFieldChange: false
                            });

                            record.setCurrentSublistValue({
                                sublistId: idSublist,
                                fieldId: `custrecord_dispamount`,
                                value: dataSublist[j].montoDisponible,
                                ignoreFieldChange: false
                            });

                            record.commitLine({
                                sublistId: idSublist
                            });
                        }
                    }
                    else {
                        myMsg = message.create({
                            title: `Información`,
                            message: `No se encontraron transacciones con los parametros ingresados`,
                            type: message.Type.WARNING,
                        });
                        myMsg.show({
                            duration: 4000
                        });
                    }
                }
                else {
                    myMsg = message.create({
                        title: `Información`,
                        message: `No se encontraron transacciones con los parametros ingresados`,
                        type: message.Type.WARNING,
                    });
                    myMsg.show({
                        duration: 4000
                    });
                }
            }
        }

        let calcularLetras = () => {


            const proceso = `Calcular letras: `;
            const idSublist = `custpage_sublistfacturas`;
            const idSublistLetras = `recmachcustrecord_ptly_letra_det_letra_id`;
            const idSublistFacturas = `recmachcustrecord_ptly_letra_det_fact_id`;

            try {

                let record = currentRecord.get();
                let arrayInvoices = [];
                let arrayInvoicesDet = [];
                let arrayLetrasFc = [];
                let e = [];
                let myMsg = {};
                let fieldId = ``;
                let pendingAmountSum = 0.00;
                let retencionAmountSum = 0.00;
                let dispAmountSum = 0.00;
                let letrasSumImporte = 0.00;
                let letrasSumDisponible = 0.00;
                let letrasSumRetencion = 0.00;
                let orden = 0;
                let arrayFacturasSum = [];

                //VENCIMIENTO 1ERA LETRA
                fieldId = `custrecord_ptly_letra_venc_1era_letra`;
                let vto1eraLetra = record.getValue({
                    fieldId: fieldId
                });
                log.debug(`302.`, `vto1eraLetra: ${vto1eraLetra}`);
                if (isEmpty(vto1eraLetra)) {
                    isMandatory(proceso, fieldId);
                    return false;
                }

                //TERMINOS
                fieldId = `custrecord_ptly_letra_terminos`;
                let terms = record.getValue({
                    fieldId: fieldId
                });

                fieldId = `custrecord_ptly_letra_dias_term`;
                let termsDias = record.getValue({
                    fieldId: fieldId
                });

                if (isEmpty(terms) || isEmpty(termsDias)) {
                    isMandatory(proceso, fieldId);
                    return false;
                }

                //CANTIDAD LETRAS A EMITIR
                fieldId = `custrecord_ptly_letra_cant_letras_emitir`;
                let qtyLetras = record.getValue({
                    fieldId: fieldId
                });

                if (isEmpty(qtyLetras)) {
                    isMandatory(proceso, fieldId);
                    return false;
                }

                //FECHA
                fieldId = `custrecord_ptly_letra_fecha`;
                let trandate = record.getValue({
                    fieldId: fieldId
                });

                if (isEmpty(trandate)) {
                    isMandatory(proceso, fieldId);
                    return false;
                }

                let qtyInvoices = record.getLineCount({
                    sublistId: idSublist
                });

                log.debug(`354.`, `${proceso} - qtyInvoices: ${qtyInvoices}`);

                if (qtyInvoices > 0) {
                    let i = 0;
                    for (i = 0; i < qtyInvoices; i++) {
                        record.selectLine({
                            sublistId: idSublist,
                            line: i
                        });

                        let apply = record.getCurrentSublistValue({
                            sublistId: idSublist,
                            fieldId: `custrecord_checkbox`
                        });

                        log.debug(`371.`, `${proceso} - indice: ${i} - apply: ${apply} - pendingAmountSum: ${pendingAmountSum}`);

                        if (apply) {
                            let id = record.getCurrentSublistValue({
                                sublistId: idSublist,
                                fieldId: `custrecord_id`
                            });

                            log.debug(`380.`, `${proceso} - indice: ${i} - id: ${id}`);

                            let pendingAmount = record.getCurrentSublistValue({
                                sublistId: idSublist,
                                fieldId: `custrecord_pendingamount`
                            });

                            let retencionAmount = record.getCurrentSublistValue({
                                sublistId: idSublist,
                                fieldId: `custrecord_retamount`
                            });

                            let dispAmount = record.getCurrentSublistValue({
                                sublistId: idSublist,
                                fieldId: `custrecord_dispamount`
                            });

                            log.debug(`387.`, `${proceso} - indice: ${i} - pendingAmount: ${pendingAmount} - retencionAmount: ${retencionAmount} - dispAmount: ${dispAmount}`);

                            pendingAmountSum = parseFloat(pendingAmountSum, 10) + parseFloat(pendingAmount, 10);
                            retencionAmountSum = parseFloat(retencionAmountSum, 10) + parseFloat(retencionAmount, 10);
                            dispAmountSum = parseFloat(dispAmountSum, 10) + parseFloat(dispAmount, 10);

                            let objeto = { id: id, pendingAmount: pendingAmount, retencionAmount: retencionAmount, dispAmount: dispAmount };
                            arrayInvoicesDet.push(objeto)
                            arrayInvoices.push(id);
                            log.debug(`393.`, `${proceso} - arrayInvoices ${arrayInvoices.length}: ${JSON.stringify(arrayInvoices)} - arrayInvoicesDet: ${JSON.stringify(arrayInvoicesDet)}`);
                        }
                    }

                    log.debug(`397.`, `${proceso} - i: ${i} - qtyInvoices: ${qtyInvoices}`);
                    log.debug(`398.`, `${proceso} - Pending Amount Sum: ${pendingAmountSum} | Amount Disponible Sum: ${dispAmountSum} | Amount Retenciones Sum: ${retencionAmountSum}`);

                    if (arrayInvoices.length > 0 && pendingAmountSum > 0.00 && i == qtyInvoices) {
                        arrayLetras = [];
                        arrayIdInvoice = [];
                        let lastDate = null;

                        record.setValue({
                            fieldId: `custrecord_ptly_letra_imp_total_fact`,
                            value: pendingAmountSum
                        });

                        record.setValue({
                            fieldId: `custrecord_ptly_letra_imp_total_ret`,
                            value: retencionAmountSum
                        });

                        record.setValue({
                            fieldId: `custrecord_ptly_letra_imp_total_disp`,
                            value: dispAmountSum
                        });

                        record.setValue({
                            fieldId: `custrecord_ptly_letra_facturas`,
                            value: arrayInvoices
                        });

                        let tranDate = record.getValue({
                            fieldId: `custrecord_ptly_letra_fecha`
                        });

                        let letraAmountImporte = (parseFloat(pendingAmountSum, 10) / parseInt(qtyLetras)).toFixed(2);
                        let letraAmountDisponible = (parseFloat(dispAmountSum, 10) / parseInt(qtyLetras)).toFixed(2);
                        let letraAmountRetencion = (parseFloat(retencionAmountSum, 10) / parseInt(qtyLetras)).toFixed(2);

                        if (qtyLetras > 0) {
                            let qtyLetraDet = record.getLineCount({
                                sublistId: idSublistLetras
                            });


                            for (let k = qtyLetraDet; k > 0; k--) {
                                record.removeLine({
                                    sublistId: idSublistLetras,
                                    line: 0,
                                    ignoreRecalc: false
                                });
                            }
                        }

                        for (let j = 0; j < qtyLetras; j++) {
                            letrasSumImporte = parseFloat(letrasSumImporte) + parseFloat(letraAmountImporte, 10);
                            letrasSumDisponible = parseFloat(letrasSumDisponible) + parseFloat(letraAmountDisponible, 10);
                            letrasSumRetencion = parseFloat(letrasSumRetencion) + parseFloat(letraAmountRetencion, 10);
                            log.emergency(proceso, `Line: ${j} | Calculo: LetrasSumDisponible = ${parseFloat(letrasSumDisponible)} + ${parseFloat(dispAmountSum, 10)}`);
                            log.emergency(proceso, `Line: ${j} | Result: ${letrasSumDisponible}`);

                            orden = parseInt(1) + parseInt(j);

                            if (j == (qtyLetras - 1)) {
                                letraAmountDisponible = parseFloat(dispAmountSum, 10) - parseFloat(letrasSumDisponible, 10) + parseFloat(letraAmountDisponible, 10);
                                log.emergency(proceso, `Line: ${j} | Calculo2: letraAmountDisponible = ${parseFloat(dispAmountSum, 10)} - ${parseFloat(letrasSumDisponible, 10)} + ${parseFloat(letraAmountDisponible, 10)}`);
                                log.emergency(proceso, `Line: ${j} | Result2: ${letraAmountDisponible}`);
                            }

                            if (j == (qtyLetras - 1)) {
                                letraAmountImporte = parseFloat(pendingAmountSum, 10) - parseFloat(letrasSumImporte, 10) + parseFloat(letraAmountImporte, 10);
                            }

                            if (j == (qtyLetras - 1)) {
                                letraAmountRetencion = parseFloat(retencionAmountSum, 10) - parseFloat(letrasSumRetencion, 10) + parseFloat(letraAmountRetencion, 10);
                            }

                            let newDate = null;
                            if (j > 0) {
                                newDate = sumarDias(lastDate, termsDias);
                            }
                            else {
                                newDate = vto1eraLetra;
                            }
                            log.debug(`458.`, `indice: ${j} - termsDias: ${termsDias} - vto1eraLetra: ${vto1eraLetra} - newDate: ${newDate} - lastDate: ${lastDate}`);
                            record.selectLine({
                                sublistId: idSublistLetras,
                                line: j
                            });

                            record.setCurrentSublistValue({
                                sublistId: idSublistLetras,
                                fieldId: `custrecord_ptly_letra_det_orden`,
                                value: orden
                            });

                            record.setCurrentSublistValue({
                                sublistId: idSublistLetras,
                                fieldId: `custrecord_ptly_letra_det_fecha_emi`,
                                value: tranDate
                            });

                            /*record.setCurrentSublistValue({
                                sublistId: idSublistLetras,
                                fieldId: `custrecord_ptly_letra_det_fecha_venc`,
                                value: newDate
                            });*/
                            let diasResult = restarDias(newDate, tranDate);
                            record.setCurrentSublistValue({
                                sublistId: idSublistLetras,
                                fieldId: `custrecord_ptly_letra_det_dias`,
                                value: diasResult
                            });

                            record.setCurrentSublistValue({
                                sublistId: idSublistLetras,
                                fieldId: `custrecord_ptly_letra_det_importe`,
                                value: letraAmountImporte
                            });

                            record.setCurrentSublistValue({
                                sublistId: idSublistLetras,
                                fieldId: `custrecord_ptly_letra_det_imp_disp`,
                                value: letraAmountDisponible
                            });

                            record.setCurrentSublistValue({
                                sublistId: idSublistLetras,
                                fieldId: `custrecord_ptly_letra_det_imp_ret`,
                                value: letraAmountRetencion
                            });

                            record.commitLine({
                                sublistId: idSublistLetras
                            });

                            lastDate = newDate;

                            let objeto = { orden: orden, importe: letraAmountDisponible };

                            arrayLetrasFc.push(objeto);
                        }
                        log.debug(`498.`, `arrayLetrasFc: ${JSON.stringify(arrayLetrasFc)} - arrayInvoicesDet: ${JSON.stringify(arrayInvoicesDet)}`);
                        let qtyFacturasDet = record.getLineCount({
                            sublistId: idSublistFacturas
                        });

                        for (let m = qtyFacturasDet; m > 0; m--) {
                            record.removeLine({
                                sublistId: idSublistFacturas,
                                line: 0,
                                ignoreRecalc: false
                            });
                        }

                        if (arrayLetrasFc.length > 0 && arrayInvoicesDet.length > 0) {

                            let importeTotalFacturas = record.getValue({
                                fieldId: `custrecord_ptly_letra_imp_total_fact`
                            });

                            let importeTotalRetenciones = record.getValue({
                                fieldId: `custrecord_ptly_letra_imp_total_ret`
                            });

                            let importeTotalDisponible = record.getValue({
                                fieldId: `custrecord_ptly_letra_imp_total_disp`
                            });

                            log.debug(`517.`, `importeTotalFacturas: ${importeTotalFacturas}`);
                            let count = 0;
                            for (let j = 0; j < arrayLetrasFc.length; j++) {
                                for (let k = 0; k < arrayInvoicesDet.length; k++) {
                                    record.selectNewLine({
                                        sublistId: idSublistFacturas
                                    });

                                    record.setCurrentSublistValue({
                                        sublistId: idSublistFacturas,
                                        fieldId: `custrecord_ptly_letra_det_fact_orden`,
                                        value: arrayLetrasFc[j].orden
                                    });

                                    record.setCurrentSublistValue({
                                        sublistId: idSublistFacturas,
                                        fieldId: `custrecord_ptly_letra_det_fact_imp_fact`,
                                        value: arrayInvoicesDet[k].id
                                    });

                                    record.setCurrentSublistValue({
                                        sublistId: idSublistFacturas,
                                        fieldId: `custrecord_ptly_letra_det_fact_imp_pend`,
                                        value: arrayInvoicesDet[k].pendingAmount
                                    });

                                    record.setCurrentSublistValue({
                                        sublistId: idSublistFacturas,
                                        fieldId: `custrecord_ptly_letra_det_fact_imp_disp`,
                                        value: arrayInvoicesDet[k].dispAmount
                                    });

                                    record.setCurrentSublistValue({
                                        sublistId: idSublistFacturas,
                                        fieldId: `custrecord_ptly_letra_det_fact_imp_ret`,
                                        value: arrayInvoicesDet[k].retencionAmount
                                    });

                                    let coeficiente = parseFloat(arrayInvoicesDet[k].dispAmount, 10) / parseFloat(importeTotalDisponible, 10);
                                    let importePorLetra = parseFloat(arrayLetrasFc[j].importe, 10) * parseFloat(coeficiente, 10);

                                    record.setCurrentSublistValue({
                                        sublistId: idSublistFacturas,
                                        fieldId: `custrecord_ptly_letra_det_fact_imp_letra`,
                                        value: importePorLetra
                                    });

                                    record.commitLine({
                                        sublistId: idSublistFacturas
                                    });
                                    log.debug(`557`, `k: ${k} - arrayFacturasSum: ${JSON.stringify(arrayFacturasSum)}`);
                                    let resultFilter = arrayFacturasSum.filter(element => element.idFactura == arrayInvoicesDet[k].id);
                                    if (resultFilter.length == 0) {
                                        let result = 0.00;
                                        result = parseFloat(arrayInvoicesDet[k].dispAmount, 10) - parseFloat(importePorLetra, 10);
                                        let objeto = { idFactura: arrayInvoicesDet[k].id, montoPendiente: arrayInvoicesDet[k].dispAmount, importeAplicar: result.toFixed(2), indiceKey: arrayLetrasFc[j].orden };
                                        arrayFacturasSum.push(objeto);
                                    }
                                    else {
                                        for (let n = 0; n < arrayFacturasSum.length; n++) {
                                            if (arrayFacturasSum[n].idFactura == arrayInvoicesDet[k].id) {
                                                let result = parseFloat(arrayFacturasSum[n].importeAplicar, 10) - parseFloat(importePorLetra, 10);
                                                arrayFacturasSum[n].importeAplicar = result.toFixed(2);
                                                arrayFacturasSum[n].indiceKey = count;
                                            }
                                        }
                                    }
                                    log.debug(`578`, `k: ${k} - arrayFacturasSum: ${JSON.stringify(arrayFacturasSum)}`);
                                    count = parseInt(count) + parseInt(1);
                                }//END FOR
                            }
                        }//END FOR

                        qtyFacturasDet = record.getLineCount({
                            sublistId: idSublistFacturas
                        });

                        if (qtyFacturasDet > 0 && arrayFacturasSum.length > 0) {
                            for (let j = 0; j < qtyFacturasDet; j++) {
                                let montoAplicar = 0.00

                                let result = arrayFacturasSum.filter(element => element.indiceKey == j && (element.importeAplicar != 0.00 || element.importeAplicar != -0.00));
                                log.debug(`595`, `j: ${j} - result: ${JSON.stringify(result)}`);

                                if (result.length > 0) {
                                    record.selectLine({
                                        sublistId: idSublistFacturas,
                                        line: j
                                    });

                                    //IMPORTE A APLICAR EN FACTURA POR LETRA (ACTUAL)
                                    montoAplicar = record.getCurrentSublistValue({
                                        sublistId: idSublistFacturas,
                                        fieldId: 'custrecord_ptly_letra_det_fact_imp_letra'
                                    });

                                    montoAplicar = parseFloat(montoAplicar, 10) + parseFloat(result[0].importeAplicar, 10);
                                    //log.debug(`741`, `j: ${j} - montoAplicar: ${montoAplicar}`);

                                    //IMPORTE A APLICAR EN FACTURA POR LETRA (NUEVA)
                                    record.setCurrentSublistValue({
                                        sublistId: idSublistFacturas,
                                        fieldId: 'custrecord_ptly_letra_det_fact_imp_letra',
                                        value: montoAplicar
                                    });

                                    record.commitLine({
                                        sublistId: idSublistFacturas
                                    });
                                }
                            }//END FOR
                        }
                    }
                    else {
                        myMsg = {
                            title: `Información`,
                            message: `Debe seleccionar al menos una factura para calcular`,
                        };
                        dialog.alert(myMsg);
                    }
                }
                else {
                    myMsg = {
                        title: `Información`,
                        message: `Debe seleccionar al menos una factura para calcular`,
                    };
                    dialog.alert(myMsg);
                }
            }
            catch(e) {
                log.error(proceso, `Error: ${e.message}`);
            }
        }

        let isEmpty = (value) => {

            if (value === ``) {
                return true;
            }

            if (value === null) {
                return true;
            }

            if (value === undefined) {
                return true;
            }

            if (value === `undefined`) {
                return true;
            }

            if (value === `null`) {
                return true;
            }

            return false;
        }

        let loadInvoices = (subsidiary, customer, currency, fromDate, endDate, letrasPendProc) => {

            log.debug(`678.`, `subsidiary: ${subsidiary} - customer: ${customer} - currency: ${currency} - fromDate: ${fromDate} - endDate: ${endDate} - letrasPendProc: ${JSON.stringify(letrasPendProc)}`);

            let arrayInvoice = new Array();

            try {
                let saveSearch = search.load({
                    id: `customsearch_ptly_pend_bill`
                });

                if (!isEmpty(subsidiary)) {
                    let filtroSubsidiary = search.createFilter({
                        name: `subsidiary`,
                        operator: search.Operator.IS,
                        values: subsidiary
                    });
                    saveSearch.filters.push(filtroSubsidiary);
                }

                let filtroCustomer = search.createFilter({
                    name: `entity`,
                    operator: search.Operator.IS,
                    values: customer
                });
                saveSearch.filters.push(filtroCustomer);

                let filtroCurrency = search.createFilter({
                    name: `currency`,
                    operator: search.Operator.IS,
                    values: currency
                });
                saveSearch.filters.push(filtroCurrency);

                let filtroFromDate = search.createFilter({
                    name: `trandate`,
                    operator: search.Operator.ONORAFTER,
                    values: fromDate
                });
                saveSearch.filters.push(filtroFromDate);

                let filtroEndDate = search.createFilter({
                    name: `trandate`,
                    operator: search.Operator.ONORBEFORE,
                    values: endDate
                });
                saveSearch.filters.push(filtroEndDate);

                if (letrasPendProc.length > 0) {
                    let filtroID = search.createFilter({
                        name: `internalid`,
                        operator: search.Operator.NONEOF,
                        values: letrasPendProc
                    });
                    saveSearch.filters.push(filtroID);
                }

                let resultSearch = saveSearch.run();
                let resultIndex = 0;
                let resultStep = 1000; // Number of records returned in one step (maximum is 1000)
                let resultado; // temporary variable used to store the result set
                let rangoInicial = 0;
                let completeResultSet = [];

                do {
                    resultado = resultSearch.getRange({
                        start: resultIndex,
                        end: resultIndex + resultStep
                    });

                    if (!isEmpty(resultado) && resultado.length > 0) {
                        if (rangoInicial == 0) completeResultSet = resultado;
                        else completeResultSet = completeResultSet.concat(resultado);
                    }
                    resultIndex = resultIndex + resultStep;
                } while (!isEmpty(resultado) && resultado.length > 0)
                rangoInicial = rangoInicial + resultStep;

                for (let i = 0; !isEmpty(completeResultSet) && i < completeResultSet.length; i++) {
                    let objInvoice = new Object();
                    objInvoice.id = completeResultSet[i].getValue({ name: resultSearch.columns[0] });
                    objInvoice.trandate = completeResultSet[i].getValue({ name: resultSearch.columns[1] });
                    objInvoice.tranid = completeResultSet[i].getValue({ name: resultSearch.columns[4] });
                    objInvoice.pendingAmount = completeResultSet[i].getValue({ name: resultSearch.columns[7] });
                    objInvoice.aplicaRet = completeResultSet[i].getValue({ name: resultSearch.columns[8] });
                    objInvoice.pendingAmountSoles = completeResultSet[i].getValue({ name: resultSearch.columns[9] });
                    arrayInvoice.push(objInvoice);
                }

                return arrayInvoice;
            }
            catch (e) {
                log.error(`772.`, `Excepcion en function loadInvoices - Detalles: ${JSON.stringify(e)}`);
                return arrayInvoice;
            }
        }

        let getLetrasPendientes = (subsidiary, customer, currency) => {
            let arrayResult = [];

            try {
                let saveSearch = search.load({
                    id: `customsearch_ptly_letras_pend_gen`
                });

                if (!isEmpty(subsidiary)) {
                    let filtroSubsidiary = search.createFilter({
                        name: `custrecord_ptly_letra_subsidiaria`,
                        operator: search.Operator.IS,
                        values: subsidiary
                    });
                    saveSearch.filters.push(filtroSubsidiary);
                }

                let filtroCustomer = search.createFilter({
                    name: `custrecord_ptly_letra_cliente`,
                    operator: search.Operator.IS,
                    values: customer
                });
                saveSearch.filters.push(filtroCustomer);

                let filtroCurrency = search.createFilter({
                    name: `custrecord_ptly_letra_moneda`,
                    operator: search.Operator.IS,
                    values: currency
                });
                saveSearch.filters.push(filtroCurrency);

                let resultSearch = saveSearch.run();
                let resultIndex = 0;
                let resultStep = 1000; // Number of records returned in one step (maximum is 1000)
                let resultado; // temporary variable used to store the result set
                let rangoInicial = 0;
                let completeResultSet = [];

                do {
                    resultado = resultSearch.getRange({
                        start: resultIndex,
                        end: resultIndex + resultStep
                    });

                    if (!isEmpty(resultado) && resultado.length > 0) {
                        if (rangoInicial == 0) completeResultSet = resultado;
                        else completeResultSet = completeResultSet.concat(resultado);
                    }
                    resultIndex = resultIndex + resultStep;
                } while (!isEmpty(resultado) && resultado.length > 0)
                rangoInicial = rangoInicial + resultStep;

                for (let i = 0; !isEmpty(completeResultSet) && i < completeResultSet.length; i++) {
                    arrayResult.push(completeResultSet[i].getValue({ name: resultSearch.columns[1] }));
                }

                return arrayResult;
            }
            catch (e) {
                log.error(`842.`, `Excepcion en function getLetrasPendientes - Detalles: ${JSON.stringify(e)}`);
                return arrayResult;
            }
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

            let record = scriptContext.currentRecord;
            let sublistId = scriptContext.sublistId;
            let fieldId = scriptContext.fieldId;
            const idSublistLetras = `recmachcustrecord_ptly_letra_det_letra_id`;
            const proceso = `fieldChanged`;

            log.debug(proceso, `867. scriptContext: ${JSON.stringify(scriptContext)}`);
            log.debug(proceso, `868. record: ${JSON.stringify(record)}`);
            log.debug(proceso, `869. sublistId: ${sublistId} - fieldId: ${fieldId}`);

            if (sublistId == idSublistLetras) {
                let fecha_emision = record.getValue({
                    fieldId: `custrecord_ptly_letra_fecha`
                });
                log.debug(proceso, `876. fecha_emision: ${fecha_emision}`);

                if (!isEmpty(fecha_emision)) {
                    record.setCurrentSublistValue({
                        sublistId: idSublistLetras,
                        fieldId: `custrecord_ptly_letra_det_fecha_emi`,
                        value: fecha_emision,
                        ignoreFieldChange: true
                    });
                }

                let dias = record.getCurrentSublistValue({
                    sublistId: idSublistLetras,
                    fieldId: `custrecord_ptly_letra_det_dias`
                });
                log.debug(proceso, `892. dias: ${dias}`);

                if (!isEmpty(fecha_emision) && !isEmpty(dias)) {
                    let fecha_vencimiento = sumarDias(fecha_emision, dias);
                    log.debug(proceso, `897. fecha_vencimiento: ${fecha_vencimiento}`);

                    if (!isEmpty(fecha_vencimiento)) {
                        record.setCurrentSublistValue({
                            sublistId: idSublistLetras,
                            fieldId: `custrecord_ptly_letra_det_fecha_venc`,
                            value: fecha_vencimiento,
                            ignoreFieldChange: true
                        });
                    }
                }
            }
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
        let saveRecord = (scriptContext) => {

            const proceso = `saveRecord`;
            const idSublistLetras = `recmachcustrecord_ptly_letra_det_letra_id`;
            const record = scriptContext.currentRecord;

            let fieldId = `custrecord_ptly_letra_imp_total_disp`;
            let importeTotalFacturasSum = 0.00;
            let importeTotalFacturas = record.getValue({
                fieldId: fieldId
            });

            log.debug(proceso, `933. importeTotalFacturasSum: ${importeTotalFacturasSum} - importeTotalFacturas: ${importeTotalFacturas}`);
            log.debug(proceso, `934. record: ${JSON.stringify(record)}`);

            if (!isEmpty(importeTotalFacturas) && importeTotalFacturas > 0.00) {
                let qtyLetraDet = record.getLineCount({
                    sublistId: idSublistLetras
                });

                log.debug(proceso, `942. qtyLetraDet: ${qtyLetraDet}`);

                if (qtyLetraDet > 0) {
                    fieldId = `custrecord_ptly_letra_cant_letras_emitir`;
                    let qtyCantLetrasEmitir = record.getValue({
                        fieldId: fieldId
                    });

                    if (qtyCantLetrasEmitir != qtyLetraDet) {
                        //fieldId = `custrecord_ptly_letra_cant_letras_emitir`;
                        let label = nlapiGetFieldLabel(fieldId);

                        let myMsg = {
                            title: `Información`,
                            message: `El valor del campo "${label}" no es igual a la cantidad de "Letras Detalle", por favor revisar y ajustar.`,
                        };
                        dialog.alert(myMsg);

                        return false;
                    }
                    else {
                        for (let j = 0; j < qtyLetraDet; j++) {
                            log.debug(proceso, `968.  J-indice: ${j}`);

                            record.selectLine({
                                sublistId: idSublistLetras,
                                line: j
                            });

                            fieldId = `custrecord_ptly_letra_det_imp_disp`;
                            let importe = record.getCurrentSublistValue({
                                sublistId: idSublistLetras,
                                fieldId: fieldId
                            });

                            importeTotalFacturasSum = (parseFloat(importeTotalFacturasSum, 10) + parseFloat(importe, 10)).toFixed(2);
                        }

                        log.debug(proceso, `984.  importeTotalFacturas: ${importeTotalFacturas} - importeTotalFacturasSum: ${importeTotalFacturasSum}`);

                        if (importeTotalFacturas != importeTotalFacturasSum) {
                            fieldId = `custrecord_ptly_letra_imp_total_disp`;
                            let label = nlapiGetFieldLabel(fieldId);

                            let myMsg = {
                                title: `Información`,
                                message: `El valor del campo "${label}" debe ser igual a la suma de los importes de "Letra Detalle", por favor revisar y ajustar.`,
                            };
                            dialog.alert(myMsg);

                            return false;
                        }
                        else {
                            return true;
                        }
                    }
                }
                else {
                    let myMsg = {
                        title: `Información`,
                        message: `El registro de debe contener al menos un "Letra Detalle" para poder guardar.`,
                    };
                    dialog.alert(myMsg);

                    return false;
                }
            }
            else {
                let label = nlapiGetFieldLabel(fieldId);

                let myMsg = {
                    title: `Información`,
                    message: `El valor del campo "${label}" debe ser diferente de cero o vacio para guardar el registro.`,
                };
                dialog.alert(myMsg);

                return false;
            }
        }

        let isMandatory = (tittle, fieldId) => {

            let label = nlapiGetFieldLabel(fieldId);

            let myMsg = {
                title: `Información - ${tittle}`,
                message: `Campo ${label} es requerido`,
            };
            dialog.alert(myMsg);
        }

        let sumarDias = (fecha, dias) => {
            fecha.setDate(fecha.getDate() + dias);
            return fecha;
        }

        let restarDias = (date1, date2) => {
            let difference = Math.abs(date2 - date1);
            let days = difference / (1000 * 3600 * 24)
            return days;
        }

        let getConfig = () => {

            const proceso = `getConfig`;
            let data = [];
            let ssTransactions = search.load({
                id: `customsearch_ptly_nufocus_hab_func`
            });

            let filtroOW = search.createFilter({
                name: `custrecordnufocus_letras_hab_oneworld`,
                operator: search.Operator.IS,
                values: true
            });
            ssTransactions.filters.push(filtroOW);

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

            for (let j = 0; j < completeResultSet.length; j++) {
                let objeto = {};
                objeto.idItem = completeResultSet[j].getValue(resultSearch.columns[0]);
                objeto.habLetrasVentas = completeResultSet[j].getValue(resultSearch.columns[1]);
                objeto.habLetrasCpras = completeResultSet[j].getValue(resultSearch.columns[2]);
                objeto.esOneworld = completeResultSet[j].getValue(resultSearch.columns[3]);
                data.push(objeto);
            }

            return data;
        }

        let getLetrasProcesadas = (subsidiary, customer, currency) => {
            let arrayResult = [];

            try {
                let saveSearch = search.load({
                    id: `customsearch_ptly_det_fc_lock_val_3`
                });

                if (!isEmpty(subsidiary)) {
                    let filtroSubsidiary = search.createFilter({
                        name: `custrecord_ptly_letra_subsidiaria`,
                        join: `custrecord_ptly_letra_det_fact_id`,
                        operator: search.Operator.IS,
                        values: subsidiary
                    });
                    saveSearch.filters.push(filtroSubsidiary);
                }

                let filtroCustomer = search.createFilter({
                    name: `custrecord_ptly_letra_cliente`,
                    join: `custrecord_ptly_letra_det_fact_id`,
                    operator: search.Operator.IS,
                    values: customer
                });
                saveSearch.filters.push(filtroCustomer);

                let filtroCurrency = search.createFilter({
                    name: `custrecord_ptly_letra_moneda`,
                    join: `custrecord_ptly_letra_det_fact_id`,
                    operator: search.Operator.IS,
                    values: currency
                });
                saveSearch.filters.push(filtroCurrency);

                let resultSearch = saveSearch.run();
                let resultIndex = 0;
                let resultStep = 1000; // Number of records returned in one step (maximum is 1000)
                let resultado; // temporary variable used to store the result set
                let rangoInicial = 0;
                let completeResultSet = [];

                do {
                    resultado = resultSearch.getRange({
                        start: resultIndex,
                        end: resultIndex + resultStep
                    });

                    if (!isEmpty(resultado) && resultado.length > 0) {
                        if (rangoInicial == 0) completeResultSet = resultado;
                        else completeResultSet = completeResultSet.concat(resultado);
                    }
                    resultIndex = resultIndex + resultStep;
                } while (!isEmpty(resultado) && resultado.length > 0)
                rangoInicial = rangoInicial + resultStep;

                for (let i = 0; !isEmpty(completeResultSet) && i < completeResultSet.length; i++) {
                    let object = {};
                    object.idLetraRT = completeResultSet[i].getValue({ name: resultSearch.columns[0] });
                    object.facturaId = completeResultSet[i].getValue({ name: resultSearch.columns[1] });
                    object.facturaAmountRemaining = completeResultSet[i].getValue({ name: resultSearch.columns[8] });
                    object.idLetra = completeResultSet[i].getValue({ name: resultSearch.columns[3] });
                    object.letraAmount = completeResultSet[i].getValue({ name: resultSearch.columns[7] });
                    object.letraAmountRemaining = completeResultSet[i].getValue({ name: resultSearch.columns[6] });
                    object.facturaImporteXLetra = completeResultSet[i].getValue({ name: resultSearch.columns[5] });
                    arrayResult.push(object);
                }

                return arrayResult;
            }
            catch (e) {
                log.error(`1177.`, `Excepcion en function getLetrasPendientes - Detalles: ${JSON.stringify(e)}`);
                return arrayResult;
            }
        }

        let sublistChanged = (scriptContext) => {

        }

        let getConfigWHT = (subsidiaria) => {

            let data = [];
            let ssConfig = search.load({
                id: `customsearch_ns_fact_neg_wht_config`
            });

            if (!isEmpty(subsidiaria)) {
                let filtroSubsidiaria = search.createFilter({
                    name: `custrecord_ns_sub_wht`,
                    operator: search.Operator.IS,
                    values: subsidiaria
                });
                ssConfig.filters.push(filtroSubsidiaria);
            }

            let resultSearch = ssConfig.run();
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

            for (let j = 0; j < completeResultSet.length; j++) {
                let obj = {};

                for (let k = 0; k < resultSearch.columns.length; k++) {
                    obj[`${resultSearch.columns[k].name}`] = completeResultSet[j].getValue(resultSearch.columns[k]);
                }
                data.push(obj)
            }

            return data;
        }

        return {
            buscarInvoices: buscarInvoices,
            calcularLetras: calcularLetras,
            fieldChanged: fieldChanged,
            saveRecord: saveRecord,
            //sublistChanged: sublistChanged
        };

    });