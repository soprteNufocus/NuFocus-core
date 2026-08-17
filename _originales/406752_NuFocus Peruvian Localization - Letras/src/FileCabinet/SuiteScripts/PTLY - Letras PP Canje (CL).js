/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
define([`N/currentRecord`, 'N/ui/message', `N/ui/dialog`, `N/search`, `N/url`, `N/https`],

    function (currentRecord, message, dialog, search, url, https) {


        let buscarBills = () => {

            const proceso = `Buscar facturas `;
            const idSublist = `custpage_sublistfacturas`;
            let fieldId = ``;
            let record = currentRecord.get();
            let esOneworld = false;
            let subsidiary = null;
            let config = getConfig();
            let configSubsidiary = [];

            log.debug(`20`, `config: ${JSON.stringify(config)} - configSubsidiary: ${JSON.stringify(configSubsidiary)}`);

            //SUBSIDIARIA
            fieldId = `custrecord_ptly_letra_pp_canje_subsidiar`;
            subsidiary = record.getValue({
                fieldId: fieldId
            });
            log.debug(`28`, `subsidiary: ${subsidiary}`);
            //SI EL CAMPO SUBSIDIARIA TIENE VALOR
            if (!isEmpty(subsidiary)) {
                let result = config.filter(element => element.idSubsidiaria == subsidiary);
                if (result.length > 0) {
                    configSubsidiary = result;
                }
                else {
                    let myMsg = {
                        title: `Información`,
                        message: `No existe configuración asociada a la subsidiaria seleccionada, por favor revisar y ajustar en caso de ser necesario`,
                    };
                    dialog.alert(myMsg);
                    return false;
                }
            }
            else {
                configSubsidiary = config;
            }

            if (configSubsidiary.length > 0) {
                if (!configSubsidiary[0].habLetrasCpras) {
                    let myMsg = {
                        title: `Información`,
                        message: `El modulo de Letras Por Pagar no se encuentra activo para la subsidiaria seleccionada, por favor revisar y ajustar en caso de ser necesario`,
                    };
                    dialog.alert(myMsg);
                    return false;
                }
                else {
                    esOneworld = configSubsidiary[0].esOneworld
                }
            }
            log.debug(`64.`, `configSubsidiary: ${JSON.stringify(configSubsidiary)} - esOneworld: ${esOneworld}`);
            if (esOneworld) {
                if (isEmpty(subsidiary)) {
                    isMandatory(proceso, fieldId);
                    return false;
                }
            }

            let configWHT = getConfigWHT(subsidiary);
            log.debug(`43.`, `configWHT: ${JSON.stringify(configWHT)}`);

            //PROVEEDOR
            fieldId = `custrecord_ptly_letra_pp_canje_proveedor`;
            let vendor = record.getValue({
                fieldId: fieldId
            });

            if (isEmpty(vendor)) {
                isMandatory(proceso, fieldId);
                return false;
            }

            //CUENTA
            fieldId = `custrecord_ptly_letra_pp_canje_cta_pp`;
            let cxp = record.getValue({
                fieldId: fieldId
            });

            if (isEmpty(cxp)) {
                isMandatory(proceso, fieldId);
                return false;
            }

            //MONEDA
            fieldId = `custrecord_ptly_letra_pp_canje_moneda`;
            let currency = record.getValue({
                fieldId: fieldId
            });

            if (isEmpty(currency)) {
                isMandatory(proceso, fieldId);
                return false;
            }

            //FECHA DESDE
            fieldId = `custrecord_ptly_letra_pp_canje_f_desde`;
            let fromDate = record.getText({
                fieldId: fieldId
            });

            if (isEmpty(fromDate)) {
                isMandatory(record, fieldId);
                return false;
            }

            //FECHA HASTA
            fieldId = `custrecord_ptly_letra_pp_canje_f_h`;
            let endDate = record.getText({
                fieldId: fieldId
            });

            if (isEmpty(endDate)) {
                isMandatory(proceso, fieldId);
                return false;
            }

            let myMsg = message.create({
                title: `Información`,
                message: `Consultando datos...`,
                type: message.Type.INFORMATION,
            });
            myMsg.show({
                duration: 2999
            });

            log.debug(`114.`, `${proceso} - subsidiary: ${subsidiary} - vendor: ${vendor} - currency: ${currency} - fromDate: ${fromDate} - endDate: ${endDate}`);

            let resultadoLP = getLetrasPendientes(subsidiary, vendor, currency);
            let letrasPendProc = [];

            log.debug(`119.`, `${proceso} - resultadoLP: ${resultadoLP.toString()} - resultadoLP(replace): ${resultadoLP.toString().replace(`"`, ``)}`);

            if (resultadoLP.length > 0) {
                letrasPendProc = resultadoLP.toString().split(",");
            }

            //FACTURAS
            fieldId = `custrecord_ptly_letra_pp_canje_facturas`;
            let facturas = record.getValue({
                fieldId: fieldId
            });
            let arrayFactSel = [];
            if (!isEmpty(facturas.toString())) {
                log.debug(`134.`, `${proceso} - facturas: ${facturas} - arrayFactSel: ${JSON.stringify(arrayFactSel)} - letrasPendProc: ${JSON.stringify(letrasPendProc)}`);
                arrayFactSel = facturas.toString().split(`,`);
                for (let i = 0; i < arrayFactSel.length; i++) {
                    let result = letrasPendProc.filter(element => element != arrayFactSel[i]);
                    if (result.length > 0) {
                        letrasPendProc = result;
                    }
                }
            }

            let objParams = { subsidiary: subsidiary, vendor: vendor, currency: currency, fromDate: fromDate, endDate: endDate, cxp: cxp, letrasPendProc: letrasPendProc };
            let data = loadBills(objParams);
            log.debug(`128.`, `${proceso} - data: ${JSON.stringify(data)} - record: ${JSON.stringify(record)}`);

            let qtyBills = record.getLineCount({
                sublistId: idSublist
            });
            log.debug(`133.`, ` ${proceso} - qtyBills: ${qtyBills}`);

            for (let i = qtyBills; i > 0; i--) {
                record.removeLine({
                    sublistId: idSublist,
                    line: 0,
                    ignoreRecalc: false
                });
            }

            if (data.length > 0) {
                myMsg.hide();
                let myMsg2 = message.create({
                    title: `Información`,
                    message: `Por favor dirijase la solapa "Listado Facturas" para ver los resultados`,
                    type: message.Type.INFORMATION,
                });
                myMsg2.show({
                    duration: 4000
                });

                for (let j = 0; !isEmpty(data) && j < data.length; j++) {
                    record.setCurrentSublistValue({
                        sublistId: idSublist,
                        fieldId: `custrecord_checkbox`,
                        value: false,
                        ignoreFieldChange: false
                    });

                    let id = data[j].id;
                    record.setCurrentSublistValue({
                        sublistId: idSublist,
                        fieldId: `custrecord_id`,
                        value: id,
                        ignoreFieldChange: false
                    });

                    let tranid = data[j].tranid;
                    record.setCurrentSublistValue({
                        sublistId: idSublist,
                        fieldId: `custrecord_tranid`,
                        value: tranid,
                        ignoreFieldChange: false
                    });

                    let trandate = data[j].trandate;
                    record.setCurrentSublistValue({
                        sublistId: idSublist,
                        fieldId: `custrecord_date`,
                        value: trandate,
                        ignoreFieldChange: false
                    });

                    record.setCurrentSublistValue({
                        sublistId: idSublist,
                        fieldId: `custrecord_pendingamountsoles`,
                        value: data[j].pendingAmountSoles,
                        ignoreFieldChange: false
                    });

                    let pendingAmount = data[j].pendingAmount;
                    record.setCurrentSublistValue({
                        sublistId: idSublist,
                        fieldId: `custrecord_pendingamount`,
                        value: pendingAmount,
                        ignoreFieldChange: false
                    });

                    let detraccion = data[j].detraccion;
                    record.setCurrentSublistValue({
                        sublistId: idSublist,
                        fieldId: `custrecord_detraccion`,
                        value: detraccion,
                        ignoreFieldChange: false
                    });

                    let tc = data[j].tc;
                    record.setCurrentSublistValue({
                        sublistId: idSublist,
                        fieldId: `custrecord_tc`,
                        value: tc,
                        ignoreFieldChange: false
                    });

                    record.setCurrentSublistValue({
                        sublistId: idSublist,
                        fieldId: `custrecord_total_amount_soles`,
                        value: data[j].TotalAmountSoles,
                        ignoreFieldChange: false
                    });

                    let sub_ar = false;

                    if (esOneworld)
                    {
                        if (data[j].sub_ar == `T`)
                            sub_ar = true;
                    }
                    else {
                        let companyID = getCompanyInformationData();
                        log.debug(`289.`, `${proceso} - companyID: ${JSON.stringify(companyID)}`);
                        log.debug(`290.`, `${proceso} - companyID.body: ${JSON.stringify(companyID.body)} - companyID.body.sub_ar: ${companyID.body.sub_ar}`);

                        if (companyID.body.sub_ar == `T` || companyID.body.sub_ar == true)
                            sub_ar = true;
                    }

                    log.debug(`289.`, `${proceso} - sub_ar: ${sub_ar}`);

                    record.setCurrentSublistValue({
                        sublistId: idSublist,
                        fieldId: `custrecord_sub_ag_ret`,
                        value: sub_ar,
                        ignoreFieldChange: false
                    });

                    let prov_ar = false;
                    if (data[j].prov_ar == `T`)
                        prov_ar = true;

                    record.setCurrentSublistValue({
                        sublistId: idSublist,
                        fieldId: `custrecord_prov_ag_ret`,
                        value: prov_ar,
                        ignoreFieldChange: false
                    });

                    let prov_bc = false;
                    if (data[j].prov_bc == `T`)
                        prov_bc = true;

                    record.setCurrentSublistValue({
                        sublistId: idSublist,
                        fieldId: `custrecord_prov_bc`,
                        value: prov_bc,
                        ignoreFieldChange: false
                    });

                    let montoDisponible = 0.00;
                    let montoRetencion = 0.00;

                    //EMPRESA AGENTE DE RETENCION
                    if (sub_ar) {
                        //2.1.1.1.1
                        if (!prov_ar && !prov_bc) {
                            let pendingAmountSoles = data[j].pendingAmountSoles;
                            let montoRet = parseFloat(configWHT[0].montoRetencion, 10);
                            log.debug(`264.`, `${proceso} - pendingAmountSoles: ${pendingAmountSoles} - detraccion: ${detraccion} - montoRet: ${montoRet}`);

                            //SIN DETRACCION
                            if (pendingAmountSoles > montoRet && (isEmpty(detraccion) || detraccion == 0.00 || detraccion == 0.0 || detraccion == 0)) {
                                let porcRetencion = configWHT[0].porcRetencion;
                                let porcMontoPendiente = parseFloat(100, 10) - parseFloat(porcRetencion, 100);
                                montoDisponible = (parseFloat(pendingAmount, 10) * parseFloat(porcMontoPendiente, 10)) / parseFloat(100, 10);
                                montoRetencion = (parseFloat(pendingAmount, 10) * parseFloat(porcRetencion, 10)) / parseFloat(100, 10);
                                log.debug(`273.`, `${proceso} - porcRetencion: ${porcRetencion} - porcMontoPendiente: ${porcMontoPendiente} -montoDisponible: ${montoDisponible} - montoRetencion: ${montoRetencion}`);
                            }
                            else {
                                montoDisponible = pendingAmount;
                            }

                            //CON DETRACCION
                            if (pendingAmountSoles > montoRet && detraccion > 0.00) {
                                montoDisponible = pendingAmount;
                            }
                        }

                        //2.1.1.1.2
                        if ((!prov_ar && prov_bc) || (prov_ar && !prov_bc) || (prov_ar && prov_bc)) {
                            montoDisponible = pendingAmount;
                        }
                    }
                    else {
                        montoDisponible = pendingAmount;
                    }

                    record.setCurrentSublistValue({
                        sublistId: idSublist,
                        fieldId: `custrecord_monto_disp`,
                        value: montoDisponible,
                        ignoreFieldChange: false
                    });

                    record.setCurrentSublistValue({
                        sublistId: idSublist,
                        fieldId: `custrecord_monto_ret`,
                        value: montoRetencion,
                        ignoreFieldChange: false
                    });

                    record.commitLine({ sublistId: idSublist });
                }
            }
            else {
                let myMsg = message.create({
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

            const proceso = `Calcular letras: `;
            const idSublist = `custpage_sublistfacturas`;
            const idSublistLetras = `recmachcustrecord_ptly_letra_pp_canje_d_letraid`;
            const idSublistFacturas = `recmachcustrecord_ptly_letra_pp_canje_vb_let_id`;
            let record = currentRecord.get();
            let arrayIdBills = [];
            let arrayBills = [];
            let arrayLetras = [];
            let myMsg = {};
            let fieldId = ``;
            let pendingAmountSum = 0.00;
            let dispAmountSum = 0.00;
            let dispAmountSumCRet = 0.00;
            let dispAmountSumSRet = 0.00;
            let dispAmountSolesSum = 0.00;
            let pendingAmountSumRet = 0.00;
            let totalAmountSolesSum = 0.00;
            let letrasSum = 0.00;
            let letrasSumRet = 0.00;
            let letrasDispSum = 0.00;
            let arrayFacturas = [];
            let arrayFacturasSum = [];
            let updSublist = false;

            //SUBSIDIARIA
            fieldId = `custrecord_ptly_letra_pp_canje_subsidiar`;
            let subsidiary = record.getValue({
                fieldId: fieldId
            });

            let configWHT = getConfigWHT(subsidiary);
            let MontoCalculoRetencion = parseFloat(configWHT[0].montoRetencion, 10)

            //VENCIMIENTO 1ERA LETRA
            fieldId = `custrecord_ptly_letra_pp_canje_ven_1_let`;
            let vto1eraLetra = record.getValue({
                fieldId: fieldId
            });
            log.debug(`355.`, `vto1eraLetra: ${vto1eraLetra}`);
            if (isEmpty(vto1eraLetra)) {
                isMandatory(proceso, fieldId);
                return false;
            }

            //TERMINOS
            fieldId = `custrecord_ptly_letra_pp_canje_term`;
            let terms = record.getValue({
                fieldId: fieldId
            });

            fieldId = `custrecord_ptly_letra_pp_canje_term_d`;
            let termsDias = record.getValue({
                fieldId: fieldId
            });

            if (isEmpty(terms) || isEmpty(termsDias)) {
                isMandatory(proceso, fieldId);
                return false;
            }

            //CANTIDAD LETRAS A EMITIR
            fieldId = `custrecord_ptly_letra_pp_canje_let_gen`;
            let qtyLetras = record.getValue({
                fieldId: fieldId
            });

            if (isEmpty(qtyLetras)) {
                isMandatory(proceso, fieldId);
                return false;
            }

            //FECHA
            fieldId = `custrecord_ptly_letra_pp_canje_fecha`;
            let trandate = record.getValue({
                fieldId: fieldId
            });

            if (isEmpty(trandate)) {
                isMandatory(proceso, fieldId);
                return false;
            }

            let qtyBills = record.getLineCount({
                sublistId: idSublist
            });

          //AÑADIDO SOLEDAD 18DIC TICKET 1199
            //VENDOR
            fieldId = `custrecord_ptly_letra_pp_canje_proveedor`;
            let vendorid = record.getValue({
                fieldId: fieldId
            });
          console.log("vendorid", vendorid);
            let VendorData = getDataVendor(vendorid);
           console.log("VendorData", VendorData);
            

          //FIN AÑADIDO SOLEDAD

            log.debug(`407.`, `${proceso} - qtyBills: ${qtyBills}`);

            if (qtyBills > 0) {
                let calculoRetencionValidado = false;

                let i = 0;
                for (i = 0; i < qtyBills; i++) {
                    record.selectLine({
                        sublistId: idSublist,
                        line: i
                    });

                    let applyValidator = record.getCurrentSublistValue({
                        sublistId: idSublist,
                        fieldId: `custrecord_checkbox`
                    });

                    if (applyValidator) {

                        let montoDisponible = record.getCurrentSublistValue({
                            sublistId: idSublist,
                            fieldId: `custrecord_monto_disp`
                        });

                        let exchangeRate = record.getCurrentSublistValue({
                            sublistId: idSublist,
                            fieldId: `custrecord_tc`
                        });

                        let montoTotalSoles = record.getCurrentSublistValue({
                            sublistId: idSublist,
                            fieldId: `custrecord_total_amount_soles`
                        });

                        totalAmountSolesSum = parseFloat(totalAmountSolesSum, 10) + parseFloat(montoTotalSoles, 10);

                        log.debug(proceso, `519. Monto Total: ${montoTotalSoles} | Monto Disponible: ${montoDisponible} | Tipo de Cambio: ${exchangeRate}`);

                        let montoDisponibleSoles = parseFloat(montoDisponible, 10) * parseFloat(exchangeRate, 10);

                        dispAmountSolesSum = parseFloat(dispAmountSolesSum, 10) + parseFloat(montoDisponibleSoles, 10);

                    }
                }

                log.debug(proceso, `533. Monto Total Sumarizado Soles: ${totalAmountSolesSum}`);
                log.debug(proceso, `534. Monto Disponible Sumarizado Soles: ${dispAmountSolesSum}`);
                log.debug(proceso, `538. Monto Mínimo Para Calculo Retencion: ${MontoCalculoRetencion}`);
              //Añadido 18Dic
              if (!VendorData){
                if (dispAmountSolesSum > MontoCalculoRetencion) {

                    // Si la suma de todos los importes de canje es mayor a monto mínimo expresado en soles se calcula retenciones.
                    calculoRetencionValidado = true;

                }
                else if (totalAmountSolesSum > MontoCalculoRetencion) {

                    // Si la suma de todos los importes de totales es mayor a monto mínimo expresado en soles se calcula retenciones.
                    calculoRetencionValidado = true;

                }
              }

                

                for (i = 0; i < qtyBills; i++) {
                    record.selectLine({
                        sublistId: idSublist,
                        line: i
                    });

                    let apply = record.getCurrentSublistValue({
                        sublistId: idSublist,
                        fieldId: `custrecord_checkbox`
                    });

                    log.debug(`424.`, `${proceso} - indice: ${i} - apply: ${apply} - pendingAmountSum: ${pendingAmountSum} - pendingAmountSumRet: ${pendingAmountSumRet} - dispAmountSum: ${dispAmountSum}`);

                    if (apply) {
                        let id = record.getCurrentSublistValue({
                            sublistId: idSublist,
                            fieldId: `custrecord_id`
                        });

                        log.debug(`433.`, `${proceso} - indice: ${i} - id: ${id}`);

                        let pendingAmount = record.getCurrentSublistValue({
                            sublistId: idSublist,
                            fieldId: `custrecord_pendingamount`
                        });

                        let pendingAmountRet = record.getCurrentSublistValue({
                            sublistId: idSublist,
                            fieldId: `custrecord_monto_ret`
                        });

                        let detraccionPercent = record.getCurrentSublistValue({
                            sublistId: idSublist,
                            fieldId: `custrecord_detraccion`
                        });

                        let aplicaRet = false;

                        // Calculo retenciones

                        let porcRetencion = configWHT[0].porcRetencion;

                        log.debug(proceso, `448. Monto Retencion Inicial: ${pendingAmountRet}`);
                        log.debug(proceso, `449. Retencion? ${calculoRetencionValidado}`);
                        log.debug(proceso, `450. Porcentaje Detracción: ${detraccionPercent}`);

                        if (calculoRetencionValidado && detraccionPercent == 0 && pendingAmountRet == 0.00) {

                            let montoRetencion = (parseFloat(pendingAmount, 10) * parseFloat(porcRetencion, 10)) / parseFloat(100, 10);
                            pendingAmountRet = montoRetencion;
                            log.debug(proceso, `451. Monto Retencion Final: ${pendingAmountRet}`);

                            record.setCurrentSublistValue({
                                sublistId: idSublist,
                                fieldId: `custrecord_monto_ret`,
                                value: pendingAmountRet
                            });
                            record.setCurrentSublistValue({
                                sublistId: idSublist,
                                fieldId: `custrecord_monto_disp`,
                                value: pendingAmount - pendingAmountRet
                            });

                            let dispAmount = record.getCurrentSublistValue({
                                sublistId: idSublist,
                                fieldId: `custrecord_monto_disp`
                            });

                            log.debug(`452.`, `${proceso} - indice: ${i} - pendingAmount: ${pendingAmount} - pendingAmountRet: ${pendingAmountRet} - dispAmount: ${dispAmount}`);

                            if (pendingAmountRet > 0)
                                aplicaRet = true;

                            let objeto = { id: id, dispAmount: dispAmount, pendingAmountRet: pendingAmountRet, aplicaRet: aplicaRet };
                            pendingAmountSum = parseFloat(pendingAmountSum, 10) + parseFloat(pendingAmount, 10);
                            pendingAmountSumRet = parseFloat(pendingAmountSumRet, 10) + parseFloat(pendingAmountRet, 10);
                            dispAmountSum = parseFloat(dispAmountSum, 10) + parseFloat(dispAmount, 10);
                            if (pendingAmountRet > 0)
                                dispAmountSumCRet = parseFloat(dispAmountSumCRet, 10) + parseFloat(dispAmount, 10);
                            else
                                dispAmountSumSRet = parseFloat(dispAmountSumSRet, 10) + parseFloat(dispAmount, 10);
                            arrayIdBills.push(id);
                            arrayBills.push(objeto);
                            log.debug(`457.`, `${proceso} - arrayIdBills: ${JSON.stringify(arrayIdBills)} - arrayBills: ${JSON.stringify(arrayBills)}`);

                        }
                        else {

                            let dispAmount = record.getCurrentSublistValue({
                                sublistId: idSublist,
                                fieldId: `custrecord_monto_disp`
                            });

                            log.debug(`452.`, `${proceso} - indice: ${i} - pendingAmount: ${pendingAmount} - pendingAmountRet: ${pendingAmountRet} - dispAmount: ${dispAmount}`);

                            if (pendingAmountRet > 0)
                                aplicaRet = true;

                            let objeto = { id: id, dispAmount: dispAmount, pendingAmountRet: pendingAmountRet, aplicaRet: aplicaRet };
                            pendingAmountSum = parseFloat(pendingAmountSum, 10) + parseFloat(pendingAmount, 10);
                            pendingAmountSumRet = parseFloat(pendingAmountSumRet, 10) + parseFloat(pendingAmountRet, 10);
                            dispAmountSum = parseFloat(dispAmountSum, 10) + parseFloat(dispAmount, 10);
                            if (pendingAmountRet > 0)
                                dispAmountSumCRet = parseFloat(dispAmountSumCRet, 10) + parseFloat(dispAmount, 10);
                            else
                                dispAmountSumSRet = parseFloat(dispAmountSumSRet, 10) + parseFloat(dispAmount, 10);
                            arrayIdBills.push(id);
                            arrayBills.push(objeto);
                            log.debug(`457.`, `${proceso} - arrayIdBills: ${JSON.stringify(arrayIdBills)} - arrayBills: ${JSON.stringify(arrayBills)}`);


                        }
                    }
                }

                log.debug(`461.`, `${proceso} - i: ${i} - qtyBills: ${qtyBills}`);

                if (arrayIdBills.length > 0 && pendingAmountSum > 0.00 && i == qtyBills) {
                    let lastDate = null;
                    let totalTrans = parseFloat(dispAmountSum, 10) + parseFloat(pendingAmountSumRet, 10);

                    record.setValue({
                        fieldId: `custrecord_ptly_letra_pp_canje_tot_trans`,
                        value: totalTrans
                    });

                    record.setValue({
                        fieldId: `custrecord_ptly_letra_pp_canje_total_can`,
                        value: dispAmountSum
                    });

                    record.setValue({
                        fieldId: `custrecord_ptly_letra_pp_canje_tot_ret`,
                        value: pendingAmountSumRet
                    });

                    record.setValue({
                        fieldId: `custrecord_ptly_letra_pp_canje_facturas`,
                        value: arrayIdBills
                    });

                    let letraAmount = (parseFloat(pendingAmountSum, 10) / parseInt(qtyLetras)).toFixed(2);
                    let letraAmountRet = 0.00;
                    let letraDispAmount = (parseFloat(dispAmountSum, 10) / parseInt(qtyLetras)).toFixed(2);

                    if (!isEmpty(pendingAmountSumRet) && pendingAmountSumRet > 0.00)
                        letraAmountRet = (parseFloat(pendingAmountSumRet, 10) / parseInt(qtyLetras)).toFixed(2);

                    if (qtyLetras > 0) {
                        let qtyLetraDet = record.getLineCount({
                            sublistId: idSublistLetras
                        });
                        log.debug(`500.`, `${proceso} - qtyLetraDet: ${qtyLetraDet}`);

                        for (let k = qtyLetraDet; k > 0; k--) {
                            //log.debug(`504.`,`${proceso} - Indice: ${k}`);
                            record.removeLine({
                                sublistId: idSublistLetras,
                                line: 0,
                                ignoreRecalc: false
                            });
                        }
                    }

                    for (let j = 0; j < qtyLetras; j++) {
                        letrasSum = parseFloat(letrasSum,) + parseFloat(letraAmount, 10);
                        letrasSumRet = parseFloat(letrasSumRet,) + parseFloat(letraAmountRet, 10);
                        letrasDispSum = parseFloat(letrasDispSum,) + parseFloat(letraDispAmount, 10);
                        let orden = (parseInt(1) + parseInt(j));

                        if (j == (qtyLetras - 1)) {
                            //LOGICA DE NETEO
                            letraAmount = parseFloat(pendingAmountSum, 10) - parseFloat(letrasSum, 10) + parseFloat(letraAmount, 10);
                            letraAmountRet = parseFloat(pendingAmountSumRet, 10) - parseFloat(letrasSumRet, 10) + parseFloat(letraAmountRet, 10);
                            letraDispAmount = parseFloat(dispAmountSum, 10) - parseFloat(letrasDispSum, 10) + parseFloat(letraDispAmount, 10);
                        }

                        let newDate = null;
                        if (j > 0) {
                            newDate = sumarDias(lastDate, termsDias);
                        }
                        else {
                            newDate = vto1eraLetra;
                        }
                        //log.debug(`537.`,`indice: ${j} - termsDias: ${termsDias} - vto1eraLetra: ${vto1eraLetra} - newDate: ${newDate} - lastDate: ${lastDate}`);
                        record.selectLine({
                            sublistId: idSublistLetras,
                            line: j
                        });

                        record.setCurrentSublistValue({
                            sublistId: idSublistLetras,
                            fieldId: `custrecord_ptly_letra_pp_canje_d_orden`,
                            value: orden
                        });

                        record.setCurrentSublistValue({
                            sublistId: idSublistLetras,
                            fieldId: `custrecord_ptly_letra_pp_canje_d_fecha_v`,
                            value: newDate
                        });

                        record.setCurrentSublistValue({
                            sublistId: idSublistLetras,
                            fieldId: `custrecord_ptly_letra_pp_canje_d_importe`,
                            value: letraDispAmount
                        });

                        record.setCurrentSublistValue({
                            sublistId: idSublistLetras,
                            fieldId: `custrecord_ptly_letra_pp_canje_d_imp_ret`,
                            value: letraAmountRet
                        });

                        record.commitLine({
                            sublistId: idSublistLetras
                        });
                        let objLetra = { orden: orden, importe: letraDispAmount, importeRet: letraAmountRet };
                        arrayLetras.push(objLetra)
                        lastDate = newDate;
                    }//END FOR

                    let qtyFacturasDet = record.getLineCount({
                        sublistId: idSublistFacturas
                    });
                    //log.debug(`578.`,`${proceso} - qtyFacturasDet: ${qtyFacturasDet} - arrayBills: ${JSON.stringify(arrayBills)} - arrayLetras: ${JSON.stringify(arrayLetras)}`);

                    for (let m = qtyFacturasDet; m > 0; m--) {
                        //log.debug(`582.`,`${proceso} - Indice: ${m}`);
                        record.removeLine({
                            sublistId: idSublistFacturas,
                            line: 0,
                            ignoreRecalc: false
                        });
                    }

                    log.debug(`615.`, `${proceso} - arrayBills: ${JSON.stringify(arrayBills)} - arrayLetras: ${JSON.stringify(arrayLetras)}`);
                    let count = 0;
                    for (let l = 0; l < qtyLetras; l++) {
                        for (let m = 0; m < arrayBills.length; m++) {
                            if (arrayBills[m].aplicaRet) {
                                let orden = (parseInt(1) + parseInt(l));
                                //log.debug(`596.`,`${proceso} - L: ${l} - M: ${m}`);
                                record.selectNewLine({
                                    sublistId: idSublistFacturas
                                });

                                record.setCurrentSublistValue({
                                    sublistId: idSublistFacturas,
                                    fieldId: `custrecord_ptly_letra_pp_canje_vb_orden`,
                                    value: orden
                                });

                                record.setCurrentSublistValue({
                                    sublistId: idSublistFacturas,
                                    fieldId: `custrecord_ptly_letra_pp_canje_vb_bill`,
                                    value: arrayBills[m].id
                                });

                                record.setCurrentSublistValue({
                                    sublistId: idSublistFacturas,
                                    fieldId: `custrecord_ptly_letra_pp_canje_vb_canj_t`,
                                    value: dispAmountSum
                                });

                                record.setCurrentSublistValue({
                                    sublistId: idSublistFacturas,
                                    fieldId: `custrecord_ptly_letra_pp_canje_vb_imp_p`,
                                    value: arrayBills[m].dispAmount
                                });

                                record.setCurrentSublistValue({
                                    sublistId: idSublistFacturas,
                                    fieldId: `custrecord_ptly_letra_pp_canje_vb_imp_re`,
                                    value: arrayBills[m].pendingAmountRet
                                });

                                let result = arrayLetras.filter(element => element.orden == orden);
                                log.debug(`658`, `m: ${m} - result: ${JSON.stringify(result)}`);

                                if (result.length > 0) {
                                    let montoCanje = arrayBills[m].dispAmount;
                                    let montoCanjeTotal = dispAmountSum;
                                    let montoCanjeTotalCRet = dispAmountSumCRet;
                                    log.debug(`673`, `m: ${m} - dispAmountSum: ${dispAmountSum} - dispAmountSumCRet: ${dispAmountSumCRet} - dispAmountSumSRet: ${dispAmountSumSRet}`);
                                    log.debug(`673`, `m: ${m} - montoCanje: ${montoCanje} - montoCanjeTotal: ${montoCanjeTotal} - montoCanjeTotalCRet: ${montoCanjeTotalCRet}`);
                                    let coeficiente = parseFloat(montoCanje, 10) / parseFloat(montoCanjeTotal, 10);
                                    let coeficienteRet = parseFloat(montoCanje, 10) / parseFloat(montoCanjeTotalCRet, 10);
                                    log.debug(`677`, `m: ${m} - coeficiente: ${coeficiente} - coeficienteRet: ${coeficienteRet}`);

                                    let montoLetraPF = parseFloat(result[0].importe, 10) * parseFloat(coeficiente, 10);
                                    let montoLetraPFRet = parseFloat(result[0].importeRet, 10) * parseFloat(coeficienteRet, 10);
                                    log.debug(`681`, `m: ${m} - montoLetraPF: ${montoLetraPF} - montoLetraPFRet: ${montoLetraPFRet}`);

                                    record.setCurrentSublistValue({
                                        sublistId: idSublistFacturas,
                                        fieldId: `custrecord_ptly_letra_pp_canje_vb_imp_lt`,
                                        value: montoLetraPF
                                    });

                                    let importeAplicar = record.getCurrentSublistValue({
                                        sublistId: idSublistFacturas,
                                        fieldId: `custrecord_ptly_letra_pp_canje_vb_imp_lt`
                                    });

                                    record.setCurrentSublistValue({
                                        sublistId: idSublistFacturas,
                                        fieldId: `custrecord_ptly_letra_pp_canje_vb_imp_le`,
                                        value: result[0].importe
                                    });

                                    record.setCurrentSublistValue({
                                        sublistId: idSublistFacturas,
                                        fieldId: `custrecord_ptly_letra_pp_canje_vb_imp_rt`,
                                        value: result[0].importeRet
                                    });

                                    record.setCurrentSublistValue({
                                        sublistId: idSublistFacturas,
                                        fieldId: `custrecord_ptly_letra_pp_canje_vb_imp_rf`,
                                        value: montoLetraPFRet
                                    });
                                    //log.debug(`674`, `m: ${m} - importeAplicar: ${importeAplicar} - arrayFacturasSum: ${JSON.stringify(arrayFacturasSum)}`);
                                    let resultFilter = arrayFacturasSum.filter(element => element.idFactura == arrayBills[m].id);
                                    //log.debug(`676`, `m: ${m} - resultFilter: ${JSON.stringify(resultFilter)} - resultFilter.length: ${resultFilter.length}`);
                                    if (resultFilter.length == 0) {
                                        let result = 0.00;
                                        //log.debug(`680`, `m: ${m} - arrayBills[m].id: ${arrayBills[m].id} - montoCanje: ${montoCanje} - importeAplicar: ${importeAplicar}`);
                                        result = parseFloat(montoCanje, 10) - parseFloat(importeAplicar, 10);
                                        let objeto = { idFactura: arrayBills[m].id, montoCanjeFactura: montoCanje, importeAplicar: result.toFixed(2), indiceKey: m };
                                        arrayFacturasSum.push(objeto);
                                        //log.debug(`684`, `m: ${m} - arrayFacturasSum: ${JSON.stringify(arrayFacturasSum)}`);
                                    }
                                    else {
                                        for (let n = 0; n < arrayFacturasSum.length; n++) {
                                            if (arrayFacturasSum[n].idFactura == arrayBills[m].id) {
                                                //log.debug(`692`, `m: ${m} - arrayBills[m].id: ${arrayBills[m].id} - arrayFacturasSum[n].importeAplicar: ${arrayFacturasSum[n].importeAplicar} - importeAplicar: ${importeAplicar}`);
                                                let result = parseFloat(arrayFacturasSum[n].importeAplicar, 10) - parseFloat(importeAplicar, 10);
                                                arrayFacturasSum[n].importeAplicar = result.toFixed(2);
                                                arrayFacturasSum[n].indiceKey = count;
                                                //log.debug(`696`, `m: ${m} - arrayFacturasSum: ${JSON.stringify(arrayFacturasSum)}`);
                                            }
                                        }
                                    }
                                    let objeto = { ordenLetra: orden, idFactura: arrayBills[m].id, montoCanjeFactura: montoCanje, montoAplicar: importeAplicar };
                                    arrayFacturas.push(objeto);
                                }

                                record.commitLine({
                                    sublistId: idSublistFacturas
                                });

                                count = parseInt(count) + parseInt(1);
                            }
                        }//END FOR
                        log.debug(`748`, `arrayFacturas: ${JSON.stringify(arrayFacturas)} - arrayFacturasSum: ${JSON.stringify(arrayFacturasSum)}`);
                    }//END FOR


                    if (arrayFacturas.length > 0 && arrayFacturasSum.length > 0) {
                        qtyFacturasDet = record.getLineCount({
                            sublistId: idSublistFacturas
                        });

                        //SE RECORRE NUEVAMENTE SUBLISTA DE FACTURAS PARA ACTUALIZAR IMPORTES DE LETRAS Y RETENCIONES
                        for (let j = 0; j < qtyFacturasDet; j++) {
                            let montoAplicar = 0.00
                            //log.debug(`723.`,`${proceso} - j-indice: ${j}`);

                            let result = arrayFacturasSum.filter(element => element.indiceKey == j && element.montoAplicar != 0.00);
                            //log.debug(`726`, `j: ${j} - result: ${JSON.stringify(result)}`);
                            if (result.length > 0) {
                                record.selectLine({
                                    sublistId: idSublistFacturas,
                                    line: j
                                });

                                //IMPORTE A APLICAR DE LETRA EN FACTURA EN LETRA (ACTUAL)
                                montoAplicar = record.getCurrentSublistValue({
                                    sublistId: idSublistFacturas,
                                    fieldId: 'custrecord_ptly_letra_pp_canje_vb_imp_lt'
                                });
                                //log.debug(`739`, `j: ${j} - montoAplicar: ${montoAplicar}`);
                                montoAplicar = parseFloat(montoAplicar, 10) + parseFloat(result[0].importeAplicar, 10);
                                //log.debug(`741`, `j: ${j} - montoAplicar: ${montoAplicar}`);

                                //IMPORTE A APLICAR DE LETRA EN FACTURA EN LETRA (NUEVA)
                                record.setCurrentSublistValue({
                                    sublistId: idSublistFacturas,
                                    fieldId: 'custrecord_ptly_letra_pp_canje_vb_imp_lt',
                                    value: montoAplicar
                                });

                                record.commitLine({
                                    sublistId: idSublistFacturas
                                });
                            }
                        }//END FOR
                    }

                    arrayFacturasSum = [];
                    for (let l = 0; l < qtyLetras; l++) {
                        for (let m = 0; m < arrayBills.length; m++) {
                            if (!arrayBills[m].aplicaRet) {
                                let orden = (parseInt(1) + parseInt(l));
                                //log.debug(`596.`,`${proceso} - L: ${l} - M: ${m}`);
                                record.selectNewLine({
                                    sublistId: idSublistFacturas
                                });

                                record.setCurrentSublistValue({
                                    sublistId: idSublistFacturas,
                                    fieldId: `custrecord_ptly_letra_pp_canje_vb_orden`,
                                    value: orden
                                });

                                record.setCurrentSublistValue({
                                    sublistId: idSublistFacturas,
                                    fieldId: `custrecord_ptly_letra_pp_canje_vb_bill`,
                                    value: arrayBills[m].id
                                });

                                record.setCurrentSublistValue({
                                    sublistId: idSublistFacturas,
                                    fieldId: `custrecord_ptly_letra_pp_canje_vb_canj_t`,
                                    value: dispAmountSum
                                });

                                record.setCurrentSublistValue({
                                    sublistId: idSublistFacturas,
                                    fieldId: `custrecord_ptly_letra_pp_canje_vb_imp_p`,
                                    value: arrayBills[m].dispAmount
                                });

                                record.setCurrentSublistValue({
                                    sublistId: idSublistFacturas,
                                    fieldId: `custrecord_ptly_letra_pp_canje_vb_imp_re`,
                                    value: arrayBills[m].pendingAmountRet
                                });

                                let result = arrayLetras.filter(element => element.orden == orden);
                                log.debug(`785`, `m: ${m} - result: ${JSON.stringify(result)}`);

                                if (result.length > 0) {
                                    let montoCanje = arrayBills[m].dispAmount;
                                    let montoCanjeTotal = dispAmountSum;
                                    let montoCanjeTotalSRet = dispAmountSumSRet;
                                    log.debug(`802`, `m: ${m} - dispAmountSum: ${dispAmountSum} - dispAmountSumCRet: ${dispAmountSumCRet} - dispAmountSumSRet: ${dispAmountSumSRet}`);
                                    log.debug(`803`, `m: ${m} - montoCanje: ${montoCanje} - montoCanjeTotal: ${montoCanjeTotal} - montoCanjeTotalSRet: ${montoCanjeTotalSRet}`);
                                    let coeficiente = parseFloat(montoCanje, 10) / parseFloat(montoCanjeTotal, 10);
                                    let coeficienteRet = parseFloat(montoCanje, 10) / parseFloat(montoCanjeTotalSRet, 10);
                                    log.debug(`806`, `m: ${m} - coeficiente: ${coeficiente} - coeficienteRet: ${coeficienteRet}`);
                                    let montoLetraPF = parseFloat(result[0].importe, 10) * parseFloat(coeficiente, 10);
                                    let montoLetraPFRet = parseFloat(result[0].importeRet, 10) * parseFloat(coeficienteRet, 10);
                                    log.debug(`809`, `m: ${m} - coeficiente: ${coeficiente} - coeficienteRet: ${coeficienteRet} - montoLetraPF: ${montoLetraPF} - montoLetraPFRet: ${montoLetraPFRet}`);

                                    record.setCurrentSublistValue({
                                        sublistId: idSublistFacturas,
                                        fieldId: `custrecord_ptly_letra_pp_canje_vb_imp_lt`,
                                        value: montoLetraPF
                                    });

                                    let importeAplicar = record.getCurrentSublistValue({
                                        sublistId: idSublistFacturas,
                                        fieldId: `custrecord_ptly_letra_pp_canje_vb_imp_lt`
                                    });

                                    record.setCurrentSublistValue({
                                        sublistId: idSublistFacturas,
                                        fieldId: `custrecord_ptly_letra_pp_canje_vb_imp_le`,
                                        value: result[0].importe
                                    });

                                    record.setCurrentSublistValue({
                                        sublistId: idSublistFacturas,
                                        fieldId: `custrecord_ptly_letra_pp_canje_vb_imp_rt`,
                                        value: result[0].importeRet
                                    });

                                    /*record.setCurrentSublistValue({
                                        sublistId: idSublistFacturas,
                                        fieldId: `custrecord_ptly_letra_pp_canje_vb_imp_rf`,
                                        value: montoLetraPFRet
                                    });*/

                                    //log.debug(`674`, `m: ${m} - importeAplicar: ${importeAplicar} - arrayFacturasSum: ${JSON.stringify(arrayFacturasSum)}`);
                                    let resultFilter = arrayFacturasSum.filter(element => element.idFactura == arrayBills[m].id);
                                    //log.debug(`676`, `m: ${m} - resultFilter: ${JSON.stringify(resultFilter)} - resultFilter.length: ${resultFilter.length}`);
                                    if (resultFilter.length == 0) {
                                        let result = 0.00;
                                        //log.debug(`680`, `m: ${m} - arrayBills[m].id: ${arrayBills[m].id} - montoCanje: ${montoCanje} - importeAplicar: ${importeAplicar}`);
                                        result = parseFloat(montoCanje, 10) - parseFloat(importeAplicar, 10);
                                        let objeto = { idFactura: arrayBills[m].id, montoCanjeFactura: montoCanje, importeAplicar: result.toFixed(2), indiceKey: m };
                                        arrayFacturasSum.push(objeto);
                                        //log.debug(`684`, `m: ${m} - arrayFacturasSum: ${JSON.stringify(arrayFacturasSum)}`);
                                    }
                                    else {
                                        for (let n = 0; n < arrayFacturasSum.length; n++) {
                                            if (arrayFacturasSum[n].idFactura == arrayBills[m].id) {
                                                //log.debug(`692`, `m: ${m} - arrayBills[m].id: ${arrayBills[m].id} - arrayFacturasSum[n].importeAplicar: ${arrayFacturasSum[n].importeAplicar} - importeAplicar: ${importeAplicar}`);
                                                let result = parseFloat(arrayFacturasSum[n].importeAplicar, 10) - parseFloat(importeAplicar, 10);
                                                arrayFacturasSum[n].importeAplicar = result.toFixed(2);
                                                arrayFacturasSum[n].indiceKey = count;
                                                //log.debug(`696`, `m: ${m} - arrayFacturasSum: ${JSON.stringify(arrayFacturasSum)}`);
                                            }
                                        }
                                    }
                                    let objeto = { ordenLetra: orden, idFactura: arrayBills[m].id, montoCanjeFactura: montoCanje, montoAplicar: importeAplicar };
                                    arrayFacturas.push(objeto);
                                }

                                record.commitLine({
                                    sublistId: idSublistFacturas
                                });

                                count = parseInt(count) + parseInt(1);
                            }
                        }//END FOR
                        log.debug(`922`, `arrayFacturas: ${JSON.stringify(arrayFacturas)} - arrayFacturasSum: ${JSON.stringify(arrayFacturasSum)}`);
                    }//END FOR

                    if (arrayFacturas.length > 0 && arrayFacturasSum.length > 0) {
                        qtyFacturasDet = record.getLineCount({
                            sublistId: idSublistFacturas
                        });

                        //SE RECORRE NUEVAMENTE SUBLISTA DE FACTURAS PARA ACTUALIZAR IMPORTES DE LETRAS Y RETENCIONES
                        for (let j = 0; j < qtyFacturasDet; j++) {
                            let montoAplicar = 0.00
                            //log.debug(`723.`,`${proceso} - j-indice: ${j}`);

                            let result = arrayFacturasSum.filter(element => element.indiceKey == j && element.montoAplicar != 0.00);
                            //log.debug(`726`, `j: ${j} - result: ${JSON.stringify(result)}`);
                            if (result.length > 0) {
                                record.selectLine({
                                    sublistId: idSublistFacturas,
                                    line: j
                                });

                                //IMPORTE A APLICAR DE LETRA EN FACTURA EN LETRA (ACTUAL)
                                montoAplicar = record.getCurrentSublistValue({
                                    sublistId: idSublistFacturas,
                                    fieldId: 'custrecord_ptly_letra_pp_canje_vb_imp_lt'
                                });
                                log.debug(`739`, `j: ${j} - montoAplicar: ${montoAplicar}`);
                                montoAplicar = parseFloat(montoAplicar, 10) + parseFloat(result[0].importeAplicar, 10);
                                //log.debug(`741`, `j: ${j} - montoAplicar: ${montoAplicar}`);

                                //IMPORTE A APLICAR DE LETRA EN FACTURA EN LETRA (NUEVA)
                                record.setCurrentSublistValue({
                                    sublistId: idSublistFacturas,
                                    fieldId: 'custrecord_ptly_letra_pp_canje_vb_imp_lt',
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

        let loadBills = (objParams) => {

            log.debug(`808.`, `objParams: ${JSON.stringify(objParams)}`);

            let arrayBill = new Array();

            try {
                let saveSearch = search.load({
                    id: `customsearch_ptly_pend_bill_2_f`
                });

                if (!isEmpty(objParams.subsidiary)) {
                    let filtroSubsidiary = search.createFilter({
                        name: `subsidiary`,
                        operator: search.Operator.IS,
                        values: objParams.subsidiary
                    });
                    saveSearch.filters.push(filtroSubsidiary);
                }

                let filtroCustomer = search.createFilter({
                    name: `entity`,
                    operator: search.Operator.IS,
                    values: objParams.vendor
                });
                saveSearch.filters.push(filtroCustomer);

                let filtroCurrency = search.createFilter({
                    name: `currency`,
                    operator: search.Operator.IS,
                    values: objParams.currency
                });
                saveSearch.filters.push(filtroCurrency);

                let filtroFromDate = search.createFilter({
                    name: `trandate`,
                    operator: search.Operator.ONORAFTER,
                    values: objParams.fromDate
                });
                saveSearch.filters.push(filtroFromDate);

                let filtroEndDate = search.createFilter({
                    name: `trandate`,
                    operator: search.Operator.ONORBEFORE,
                    values: objParams.endDate
                });
                saveSearch.filters.push(filtroEndDate);

                if (!isEmpty(objParams.cxp)) {
                    let filtroCxP = search.createFilter({
                        name: `account`,
                        operator: search.Operator.IS,
                        values: objParams.cxp
                    });
                    saveSearch.filters.push(filtroCxP);
                }

                if (objParams.letrasPendProc.length > 0) {
                    let filtroID = search.createFilter({
                        name: `internalid`,
                        operator: search.Operator.NONEOF,
                        values: objParams.letrasPendProc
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
                    objInvoice.detraccion = completeResultSet[i].getValue({ name: resultSearch.columns[8] });
                    objInvoice.tc = completeResultSet[i].getValue({ name: resultSearch.columns[9] });
                    objInvoice.sub_ar = completeResultSet[i].getValue({ name: resultSearch.columns[10] });
                    objInvoice.prov_ar = completeResultSet[i].getValue({ name: resultSearch.columns[11] });
                    objInvoice.prov_bc = completeResultSet[i].getValue({ name: resultSearch.columns[12] });
                    objInvoice.pendingAmountSoles = completeResultSet[i].getValue({ name: resultSearch.columns[13] });
                    objInvoice.TotalAmountSoles = completeResultSet[i].getValue({ name: resultSearch.columns[17] });
                    arrayBill.push(objInvoice);
                }

                return arrayBill;
            }
            catch (e) {
                log.error(`918.`, `Excepcion en function loadBills - Detalles: ${JSON.stringify(e)}`);
                return arrayBill;
            }
        }

        let getLetrasPendientes = (subsidiary, vendor, currency) => {
            let arrayResult = [];

            try {
                let saveSearch = search.load({
                    id: `customsearch_ptly_letra_pp_canje`
                });

                if (!isEmpty(subsidiary)) {
                    let filtroSubsidiary = search.createFilter({
                        name: `custrecord_ptly_letra_pp_canje_subsidiar`,
                        operator: search.Operator.IS,
                        values: subsidiary
                    });
                    saveSearch.filters.push(filtroSubsidiary);
                }

                let filtroProveedor = search.createFilter({
                    name: `custrecord_ptly_letra_pp_canje_proveedor`,
                    operator: search.Operator.IS,
                    values: vendor
                });
                saveSearch.filters.push(filtroProveedor);

                let filtroCurrency = search.createFilter({
                    name: `custrecord_ptly_letra_pp_canje_moneda`,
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
                log.error(`988.`, `Excepcion en function getLetrasPendientes - Detalles: ${JSON.stringify(e)}`);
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
            const idSublistLetras = `recmachcustrecord_ptly_letra_pp_canje_d_letraid`;
            const idSublistFacturas = `recmachcustrecord_ptly_letra_pp_canje_vb_let_id`;
            const record = scriptContext.currentRecord;
            let arrayLetras = [];
            let arrOrden = [];
            let fieldId = `custrecord_ptly_letra_pp_canje_tot_trans`;
            let importeTotalFacturasSum = 0.00;
            let importeTotalFacturas = record.getValue({
                fieldId: fieldId
            });

            log.debug(`1032.`, `${proceso} - importeTotalFacturasSum: ${importeTotalFacturasSum} - importeTotalFacturas: ${importeTotalFacturas}`);
            log.debug(`1033.`, `${proceso} - record: ${JSON.stringify(record)}`);

            if (!isEmpty(importeTotalFacturas) && importeTotalFacturas > 0.00) {
                let qtyLetraDet = record.getLineCount({
                    sublistId: idSublistLetras
                });

                log.debug(`1041.`, `${proceso} - qtyLetraDet: ${qtyLetraDet}`);

                if (qtyLetraDet > 0) {
                    fieldId = `custrecord_ptly_letra_pp_canje_let_gen`;
                    let qtyCantLetrasEmitir = record.getValue({
                        fieldId: fieldId
                    });

                    //VALIDA CANTIDAD DE LETRAS A EMITIR VS CANTIDAD DE LINEAS DE DETALLE DE LETRAS
                    if (qtyCantLetrasEmitir != qtyLetraDet) {
                        let label = nlapiGetFieldLabel(fieldId);

                        let myMsg = {
                            title: `Información`,
                            message: `El valor del campo "${label}" no es igual a la cantidad de "Letras Detalle", por favor revisar y ajustar.`,
                        };
                        dialog.alert(myMsg);

                        return false;
                    }
                    else {
                        let numeroTrans = null;

                        for (let j = 0; j < qtyLetraDet; j++) {
                            log.debug(`1069.`, `${proceso} - j-indice: ${j}`);
                            let numeroTransCurr = null;

                            record.selectLine({
                                sublistId: idSublistLetras,
                                line: j
                            });

                            fieldId = `custrecord_ptly_letra_pp_canje_d_importe`;
                            let importe = record.getCurrentSublistValue({
                                sublistId: idSublistLetras,
                                fieldId: fieldId
                            });

                            fieldId = `custrecord_ptly_letra_pp_canje_d_imp_ret`;
                            let importeRet = record.getCurrentSublistValue({
                                sublistId: idSublistLetras,
                                fieldId: fieldId
                            });

                            fieldId = `custrecord_ptly_letra_pp_canje_d_num`;
                            let numero = record.getCurrentSublistValue({
                                sublistId: idSublistLetras,
                                fieldId: fieldId
                            });

                            fieldId = `custrecord_ptly_letra_pp_canje_d_orden`;
                            let orden = record.getCurrentSublistValue({
                                sublistId: idSublistLetras,
                                fieldId: fieldId
                            });

                            let objLetras = { orden: orden, importe: importe };
                            arrayLetras.push(objLetras);
                            arrOrden.push(orden);

                            if (isEmpty(numero)) {
                                let label = `Numero`;
                                let numLinea = (parseInt(j) + parseInt(1));
                                let myMsg = {
                                    title: `Información`,
                                    message: `El valor del campo "${label}" en la sublista "Letras Detalle" linea #${numLinea} debe tener valor, por favor revisar y ajustar.`,
                                };
                                dialog.alert(myMsg);

                                return false;
                            }

                            fieldId = `custrecord_ptly_letra_pp_canje_d_serie`;
                            let serie = record.getCurrentSublistValue({
                                sublistId: idSublistLetras,
                                fieldId: fieldId
                            });

                            if (isEmpty(serie)) {
                                let label = `Serie`;
                                let numLinea = (parseInt(j) + parseInt(1));
                                let myMsg = {
                                    title: `Información`,
                                    message: `El valor del campo "${label}" en la sublista "Letras Detalle" linea #${numLinea} debe tener valor, por favor revisar y ajustar.`,
                                };
                                dialog.alert(myMsg);

                                return false;
                            }

                            numeroTransCurr = `${serie}${numero}`;

                            if (!isEmpty(numeroTrans)) {
                                if (numeroTransCurr == numeroTrans) {
                                    let numLinea = (parseInt(j) + parseInt(1));
                                    let myMsg = {
                                        title: `Información`,
                                        message: `La combinación de Serie y Numero de la linea #${numLinea} esta repetida con la linea anterior, por favor revisar y ajustar.`,
                                    };
                                    dialog.alert(myMsg);

                                    return false;
                                }
                                else {
                                    numeroTrans = `${serie}${numero}`;
                                }
                            }
                            else {
                                numeroTrans = `${serie}${numero}`;
                            }

                            importeTotalFacturasSum = (parseFloat(importeTotalFacturasSum, 10) + parseFloat(importe, 10) + parseFloat(importeRet, 10)).toFixed(2);
                        }

                        log.debug(`1165.`, `${proceso} - importeTotalFacturas: ${importeTotalFacturas} - importeTotalFacturasSum: ${importeTotalFacturasSum}`);

                        //VALIDA SI EL IMPORTE TOTAL DE LA TRANSACCION ES DIFERENTE A LA SUMA DE LOS IMPORTES DE DETALLE LETRA
                        if (importeTotalFacturas != importeTotalFacturasSum) {
                            fieldId = `custrecord_ptly_letra_pp_canje_tot_trans`;
                            let label = nlapiGetFieldLabel(fieldId);

                            let myMsg = {
                                title: `Información`,
                                message: `La suma de los montos de la sublista "Letras Detalle" (${importeTotalFacturasSum}) debe coincidir con valor del campo "${label}" (${importeTotalFacturas.toFixed(2)}), por favor revisar y ajustar manualmente.`,
                            };
                            dialog.alert(myMsg);

                            return false;
                        }
                        else {
                            let qtyLetraFacturas = record.getLineCount({
                                sublistId: idSublistFacturas
                            });
                            let montoAplicarSum = 0.00;
                            let montoRetenerSum = 0.00;
                            let arrFacturasDet = [];
                            let arrIdFacturas = [];

                            let importeRetencion = record.getValue({
                                fieldId: `custrecord_ptly_letra_pp_canje_tot_ret`
                            });

                            log.debug(`1195.`, `${proceso} - qtyLetraFacturas: ${qtyLetraFacturas} - importeTotalFacturas: ${importeTotalFacturas} - arrayLetras: ${JSON.stringify(arrayLetras)} - importeRetencion: ${importeRetencion}`);

                            for (let j = 0; j < qtyLetraFacturas; j++) {
                                record.selectLine({
                                    sublistId: idSublistFacturas,
                                    line: j
                                });

                                let ordenLetra = record.getCurrentSublistValue({
                                    sublistId: idSublistFacturas,
                                    fieldId: 'custrecord_ptly_letra_pp_canje_vb_orden'
                                });

                                let idFactura = record.getCurrentSublistValue({
                                    sublistId: idSublistFacturas,
                                    fieldId: 'custrecord_ptly_letra_pp_canje_vb_bill'
                                });

                                let tranid = record.getCurrentSublistValue({
                                    sublistId: idSublistFacturas,
                                    fieldId: 'custrecord_ptly_letra_pp_canje_vb_bill_display'
                                });

                                let montoCanjeFactura = record.getCurrentSublistValue({
                                    sublistId: idSublistFacturas,
                                    fieldId: 'custrecord_ptly_letra_pp_canje_vb_imp_p'
                                });

                                let montoAplicar = record.getCurrentSublistValue({
                                    sublistId: idSublistFacturas,
                                    fieldId: 'custrecord_ptly_letra_pp_canje_vb_imp_lt'
                                });

                                let montoRetener = record.getCurrentSublistValue({
                                    sublistId: idSublistFacturas,
                                    fieldId: 'custrecord_ptly_letra_pp_canje_vb_imp_rf'
                                });

                                let montoTotalLetra = record.getCurrentSublistValue({
                                    sublistId: idSublistFacturas,
                                    fieldId: 'custrecord_ptly_letra_pp_canje_vb_imp_le'
                                });

                                montoAplicarSum = parseFloat(montoAplicarSum, 10) + parseFloat(montoAplicar);
                                montoRetenerSum = parseFloat(montoRetenerSum, 10) + parseFloat(montoRetener);
                                let objeto = { ordenLetra: ordenLetra, idFactura: idFactura, montoCanjeFactura: montoCanjeFactura, montoAplicar: montoAplicar, montoTotalLetra: montoTotalLetra, tranid: tranid };
                                arrFacturasDet.push(objeto);
                                arrIdFacturas.push(idFactura);

                                //VALIDA QUE EL IMPORTE DE LA LETRA A APLICAR SOBRE LA FACTURA NO SEA MAYOR AL IMPORTE DE LA MISMA
                                if (montoAplicar > montoCanjeFactura) {
                                    let numLinea = (parseInt(j) + parseInt(1));
                                    let myMsg = {
                                        title: `Información`,
                                        message: `El "Monto Letra A Aplicar Sobre Factura" (${montoAplicar.toFixed(2)}) no puede ser mayor al "Monto Canje Factura" ${montoCanjeFactura.toFixed(2)}, por favor revisar la linea #${numLinea} de la "${tranid}" en la sublista "Canje de Letra Facturas"`,
                                    };
                                    dialog.alert(myMsg);

                                    return false;
                                }

                                let result = arrayLetras.filter(element => element.orden == ordenLetra);
                                log.debug(`1253`, `j: ${j} - result: ${JSON.stringify(result)}`);
                                if (result.length > 0) {
                                    if (result[0].importe != montoTotalLetra) {
                                        let myMsg = {
                                            title: `Información`,
                                            message: `El importe de la letra con orden #${ordenLetra} debe ser igual en la sublista "Canje de Letra Detalle" y "Canje de Letra Factura", por favor presione el botón "Actualizar Importes Letras" para actualizar`,
                                        };
                                        dialog.alert(myMsg);

                                        return false;
                                    }
                                }

                            }//END FOR

                            log.debug(`1270.`, `${proceso} - montoAplicarSum: ${montoAplicarSum} - importeTotalFacturas: ${importeTotalFacturas} importeRetencion: ${importeRetencion} - arrFacturasDet: ${JSON.stringify(arrFacturasDet)} - arrOrden: ${JSON.stringify(arrOrden)}`);
                            montoAplicarSum = montoAplicarSum.toFixed(2);
                            montoRetenerSum = montoRetenerSum.toFixed(2);

                            //IMPORTE TOTAL CANJE
                            fieldId = `custrecord_ptly_letra_pp_canje_total_can`;
                            let impCanje = record.getValue({
                                fieldId: fieldId
                            });
                            log.debug(`1272.`, `${proceso} - montoAplicarSum: ${montoAplicarSum} - impCanje: ${impCanje}`);
                            //VALIDA QUE LA SUMA DE LOS IMPORTES DE LETRAS A APLICAR SOBRE LAS FACTURAS NO SEA MAYOR AL IMPORTE TOTAL DEL CANJE
                            if (montoAplicarSum != impCanje) {
                                let myMsg = {
                                    title: `Información`,
                                    message: `La suma de los "Monto Letra A Aplicar Sobre Factura" (${montoAplicarSum}) deben coincidir con el importe "Total A Canjear" (${impCanje})`,
                                };
                                dialog.alert(myMsg);

                                return false;
                            }
                            else {
                                log.debug(`1299.`, `${proceso} - montoRetenerSum: ${montoRetenerSum} - importeRetencion: ${importeRetencion}`);
                                if (montoRetenerSum != importeRetencion) {
                                    let myMsg = {
                                        title: `Información`,
                                        message: `La suma de los "Monto Retención Factura Por Letra" (${montoRetenerSum}) deben coincidir con el importe "Total A Retener" (${importeRetencion.toFixed(2)})`,
                                    };
                                    dialog.alert(myMsg);

                                    return false;
                                }
                                else {
                                    if (arrIdFacturas.length > 0) {
                                        for (let j = 0; j < arrIdFacturas.length; j++) {
                                            let result = arrFacturasDet.filter(element => element.idFactura == arrIdFacturas[j]);

                                            log.debug(`1318`, `j: ${j} - result: ${JSON.stringify(result)}`);

                                            if (result.length > 0) {
                                                let sumImpAplicar = 0.00;
                                                for (let k = 0; k < result.length; k++) {
                                                    sumImpAplicar = (parseFloat(result[k].montoAplicar, 10) + parseFloat(sumImpAplicar, 10)).toFixed(2);
                                                }
                                                log.debug(`1327`, `sumImpAplicar: ${sumImpAplicar}`);

                                                if (sumImpAplicar != result[0].montoCanjeFactura) {
                                                    let myMsg = {
                                                        title: `Información`,
                                                        message: `La suma de "Monto Letra A Aplicar Sobre Factura" para la "${result[0].tranid}" (${sumImpAplicar}), no puede ser diferente al "Monto Canje Factura" (${result[0].montoCanjeFactura.toFixed(2)}), por favor verifique`,
                                                    };
                                                    dialog.alert(myMsg);

                                                    return false;
                                                }
                                            }
                                        }//END FOR

                                        log.debug(`1342`, `arrOrden.length: ${arrOrden.length} - arrOrden: ${JSON.stringify(arrOrden)} - arrFacturasDet: ${JSON.stringify(arrFacturasDet)}`);
                                        if (arrOrden.length > 0) {
                                            for (let j = 0; j < arrOrden.length; j++) {
                                                let result = arrFacturasDet.filter(element => element.ordenLetra == arrOrden[j]);

                                                log.debug(`1349`, `j: ${j} - result: ${JSON.stringify(result)}`);

                                                if (result.length > 0) {
                                                    let sumImpAplicar = 0.00;
                                                    for (let k = 0; k < result.length; k++) {
                                                        sumImpAplicar = (parseFloat(result[k].montoAplicar, 10) + parseFloat(sumImpAplicar, 10)).toFixed(2);
                                                    }
                                                    log.debug(`1358`, `sumImpAplicar: ${sumImpAplicar}`);

                                                    if (sumImpAplicar != result[0].montoTotalLetra) {
                                                        let myMsg = {
                                                            title: `Información`,
                                                            message: `La suma de "Monto Letra A Aplicar Sobre Factura" (${sumImpAplicar}), no puede ser diferente de "Monto Total Letra" (${result[0].montoTotalLetra.toFixed(2)}) con orden #${arrOrden[j]}, por favor verifique`,
                                                        };
                                                        dialog.alert(myMsg);

                                                        return false;
                                                    }
                                                }
                                            }//END FOR

                                            return true;
                                        }
                                        else {
                                            return true;
                                        }
                                    }
                                    else {
                                        return true;
                                    }
                                }
                            }
                        }
                    }
                }
                else {
                    let myMsg = {
                        title: `Información`,
                        message: `El registro de debe contener al menos un "Letras Detalle" para poder guardar.`,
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

            let data = [];
            let ssTransactions = search.load({
                id: `customsearch_ptly_nufocus_hab_func`
            });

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
                objeto.idSubsidiaria = completeResultSet[j].getValue(resultSearch.columns[13]);
                data.push(objeto);
            }

            return data;
        }

        let getConfigWHT = (subsidiaria) => {

            let data = [];
            let ssConfig = search.load({
                id: `customsearch_ptly_letra_pp_ns_pe_wh`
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
                let objeto = {};
                objeto.idConfig = completeResultSet[j].getValue(resultSearch.columns[0]);
                objeto.porcRetencion = completeResultSet[j].getValue(resultSearch.columns[2]);
                objeto.montoRetencion = completeResultSet[j].getValue(resultSearch.columns[7]);
                data.push(objeto);
            }

            return data;
        }

        let actualizarImporteLetras = () => {

            const proceso = `Actualizar Importes letras: `;
            const idSublistLetras = `recmachcustrecord_ptly_letra_pp_canje_d_letraid`;
            const idSublistFacturas = `recmachcustrecord_ptly_letra_pp_canje_vb_let_id`;
            const idSublist = `custpage_sublistfacturas`;
            let record = currentRecord.get();
            let arrayLetras = [];
            let arrayFacturas = [];
            let arrayIdFacturas = [];
            let fieldId = ``;

            let qtyLetraDet = record.getLineCount({
                sublistId: idSublistLetras
            });

            //IMPORTE TOTAL CANJE
            fieldId = `custrecord_ptly_letra_pp_canje_total_can`;
            let impCanje = record.getValue({
                fieldId: fieldId
            });

            //IMPORTE TOTAL RETENCION
            fieldId = `custrecord_ptly_letra_pp_canje_tot_ret`;
            let impRet = record.getValue({
                fieldId: fieldId
            });

            //IMPORTE TOTAL TRANSACCION
            fieldId = `custrecord_ptly_letra_pp_canje_tot_trans`;
            let impTotal = record.getValue({
                fieldId: fieldId
            });

            let impRetSum = 0.00;
            let qtyBills = record.getLineCount({
                sublistId: idSublist
            });
            let dispAmountSumCRet = 0.00;

            log.debug(`1781.`, `${proceso} - qtyBills: ${qtyBills}`);

            for (i = 0; i < qtyBills; i++) {
                record.selectLine({
                    sublistId: idSublist,
                    line: i
                });

                let apply = record.getCurrentSublistValue({
                    sublistId: idSublist,
                    fieldId: `custrecord_checkbox`
                });

                if (apply) {
                    let dispAmount = record.getCurrentSublistValue({
                        sublistId: idSublist,
                        fieldId: `custrecord_monto_disp`
                    });

                    let pendingAmountRet = record.getCurrentSublistValue({
                        sublistId: idSublist,
                        fieldId: `custrecord_monto_ret`
                    });

                    if (pendingAmountRet > 0)
                        dispAmountSumCRet = parseFloat(dispAmountSumCRet, 10) + parseFloat(dispAmount, 10);
                }
            }

            log.debug(`1812.`, `${proceso} - impCanje: ${impCanje} - impRet: ${impRet} - impTotal: ${impTotal} - qtyLetraDet: ${qtyLetraDet}`);
            if (qtyLetraDet > 0) {
                //SE RECORRE SUBLISTA DE LETRAS PARA OBTENER DETALLE Y ACTUALIZAR IMPORTE DE RETENCIONES
                for (let j = 0; j < qtyLetraDet; j++) {
                    record.selectLine({
                        sublistId: idSublistLetras,
                        line: j
                    });

                    //ORDEN
                    fieldId = `custrecord_ptly_letra_pp_canje_d_orden`;
                    let orden = record.getCurrentSublistValue({
                        sublistId: idSublistLetras,
                        fieldId: fieldId
                    });

                    //IMPORTE LETRA
                    fieldId = `custrecord_ptly_letra_pp_canje_d_importe`;
                    let importe = record.getCurrentSublistValue({
                        sublistId: idSublistLetras,
                        fieldId: fieldId
                    });

                    //IMPORTE LETRA RETENCION
                    fieldId = `custrecord_ptly_letra_pp_canje_d_imp_ret`;
                    let importeRet = record.getCurrentSublistValue({
                        sublistId: idSublistLetras,
                        fieldId: fieldId
                    });

                    let coeficiente = 1;
                    let letraRet = 0.00;

                    if (importeRet > 0.00) {
                        coeficiente = parseFloat(importe, 10) / parseFloat(impCanje, 10);
                        importeRet = (parseFloat(impRet, 10) * parseFloat(coeficiente, 10)).toFixed(2);
                        impRetSum = parseFloat(impRetSum, 10) + parseFloat(importeRet, 10);

                        if (j == (qtyLetraDet - 1)) {
                            letraRet = parseFloat(impRet, 10) - parseFloat(impRetSum, 10) + parseFloat(importeRet, 10);
                        }
                        else {
                            letraRet = importeRet
                        }

                        fieldId = `custrecord_ptly_letra_pp_canje_d_imp_ret`;
                        record.setCurrentSublistValue({
                            sublistId: idSublistLetras,
                            fieldId: fieldId,
                            value: letraRet
                        });

                        record.commitLine({
                            sublistId: idSublistLetras
                        });
                    }

                    let objeto = { orden: orden, importe: importe, importeRet: letraRet };

                    arrayLetras.push(objeto);
                }//END FOR

                log.debug(`1879.`, `${proceso} - arrayLetras: ${JSON.stringify(arrayLetras)}`);
                if (arrayLetras.length > 0) {
                    let qtyFacturasDet = record.getLineCount({
                        sublistId: idSublistFacturas
                    });

                    log.debug(`1886.`, `${proceso} - qtyFacturasDet: ${qtyFacturasDet}`);

                    //SE RECORRE SUBLISTA DE FACTURAS PARA ACTUALIZAR IMPORTES DE LETRAS Y RETENCIONES
                    for (let j = 0; j < qtyFacturasDet; j++) {
                        let montoRetFcPLetra = 0.00

                        record.selectLine({
                            sublistId: idSublistFacturas,
                            line: j
                        });

                        let ordenLetra = record.getCurrentSublistValue({
                            sublistId: idSublistFacturas,
                            fieldId: 'custrecord_ptly_letra_pp_canje_vb_orden'
                        });

                        let idFactura = record.getCurrentSublistValue({
                            sublistId: idSublistFacturas,
                            fieldId: 'custrecord_ptly_letra_pp_canje_vb_bill'
                        });

                        let montoCanjeFC = record.getCurrentSublistValue({
                            sublistId: idSublistFacturas,
                            fieldId: 'custrecord_ptly_letra_pp_canje_vb_imp_p'
                        });

                        let montoCanjeTotal = record.getCurrentSublistValue({
                            sublistId: idSublistFacturas,
                            fieldId: 'custrecord_ptly_letra_pp_canje_vb_canj_t'
                        });

                        let montoRetFactura = record.getCurrentSublistValue({
                            sublistId: idSublistFacturas,
                            fieldId: 'custrecord_ptly_letra_pp_canje_vb_imp_re'
                        });

                        let montoRetFacturaLetra = record.getCurrentSublistValue({
                            sublistId: idSublistFacturas,
                            fieldId: 'custrecord_ptly_letra_pp_canje_vb_imp_rf'
                        });

                        log.debug(`1928`, `j: ${j} - montoCanjeFC: ${montoCanjeFC} - montoCanjeTotal: ${montoCanjeTotal} - montoRetFactura: ${montoRetFactura} - montoRetFacturaLetra: ${montoRetFacturaLetra}`);
                        let coeficiente = parseFloat(montoCanjeFC, 10) / parseFloat(montoCanjeTotal, 10);
                        let montoRetFcPLetraAux = 0.00;
                        log.debug(`1932`, `j: ${j} - coeficiente: ${coeficiente}`);

                        let result = arrayLetras.filter(element => element.orden == ordenLetra);
                        if (result.length > 0) {
                            //IMPORTE TOTAL LETRA
                            record.setCurrentSublistValue({
                                sublistId: idSublistFacturas,
                                fieldId: 'custrecord_ptly_letra_pp_canje_vb_imp_le',
                                value: result[0].importe
                            });

                            if (montoRetFactura > 0) {
                                let coeficienteRet = parseFloat(montoCanjeFC, 10) / parseFloat(dispAmountSumCRet, 10);
                                log.debug(`1946`, `j: ${j} - coeficienteRet: ${coeficienteRet}`);
                                //IMPORTE TOTAL LETRA RETENCION
                                record.setCurrentSublistValue({
                                    sublistId: idSublistFacturas,
                                    fieldId: 'custrecord_ptly_letra_pp_canje_vb_imp_rt',
                                    value: result[0].importeRet
                                });

                                montoRetFcPLetra = parseFloat(result[0].importeRet, 10) * parseFloat(coeficienteRet, 10);
                                //IMPORTE RETENCION P FACTURA EN LETRA
                                record.setCurrentSublistValue({
                                    sublistId: idSublistFacturas,
                                    fieldId: 'custrecord_ptly_letra_pp_canje_vb_imp_rf',
                                    value: montoRetFcPLetra
                                });

                                montoRetFcPLetraAux = record.getCurrentSublistValue({
                                    sublistId: idSublistFacturas,
                                    fieldId: 'custrecord_ptly_letra_pp_canje_vb_imp_rf'
                                });
                            }

                            record.commitLine({
                                sublistId: idSublistFacturas
                            });
                        }

                        let aplicaRet = false;

                        if (montoRetFactura > 0)
                            aplicaRet = true;

                        let objeto = { ordenLetra: ordenLetra, idFactura: idFactura, montoRetFactura: montoRetFactura, montoRetFcPLetra: montoRetFcPLetraAux, aplicaRet: aplicaRet };
                        arrayFacturas.push(objeto);

                    }//END FOR
                    log.debug(`1982`, `arrayFacturas: ${JSON.stringify(arrayFacturas)}`);

                    if (arrayFacturas.length > 0) {
                        let arrayFacturasRet = [];

                        //SE RECORRE ARREGLO DE FACTURAS PARA SUMARIZAR LOS IMPORTES DE RETENCION POR FACTURA
                        for (let j = 0; j < arrayFacturas.length; j++) {
                            let result = arrayFacturas.filter(element => element.idFactura == arrayFacturas[j].idFactura);
                            log.debug(`1992`, `j: ${j} - result: ${JSON.stringify(result)}`);
                            if (result.length > 0) {
                                let sum = 0.00;
                                let resultFilter = arrayIdFacturas.filter(element => element == arrayFacturas[j].idFactura);
                                log.debug(`1997`, `j: ${j} - resultFilter: ${JSON.stringify(resultFilter)} - resultFilter.length: ${resultFilter.length}`);
                                if (resultFilter.length == 0) {
                                    for (let k = 0; k < result.length; k++) {
                                        sum = parseFloat(sum, 10) + parseFloat(result[k].montoRetFcPLetra, 10);
                                    }//END FOR
                                    log.debug(`2004`, `idFactura: ${arrayFacturas[j].idFactura} - sum: ${sum}`);
                                    let objeto = { idFactura: result[0].idFactura, montoRetFactura: result[0].montoRetFactura, montoRetFacturaCalculado: sum };
                                    log.debug(`2006`, `objeto: ${JSON.stringify(objeto)}`);
                                    arrayFacturasRet.push(objeto);
                                }
                                arrayIdFacturas.push(arrayFacturas[j].idFactura);
                            }
                        }//END FOR
                        log.debug(`2012`, `arrayFacturasRet: ${JSON.stringify(arrayFacturasRet)}`);

                        if (arrayFacturasRet.length > 0) {
                            let updSublist = false;
                            //SE RECORRE NUEVAMENTE ARREGLO DE FACTURAS PARA VERIFICAR SI LA SUMA DE LOS TOTALES DE RETENCION COINCIDEN CON EL TOTAL A RETENER POR CADA FACTURA
                            for (let j = 0; j < arrayFacturas.length; j++) {
                                for (let k = 0; k < arrayFacturasRet.length; k++) {
                                    if (arrayFacturas[j].idFactura == arrayFacturasRet[k].idFactura) {
                                        let result = 0.00;
                                        result = parseFloat(arrayFacturasRet[k].montoRetFactura, 10) - parseFloat(arrayFacturas[j].montoRetFcPLetra, 10);
                                        arrayFacturasRet[k].montoRetFactura = result.toFixed(2);
                                        arrayFacturasRet[k].indiceKey = j;
                                        updSublist = true;
                                    }
                                }
                            }
                            log.debug(`2032`, `arrayFacturasRet: ${JSON.stringify(arrayFacturasRet)}`);

                            if (updSublist) {
                                //SE RECORRE NUEVAMENTE SUBLISTA DE FACTURAS PARA ACTUALIZAR IMPORTES DE LETRAS Y RETENCIONES
                                for (let j = 0; j < qtyFacturasDet; j++) {
                                    let montoRetFcPLetra = 0.00
                                    let result = arrayFacturasRet.filter(element => element.indiceKey == j && element.montoRetFactura != 0.00);

                                    if (result.length > 0) {
                                        record.selectLine({
                                            sublistId: idSublistFacturas,
                                            line: j
                                        });

                                        //IMPORTE RETENCION P FACTURA EN LETRA (ACTUAL)
                                        montoRetFcPLetra = record.getCurrentSublistValue({
                                            sublistId: idSublistFacturas,
                                            fieldId: 'custrecord_ptly_letra_pp_canje_vb_imp_rf'
                                        });
                                        log.debug(`2054`, `j: ${j} - montoRetFcPLetra: ${montoRetFcPLetra}`);
                                        montoRetFcPLetra = parseFloat(montoRetFcPLetra, 10) + parseFloat(result[0].montoRetFactura, 10);
                                        log.debug(`2057`, `j: ${j} - montoRetFcPLetra: ${montoRetFcPLetra}`);

                                        //IMPORTE RETENCION P FACTURA EN LETRA (NUEVO)
                                        record.setCurrentSublistValue({
                                            sublistId: idSublistFacturas,
                                            fieldId: 'custrecord_ptly_letra_pp_canje_vb_imp_rf',
                                            value: montoRetFcPLetra
                                        });

                                        record.commitLine({
                                            sublistId: idSublistFacturas
                                        });
                                    }
                                }//END FOR
                            }
                        }
                    }
                }
            }
        }

        let getCompanyInformationData = () => {

            let responseObj = { error: false, mensaje: ``, response: null, body: null };

            try {
                let urlResolve = url.resolveScript({
                    scriptId: `customscript_ptly_letra_pp_get_ci_sl`,
                    deploymentId: `customdeploy1`,
                    returnExternalUrl: true
                });

                log.debug(`2101`, `urlResolve: ${urlResolve}`);

                if (!isEmpty(urlResolve)) {
                    let response = https.get({
                        url: urlResolve
                    });

                    if (response.code == 200) {
                        responseObj.response = response;
                        responseObj.body = JSON.parse(response.body);
                    }
                }
                return responseObj;
            }
            catch (e) {
                responseObj.error = true;
                responseObj.mensaje = `Excepcion inesperada al invocar función getCompanyInformationData - Detalle: ${JSON.stringify(e)}`;
            }

            return data;
        }

        let getDataVendor = (VendorID) => {
          var vendorSearchObj = search.create({
                                type: "vendor",
                                filters:
                                      [
                                            ["internalid","anyof",VendorID]
                                      ],
                               columns:
                               [
                                  search.createColumn({
                                     name: "formulatext",
                                     formula: "NVL({custentity_ns_agen_reten},'F')",
                                     label: "AR"
                                  }),
                                  search.createColumn({
                                     name: "formulatext",
                                     formula: "NVL({custentity_ns_buen_contri},'F')",
                                     label: "BC"
                                  })
                               ]
          });
           var searchResult = vendorSearchObj.run().getRange({
                start: 0,
                end: 1
              });
           if (searchResult.length != null && searchResult.length > 0) {
             var row = searchResult[0].columns;
             var ar = searchResult[0].getValue(row[0]);
             var bc = searchResult[0].getValue(row[1]);
             console.log("getDataVendor", "ar: " + ar + " bc: "+ bc);
             var vendor_ar = false;
             var vendor_bc = false;
              if (ar == `T`)  vendor_ar = true;
             if (bc == `T`)  vendor_bc = true;
             if (!vendor_ar && !vendor_bc){
               return false;
             } else {
               return true;
             }
           }
        }

        return {
            buscarBills: buscarBills,
            calcularLetras: calcularLetras,
            actualizarImporteLetras: actualizarImporteLetras,
            fieldChanged: fieldChanged,
            saveRecord: saveRecord
        };

    });