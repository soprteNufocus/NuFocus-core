/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
define([`N/currentRecord`, 'N/ui/message', `N/ui/dialog`, `N/search`, `N/format`],

function(currentRecord, message, dialog, search, format) {
    
 
	let buscarLetras = () => {

        const proceso = `Buscar: `;
        const idSublist = `custpage_sublistletras`;
        let fieldId = ``;
        let record = currentRecord.get();
        let esOneworld = false;
        let subsidiary = null;
        let config = getConfig();
        let configSubsidiary = [];
        let myMsg = null;

        log.debug(`22.`,`config: ${JSON.stringify(config)} - configSubsidiary: ${JSON.stringify(configSubsidiary)}`);

        //SUBSIDIARIA
        fieldId = `custrecord_ptly_letra_pp_canje_subsidiar`;
        subsidiary = record.getValue({
            fieldId: fieldId
        });
        log.debug(`29`,`subsidiary: ${subsidiary}`);

        //SI EL CAMPO SUBSIDIARIA TIENE VALOR
        if (!isEmpty(subsidiary))
        {
            let result = config.filter(element => element.idSubsidiaria == subsidiary);
            if (result.length > 0)
            {
                configSubsidiary = result;
            }
            else
            {
                let myMsg = {
                    title: `Información`,
                    message: `No existe configuración asociada a la subsidiaria seleccionada, por favor revisar y ajustar en caso de ser necesario`,
                };
                dialog.alert(myMsg);    
                return false;
            }
        }
        else
        {
            configSubsidiary = config;
        }

        if (configSubsidiary.length > 0)
        {
            if (!configSubsidiary[0].habLetrasCpras)
            {
                let myMsg = {
                    title: `Información`,
                    message: `El modulo de Letras Por Pagar no se encuentra activo para la subsidiaria seleccionada, por favor revisar y ajustar en caso de ser necesario`,
                };
                dialog.alert(myMsg);    
                return false;
            }
            else
            {
                esOneworld = configSubsidiary[0].esOneworld
            }
        }
        log.debug(`70.`,`configSubsidiary: ${JSON.stringify(configSubsidiary)} - esOneworld: ${esOneworld}`);

        if (esOneworld)
        {
            //SUBSIDIARIA
            fieldId = `custrecord_ptly_letra_pp_ren_ref_subsid`;
            subsidiary = record.getValue({
                fieldId: fieldId
            });

            if (isEmpty(subsidiary))
            {
                isMandatory(proceso, fieldId);
                return false;
            }
        }
        
        //PROVEEDOR
        fieldId = `custrecord_ptly_letra_pp_ren_ref_prov`;
        let vendor = record.getValue({
            fieldId: fieldId
        });

        if (isEmpty(vendor))
        {
            isMandatory(proceso, fieldId);
            return false;
        }

        //MONEDA
        fieldId = `custrecord_ptly_letra_pp_ren_ref_moneda`;
        let currency = record.getValue({
            fieldId: fieldId
        });

        if (isEmpty(currency))
        {
            isMandatory(proceso, fieldId);
            return false;
        }

        //FECHA DESDE
        fieldId = `custrecord_ptly_letra_pp_ren_ref_fecha_d`;
        let fromDate = record.getText({
            fieldId: fieldId
        });

        if (isEmpty(fromDate))
        {
            isMandatory(record, fieldId);
            return false;
        }

        //FECHA HASTA
        fieldId = `custrecord_ptly_letra_pp_ren_ref_fecha_h`;
        let endDate = record.getText({
            fieldId: fieldId
        });

        if (isEmpty(endDate))
        {
            isMandatory(proceso, fieldId);
            return false;
        }

        //PROCESO
        fieldId = `custrecord_ptly_letra_pp_ren_ref_operac`;
        let idProceso = record.getValue({
            fieldId: fieldId
        });

        if (isEmpty(idProceso))
        {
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

        log.debug(`168`,`${proceso} - subsidiary: ${subsidiary} - vendor: ${vendor} - currency: ${currency} - fromDate: ${fromDate} - endDate: ${endDate}`);

        let resultadoLP = getLetrasPendientes(subsidiary, vendor, currency, idProceso);
        let letrasPendProc = [];

        log.debug(`173`,`${proceso} - resultadoLP: ${JSON.stringify(resultadoLP)}`);

        if (resultadoLP.length > 0)
        {
            letrasPendProc = resultadoLP.toString().split(",");
        }

        //LETRAS / ND
        fieldId = `custrecord_ptly_letra_pp_ren_ref_letr_nd`;
        let letrasNd = record.getValue({
            fieldId: fieldId
        });
        let arrayLetNdSel = [];

        if (!isEmpty(letrasNd.toString()))
        {
            log.debug(`189.`,`${proceso} - letrasNd: ${letrasNd} - arrayLetNdSel: ${JSON.stringify(arrayLetNdSel)} - letrasPendProc: ${JSON.stringify(letrasPendProc)}`);
            arrayLetNdSel = letrasNd.toString().split(`,`);
            log.debug(`191.`,`${proceso} - letrasNd: ${letrasNd} - arrayLetNdSel: ${JSON.stringify(arrayLetNdSel)} - letrasPendProc: ${JSON.stringify(letrasPendProc)}`);
            for (let i=0; i < arrayLetNdSel.length; i++)
            {
                let result = letrasPendProc.filter(element => element != arrayLetNdSel[i]);
                log.debug(`195.`,`${proceso} - result: ${JSON.stringify(result)}`);
                if (result.length > 0)
                    letrasPendProc = result;
                else
                    letrasPendProc = [];
            }
            log.debug(`201.`,`${proceso} - letrasNd: ${letrasNd} - arrayLetNdSel: ${JSON.stringify(arrayLetNdSel)} - letrasPendProc: ${JSON.stringify(letrasPendProc)}`);
        }

        let data = loadLetras(subsidiary, vendor, currency, fromDate, endDate, letrasPendProc, idProceso, idProcRenovacion, idProcRefinanciacion);
        let dataBKP =  data;
        log.debug(`206`,`data: ${JSON.stringify(data)}`);
        log.debug(`207`,`dataBKP: ${JSON.stringify(dataBKP)}`);

        let data2 = loadLetrasWPayment(data, idProceso, idProcRenovacion, idProcRefinanciacion);
        log.debug(`210`,`data2: ${JSON.stringify(data2)}`);

        let arrLetrasCP = [];
        let dataFinal = [];

        //SE AGRUPAN LAS LETRAS CON Y SIN PAGO
        if (data2.length > 0)
        {
            for (let j = 0; j < data2.length; j++)
            {
                //ID CON PAGOS
                let result = data.filter(element => element.id == data2[j].idLetraBill);
                if (result.length > 0)
                {
                    arrLetrasCP.push(data2[j].idLetraBill);
                }
            }

            for (let k = 0; k < arrLetrasCP.length; k++)
            {
                //SIN PAGOS
                let result2 = data.filter(element => element.id != arrLetrasCP[k]);
                if (result2.length > 0)
                {
                    data = result2;

                }
                dataFinal = data;
            }

            log.debug(`240`, `arrLetrasCP: ${JSON.stringify(arrLetrasCP)} - dataFinal: ${JSON.stringify(dataFinal)}`);

            if (arrLetrasCP.length > 0)
            {
                let data3 = loadPaymentDetail(arrLetrasCP, idProceso, idProcRenovacion, idProcRefinanciacion);
                log.debug(`245`,`data3: ${JSON.stringify(data3)}`);

                for (let k = 0; k < data3.length; k++)
                {
                    let result3 = dataBKP.filter(element => element.id == data3[k].idLetraBill);
                    log.debug(`250`, `result3: ${JSON.stringify(result3)}`);
                    if (result3.length > 0)
                    {
                        let amountLetraDisp = result3[0].amountDisponible;
                        let amountPendiente = data3[k].amountPend;
                        let coeficiente = parseFloat(amountPendiente,10) / parseFloat(amountLetraDisp,10);
                        log.debug(`256`, `ID LETRA: ${result3[0].id} - amountLetraDisp: ${amountLetraDisp} - amountPendiente: ${amountPendiente} - coeficiente: ${coeficiente}`);
                        let amountDisponible = amountPendiente;
                        let amountRet = parseFloat(result3[0].amountRet,10) * parseFloat(coeficiente,10);

                        let objLetra = {
                            id: result3[0].id,
                            tranid: result3[0].tranid,
                            trandate: result3[0].trandate,
                            duedate: result3[0].duedate,
                            amount: result3[0].amount,
                            amountDisponible: amountDisponible,
                            amountRet: amountRet,
                            letras: ``,
                            recordtype: ``
                        };

                        dataFinal.push(objLetra);
                    }
                }
                log.debug(`275`, `dataFinal: ${JSON.stringify(dataFinal)}`);
            }
        }
        else
        {
            dataFinal = data;
        }

        let qtyInvoices = record.getLineCount({
            sublistId: idSublist
        });
        log.debug(`286`,`${proceso} - qtyInvoices: ${qtyInvoices} - dataFinal: ${JSON.stringify(dataFinal)}`);

        //SE LIMPIA SUBLISTA
        for (let i = qtyInvoices; i > 0; i--)
        {
            record.removeLine({
                sublistId: idSublist,
                line: 0,
                ignoreRecalc: false
            });
        }

        if (dataFinal.length > 0)
        {
            let myMsg = message.create({
                title: `Información`,
                message: `Por favor dirijase la solapa "Listado Letras" para ver los resultados`,
                type: message.Type.INFORMATION,
            });
            myMsg.show({
                duration: 4000
            });
            
            for (let j = 0; !isEmpty(dataFinal) && j < dataFinal.length; j++)
            {   
                record.setCurrentSublistValue({
                    sublistId: idSublist,
                    fieldId: `custrecord_checkbox`,
                    value: false,
                    ignoreFieldChange: false
                });

                record.setCurrentSublistValue({
                    sublistId: idSublist,
                    fieldId: `custrecord_id`,
                    value: dataFinal[j].id,
                    ignoreFieldChange: false
                });

                record.setCurrentSublistValue({
                    sublistId: idSublist,
                    fieldId: `custrecord_tranid`,
                    value: dataFinal[j].tranid,
                    ignoreFieldChange: false
                });

                record.setCurrentSublistValue({
                    sublistId: idSublist,
                    fieldId: `custrecord_date`,
                    value: dataFinal[j].trandate,
                    ignoreFieldChange: false
                });

                record.setCurrentSublistValue({
                    sublistId: idSublist,
                    fieldId: `custrecord_duedate`,
                    value: dataFinal[j].duedate,
                    ignoreFieldChange: false
                });

                record.setCurrentSublistValue({
                    sublistId: idSublist,
                    fieldId: `custrecord_monto_letra`,
                    value: dataFinal[j].amount,
                    ignoreFieldChange: false
                });

                record.setCurrentSublistValue({
                    sublistId: idSublist,
                    fieldId: `custrecord_monto_disp`,
                    value: dataFinal[j].amountDisponible,
                    ignoreFieldChange: false
                });

                record.setCurrentSublistValue({
                    sublistId: idSublist,
                    fieldId: `custrecord_monto_ret`,
                    value: dataFinal[j].amountRet,
                    ignoreFieldChange: false
                });

                record.setCurrentSublistValue({
                    sublistId: idSublist,
                    fieldId: `custrecord_letras`,
                    value: dataFinal[j].letras,
                    ignoreFieldChange: false
                });

                record.setCurrentSublistValue({
                    sublistId: idSublist,
                    fieldId: `custrecord_recordtype`,
                    value: dataFinal[j].recordtype,
                    ignoreFieldChange: false
                });

                record.commitLine({ sublistId: idSublist });   
            }
        }
        else
        {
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

	let calcularLetras = () => {

        const proceso = `Calcular: `;
        const idSublist = `custpage_sublistletras`;
        const idSublistLetras = `recmachcustrecord_ptly_letra_pp_ren_ref_d_rr_id`;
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
        let pendingAmountSumRet = 0.00;
        let pendingAmountSumRetND = 0.00;
        let qtyLetrasSelc = 0;
        let arrLetrasGen = [];
        let letrasSum = 0.00;
        let letrasRetSum = 0.00;
        let arrayLetrasSum = [];
       
        //VENCIMIENTO 1ERA LETRA
        fieldId = `custrecord_ptly_letra_pp_ren_ref_ven_1er`;
        let vto1eraLetra = record.getValue({
            fieldId: fieldId
        });

        if (isEmpty(vto1eraLetra))
        {
            isMandatory(proceso, fieldId);
            return false;
        }

        //TERMINOS
        fieldId = `custrecord_ptly_letra_pp_ren_ref_term`;
        let terms = record.getValue({
            fieldId: fieldId
        });

        fieldId = `custrecord_ptly_letra_pp_ren_ref_term_di`;
        let termsDias = record.getValue({
            fieldId: fieldId
        });

        if (isEmpty(terms) || isEmpty(termsDias))
        {
            isMandatory(proceso, fieldId);
            return false;
        }

        //PROCESO
        fieldId = `custrecord_ptly_letra_pp_ren_ref_operac`;
        let idProceso = record.getValue({
            fieldId: fieldId
        });

        if (isEmpty(idProceso))
        {
            isMandatory(proceso, fieldId);
            return false;
        }

        //CANTIDAD LETRAS A EMITIR
        fieldId = `custrecord_ptly_letra_pp_ren_ref_num_let`;
        let qtyLetras = record.getValue({
            fieldId: fieldId
        });

        if (isEmpty(qtyLetras))
        {
            isMandatory(proceso, fieldId);
            return false;
        }

        //ID PROCESO RENOVACION
        fieldId = `custpage_idprocrenovacion`;
        let idProcesoRenovacion = record.getValue({
            fieldId: fieldId
        });

        //ID PROCESO REFINANCIACION
        /*fieldId = `custpage_idprocrefinanciacion`;
        let idProcesoRefinanciacion = record.getValue({
            fieldId: fieldId
        });*/

        let qtyInvoices = record.getLineCount({
            sublistId: idSublist
        });

        log.debug(`488`,`${proceso} - qtyInvoices: ${qtyInvoices}`);

        if (qtyInvoices > 0)
        {
            let i = 0;
            for (i = 0; i < qtyInvoices; i++)
            {
                record.selectLine({
                    sublistId: idSublist,
                    line: i
                });

                let apply = record.getCurrentSublistValue({
                    sublistId: idSublist,
                    fieldId: `custrecord_checkbox`
                });

                log.debug(`505`,`${proceso} - indice: ${i} - apply: ${apply} - pendingAmountSum: ${pendingAmountSum}`);

                if (apply)
                {
                    let id = record.getCurrentSublistValue({
                        sublistId: idSublist,
                        fieldId: `custrecord_id`
                    });

                    log.debug(`514`,`${proceso} - indice: ${i} - id: ${id}`);
                    
                    let pendingAmount = record.getCurrentSublistValue({
                        sublistId: idSublist,
                        fieldId: `custrecord_monto_disp`
                    });

                    let pendingAmountRet = record.getCurrentSublistValue({
                        sublistId: idSublist,
                        fieldId: `custrecord_monto_ret`
                    });

                    let rectype = record.getCurrentSublistValue({
                        sublistId: idSublist,
                        fieldId: `custrecord_recordtype`
                    });

                    log.debug(`531`,`${proceso} - indice: ${i} - pendingAmount: ${pendingAmount} - rectype: ${rectype}`);

                    pendingAmountSum = parseFloat(pendingAmountSum,10) + parseFloat(pendingAmount,10);
                    
                    if (rectype != `vendorbill`)
                    {
                        pendingAmountSumLetras = parseFloat(pendingAmountSumLetras,10) + parseFloat(pendingAmount,10);
                        pendingAmountSumRet = parseFloat(pendingAmountSumRet,10) + parseFloat(pendingAmountRet,10);
                    }
                    else
                    {
                        pendingAmountSumND = parseFloat(pendingAmountSumND,10) + parseFloat(pendingAmount,10);
                        pendingAmountSumRetND = parseFloat(pendingAmountSumRetND,10) + parseFloat(pendingAmountRet,10);
                    }

                    if (rectype != `vendorbill`)
                    {
                        qtyLetrasSelc = parseInt(1) + parseInt(qtyLetrasSelc);
                        arrayLetrasBKP.push(id)
                    }
                    else
                    {
                        arrayNDBKP.push(id);
                    }
                    arrayLetrasND.push(id);

                    let objLetras = { id: id, rectype: rectype, pendingAmount: pendingAmount};
                    arrayLetras.push(objLetras);
                    log.debug(`559`,`${proceso} - arrayLetrasND: ${JSON.stringify(arrayLetrasND)}`);
                    log.debug(`560`,`${proceso} - arrayLetras: ${JSON.stringify(arrayLetras)}`);
                }
            }

            log.debug(`564`,`${proceso} - qtyInvoices: ${qtyInvoices}`);
            log.debug(`565`,`${proceso} - pendingAmountSum: ${pendingAmountSum} - pendingAmountSumLetras: ${pendingAmountSumLetras} - pendingAmountSumRet: ${pendingAmountSumRet} - pendingAmountSumND: ${pendingAmountSumND} - pendingAmountSumRetND: ${pendingAmountSumRetND}`);

            if (arrayLetrasND.length > 0 && pendingAmountSum > 0.00 && i == qtyInvoices)
            {
                arrayIdInvoice = [];
                let lastDate = null;
                let impTotal = parseFloat(pendingAmountSumRet,10) + parseFloat(pendingAmountSum,10);

                record.setValue({
                    fieldId: `custrecord_ptly_letra_pp_ren_ref_imp_rr`,
                    value: impTotal
                });

                record.setValue({
                    fieldId: `custrecord_ptly_letra_pp_ren_ref_imp_let`,
                    value: pendingAmountSumLetras
                });

                record.setValue({
                    fieldId: `custrecord_ptly_letra_pp_ren_ref_imp_nd`,
                    value: pendingAmountSumND
                });

                record.setValue({
                    fieldId: `custrecord_ptly_letra_pp_ren_ref_letr_nd`,
                    value: arrayLetrasND
                });

                record.setValue({
                    fieldId: `custrecord_ptly_letra_pp_ren_ref_letr_bk`,
                    value: arrayLetrasBKP
                });

                record.setValue({
                    fieldId: `custrecord_ptly_letra_pp_ren_ref_nd_bkp`,
                    value: arrayNDBKP
                });

                qtyLetras = parseInt(qtyLetras) * parseInt(qtyLetrasSelc);
                let letraAmount = (parseFloat(pendingAmountSum,10) / parseInt(qtyLetras)).toFixed(2);
                let letraAmountRet = 0.00;

                if (!isEmpty(pendingAmountSumRet) && pendingAmountSumRet > 0.00)
                    letraAmountRet = (parseFloat(pendingAmountSumRet,10) / parseInt(qtyLetras)).toFixed(2);

                if (qtyLetras > 0)
                {
                    let qtyLetraDet = record.getLineCount({
                        sublistId: idSublistLetras
                    });
                    log.debug(`615.`,`${proceso} - qtyLetraDet: ${qtyLetraDet}`);

                    for (let k = qtyLetraDet; k > 0; k--)
                    {
                        record.removeLine({
                            sublistId: idSublistLetras,
                            line: 0,
                            ignoreRecalc: false
                        });
                    }
                }

                fieldId = `custrecord_ptly_letra_pp_ren_ref_letr_nd`;
                let arrLetrasRenRef = record.getValue({
                    fieldId: fieldId
                });

                log.debug(`632.`,`${proceso} - arrLetrasRenRef: ${arrLetrasRenRef}`);

                if (!isEmpty(arrLetrasRenRef))
                {
                    if (arrLetrasRenRef.length > 0)
                    {
                        let arrLetrasRenRefId = arrLetrasRenRef.toString().split(",");
                        fieldId = `custrecord_ptly_letra_pp_ren_ref_num_let`;
                        let qtyLetrasAux = record.getValue({
                            fieldId: fieldId
                        });
                        for (let l = 0; l < arrLetrasRenRefId.length; l++)
                        {
                            for (let m = 0; m < qtyLetrasAux; m++)
                            {

                                let result = arrayLetras.filter(element => (element.id == arrLetrasRenRefId[l] && element.rectype != `vendorbill`));

                                if (result.length > 0)
                                {
                                    let orden = parseInt(m) + parseInt(1);
                                    let obj = { idLetraOrigen: arrLetrasRenRefId[l],  letraAmount: letraAmount, letraAmountRet: letraAmountRet, orden: orden, rectype: result[0].rectype, importeLetra: result[0].pendingAmount };
                                    arrLetrasGen.push(obj)
                                }
                            }
                        }
                    }
                }

                log.debug(`661.`,` ${proceso} - arrLetrasGen: ${JSON.stringify(arrLetrasGen)}`);
                for (let j = 0; j < arrLetrasGen.length; j++)
                {   
                    if (arrLetrasGen[j].rectype != `vendorbill`)
                    {
                        let importeLetra = arrLetrasGen[j].letraAmount;
                        let importeRetLetra = arrLetrasGen[j].letraAmountRet;
                        letrasSum = parseFloat(letrasSum,) + parseFloat(importeLetra,10);
                        letrasRetSum = parseFloat(letrasRetSum,) + parseFloat(importeRetLetra,10);

                        if (j == (arrLetrasGen.length - 1))
                        {
                            importeLetra = parseFloat(pendingAmountSum,10) - parseFloat(letrasSum,10) + parseFloat(importeLetra,10);
                            importeRetLetra = parseFloat(pendingAmountSumRet,10) - parseFloat(letrasRetSum,10) + parseFloat(importeRetLetra,10);
                        }

                        let newDate = null;
                        if (j > 0)
                        {
                            newDate = sumarDias(lastDate, termsDias);
                        }
                        else
                        {
                            newDate = vto1eraLetra;
                        }

                        record.selectLine({
                            sublistId: idSublistLetras,
                            line: j
                        });

                        record.setCurrentSublistValue({
                            sublistId: idSublistLetras,
                            fieldId: `custrecord_ptly_letra_pp_ren_ref_let_ori`,
                            value: arrLetrasGen[j].idLetraOrigen
                        });

                        let tranid = record.getCurrentSublistText({
                            sublistId: idSublistLetras,
                            fieldId: `custrecord_ptly_letra_pp_ren_ref_let_ori`
                        });

                        if (idProceso == idProcesoRenovacion)
                        {
                            let numero = tranid.toString().split(`#`);
                            let numeroAux = `${numero[1]}-${arrLetrasGen[j].orden}`;
                            record.setCurrentSublistValue({
                                sublistId: idSublistLetras,
                                fieldId: `custrecord_ptly_letra_pp_ren_ref_d_nro`,
                                value: numeroAux
                            });
                        }
                        
                        record.setCurrentSublistValue({
                            sublistId: idSublistLetras,
                            fieldId: `custrecord_ptly_letra_pp_ren_ref_d_ord`,
                            value: arrLetrasGen[j].orden
                        });

                        record.setCurrentSublistValue({
                            sublistId: idSublistLetras,
                            fieldId: `custrecord_ptly_letra_pp_ren_ref_d_f_ven`,
                            value: newDate
                        });

                        record.setCurrentSublistValue({
                            sublistId: idSublistLetras,
                            fieldId: `custrecord_ptly_letra_pp_ren_ref_d_monto`,
                            value: importeLetra
                        });

                        record.setCurrentSublistValue({
                            sublistId: idSublistLetras,
                            fieldId: `custrecord_ptly_letra_pp_ren_ref_d_mret`,
                            value: importeRetLetra
                        });
                        
                        record.commitLine({
                            sublistId: idSublistLetras
                        });

                        lastDate = newDate;

                        if (pendingAmountSumND <= 0)
                        {
                            let resultFilter = arrayLetrasSum.filter(element => element.idLetra == arrLetrasGen[j].idLetraOrigen);
                            log.debug(`747`, `j: ${j} - resultFilter: ${JSON.stringify(resultFilter)} - resultFilter.length: ${resultFilter.length}`);
                            if (resultFilter.length == 0)
                            {
                                let result = 0.00;
                                result = parseFloat(arrLetrasGen[j].importeLetra,10) - parseFloat(importeLetra,10);
                                let objeto = { idLetra: arrLetrasGen[j].idLetraOrigen, montoLetraOriginal: arrLetrasGen[j].importeLetra, importeLetraNueva: result.toFixed(2), indiceKey: j };
                                arrayLetrasSum.push(objeto);
                            }
                            else
                            {
                                for (let n = 0; n < arrayLetrasSum.length; n++)
                                {
                                    if (arrayLetrasSum[n].idLetra == arrLetrasGen[j].idLetraOrigen)
                                    {
                                        let result = parseFloat(arrayLetrasSum[n].importeLetraNueva,10) - parseFloat(importeLetra,10);
                                        arrayLetrasSum[n].importeLetraNueva = result.toFixed(2);
                                        arrayLetrasSum[n].indiceKey = j;
                                    }
                                }
                            }
                        }
                    }
                }//END FOR
                log.debug(`774`, `arrayLetrasSum: ${JSON.stringify(arrayLetrasSum)}`);

                if (arrayLetrasSum.length > 0)
                {
                    qtyFacturasDet = record.getLineCount({
                        sublistId: idSublistLetras
                    });

                    //SE RECORRE NUEVAMENTE SUBLISTA DE LETRAS PARA ACTUALIZAR IMPORTES DE LETRAS Y RETENCIONES
                    for (let j = 0; j < qtyFacturasDet; j++)
                    {
                        let montoAjuste = 0.00

                        let result = arrayLetrasSum.filter(element => element.indiceKey == j && element.importeLetraNueva != 0.00);
                        log.debug(`787`, `j: ${j} - result: ${JSON.stringify(result)}`);
                        if (result.length > 0)
                        {
                            record.selectLine({
                                sublistId: idSublistLetras,
                                line: j
                            });

                            //IMPORTE LETRA (ACTUAL)
                            montoAjuste = record.getCurrentSublistValue({
                                sublistId: idSublistLetras,
                                fieldId: 'custrecord_ptly_letra_pp_ren_ref_d_monto'
                            });
                            log.debug(`800`, `j: ${j} - montoAjuste: ${montoAjuste}`);
                            montoAjuste = parseFloat(montoAjuste,10) + parseFloat(result[0].importeLetraNueva,10);
                            log.debug(`802`, `j: ${j} - montoAjuste: ${montoAjuste}`);

                            //IMPORTE LETRA (NUEVO)
                            record.setCurrentSublistValue({
                                sublistId: idSublistLetras,
                                fieldId: 'custrecord_ptly_letra_pp_ren_ref_d_monto',
                                value: montoAjuste
                            });

                            record.commitLine({
                                sublistId: idSublistLetras
                            });
                        }
                    }//END FOR
                }
            }
            else
            {
                myMsg = {
                    title: `Información`,
                    message: `Debe seleccionar al menos una letra para calcular letras`,
                };
                dialog.alert(myMsg);
            }
        }
        else
        {
            myMsg = {
                title: `Información`,
                message: `Debe seleccionar al menos una letra para calcular letras`,
            };
            dialog.alert(myMsg);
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
   
    let loadLetras = (subsidiary, vendor, currency, fromDate, endDate, letrasPendProc, idProceso, idProcRenovacion, idProcRefinanciacion) => {
        
        log.debug(`797`,`subsidiary: ${subsidiary} - vendor: ${vendor} - currency: ${currency} - fromDate: ${fromDate} - endDate: ${endDate} - idProceso: ${idProceso} - idProcRenovacion: ${idProcRenovacion} - idProcRefinanciacion: ${idProcRefinanciacion} - letrasPendProc: ${JSON.stringify(letrasPendProc)}`);

        let arrayLetras = [];
        let arrayLetrasId = [];
        let idSaveSearch = ``;

        try
        {
            if (idProceso == idProcRenovacion)
                idSaveSearch = `customsearch_ptly_letrapp_canjeada`;

            if (idProceso == idProcRefinanciacion)
                idSaveSearch = `customsearch_ptly_letrapp_canjeada_venc`;

            let saveSearch = search.load({
                id: idSaveSearch
            });

            if (!isEmpty(subsidiary))
            {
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
                values: vendor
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

            if (letrasPendProc.length > 0)
            {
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
    
                if (!isEmpty(resultado) && resultado.length > 0)
                {
                    if (rangoInicial==0) completeResultSet = resultado;
                    else completeResultSet = completeResultSet.concat(resultado);
                }
                resultIndex = resultIndex + resultStep;
            } while (!isEmpty(resultado) && resultado.length > 0)
            rangoInicial = rangoInicial + resultStep;
    
            for (let i=0; !isEmpty(completeResultSet) && i < completeResultSet.length; i++)
            {
                let objLetra = {};
                objLetra.id = completeResultSet[i].getValue({name: resultSearch.columns[0]});
                objLetra.tranid = completeResultSet[i].getValue({name: resultSearch.columns[1]});
                objLetra.trandate = completeResultSet[i].getValue({name: resultSearch.columns[2]});
                objLetra.duedate = completeResultSet[i].getValue({name: resultSearch.columns[3]});
                objLetra.amount = completeResultSet[i].getValue({name: resultSearch.columns[4]});
                objLetra.amountDisponible = completeResultSet[i].getValue({name: resultSearch.columns[5]});
                objLetra.amountRet = completeResultSet[i].getValue({name: resultSearch.columns[6]});
                objLetra.letras = ``;
                objLetra.recordtype = ``;
                arrayLetras.push(objLetra);
                arrayLetrasId.push(objLetra.id);
            }

            if (arrayLetras.length > 0 && arrayLetrasId.length > 0 && idProceso == idProcRefinanciacion)
            {
                try
                {
                    let idSaveSearch = `customsearch_ptly_letras_pp_nd`;
        
                    let saveSearch = search.load({
                        id: idSaveSearch
                    });
                    log.debug(`910`,`arrayLetrasId: ${JSON.stringify(arrayLetrasId)}`);
                    let filtroLetras = search.createFilter({
                        name: `custbody_ptly_letra_pp_relacionada_tr`,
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
            
                        if (!isEmpty(resultado) && resultado.length > 0)
                        {
                            if (rangoInicial==0) completeResultSet = resultado;
                            else completeResultSet = completeResultSet.concat(resultado);
                        }
                        resultIndex = resultIndex + resultStep;
                    } while (!isEmpty(resultado) && resultado.length > 0)
                    rangoInicial = rangoInicial + resultStep;
            
                    for (let i=0; !isEmpty(completeResultSet) && i < completeResultSet.length; i++)
                    {
                        let objND = {};
                        objND.id = completeResultSet[i].getValue({name: resultSearch.columns[0]});
                        objND.tranid = completeResultSet[i].getValue({name: resultSearch.columns[2]});
                        objND.trandate = completeResultSet[i].getValue({name: resultSearch.columns[1]});
                        objND.duedate = ``;
                        objND.amount = completeResultSet[i].getValue({name: resultSearch.columns[17]});
                        objND.amountDisponible = completeResultSet[i].getValue({name: resultSearch.columns[3]});
                        objND.amountRet = `0.00`;
                        objND.letras = completeResultSet[i].getValue({name: resultSearch.columns[15]});
                        objND.recordtype = completeResultSet[i].getValue({name: resultSearch.columns[16]});
                        arrayLetras.push(objND);
                    }
                    
                    return arrayLetras;
                }
                catch(e)
                {
                    log.error(`959.`,`Excepcion en function loadLetras - Detalles: ${JSON.stringify(e)}`);
                    return arrayND;
                }
            }
            
            return arrayLetras;
        }
        catch(e)
        {
            log.error(`968.`,`Excepcion en function loadLetras - Detalles: ${JSON.stringify(e)}`);
            return arrayLetras;
        }
    }

    let loadLetrasWPayment = (params, idProceso, idProcRenovacion, idProcRefinanciacion) => {
        
        log.debug(`975`,`params: ${JSON.stringify(params)} - idProceso: ${idProceso} - idProcRenovacion: ${idProcRenovacion} - idProcRefinanciacion: ${idProcRefinanciacion}`);

        let arrayLetras = [];
        let arrayLetrasId = [];
        let idSaveSearch = ``;
        let arrayId = [];

        try
        {
            for (let i = 0; i < params.length; i++)
            {
                arrayId.push(params[i].id);
            }
            log.debug(`988`,`arrayId: ${JSON.stringify(arrayId)}`);

            if (arrayId.length > 0)
            {
                if (idProceso == idProcRenovacion)
                    idSaveSearch = `customsearch_ptly_letrapp_canjeada_wpay`;

                if (idProceso == idProcRefinanciacion)
                    idSaveSearch = `customsearch_ptly_letrapp_canjeada_wpay`;

                let saveSearch = search.load({
                    id: idSaveSearch
                });

                let filtroID = search.createFilter({
                    name: `internalid`,
                    operator: search.Operator.ANYOF,
                    values: arrayId
                });
                saveSearch.filters.push(filtroID);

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
        
                    if (!isEmpty(resultado) && resultado.length > 0)
                    {
                        if (rangoInicial==0) completeResultSet = resultado;
                        else completeResultSet = completeResultSet.concat(resultado);
                    }
                    resultIndex = resultIndex + resultStep;
                } while (!isEmpty(resultado) && resultado.length > 0)
                rangoInicial = rangoInicial + resultStep;
        
                for (let i=0; !isEmpty(completeResultSet) && i < completeResultSet.length; i++)
                {
                    let objLetra = {};
                    objLetra.idLetraBill = completeResultSet[i].getValue({name: resultSearch.columns[0]});
                    objLetra.idPayment = completeResultSet[i].getValue({name: resultSearch.columns[13]});
                    arrayLetras.push(objLetra);
                    arrayLetrasId.push(objLetra.id);
                }
                
                return arrayLetras;
            }
        }
        catch(e)
        {
            log.error(`1045.`,`Excepcion en function loadLetrasWPayment - Detalles: ${JSON.stringify(e)}`);
            return arrayLetras;
        }
    }

    let loadPaymentDetail = (arrayId, idProceso, idProcRenovacion, idProcRefinanciacion) => {
        
        log.debug(`1052`,`arrayId: ${JSON.stringify(arrayId)} - idProceso: ${idProceso} - idProcRenovacion: ${idProcRenovacion} - idProcRefinanciacion: ${idProcRefinanciacion}`);

        let arrayLetras = [];
        let idSaveSearch = ``;

        try
        {
            idSaveSearch = `customsearch_ptly_letrapp_canjeada_pay_d`;

            let saveSearch = search.load({
                id: idSaveSearch
            });

            let filtroID = search.createFilter({
                name: `appliedtotransaction`,
                operator: search.Operator.ANYOF,
                values: arrayId
            });
            saveSearch.filters.push(filtroID);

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
    
                if (!isEmpty(resultado) && resultado.length > 0)
                {
                    if (rangoInicial==0) completeResultSet = resultado;
                    else completeResultSet = completeResultSet.concat(resultado);
                }
                resultIndex = resultIndex + resultStep;
            } while (!isEmpty(resultado) && resultado.length > 0)
            rangoInicial = rangoInicial + resultStep;
    
            for (let i=0; !isEmpty(completeResultSet) && i < completeResultSet.length; i++)
            {
                let objLetra = {};
                objLetra.idPayment = completeResultSet[i].getValue({name: resultSearch.columns[0]});
                objLetra.idLetraBill = completeResultSet[i].getValue({name: resultSearch.columns[1]});
                objLetra.amountPay = completeResultSet[i].getValue({name: resultSearch.columns[3]});
                objLetra.amountPend = completeResultSet[i].getValue({name: resultSearch.columns[4]});
                arrayLetras.push(objLetra);
            }
            
            return arrayLetras;
        }
        catch(e)
        {
            log.error(`1108.`,`Excepcion en function loadPaymentDetail - Detalles: ${JSON.stringify(e)}`);
            return arrayLetras;
        }
    }

    let getLetrasPendientes = (subsidiary ,vendor, currency, idProceso) => 
    {
       let arrayResult = [];
       log.debug(`1116.`,`subsidiary: ${subsidiary} - vendor: ${vendor} - currency: ${currency}`);
       try
       {
            let saveSearch = search.load({
                id: `customsearch_ptly_letra_pp_ren_ref_pen_g`
            });

            if (!isEmpty(subsidiary))
            {
                let filtroSubsidiary = search.createFilter({
                    name: `custrecord_ptly_letra_pp_ren_ref_subsid`,
                    operator: search.Operator.IS,
                    values: subsidiary
                });
                saveSearch.filters.push(filtroSubsidiary);
            }

            let filtroVendor = search.createFilter({
                name: `custrecord_ptly_letra_pp_ren_ref_prov`,
                operator: search.Operator.IS,
                values: vendor
            });
            saveSearch.filters.push(filtroVendor);

            let filtroCurrency = search.createFilter({
                name: `custrecord_ptly_letra_pp_ren_ref_moneda`,
                operator: search.Operator.IS,
                values: currency
            });
            saveSearch.filters.push(filtroCurrency);

            let filtroProceso = search.createFilter({
                name: `custrecord_ptly_letra_pp_ren_ref_operac`,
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
    
                if (!isEmpty(resultado) && resultado.length > 0)
                {
                    if (rangoInicial==0) completeResultSet = resultado;
                    else completeResultSet = completeResultSet.concat(resultado);
                }
                resultIndex = resultIndex + resultStep;
            } while (!isEmpty(resultado) && resultado.length > 0)
            rangoInicial = rangoInicial + resultStep;
    
            for (let i=0; !isEmpty(completeResultSet) && i < completeResultSet.length; i++)
            {
                arrayResult.push(completeResultSet[i].getValue({name: resultSearch.columns[1]}));
            }
           return arrayResult;
       }
       catch(e)
       {
           log.error(`1184.`,`Excepcion en function getLetrasPendientes - Detalles: ${JSON.stringify(e)}`);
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

        if (scriptContext.fieldId == 'custrecord_ptly_letra_pp_ren_ref_operac')
        {
            const proceso = `fieldChanged`;
            const idSublistLetras = `custpage_sublistletras`;
            const idSublistLetrasRT = `recmachcustrecord_ptly_letra_pp_ren_ref_d_rr_id`;

            log.debug(proceso,'INICIO');
            log.debug(proceso,'scriptContext: '+JSON.stringify(scriptContext)+' - scriptContext: '+ JSON.stringify(scriptContext));
            
            let record = scriptContext.currentRecord;
            let qtyLetraDet = record.getLineCount({
                sublistId: idSublistLetras
            });
            let qtyLetraDetRT = record.getLineCount({
                sublistId: idSublistLetrasRT
            });
            log.debug(proceso,`1219. qtyLetraDet: ${qtyLetraDet} - qtyLetraDetRT: ${qtyLetraDetRT}`);

            for (let k = qtyLetraDet; k > 0; k--)
            {
                record.removeLine({
                    sublistId: idSublistLetras,
                    line: 0,
                    ignoreRecalc: false
                });
            }

            for (let k = qtyLetraDetRT; k > 0; k--)
            {
                record.removeLine({
                    sublistId: idSublistLetrasRT,
                    line: 0,
                    ignoreRecalc: false
                });
            }

            record.setValue({
                fieldId: `custrecord_ptly_letra_pp_ren_ref_letr_bk`,
                value: ``
            });

            record.setValue({
                fieldId: `custrecord_ptly_letra_pp_ren_ref_letr_nd`,
                value: ``
            });
            
            log.debug(proceso,'FIN');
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
        const idSublistLetras = `recmachcustrecord_ptly_letra_pp_ren_ref_d_rr_id`;
        const record = scriptContext.currentRecord;
        
        let fieldId = `custrecord_ptly_letra_pp_ren_ref_imp_rr`;
        let importeTotalLetrasSum = 0.00;
        let importeTotalLetras = record.getValue({
            fieldId: fieldId
        });

        fieldId = `custpage_idprocrefinanciacion`;
        let idProcRefinanciacion = record.getValue({
            fieldId: fieldId
        });

        let currentProc = record.getValue({
            fieldId: `custrecord_ptly_letra_ren_ref_proc`
        });

        log.debug(`1283.`,`${proceso} - importeTotalLetrasSum: ${importeTotalLetrasSum} - importeTotalLetras: ${importeTotalLetras} - idProcRefinanciacion: ${idProcRefinanciacion} - currentProc: ${currentProc}`);
        log.debug(`1284`,`${proceso} - record: ${JSON.stringify(record)}`);

        if (!isEmpty(importeTotalLetras) && importeTotalLetras > 0.00)
        {
            let qtyLetraDet = record.getLineCount({
                sublistId: idSublistLetras
            });

            log.debug(`1292`,`${proceso} - qtyLetraDet: ${qtyLetraDet}`);

            if (qtyLetraDet > 0)
            {
                //CANTIDAD LETRAS A EMITIR
                fieldId = `custrecord_ptly_letra_pp_ren_ref_num_let`;
                let qtyCantLetrasEmitir = record.getValue({
                    fieldId: fieldId
                });
                log.debug(`1301.`,`${proceso} - qtyCantLetrasEmitir: ${qtyCantLetrasEmitir}`);

                if (currentProc == idProcRefinanciacion)
                    fieldId = `custrecord_ptly_letra_pp_ren_ref_letr_nd`;
                else
                    fieldId = `custrecord_ptly_letra_pp_ren_ref_letr_bk`;

                //CANTIDAD DE LETRAS DETALLE
                let arrLetrasRenRef = record.getValue({
                    fieldId: fieldId
                });

                log.debug(`1313.`,`${proceso} - arrLetrasRenRef: ${arrLetrasRenRef}`);
                if (!isEmpty(arrLetrasRenRef))
                {
                    if (arrLetrasRenRef.length > 0)
                    {
                        let qtyLetrasProcesar = arrLetrasRenRef.length;
                        qtyCantLetrasEmitir = parseInt(qtyCantLetrasEmitir) * parseInt(qtyLetrasProcesar);
                        log.debug(`1320.`,`${proceso} - qtyCantLetrasEmitir: ${qtyCantLetrasEmitir}`);
                    }
                }
                
                if (qtyCantLetrasEmitir != qtyLetraDet)
                {
                    fieldId = `custrecord_ptly_letra_pp_ren_ref_num_let`;
                    let label = nlapiGetFieldLabel(fieldId);
                    let myMsg = {
                        title: `Información`,
                        message: `La cantidad de letras a generar debe ser igual al valor del campo "${label}" por la cantidad de letras seleccionadas para procesar, por favor revisar y ajustar.`,
                    };
                    dialog.alert(myMsg);
    
                    return false;
                }
                else
                {
                    for (let j = 0; j < qtyLetraDet; j++)
                    {
                        record.selectLine({
                            sublistId: idSublistLetras,
                            line: j
                        });

                        fieldId = `custrecord_ptly_letra_pp_ren_ref_d_nro`;
                        let numeroLetra = record.getCurrentSublistValue({
                            sublistId: idSublistLetras,
                            fieldId: fieldId
                        });

                        if (isEmpty(numeroLetra))
                        {
                            let numLine = parseInt(j) + parseInt(1);
                            let myMsg = {
                                title: `Información`,
                                message: `El valor del campo "Numero" para la linea #${numLine} no puede ser vacio/nulo, por favor revisar y ajustar.`,
                            };
                            dialog.alert(myMsg);
        
                            return false;
                        }

                        fieldId = `custrecord_ptly_letra_pp_ren_ref_d_monto`;
                        let importe = record.getCurrentSublistValue({
                            sublistId: idSublistLetras,
                            fieldId: fieldId
                        });

                        fieldId = `custrecord_ptly_letra_pp_ren_ref_d_mret`;
                        let importeRet = record.getCurrentSublistValue({
                            sublistId: idSublistLetras,
                            fieldId: fieldId
                        });

                        log.debug(`1357.`,`${proceso} - j-indice: ${j} - importe: ${importe} - importeTotalLetrasSum: ${importeTotalLetrasSum}`);
    
                        importeTotalLetrasSum = parseFloat(importeTotalLetrasSum,10) + parseFloat(importe,10) + parseFloat(importeRet,10);//.toFixed(2);
                    }
                    
                    importeTotalLetrasSum = importeTotalLetrasSum.toFixed(2);

                    log.debug(`1364.`,`${proceso} - importeTotalLetras: ${importeTotalLetras} - importeTotalLetrasSum: ${importeTotalLetrasSum}`);
                    if (importeTotalLetras != importeTotalLetrasSum)
                    {
                        fieldId = `custrecord_ptly_letra_pp_ren_ref_imp_rr`;
                        let label = nlapiGetFieldLabel(fieldId);
    
                        let myMsg = {
                            title: `Información`,
                            message: `El valor del campo "${label}" (${importeTotalLetras.toFixed(2)}) debe ser igual la suma de los importes de "Detalle" (${importeTotalLetrasSum}), por favor revisar y ajustar.`,
                        };
                        dialog.alert(myMsg);
    
                        return false;
                    }
                    else
                    {
                        return true;
                    }
                }
            }
            else
            {
                let myMsg = {
                    title: `Información`,
                    message: `El registro de debe contener al menos un "Letra Detalle" para poder guardar.`,
                };
                dialog.alert(myMsg);

                return false;
            }
        }
        else
        {
            fieldId = `custrecord_ptly_letra_pp_ren_ref_imp_rr`;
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

        for (let j = 0; j < completeResultSet.length; j++)
        {
            let objeto = {};
            objeto.idItem = completeResultSet[j].getValue(resultSearch.columns[0]);
            objeto.habLetrasVentas = completeResultSet[j].getValue(resultSearch.columns[1]);
            objeto.habLetrasCpras = completeResultSet[j].getValue(resultSearch.columns[2]);
            objeto.esOneworld = completeResultSet[j].getValue(resultSearch.columns[3]);
            objeto.idSubsidiaria = completeResultSet[j].getValue(resultSearch.columns[13]);
            data.push(objeto);
        }

        return data;
    }  

    return {
        buscarLetras: buscarLetras,
        calcularLetras: calcularLetras,
        fieldChanged: fieldChanged,
        saveRecord: saveRecord
    };
    
});