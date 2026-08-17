/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
define([`N/currentRecord`, 'N/ui/message', `N/ui/dialog`, `N/search`, `N/format`],

    function (currentRecord, message, dialog, search, format) {


        let buscar = () => {

            const proceso = `Buscar: `;
            const idSublist = `custpage_sublistletras`;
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
                fieldId = `custrecord_ptly_letra_ren_ref_sub`;
                subsidiary = record.getValue({
                    fieldId: fieldId
                });

                if (isEmpty(subsidiary)) {
                    isMandatory(proceso, fieldId);
                    return false;
                }
            }

            //CLIENTE
            fieldId = `custrecord_ptly_letra_ren_ref_cli`;
            let customer = record.getValue({
                fieldId: fieldId
            });

            if (isEmpty(customer)) {
                isMandatory(proceso, fieldId);
                return false;
            }

            //MONEDA
            fieldId = `custrecord_ptly_letra_ren_ref_moneda`;
            let currency = record.getValue({
                fieldId: fieldId
            });

            if (isEmpty(currency)) {
                isMandatory(proceso, fieldId);
                return false;
            }

            //FECHA DESDE
            fieldId = `custrecord_ptly_letra_ren_ref_fech_d`;
            let fromDate = record.getText({
                fieldId: fieldId
            });

            if (isEmpty(fromDate)) {
                isMandatory(record, fieldId);
                return false;
            }

            //FECHA HASTA
            fieldId = `custrecord_ptly_letra_ren_ref_fech_h`;
            let endDate = record.getText({
                fieldId: fieldId
            });

            if (isEmpty(endDate)) {
                isMandatory(proceso, fieldId);
                return false;
            }

            //Calcula retencion
            fieldId = `custrecordns_calcular_retencion`;
            let calcularRetencion = record.getValue({
                fieldId: fieldId
            });

            //PROCESO
            fieldId = `custrecord_ptly_letra_ren_ref_proc`;
            let idProceso = record.getValue({
                fieldId: fieldId
            });

            if (isEmpty(idProceso)) {
                isMandatory(proceso, fieldId);
                return false;
            }

            //ID PROCESO RENOVACION
            fieldId = `custpage_idprocrenovacion`;
            let idProcRenovacion = record.getValue({
                fieldId: fieldId
            });

            //ID PROCESO REFINANCIACION
            fieldId = `custpage_idprocrefinanciacion`;
            let idProcRefinanciacion = record.getValue({
                fieldId: fieldId
            });

            myMsg = message.create({
                title: `Información`,
                message: `Consultando datos...`,
                type: message.Type.INFORMATION,
            });
            myMsg.show({
                duration: 3000
            });

            log.debug(`124`, `${proceso} - subsidiary: ${subsidiary} - customer: ${customer} - currency: ${currency} - calcularRetencion: ${calcularRetencion} - fromDate: ${fromDate} - endDate: ${endDate}`);

            let porcentajeRetencion = 0.00;
            let montoLimiteRetencion = 0.00;

            if (calcularRetencion == true || calcularRetencion == 'T') {
                let nsWhtConfig = getConfigWHT(subsidiary);
                log.debug(proceso, `126. nsWHSConfig Results (${nsWhtConfig.length}): ${JSON.stringify(nsWhtConfig)}`);

                if (nsWhtConfig.length > 0) {

                    porcentajeRetencion = parseFloat(nsWhtConfig[0].custrecord148);
                    montoLimiteRetencion = parseFloat(nsWhtConfig[0].custrecord_ns_pe_amount_wht);
                    log.debug(proceso, `128. Subsidiary WHT Config Index | Porcentaje Retencion: ${porcentajeRetencion} | Monto Retencion: ${montoLimiteRetencion}`);

                }
                else {
                    myMsg = message.create({
                        title: `Información`,
                        message: `No se encontraron transacciones con los parametros ingresados`,
                        type: message.Type.WARNING,
                    });
                    myMsg.show({
                        duration: 6000
                    });
                }
            }

            let resultadoLP = getLetrasPendientes(subsidiary, customer, currency, idProceso);
            let letrasPendProc = [];

            log.debug(`129`, `${proceso} - resultadoLP: ${JSON.stringify(resultadoLP)}`);

            if (resultadoLP.length > 0) {
                letrasPendProc = resultadoLP.toString().split(",");
            }

            let data = loadLetras(subsidiary, customer, currency, fromDate, endDate, letrasPendProc, idProceso, idProcRenovacion, idProcRefinanciacion);
            log.debug(`137`, `${proceso} - data: ${JSON.stringify(data)} - record: ${JSON.stringify(record)}`);

            let qtyInvoices = record.getLineCount({
                sublistId: idSublist
            });
            log.debug(`142`, `${proceso} - qtyInvoices: ${qtyInvoices}`);

            for (let i = qtyInvoices; i > 0; i--) {
                log.debug(`146`, `${proceso} - Indice: ${i}`);
                record.removeLine({
                    sublistId: idSublist,
                    line: 0,
                    ignoreRecalc: false
                });
            }

            if (data.length > 0) {
                let myMsg = message.create({
                    title: `Información`,
                    message: `Por favor dirijase la solapa "Listado Letras" para ver los resultados`,
                    type: message.Type.INFORMATION,
                });
                myMsg.show({
                    duration: 4000
                });

                let montoRetencion = 0;
                let montoDisponible = 0;
                let letraRet = false;

                for (let j = 0; !isEmpty(data) && j < data.length; j++) {

                    if (data[j].retencionLetra == true || data[j].retencionLetra == 'T') {
                        letraRet = true;
                    }
                    else {
                        letraRet = false;
                    }

                    log.emergency(proceso, `Line ${j} | LetraRet: ${letraRet}`);

                    if (letraRet == false) {
                        if (data[j].aplicaRet == true || data[j].aplicaRet == 'T') {
                            if (montoLimiteRetencion > 0 && porcentajeRetencion > 0) {

                                log.emergency(proceso, `193. Monto Pendiente Soles: ${parseFloat(data[j].montoSoles)}`);

                                if (parseFloat(data[j].montoSoles) > montoLimiteRetencion) {
                                    montoRetencion = parseFloat(data[j].pendingAmount * porcentajeRetencion / 100);
                                    montoDisponible = parseFloat(data[j].pendingAmount - montoRetencion);
                                }
                                else {
                                    montoRetencion = 0.00;
                                    montoDisponible = parseFloat(data[j].pendingAmount);
                                }
                            }
                            else {
                                montoRetencion = 0.00;
                                montoDisponible = parseFloat(data[j].pendingAmount);
                            }
                        }
                        else {
                            montoRetencion = 0.00;
                            montoDisponible = parseFloat(data[j].pendingAmount);
                        }
                    }
                    else {
                        montoRetencion = 0.00;
                        montoDisponible = parseFloat(data[j].pendingAmount);
                    }

                    record.setCurrentSublistValue({
                        sublistId: idSublist,
                        fieldId: `custrecord_checkbox`,
                        value: false,
                        ignoreFieldChange: false
                    });

                    record.setCurrentSublistValue({
                        sublistId: idSublist,
                        fieldId: `custrecord_id`,
                        value: data[j].id,
                        ignoreFieldChange: false
                    });

                    record.setCurrentSublistValue({
                        sublistId: idSublist,
                        fieldId: `custrecord_tranid`,
                        value: data[j].tranid,
                        ignoreFieldChange: false
                    });

                    record.setCurrentSublistValue({
                        sublistId: idSublist,
                        fieldId: `custrecord_date`,
                        value: data[j].trandate,
                        ignoreFieldChange: false
                    });

                    record.setCurrentSublistValue({
                        sublistId: idSublist,
                        fieldId: `custrecord_letra_ret`,
                        value: letraRet,
                        ignoreFieldChange: false
                    });

                    record.setCurrentSublistValue({
                        sublistId: idSublist,
                        fieldId: `custrecord_pendingamount`,
                        value: data[j].pendingAmount,
                        ignoreFieldChange: false
                    });

                    record.setCurrentSublistValue({
                        sublistId: idSublist,
                        fieldId: `custrecord_monto_ret`,
                        value: montoRetencion,
                        ignoreFieldChange: false
                    });

                    record.setCurrentSublistValue({
                        sublistId: idSublist,
                        fieldId: `custrecord_monto_disp`,
                        value: montoDisponible,
                        ignoreFieldChange: false
                    });

                    record.setCurrentSublistValue({
                        sublistId: idSublist,
                        fieldId: `custrecord_letras`,
                        value: data[j].letras,
                        ignoreFieldChange: false
                    });

                    record.setCurrentSublistValue({
                        sublistId: idSublist,
                        fieldId: `custrecord_recordtype`,
                        value: data[j].recordtype,
                        ignoreFieldChange: false
                    });
                    record.setCurrentSublistValue({
                        sublistId: idSublist,
                        fieldId: `custrecord_prov_descuento`,
                        value: data[j].origLetraDescuento,
                        ignoreFieldChange: false
                    });

                    record.commitLine({ sublistId: idSublist });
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

        let calcular = () => {

            const proceso = `Calcular: `;
            const idSublist = `custpage_sublistletras`;
            const idSublistLetras = `recmachcustrecord_ptly_letra_ren_ref_d_id`;
            let record = currentRecord.get();
            let arrayLetrasND = [];
            let arrayLetras = [];
            let arrayLetrasBKP = [];
            let arrayNDBKP = [];
            let myMsg = {};
            let fieldId = ``;
            let pendingAmountSum = 0.00;
            let pendingAmountSumLetras = 0.00;
            let pendingAmountSumND = 0.00;
            let retencionAmountSum = 0.00;
            let retencionAmountSumLetras = 0.00;
            let retencionAmountSumND = 0.00;
            let dispAmountSum = 0.00;
            let dispAmountSumLetras = 0.00;
            let dispAmountSumND = 0.00;
            let porcentaje = 0.00;
            let monto = 0.00;
            let qtyLetrasSelc = 0;
            let arrLetrasGen = [];
            let letrasSum = 0.00;
            let letrasRetSum = 0.00;
            let letrasDispSum = 0.00;

            //VENCIMIENTO 1ERA LETRA
            fieldId = `custrecord_ptly_letra_ren_ref_venc_1era`;
            let vto1eraLetra = record.getValue({
                fieldId: fieldId
            });

            if (isEmpty(vto1eraLetra)) {
                isMandatory(proceso, fieldId);
                return false;
            }

            //TERMINOS
            fieldId = `custrecord_ptly_letra_ren_ref_terminos`;
            let terms = record.getValue({
                fieldId: fieldId
            });

            fieldId = `custrecord_ptly_letra_ren_ref_term_dias`;
            let termsDias = record.getValue({
                fieldId: fieldId
            });

            if (isEmpty(terms) || isEmpty(termsDias)) {
                isMandatory(proceso, fieldId);
                return false;
            }

            //PROCESO
            fieldId = `custrecord_ptly_letra_ren_ref_proc`;
            let idProceso = record.getValue({
                fieldId: fieldId
            });

            if (isEmpty(idProceso)) {
                isMandatory(proceso, fieldId);
                return false;
            }

            //TIPO
            fieldId = `custrecord_ptly_letra_ren_ref_tipo`;
            let idTipo = record.getValue({
                fieldId: fieldId
            });

            if (isEmpty(idTipo)) {
                isMandatory(proceso, fieldId);
                return false;
            }

            //CANTIDAD LETRAS A EMITIR
            fieldId = `custrecord_ptly_letra_ren_ref_num_letras`;
            let qtyLetras = record.getValue({
                fieldId: fieldId
            });

            if (isEmpty(qtyLetras)) {
                isMandatory(proceso, fieldId);
                return false;
            }

            //ID PROCESO RENOVACION
            fieldId = `custpage_idprocrenovacion`;
            let idProcesoRenovacion = record.getValue({
                fieldId: fieldId
            });

            //ID PROCESO REFINANCIACION
            fieldId = `custpage_idprocrefinanciacion`;
            let idProcesoRefinanciacion = record.getValue({
                fieldId: fieldId
            });

            //ID TIPO PORCENTAJE
            fieldId = `custpage_idtipoporcentaje`;
            let idTipoPorcentaje = record.getValue({
                fieldId: fieldId
            });

            //ID TIPO MONTO
            fieldId = `custpage_idtipomonto`;
            let idTipoMonto = record.getValue({
                fieldId: fieldId
            });

            //TIPO = PORCENTAJE
            if (idTipo == idTipoPorcentaje) {
                fieldId = `custrecord_ptly_letra_ren_ref_porc`;
                porcentaje = record.getValue({
                    fieldId: fieldId
                });

                if (isEmpty(porcentaje)) {
                    isMandatory(proceso, fieldId);
                    return false;
                }
            }

            //TIPO = MONTO
            if (idTipo == idTipoMonto) {
                fieldId = `custrecord_ptly_letra_ren_ref_monto`;
                monto = record.getValue({
                    fieldId: fieldId
                });

                if (isEmpty(monto)) {
                    isMandatory(proceso, fieldId);
                    return false;
                }
            }

            let qtyInvoices = record.getLineCount({
                sublistId: idSublist
            });

            log.debug(`373`, `${proceso} - qtyInvoices: ${qtyInvoices}`);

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

                    log.debug(`390`, `${proceso} - indice: ${i} - apply: ${apply} - pendingAmountSum: ${pendingAmountSum}`);

                    if (apply) {
                        let id = record.getCurrentSublistValue({
                            sublistId: idSublist,
                            fieldId: `custrecord_id`
                        });

                        log.debug(`399`, `${proceso} - indice: ${i} - id: ${id}`);

                        let pendingAmount = record.getCurrentSublistValue({
                            sublistId: idSublist,
                            fieldId: `custrecord_pendingamount`
                        });

                        let retencionAmount = record.getCurrentSublistValue({
                            sublistId: idSublist,
                            fieldId: `custrecord_monto_ret`
                        });

                        let dispAmount = record.getCurrentSublistValue({
                            sublistId: idSublist,
                            fieldId: `custrecord_monto_disp`
                        });

                        let rectype = record.getCurrentSublistValue({
                            sublistId: idSublist,
                            fieldId: `custrecord_recordtype`
                        });

                        log.debug(`411`, `${proceso} - indice: ${i} - pendingAmount: ${pendingAmount} - rectype: ${rectype}`);

                        pendingAmountSum = parseFloat(pendingAmountSum, 10) + parseFloat(pendingAmount, 10);
                        retencionAmountSum = parseFloat(retencionAmountSum, 10) + parseFloat(retencionAmount, 10);
                        dispAmountSum = parseFloat(dispAmountSum, 10) + parseFloat(dispAmount, 10);

                        if (rectype != `invoice`) {
                            pendingAmountSumLetras = parseFloat(pendingAmountSumLetras, 10) + parseFloat(pendingAmount, 10);
                            retencionAmountSumLetras = parseFloat(retencionAmountSumLetras, 10) + parseFloat(retencionAmount, 10);
                            dispAmountSumLetras = parseFloat(dispAmountSumLetras, 10) + parseFloat(dispAmount, 10);
                        }
                        else {
                            pendingAmountSumND = parseFloat(pendingAmountSumND, 10) + parseFloat(pendingAmount, 10);
                            retencionAmountSumND = parseFloat(retencionAmountSumND, 10) + parseFloat(retencionAmount, 10);
                            dispAmountSumND = parseFloat(dispAmountSumND, 10) + parseFloat(dispAmount, 10);
                        }

                        if (rectype != `invoice`) {
                            qtyLetrasSelc = parseInt(1) + parseInt(qtyLetrasSelc);
                            arrayLetrasBKP.push(id)
                        }
                        else {
                            arrayNDBKP.push(id)
                        }
                        arrayLetrasND.push(id);

                        let objLetras = { id: id, rectype: rectype };
                        arrayLetras.push(objLetras);
                        log.debug(`424`, `${proceso} - arrayLetrasND: ${JSON.stringify(arrayLetrasND)}`);
                        log.debug(`425`, `${proceso} - arrayLetras: ${JSON.stringify(arrayLetras)}`);
                    }
                }

                log.debug(`429`, `${proceso} - i: ${i} - qtyInvoices: ${qtyInvoices}`);

                if (arrayLetrasND.length > 0 && pendingAmountSum > 0.00 && i == qtyInvoices) {
                    arrayIdInvoice = [];
                    let lastDate = null;

                    record.setValue({
                        fieldId: `custrecord_ptly_letra_ren_ref_imp_tot_le`,
                        value: pendingAmountSum
                    });

                    record.setValue({
                        fieldId: `custrecord_ptly_letra_ren_ref_imp_tot_rt`,
                        value: retencionAmountSum
                    });

                    record.setValue({
                        fieldId: `custrecord_ptly_letra_ren_ref_imp_tot_dp`,
                        value: dispAmountSum
                    });

                    if (idTipo == idTipoMonto) {
                        if (!isEmpty(monto)) {
                            if (monto > dispAmountSum) {
                                myMsg = {
                                    title: `Información`,
                                    message: `El monto ingresado no puede ser mayor al importe total disponibe de las letras seleccionadas, por favor verifique`,
                                };
                                dialog.alert(myMsg);
                            }
                            else {

                                let impLetras = parseFloat(monto, 10) - parseFloat(pendingAmountSumND, 10);
                                let impRetLetras = parseFloat(monto, 10) - parseFloat(retencionAmountSumND, 10);
                                let impDispLetras = parseFloat(monto, 10) - parseFloat(dispAmountSumND, 10);

                                let customPercent = parseFloat((monto * 100) / dispAmountSum, 10);
                                porcentaje = customPercent;

                                record.setValue({
                                    fieldId: `custrecord_ptly_letra_ren_ref_imp_rr`,
                                    value: monto
                                });

                                record.setValue({
                                    fieldId: `custrecord_ptly_letra_ren_ref_imp_letras`,
                                    value: impDispLetras
                                });

                                record.setValue({
                                    fieldId: `custrecord_ptly_letra_ren_ref_imp_nd`,
                                    value: dispAmountSumND
                                });

                            }
                        }
                    }

                    if (idTipo == idTipoPorcentaje || (idTipo == idTipoMonto && !isEmpty(porcentaje))) {
                        if (!isEmpty(porcentaje)) {
                            let amountTotal = (pendingAmountSum * porcentaje) / 100;
                            let amountRetenTotal = (retencionAmountSum * porcentaje) / 100;
                            let amount = (dispAmountSum * porcentaje) / 100;

                            record.setValue({
                                fieldId: `custrecord_ptly_letra_ren_ref_imp_rr`,
                                value: amount
                            });

                            record.setValue({
                                fieldId: `custrecord_ptly_letra_ren_ref_imp_letras`,
                                value: dispAmountSumLetras
                            });

                            record.setValue({
                                fieldId: `custrecord_ptly_letra_ren_ref_imp_nd`,
                                value: dispAmountSumND
                            });

                            pendingAmountSum = amountTotal;
                            retencionAmountSum = amountRetenTotal;
                            dispAmountSum = amount;
                        }
                    }

                    record.setValue({
                        fieldId: `custrecord_ptly_letra_ren_ref_letras`,
                        value: arrayLetrasND
                    });

                    record.setValue({
                        fieldId: `custrecord_ptly_letra_ren_ref_letras_bk`,
                        value: arrayLetrasBKP
                    });

                    record.setValue({
                        fieldId: `custrecord_ptly_letra_ren_ref_nd_bk`,
                        value: arrayNDBKP
                    });

                    qtyLetras = parseInt(qtyLetras) * parseInt(qtyLetrasSelc);
                    let letraAmount = (parseFloat(pendingAmountSum, 10) / parseInt(qtyLetras)).toFixed(2);
                    let letraRetAmount = (parseFloat(retencionAmountSum, 10) / parseInt(qtyLetras)).toFixed(2);
                    let letraDispAmount = (parseFloat(dispAmountSum, 10) / parseInt(qtyLetras)).toFixed(2);

                    if (qtyLetras > 0) {
                        let qtyLetraDet = record.getLineCount({
                            sublistId: idSublistLetras
                        });
                        log.debug(`497.`, `${proceso} - qtyLetraDet: ${qtyLetraDet}`);

                        for (let k = qtyLetraDet; k > 0; k--) {
                            log.debug(`501.`, `${proceso} - Indice: ${k}`);
                            record.removeLine({
                                sublistId: idSublistLetras,
                                line: 0,
                                ignoreRecalc: false
                            });
                        }
                    }

                    fieldId = `custrecord_ptly_letra_ren_ref_letras`;
                    let arrLetrasRenRef = record.getValue({
                        fieldId: fieldId
                    });

                    log.debug(`515.`, `${proceso} - arrLetrasRenRef: ${arrLetrasRenRef}`);

                    if (!isEmpty(arrLetrasRenRef)) {
                        if (arrLetrasRenRef.length > 0) {
                            let arrLetrasRenRefId = arrLetrasRenRef.toString().split(",");
                            fieldId = `custrecord_ptly_letra_ren_ref_num_letras`;
                            let qtyLetrasAux = record.getValue({
                                fieldId: fieldId
                            });
                            for (let l = 0; l < arrLetrasRenRefId.length; l++) {
                                for (let m = 0; m < qtyLetrasAux; m++) {

                                    arrayLetras.filter(function (element) {
                                        if (element.id == arrLetrasRenRefId[l] && element.rectype != `invoice`) {
                                            let orden = parseInt(m) + parseInt(1);
                                            let obj = { idLetraOrigen: arrLetrasRenRefId[l], letraAmount: letraAmount, letraRetAmount: letraRetAmount, letraDispAmount: letraDispAmount, orden: orden, rectype: rectype };
                                            arrLetrasGen.push(obj)
                                        }
                                    });
                                }
                            }
                        }
                    }

                    log.debug(`544.`, ` ${proceso} - arrLetrasGen: ${JSON.stringify(arrLetrasGen)}`);
                    for (let j = 0; j < arrLetrasGen.length; j++) {
                        if (arrLetrasGen[j].rectype != `invoice`) {
                            let importeLetra = arrLetrasGen[j].letraAmount;
                            let importeRetLetra = arrLetrasGen[j].letraRetAmount;
                            let importeDispLetra = arrLetrasGen[j].letraDispAmount;
                            letrasSum = parseFloat(letrasSum,) + parseFloat(importeLetra, 10);
                            letrasRetSum = parseFloat(letrasRetSum,) + parseFloat(importeRetLetra, 10);
                            letrasDispSum = parseFloat(letrasDispSum,) + parseFloat(importeDispLetra, 10);

                            if (j == (arrLetrasGen.length - 1)) {
                                importeLetra = parseFloat(pendingAmountSum, 10) - parseFloat(letrasSum, 10) + parseFloat(importeLetra, 10);
                            }

                            if (j == (arrLetrasGen.length - 1)) {
                                importeRetLetra = parseFloat(retencionAmountSum, 10) - parseFloat(letrasRetSum, 10) + parseFloat(importeRetLetra, 10);
                            }

                            if (j == (arrLetrasGen.length - 1)) {
                                importeDispLetra = parseFloat(dispAmountSum, 10) - parseFloat(letrasDispSum, 10) + parseFloat(importeDispLetra, 10);
                            }

                            let newDate = null;
                            if (j > 0) {
                                newDate = sumarDias(lastDate, termsDias);
                            }
                            else {
                                newDate = vto1eraLetra;
                            }

                            log.debug(`567.`, ` ${proceso} - j-indice: ${j}`);
                            record.selectLine({
                                sublistId: idSublistLetras,
                                line: j
                            });

                            record.setCurrentSublistValue({
                                sublistId: idSublistLetras,
                                fieldId: `custrecord_ptly_letra_ren_ref_d_tr_orig`,
                                value: arrLetrasGen[j].idLetraOrigen
                            });

                            record.setCurrentSublistValue({
                                sublistId: idSublistLetras,
                                fieldId: `custrecord_ptly_letra_ren_ref_d_orden`,
                                value: arrLetrasGen[j].orden
                            });

                            let tranid = record.getCurrentSublistText({
                                sublistId: idSublistLetras,
                                fieldId: `custrecord_ptly_letra_ren_ref_d_tr_orig`
                            });

                            if (idProceso == idProcesoRenovacion) {
                                let numero = tranid.toString().split(` `);
                                let numeroAux = ''
                                console.log(`numero`, numero);
                                console.log(`numero.length`, numero.length);
                                let Arr = numero.length;
                                if (Arr == 4) {
                                    numeroAux = `${numero[3].replace("#", "")}-${arrLetrasGen[j].orden}`;
                                } else if (Arr == 3) {
                                    numeroAux = `${numero[2].replace("#", "")}-${arrLetrasGen[j].orden}`;
                                } else {
                                    numeroAux = `${numero[1].replace("#", "")}-${arrLetrasGen[j].orden}`;
                                }
                                //let numeroAux = `${numero[3]}-${arrLetrasGen[j].orden}`;
                                record.setCurrentSublistValue({
                                    sublistId: idSublistLetras,
                                    fieldId: `custrecord_ptly_letra_ren_ref_d_tranid`,
                                    value: numeroAux
                                });
                            }

                            record.setCurrentSublistValue({
                                sublistId: idSublistLetras,
                                fieldId: `custrecord_ptly_letra_ren_ref_d_f_ven`,
                                value: newDate
                            });

                            record.setCurrentSublistValue({
                                sublistId: idSublistLetras,
                                fieldId: `custrecord_ptly_letra_ren_ref_d_importe`,
                                value: importeLetra
                            });

                            record.setCurrentSublistValue({
                                sublistId: idSublistLetras,
                                fieldId: `custrecord_ptly_letra_ren_ref_d_amt_ret`,
                                value: importeRetLetra
                            });

                            record.setCurrentSublistValue({
                                sublistId: idSublistLetras,
                                fieldId: `custrecord_ptly_letra_ren_ref_d_amt_disp`,
                                value: importeDispLetra
                            });

                            record.commitLine({
                                sublistId: idSublistLetras
                            });

                            lastDate = newDate;
                        }
                    }
                }
                else {
                    myMsg = {
                        title: `Información`,
                        message: `Debe seleccionar al menos una letra para calcular`,
                    };
                    dialog.alert(myMsg);
                }
            }
            else {
                myMsg = {
                    title: `Información`,
                    message: `Debe seleccionar al menos una letra para calcular`,
                };
                dialog.alert(myMsg);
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

        let loadLetras = (subsidiary, customer, currency, fromDate, endDate, letrasPendProc, idProceso, idProcRenovacion, idProcRefinanciacion) => {

            log.debug(`656.`, `subsidiary: ${subsidiary} - customer: ${customer} - currency: ${currency} - fromDate: ${fromDate} - endDate: ${endDate} - idProceso: ${idProceso} - idProcRenovacion: ${idProcRenovacion} - idProcRefinanciacion: ${idProcRefinanciacion} - letrasPendProc: ${JSON.stringify(letrasPendProc)}`);

            let arrayLetras = [];
            let arrayLetrasId = [];
            let idSaveSearch = ``;

            try {
                if (idProceso == idProcRenovacion)
                    idSaveSearch = `customsearch_ptly_letras_acep_bco`;

                if (idProceso == idProcRefinanciacion)
                    idSaveSearch = `customsearch_ptly_letras_protestadas`;

                let saveSearch = search.load({
                    id: idSaveSearch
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

                if (idProceso == idProcRenovacion) {
                    let filtroRemaining = search.createFilter({
                        name: `fxamountremaining`,
                        operator: search.Operator.GREATERTHAN,
                        values: 0.00
                    });
                    saveSearch.filters.push(filtroRemaining);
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
                    let objLetra = {};
                    objLetra.id = completeResultSet[i].getValue({ name: resultSearch.columns[0] });
                    objLetra.trandate = completeResultSet[i].getValue({ name: resultSearch.columns[1] });
                    objLetra.tranid = completeResultSet[i].getValue({ name: resultSearch.columns[2] });
                    objLetra.pendingAmount = completeResultSet[i].getValue({ name: resultSearch.columns[3] });
                    objLetra.letras = ``;
                    objLetra.recordtype = ``;
                    objLetra.origLetraDescuento = completeResultSet[i].getValue({ name: resultSearch.columns[15] }) == `T` ? true : false;
                    if (idProceso == idProcRefinanciacion) {
                        objLetra.retencionLetra = completeResultSet[i].getValue({ name: resultSearch.columns[16] });
                    }
                    else {
                        objLetra.retencionLetra = completeResultSet[i].getValue({ name: resultSearch.columns[18] });
                    }
                    if (idProceso == idProcRefinanciacion) {
                        objLetra.montoSoles = completeResultSet[i].getValue({ name: resultSearch.columns[17] })
                    }
                    else {
                        objLetra.montoSoles = completeResultSet[i].getValue({ name: resultSearch.columns[19] });
                    }
                    if (idProceso == idProcRefinanciacion) {
                        objLetra.aplicaRet = completeResultSet[i].getValue({ name: resultSearch.columns[18] });
                    }
                    arrayLetras.push(objLetra);
                    arrayLetrasId.push(objLetra.id);
                }

                if (arrayLetras.length > 0 && arrayLetrasId.length > 0 && idProceso == idProcRefinanciacion) {
                    try {
                        let idSaveSearch = `customsearch_ptly_letras_nd`;

                        let saveSearch = search.load({
                            id: idSaveSearch
                        });
                        log.debug(`776`, `arrayLetrasId: ${JSON.stringify(arrayLetrasId)}`);
                        let filtroLetras = search.createFilter({
                            name: `custbody_ptly_letra_relacionada_tr`,
                            operator: search.Operator.ANYOF,
                            values: arrayLetrasId
                        });
                        saveSearch.filters.push(filtroLetras);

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
                            let objND = {};
                            objND.id = completeResultSet[i].getValue({ name: resultSearch.columns[0] });
                            objND.trandate = completeResultSet[i].getValue({ name: resultSearch.columns[1] });
                            objND.tranid = completeResultSet[i].getValue({ name: resultSearch.columns[2] });
                            objND.pendingAmount = completeResultSet[i].getValue({ name: resultSearch.columns[3] });
                            objND.letras = completeResultSet[i].getValue({ name: resultSearch.columns[15] });
                            objND.recordtype = completeResultSet[i].getValue({ name: resultSearch.columns[16] });
                            arrayLetras.push(objND);
                        }

                        return arrayLetras;
                    }
                    catch (e) {
                        log.error(`822.`, `Excepcion en function loadLetras - Detalles: ${JSON.stringify(e)}`);
                        return arrayND;
                    }
                }

                return arrayLetras;
            }
            catch (e) {
                log.error(`831.`, `Excepcion en function loadLetras - Detalles: ${JSON.stringify(e.message)}`);
                return arrayLetras;
            }
        }

        let getLetrasPendientes = (subsidiary, customer, currency, idProceso) => {
            let arrayResult = [];
            log.debug(`839.`, `subsidiary: ${subsidiary} - customer: ${customer} - currency: ${currency}`);
            try {
                let saveSearch = search.load({
                    id: `customsearch_ptly_letras_ren_ref_pend_ge`
                });

                if (!isEmpty(subsidiary)) {
                    let filtroSubsidiary = search.createFilter({
                        name: `custrecord_ptly_letra_ren_ref_sub`,
                        operator: search.Operator.IS,
                        values: subsidiary
                    });
                    saveSearch.filters.push(filtroSubsidiary);
                }

                let filtroCustomer = search.createFilter({
                    name: `custrecord_ptly_letra_ren_ref_cli`,
                    operator: search.Operator.IS,
                    values: customer
                });
                saveSearch.filters.push(filtroCustomer);

                let filtroCurrency = search.createFilter({
                    name: `custrecord_ptly_letra_ren_ref_moneda`,
                    operator: search.Operator.IS,
                    values: currency
                });
                saveSearch.filters.push(filtroCurrency);

                let filtroProceso = search.createFilter({
                    name: `custrecord_ptly_letra_ren_ref_proc`,
                    operator: search.Operator.IS,
                    values: idProceso
                });
                saveSearch.filters.push(filtroProceso);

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
                log.error(`907.`, `Excepcion en function getLetrasPendientes - Detalles: ${JSON.stringify(e)}`);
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
        function fieldChanged(scriptContext) {

            if (scriptContext.fieldId == 'custrecord_ptly_letra_ren_ref_proc') {
                const proceso = `fieldChanged`;
                const idSublistLetras = `custpage_sublistletras`;
                const idSublistLetrasRT = `recmachcustrecord_ptly_letra_ren_ref_d_id`;

                log.debug(proceso, 'INICIO');
                log.debug(proceso, 'scriptContext: ' + JSON.stringify(scriptContext) + ' - scriptContext: ' + JSON.stringify(scriptContext));

                let record = scriptContext.currentRecord;
                let qtyLetraDet = record.getLineCount({
                    sublistId: idSublistLetras
                });
                let qtyLetraDetRT = record.getLineCount({
                    sublistId: idSublistLetrasRT
                });
                log.debug(proceso, `942. qtyLetraDet: ${qtyLetraDet} - qtyLetraDetRT: ${qtyLetraDetRT}`);

                for (let k = qtyLetraDet; k > 0; k--) {
                    record.removeLine({
                        sublistId: idSublistLetras,
                        line: 0,
                        ignoreRecalc: false
                    });
                }

                for (let k = qtyLetraDetRT; k > 0; k--) {
                    record.removeLine({
                        sublistId: idSublistLetrasRT,
                        line: 0,
                        ignoreRecalc: false
                    });
                }

                log.debug(proceso, 'FIN');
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
            const idSublistLetras = `recmachcustrecord_ptly_letra_ren_ref_d_id`;
            const record = scriptContext.currentRecord;

            let fieldId = `custrecord_ptly_letra_ren_ref_imp_rr`;
            let importeTotalFacturasSum = 0.00;
            let importeTotalFacturas = record.getValue({
                fieldId: fieldId
            });

            fieldId = `custpage_idprocrefinanciacion`;
            let idProcRefinanciacion = record.getValue({
                fieldId: fieldId
            });

            let currentProc = record.getValue({
                fieldId: `custrecord_ptly_letra_ren_ref_proc`
            });

            log.debug(`995.`, `${proceso} - importeTotalFacturasSum: ${importeTotalFacturasSum} - importeTotalFacturas: ${importeTotalFacturas} - idProcRefinanciacion: ${idProcRefinanciacion} - currentProc: ${currentProc}`);
            log.debug(`996.`, `${proceso} - record: ${JSON.stringify(record)}`);

            if (!isEmpty(importeTotalFacturas) && importeTotalFacturas > 0.00) {
                let qtyLetraDet = record.getLineCount({
                    sublistId: idSublistLetras
                });

                log.debug(`1004.`, `${proceso} - qtyLetraDet: ${qtyLetraDet}`);

                if (qtyLetraDet > 0) {
                    //CANTIDAD LETRAS A EMITIR
                    fieldId = `custrecord_ptly_letra_ren_ref_num_letras`;
                    let qtyCantLetrasEmitir = record.getValue({
                        fieldId: fieldId
                    });
                    log.debug(`1013.`, `${proceso} - qtyCantLetrasEmitir: ${qtyCantLetrasEmitir}`);

                    if (currentProc == idProcRefinanciacion)
                        fieldId = `custrecord_ptly_letra_ren_ref_letras_bk`;
                    else
                        fieldId = `custrecord_ptly_letra_ren_ref_letras`;

                    //CANTIDAD DE LETRAS DETALLE
                    let arrLetrasRenRef = record.getValue({
                        fieldId: fieldId
                    });

                    log.debug(`1025.`, `${proceso} - arrLetrasRenRef: ${arrLetrasRenRef}`);
                    if (!isEmpty(arrLetrasRenRef)) {
                        if (arrLetrasRenRef.length > 0) {
                            let qtyLetrasProcesar = arrLetrasRenRef.length;
                            qtyCantLetrasEmitir = parseInt(qtyCantLetrasEmitir) * parseInt(qtyLetrasProcesar);
                            log.debug(`1032.`, `${proceso} - qtyCantLetrasEmitir: ${qtyCantLetrasEmitir}`);
                        }
                    }

                    if (qtyCantLetrasEmitir != qtyLetraDet) {
                        fieldId = `custrecord_ptly_letra_ren_ref_num_letras`;
                        let label = nlapiGetFieldLabel(fieldId);

                        let myMsg = {
                            title: `Información`,
                            message: `La cantidad de letras a generar debe ser igual al valor del campo "${label}" por la cantidad de letras seleccionadas para procesar, por favor revisar y ajustar.`,
                        };
                        dialog.alert(myMsg);

                        return false;
                    }
                    else {
                        for (let j = 0; j < qtyLetraDet; j++) {
                            record.selectLine({
                                sublistId: idSublistLetras,
                                line: j
                            });

                            fieldId = `custrecord_ptly_letra_ren_ref_d_amt_disp`;
                            let importe = record.getCurrentSublistValue({
                                sublistId: idSublistLetras,
                                fieldId: fieldId
                            });

                            log.debug(`1064.`, `${proceso} - j-indice: ${j} - importe: ${importe} - importeTotalFacturasSum: ${importeTotalFacturasSum}`);

                            importeTotalFacturasSum = (parseFloat(importeTotalFacturasSum, 10) + parseFloat(importe, 10)).toFixed(2);
                        }
                        log.debug(`1068.`, `${proceso} - importeTotalFacturasSum: ${importeTotalFacturasSum}`);
                        if (importeTotalFacturas != importeTotalFacturasSum) {
                            fieldId = `custrecord_ptly_letra_ren_ref_imp_rr`;
                            let label = nlapiGetFieldLabel(fieldId);

                            let myMsg = {
                                title: `Información`,
                                message: `El valor del campo "${label}" debe ser igual la suma de los importes de "Detalle", por favor revisar y ajustar.`,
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
            buscar: buscar,
            calcular: calcular,
            fieldChanged: fieldChanged,
            saveRecord: saveRecord
        };

    });