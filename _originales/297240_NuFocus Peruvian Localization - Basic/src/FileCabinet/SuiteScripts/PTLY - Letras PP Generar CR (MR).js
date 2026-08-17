/**
 *@NApiVersion 2.1
 *@NScriptType MapReduceScript
 *@NModuleScope Public
 */
define([`N/record`, `N/search`, `N/runtime`, `N/format`],

    function (record, search, runtime, format) {

        let getInputData = () => {

            const proceso = `PTLY - Letras PP Generar CR (MR)`;
            let dataProcesar = [];

            log.audit(proceso, `GetInputData - INICIO`);

            try {
                let data = getDetails();

                if (data.length > 0) {
                    dataProcesar = data;
                }
                else {
                    log.error(proceso, `No se encontró información de transacciones a procesar`);
                }

                log.audit(proceso, `Cantidad de registros a procesar: ${dataProcesar.length} - Data a procesar: ${JSON.stringify(dataProcesar)}`);

                log.debug(proceso, `GetInputData - FIN`);

                return dataProcesar;
            }
            catch (err) {
                log.error(proceso, `Excepción: ${JSON.stringify(err)}`);
                return null;
            }
        }

        let map = (context) => {

            const proceso = `PTLY - Letras PP Generar CR - Map`;

            log.debug(proceso, `Map - INICIO`);

            try {
                let result = JSON.parse(context.value);
                log.debug(proceso, `Map - Datos a procesar: ` + JSON.stringify(result));

                if (!isEmpty(result)) {
                    let key = `${result.idVendorPayment}`;
                    context.write(key, JSON.stringify(result));
                }
            }
            catch (e) {
                log.error(proceso, `Excepción: ${JSON.stringify(e.message)}`);
            }
            log.debug(proceso, `Map - FIN`);
        }

        let reduce = (context) => {

            const proceso = `PTLY - Letras PP Generar CR - Reduce`;
            const script = runtime.getCurrentScript();

            log.debug(proceso, `Reduce - INICIO`);
            log.debug(proceso, `73. Remaining usage: ${script.getRemainingUsage()} - time ${new Date()}`);

            let respuesta = { error: false, message: ``, key: context.key, data: {} };
            let mensaje = ``;

            try {
                log.debug(proceso, `80. Reduce - Key : ${context.key} - Context Values : ${context.values}`);

                if (!isEmpty(context.values) && context.values.length > 0) {
                    for (let k = 0; k < context.values.length; k++) {
                        let data = JSON.parse(context.values[k]);

                        try {
                            let resultGetTypePayment = getTypePayment(data.idVendorPayment);
                            log.debug(proceso, `91.  resultGetTypePayment: ${JSON.stringify(resultGetTypePayment)}`);

                            let resultCreate = crearCR(data, resultGetTypePayment.payLetras, resultGetTypePayment.ccPR, resultGetTypePayment.status);
                            log.debug(proceso, `94.  resultCreate: ${JSON.stringify(resultCreate)}`);

                            if (!resultGetTypePayment.payLetras) {
                                let resultCP = createPayment(data, resultCreate.idRec);
                                log.debug(proceso, `99.  resultCP: ${JSON.stringify(resultCP)}`);
                            }

                            if (!resultCreate.error) {
                                let resultUpd = updLogVendPay(data, resultCreate.idRec, false, ``);
                                log.debug(proceso, `105.  resultUpd: ${JSON.stringify(resultUpd)}`);

                                if (!resultUpd.error) {
                                    let obj = {};
                                    obj.idCR = resultCreate.idRec;
                                    obj.idVendorPayment = data.idVendorPayment;
                                    respuesta.data = obj;
                                    context.write(context.key, JSON.stringify(obj));
                                }
                                else {
                                    log.error(proceso, `117. Error al actualizar registro Vendor Payment ID: ${data.idVendorPayment} - Detalles: ${resultUpd.mensaje}`);
                                }
                            }
                            else {
                                let mensaje = `Error al crear transaccion de Comprobante de Retencion para Vendor Payment ID: ${data.idVendorPayment} - Detalles: ${resultCreate.mensaje}`;
                                let resultUpd = updLogVendPay(data, ``, true, mensaje);
                                log.debug(proceso, `124.  resultUpd: ` + JSON.stringify(resultUpd));
                            }
                        }
                        catch (e) {
                            log.error(proceso, `Excepción: ${JSON.stringify(e.message)}`);
                        }
                    }
                }
            }
            catch (e) {
                respuesta.error = true;
                mensaje = `Excepcion Inesperada - Mensaje: ` + JSON.stringify(e.message);
                respuesta.detalle_error = mensaje;
                log.error(`Reduce error - `, mensaje);
            }
            log.debug(proceso, `Reduce - FIN`);
        }

        let summarize = (summary) => {

            const proceso = `PTLY - Letras PP Generar CR - Summarize`;
            dataProcesar = [];

            try {
                log.debug(proceso, `Inicio - Summarize - summary: ` + JSON.stringify(summary));
                let arrayVP = [];
                let arrayUpd = [];

                summary.output.iterator().each(function (key, value) {
                    let objResp = JSON.parse(value);
                    if (!isEmpty(objResp)) {
                        dataProcesar.push(objResp);
                    }
                    return true;
                });

                log.debug(proceso, `165. dataProcesada: ` + JSON.stringify(dataProcesar));

                if (dataProcesar.length > 0) {
                    for (let i = 0; i < dataProcesar.length; i++) {
                        log.debug(proceso, `171. Vendor Payment ID: ${dataProcesar[i].idVendorPayment} - Comprobante de retencion generado: ${dataProcesar[i].idCR}, procesado correctamente.`);
                        arrayVP.push(dataProcesar[i].idVendorPayment);
                    }

                    for (let i = 0; i < dataProcesar.length; i++) {
                        try {
                            let idAux = record.submitFields({
                                type: record.Type.VENDOR_PAYMENT,
                                id: dataProcesar[i].idVendorPayment,
                                values: {
                                    custbody_ptly_letra_pp_comp_ret: dataProcesar[i].idCR
                                },
                                options: {
                                    enableSourcing: false,
                                    ignoreMandatoryFields: true
                                }
                            });

                            if (!isEmpty(idAux))
                                log.debug(proceso, `191. Vendor Payment ID: ${dataProcesar[i].idVendorPayment} actualizado correctamente con ID de Comprobante de retencion generado: ${dataProcesar[i].idCR}.`);
                        }
                        catch (e) {
                            log.error(proceso, `196. Error al actualizar Vendor Payment ID: ${dataProcesar[i].idVendorPayment} con ID de Comprobante de retencion generado: ${dataProcesar[i].idCR}.`);
                        }
                    }

                    /*log.debug(proceso,`174. arrayVP: ${JSON.stringify(arrayVP)} - arrayVP.length: ${arrayVP.length}`);
                    if (arrayVP.length > 0)
                    {
                        let arrayVPClean = arrayVP.filter((item,index)=>{
                            return arrayVP.indexOf(item) === index;
                        });
                        log.debug(proceso,`180. arrayVPClean: ${JSON.stringify(arrayVPClean)} - arrayVPClean.length: ${arrayVPClean.length}`);
                        for (let i=0; i < arrayVPClean.length; i++)
                        {
                            let resultFilter = dataProcesar.filter(element => element.idVendorPayment == arrayVPClean[i]);

                            log.debug(proceso,`185. resultFilter: ${JSON.stringify(resultFilter)} - arrayUpd: ${arrayUpd}`);

                            if (resultFilter.length > 0)
                            {
                                let arrayAux = [];
                                for (let j=0; j < resultFilter.length; j++)
                                {
                                    arrayAux.push(resultFilter[j].idCR);
                                }

                                let objeto = { idVendorPayment: arrayVPClean[i], arrayRet: arrayAux };

                                arrayUpd.push(objeto);

                                if (arrayUpd.length > 0)
                                {
                                    for (let j=0; j < arrayUpd.length; j++)
                                    {
                                        let idAux = record.submitFields({
                                            type: record.Type.VENDOR_PAYMENT,
                                            id: arrayUpd[j].idVendorPayment,
                                            values: {
                                                custbody_ptly_letra_pp_comp_ret: arrayUpd[j].arrayRet
                                            },
                                            options: {
                                                enableSourcing: false,
                                                ignoreMandatoryFields : true
                                            }
                                        });

                                        log.debug(proceso,`215. idAux: ${idAux}`);
                                    }
                                }
                            }
                        }
                        log.debug(proceso,`220. arrayUpd: ${JSON.stringify(arrayUpd)}`);
                    }*/
                }

                log.audit(proceso, `Total registros procesados: ${dataProcesar.length}`);

                log.debug(proceso, `Fin - Summarize`);
            }
            catch (e) {
                log.error(`Summarize catch error`, JSON.stringify(e.message));
            }
        }

        let getDetails = () => {

            let data = [];
            let ssTransactions = search.load({
                id: `customsearch_ptly_letra_pp_fact_relac_3`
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
                objeto.idVendorPayment = completeResultSet[j].getValue(resultSearch.columns[0]);
                objeto.fecha = completeResultSet[j].getValue(resultSearch.columns[1]);
                objeto.idSubsidiaria = completeResultSet[j].getValue(resultSearch.columns[2]);
                objeto.idProveedor = completeResultSet[j].getValue(resultSearch.columns[3]);
                objeto.idMoneda = completeResultSet[j].getValue(resultSearch.columns[4]);
                objeto.impRetencion = completeResultSet[j].getValue(resultSearch.columns[5]);
                objeto.idCcpr = completeResultSet[j].getValue(resultSearch.columns[6]);
                objeto.amountPayment = completeResultSet[j].getValue(resultSearch.columns[7]);
                data.push(objeto);
            }

            return data;
        }

        let crearCR = (data, payLetras, ccPR, status) => {

            let responseObj = { error: false, mensaje: ``, idRec: null };
            const script = runtime.getCurrentScript();

            //log.debug(proceso, `Reduce - INICIO`);
            log.debug(`285`, `285. Remaining usage: ${script.getRemainingUsage()} - time ${new Date()}`);
            try {
                const idSublist = `line`;

                const recordTransac = record.create({
                    type: `customtransaction_ns_comp_ret`,
                    isDynamic: true,
                });
                let arrayTR = [];
                let subsidiaria = null;

                //SUBSIDIARIA
                if (!isEmpty(data.idSubsidiaria)) {
                    subsidiaria = data.idSubsidiaria;

                    recordTransac.setValue({
                        fieldId: `subsidiary`,
                        value: subsidiaria
                    });
                }

                //PROVEEDOR
                recordTransac.setValue({
                    fieldId: `custbody_ns_lt_cr_prov`,
                    value: data.idProveedor
                });

                //MONEDA
                recordTransac.setValue({
                    fieldId: `currency`,
                    value: data.idMoneda
                });

                //FECHA
                recordTransac.setValue({
                    fieldId: `trandate`,
                    value: format.parse({ value: data.fecha, type: format.Type.DATE })
                });

                let dataConfig = getConfigWHT(subsidiaria);

                if (dataConfig.length > 0) {
                    const configObj = dataConfig[0];
                    log.debug(`328`, `configObj: ${JSON.stringify(configObj)}`);
                    let accountVPData = getAccountVP(data.idVendorPayment);
                    log.debug(`330`, `accountVPData: ${JSON.stringify(accountVPData)} - payLetras: ${payLetras} - ccPR: ${ccPR}`);

                    if (!isEmpty(data.impRetencion) && data.impRetencion > 0.00) {
                        //DEBIT
                        recordTransac.selectNewLine({
                            sublistId: idSublist
                        });

                        if (!payLetras) {
                            //SI SE ESTA PAGANDO BILLS
                            recordTransac.setCurrentSublistValue({
                                sublistId: idSublist,
                                fieldId: `account`,
                                value: accountVPData.apacct
                            });
                        }
                        else {
                            // SI SE ESTA PAGANDO LETRAS
                            recordTransac.setCurrentSublistValue({
                                sublistId: idSublist,
                                fieldId: `account`,
                                value: ccPR
                            });
                        }

                        recordTransac.setCurrentSublistValue({
                            sublistId: idSublist,
                            fieldId: `debit`,
                            value: data.impRetencion,
                            ignoreFieldChange: false
                        });

                        recordTransac.setCurrentSublistValue({
                            sublistId: idSublist,
                            fieldId: `entity`,
                            value: data.idProveedor,
                            ignoreFieldChange: false
                        });

                        recordTransac.commitLine({
                            sublistId: idSublist
                        });
                        log.debug(`375`, `qty-line: ${recordTransac.getLineCount({ sublistId: idSublist })}`);

                        //CREDIT
                        recordTransac.selectNewLine({
                            sublistId: idSublist
                        });

                        recordTransac.setCurrentSublistValue({
                            sublistId: idSublist,
                            fieldId: `account`,
                            value: configObj.ccRetencion
                        });

                        recordTransac.setCurrentSublistValue({
                            sublistId: idSublist,
                            fieldId: `credit`,
                            value: data.impRetencion,
                            ignoreFieldChange: false
                        });

                        recordTransac.setCurrentSublistValue({
                            sublistId: idSublist,
                            fieldId: `entity`,
                            value: data.idProveedor,
                            ignoreFieldChange: false
                        });

                        recordTransac.commitLine({
                            sublistId: idSublist
                        });

                        log.debug(`406`, `qty-line: ${recordTransac.getLineCount({ sublistId: idSublist })}`);

                        if (!isEmpty(configObj.idSerieRet)) {
                            let serieData = getSerie(configObj.idSerieRet);
                            let serieImpresion = null;
                            let serieDigitos = null;
                            let serieInicio = null;
                            let tipoDocumento = null;
                            log.debug(`415`, `serieData: ${JSON.stringify(serieData)}`);

                            if (!isEmpty(serieData)) {
                                serieImpresion = serieData.custrecord_ns_serie_impresion;
                                serieInicio = serieData.custrecord_ns_serie_inicio;
                                serieDigitos = serieData.custrecord_ns_digitos;
                                tipoDocumento = serieData.custrecord_ns__serie_tipo_doc[0].value;

                                if (!isEmpty(serieImpresion)) {
                                    if (!isEmpty(serieInicio)) {
                                        if (!isEmpty(serieDigitos)) {
                                            let numero = parseInt(serieInicio) + parseInt(1);
                                            let numeroStr = numero.toString().padStart(serieDigitos, `0`);
                                            let tranid = `${serieImpresion}-${numeroStr}`;
                                            log.debug(`433`, `tranid: ${tranid}`);

                                            //TIPO DOCUMENTO
                                            recordTransac.setValue({
                                                fieldId: `custbody_ns_lt_tip_doc`,
                                                value: tipoDocumento
                                            });

                                            //SERIE
                                            recordTransac.setValue({
                                                fieldId: `custbody_ns_lt_serie_doc`,
                                                value: serieImpresion,
                                            });

                                            //NUMERO
                                            recordTransac.setValue({
                                                fieldId: `custbody_ns_lt_num_doc`,
                                                value: numeroStr
                                            });
                                            log.error('status',status)
                                            var id 
                                            if(status){
                                              id = recordTransac.save();
                                              log.debug(`454`, `Comprobante de Retencion ID: ${id}`);
                                            }else{
                                              let id = null
                                              responseObj.error = true;
                                              responseObj.mensaje = `No se generó transacción porque el estado del pago es En transito`;
                                            }
                                            

                                            if (!isEmpty(id)) {
                                                let dataFacturas = getFacturasLetras(data.idVendorPayment);
                                                log.debug(`459`, `dataFacturas: ${JSON.stringify(dataFacturas)}`);

                                                if (dataFacturas.length > 0) {
                                                    //let recVendorPayment = data.idVendorPayment;
                                                    //let recVendorPayment = null;
                                                    let recVendorPayment = record.load({
                                                        type: record.Type.VENDOR_PAYMENT,
                                                        id: data.idVendorPayment,
                                                        isDynamic: true
                                                    });

                                                    log.debug(`469`, `recVendorPayment: ${JSON.stringify(recVendorPayment)}`);

                                                    let resultLetrasPPRetencion = getLetrasPPRetencion(data.idVendorPayment);
                                                    log.emergency(`472`, `resultLetrasPPRetencion.length: ${resultLetrasPPRetencion.length} - resultLetrasPPRetencion: ${JSON.stringify(resultLetrasPPRetencion)}`);
                                                    log.emergency(`491`, `491. Remaining usage: ${script.getRemainingUsage()} - time ${new Date()}`);
                                                    for (k = 0; k < resultLetrasPPRetencion.length; k++) {
                                                        let idAux = record.submitFields({
                                                            type: `customrecord_ptly_letra_pp_ret`,
                                                            id: resultLetrasPPRetencion[k][`id`],
                                                            values: {
                                                                custrecord_ptly_letra_pp_ret_id_trans_ge: id
                                                            },
                                                            options: {
                                                                enableSourcing: false,
                                                                ignoreMandatoryFields: true
                                                            }
                                                        });
                                                        arrayTR.push(resultLetrasPPRetencion[k][`id`]);
                                                        log.emergency(`491`, `491. idAux: ${idAux} - indice: ${k} - Remaining usage: ${script.getRemainingUsage()} - time ${new Date()}`);
                                                    }
                                                    let resultLetrasFacRel = getLetrasPPFacRel(data.idVendorPayment);
                                                    log.emergency(`472`, `resultLetrasFacRel.length: ${resultLetrasFacRel.length} - resultLetrasFacRel: ${JSON.stringify(resultLetrasFacRel)}`);

                                                    log.emergency(`497`, `497. Remaining usage: ${script.getRemainingUsage()} - time ${new Date()}`);
                                                    for (k = 0; k < resultLetrasFacRel.length; k++) {
                                                        let idAux = record.submitFields({
                                                            type: `customrecord_ptly_letra_pp_bill_relac`,
                                                            id: resultLetrasFacRel[k][`id`],
                                                            values: {
                                                                custrecord_ptly_letra_pp_bill_relac_l_pp: id
                                                            },
                                                            options: {
                                                                enableSourcing: false,
                                                                ignoreMandatoryFields: true
                                                            }
                                                        });
                                                        arrayTR.push(resultLetrasFacRel[k][`id`]);
                                                        log.emergency(`511`, `512. idAux: ${idAux} - indice: ${k} - Remaining usage: ${script.getRemainingUsage()} - time ${new Date()}`);
                                                    }

                                                    if (!isEmpty(recVendorPayment)) {
                                                        const idSublistFacturas = `recmachcustrecord_ptly_letra_pp_bill_relac_vpay`;
                                                        const idSublistRetDet = `recmachcustrecord_ptly_letra_pp_ret_id_trans`;
                                                        let contador = 0;
                                                        let countLinesFacturasRel = recVendorPayment.getLineCount({ sublistId: idSublistFacturas });
                                                        let countLinesTransRet = recVendorPayment.getLineCount({ sublistId: idSublistRetDet });
                                                        log.debug(`478`, `countLinesFacturasRel: ${countLinesFacturasRel} - countLinesTransRet: ${countLinesTransRet}`);
                                                        arrayTR = [];

                                                        for (k = 0; k < countLinesTransRet; k++) {
                                                            recVendorPayment.selectLine({
                                                                sublistId: idSublistRetDet,
                                                                line: k
                                                            });
                                                            let idTrans = recVendorPayment.getCurrentSublistValue({
                                                                sublistId: idSublistRetDet,
                                                                fieldId: `custrecord_ptly_letra_pp_ret_id_trans_or`
                                                            });

                                                            recVendorPayment.setCurrentSublistValue({
                                                                sublistId: idSublistRetDet,
                                                                fieldId: `custrecord_ptly_letra_pp_ret_id_trans_ge`,
                                                                value: id
                                                            });
                                                            recVendorPayment.commitLine({
                                                                sublistId: idSublistRetDet
                                                            });

                                                            arrayTR.push(idTrans);
                                                        }
                                                        arrayTR.push(data.idVendorPayment);

                                                        log.debug(`505`, `arrayTR: ${JSON.stringify(arrayTR)}`);

                                                        for (k = 0; k < countLinesFacturasRel; k++) {
                                                            recVendorPayment.selectLine({
                                                                sublistId: idSublistFacturas,
                                                                line: k
                                                            });
                                                            recVendorPayment.setCurrentSublistValue({
                                                                sublistId: idSublistFacturas,
                                                                fieldId: `custrecord_ptly_letra_pp_bill_relac_l_pp`,
                                                                value: id
                                                            });
                                                            recVendorPayment.commitLine({
                                                                sublistId: idSublistFacturas
                                                            });
                                                            contador = parseInt(contador) + parseInt(1);
                                                        }

                                                        if (contador >= 1) {
                                                            recVendorPayment.setValue({
                                                                fieldId: `custbody_ptly_letra_pp_comp_ret`,
                                                                value: id,
                                                            });

                                                            let idVendorPayment = recVendorPayment.save();
                                                            log.debug(`532`, `PAGO DE FACTURA ID: ${idVendorPayment} actualizado con Comprobante de Retencion ID: ${id}`);
                                                        }
                                                    }
                                                }
                                                /*log.emergency(`579`, `579. Remaining usage: ${script.getRemainingUsage()} - time ${new Date()}`);
                                                let idAux2 = record.submitFields({
                                                    type: record.Type.VENDOR_PAYMENT,
                                                    id: data.idVendorPayment,
                                                    values: {
                                                        custbody_ptly_letra_pp_comp_ret: id
                                                    },
                                                    options: {
                                                        enableSourcing: false,
                                                        ignoreMandatoryFields : true
                                                    }
                                                });
                                                log.emergency(`579`, `579. idAux: ${idAux2} - Remaining usage: ${script.getRemainingUsage()} - time ${new Date()}`);

                                                arrayTR.push(data.idVendorPayment);*/

                                                log.emergency(`595`, `595. arrayTR: ${JSON.stringify(arrayTR)}`);
                                                log.emergency(`595`, `595. Remaining usage: ${script.getRemainingUsage()} - time ${new Date()}`);
                                                let idAux = record.submitFields({
                                                    type: `customtransaction_ns_comp_ret`,
                                                    id: id,
                                                    values: {
                                                        tranid: tranid,
                                                        custbody_ptly_letra_pp_trans_rel: arrayTR
                                                    },
                                                    options: {
                                                        enableSourcing: false,
                                                        ignoreMandatoryFields: true
                                                    }
                                                });
                                                log.emergency(`595`, `611.idAux: ${idAux} - Remaining usage: ${script.getRemainingUsage()} - time ${new Date()}`);
                                                if (!isEmpty(idAux)) {
                                                    let resp = updSerie(configObj.idSerieRet, numero);
                                                    log.debug(`553`, `resp: ${JSON.stringify(resp)}`);
                                                }

                                                responseObj.idRec = id;
                                            }
                                        }
                                        else {
                                            responseObj.error = true;
                                            responseObj.mensaje = `No se generó transacción porque el valor de serie digito es vacio o nulo. ID Serie: ${idSerie} - Vendor Payment ID: ${data.idVendorPayment} - Detalles: ${JSON.stringify(e.message)}`;
                                        }
                                    }
                                    else {
                                        responseObj.error = true;
                                        responseObj.mensaje = `No se generó transacción porque el valor de serie de inicio es vacio o nulo. ID Serie: ${idSerie} - Vendor Payment ID: ${data.idVendorPayment} - Detalles: ${JSON.stringify(e.message)}`;
                                    }
                                }
                                else {
                                    responseObj.error = true;
                                    responseObj.mensaje = `No se generó transacción porque el valor de serie de impresion es vacio o nulo. ID Serie: ${idSerie} - Vendor Payment ID: ${data.idVendorPayment} - Detalles: ${JSON.stringify(e.message)}`;
                                }
                            }
                            else {
                                responseObj.error = true;
                                responseObj.mensaje = `No se generó transacción porque la consulta de la data del numero de serie no devolvio informacion - Vendor Payment ID: ${data.idVendorPayment} - Detalles: ${JSON.stringify(e.message)}`;
                            }
                        }
                        else {
                            responseObj.error = true;
                            responseObj.mensaje = `No se generó transacción porque no se pudo determinar el ID del numero de serie de Retencion - Vendor Payment ID: ${data.idVendorPayment} - Detalles: ${JSON.stringify(e.message)}`;
                        }
                    }
                    else {
                        responseObj.error = true;
                        responseObj.mensaje = `No se generó transacción dado que no se encontró importe a especificar en linea de debito - Vendor Payment ID: ${data.idVendorPayment} - Detalles: ${JSON.stringify(e.message)}`;
                    }
                }
                else {
                    responseObj.error = true;
                    responseObj.mensaje = `No se generó transacción dado que no se encontró configuración respectiva de NS PE Withholding - Vendor Payment ID: ${data.idVendorPayment} - Detalles: ${JSON.stringify(e.message)}`;
                }
            }
            catch (e) {
                responseObj.error = true;
                responseObj.mensaje = `Excepcion inesperada al crear transacción ID Vendor Payment: ${data.idVendorPayment} - Detalles: ${JSON.stringify(e.message)}`;
            }

            return responseObj;
        }

        let updLogVendPay = (data, idTransGen, error, mensaje) => {

            let responseObj = { error: false, mensaje: ``, idRec: null };
            let id = null;

            try {
                const recordVendPayment = record.load({
                    type: record.Type.VENDOR_PAYMENT,
                    id: data.idVendorPayment,
                    isDynamic: true
                });

                if (!isEmpty(recordVendPayment)) {
                    if (!error) {
                        /*recordVendPayment.setValue({
                            fieldId: `custrecord_ptly_letra_pp_ret_id_trans_ge`,
                            value: idTransGen
                        });*/

                        recordVendPayment.setValue({
                            fieldId: `custbody_ptly_letra_pp_comp_ret_det`,
                            value: mensaje
                        });
                    }
                    else {
                        recordVendPayment.setValue({
                            fieldId: `custbody_ptly_letra_pp_comp_ret_det`,
                            value: mensaje
                        });
                    }

                    id = recordVendPayment.save();
                }

                responseObj.idRec = id;
            }
            catch (e) {
                responseObj.error = true;
                responseObj.mensaje = `Excepcion inesperada al actualizar Vendor Payment ID: ${data.idVendorPayment} - Detalles: ${JSON.stringify(e.message)}`;
            }

            return responseObj;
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

        let getSubsidiaryConfig = (id) => {

            const processName = `PTLY - getSubsidiryConfig`;
            let data = [];

            try {
                let subsidiaryRecord = record.load({
                    type: record.Type.SUBSIDIARY,
                    id: id
                });

                if (!isEmpty(subsidiaryRecord)) {

                    const internalid = subsidiaryRecord.getValue({
                        fieldId: `internalid`
                    });

                    const name = subsidiaryRecord.getValue({
                        fieldId: `name`
                    });

                    const defaultVendorPaymentAcc = subsidiaryRecord.getValue({
                        fieldId: `DEFAULTVENDORPAYMENTACCOUNT`
                    })

                    data.push({
                        internalid: internalid,
                        name: name,
                        defaultVendorPaymentAcc: defaultVendorPaymentAcc
                    });
                }

            }
            catch (e) {
                log.error(processName, `Exception details: ${JSON.stringify(e.message)}.`);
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
                objeto.ccRetencion = completeResultSet[j].getValue(resultSearch.columns[8]);
                objeto.idSerieRet = completeResultSet[j].getValue(resultSearch.columns[9]);
                data.push(objeto);
            }

            return data;
        }

        let getSerie = (idSerie) => {

            let data = search.lookupFields({
                type: `customrecord_ns_serie_cxc`,
                id: idSerie,
                columns: [`custrecord_ns_serie_impresion`, `custrecord_ns_serie_inicio`, `custrecord_ns_digitos`, `custrecord_ns__serie_tipo_doc`]
            });

            return data;
        }

        let getAccountVP = (idVP) => {

            let data = { apacct: null };

            try {
                let saveSearch = search.create({
                    type: search.Type.VENDOR_PAYMENT,
                    columns: [{
                        name: `account`
                    }],
                    filters: [{
                        name: `mainline`,
                        operator: search.Operator.IS,
                        values: false
                    },
                    {
                        name: `internalid`,
                        operator: search.Operator.IS,
                        values: idVP
                    }]
                });

                let saveSearchRun = saveSearch.run();
                let saveSearchRange = saveSearchRun.getRange({
                    start: 0,
                    end: 1000
                });

                for (let j = 0; j < saveSearchRange.length; j++) {
                    data.apacct = saveSearchRange[j].getValue(saveSearchRun.columns[0]);
                    log.debug(`885`, `data.apacct: ${data.apacct}`);
                }
            }
            catch (e) {
                log.error(`882`, `Exception details (getAccountVP): ${JSON.stringify(e)}`);
            }
            return data;
        }

        let updSerie = (idSerie, nro) => {

            let responseObj = { error: false, mensaje: ``, idRec: null };
            let id = null;

            try {
                const serieRecord = record.load({
                    type: `customrecord_ns_serie_cxc`,
                    id: idSerie,
                    isDynamic: true
                });

                if (!isEmpty(serieRecord)) {
                    serieRecord.setValue({
                        fieldId: `custrecord_ns_serie_inicio`,
                        value: nro
                    });

                    id = serieRecord.save();
                    responseObj.idRec = id;
                }
            }
            catch (e) {
                responseObj.error = true;
                responseObj.mensaje = `Excepcion inesperada en funcion updSerie idSerie: ${idSerie}, nro: ${nro} - Detalles: ${JSON.stringify(e.message)}`;
            }
            return responseObj;
        }

        let getFacturasLetras = (idVendorPayment) => {

            let data = [];
            let ssTransactions = search.load({
                id: `customsearch_ptly_letra_pp_fact_relac`
            });

            let filtroLetra = search.createFilter({
                name: `custrecord_ptly_letra_pp_bill_relac_vpay`,
                operator: search.Operator.IS,
                values: idVendorPayment
            });
            ssTransactions.filters.push(filtroLetra);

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
                objeto.idFactura = completeResultSet[j].getValue(resultSearch.columns[0]);
                objeto.montoRetencion = completeResultSet[j].getValue(resultSearch.columns[2]);
                objeto.idRegistro = completeResultSet[j].getValue(resultSearch.columns[8]);
                objeto.tipo = `F`;
                data.push(objeto);
            }

            return data;
        }

        let createPayment = (data, idCR) => {

            const proceso = `PTLY - createPayment`

            let responseObj = { error: false, mensaje: ``, idRec: null };

            try {
                const idSublistC = `apply`;
                let dataFacturas = getFacturasLetras(data.idVendorPayment);
                log.debug(`860`, `dataFacturas: ${JSON.stringify(dataFacturas)}`);

                dataFacturas.push({ idFactura: idCR, montoRetencion: data.impRetencion, idRegistro: data.idVendorPayment, tipo: `CR` });
                log.debug(`863`, `dataFacturas: ${JSON.stringify(dataFacturas)}`);

                let accountVPData = getAccountVP(data.idVendorPayment);
                log.debug(`866`, `accountVPData: ${JSON.stringify(accountVPData)}`);

                if (dataFacturas.length > 0) {
                    const recordTransac = record.create({
                        type: record.Type.VENDOR_PAYMENT,
                        isDynamic: true,
                    });

                    //CUENTA
                    recordTransac.setValue({
                        fieldId: `apacct`,
                        value: accountVPData.apacct
                    });

                    //PROVEEDOR
                    recordTransac.setValue({
                        fieldId: `entity`,
                        value: data.idProveedor
                    });

                    let subsidiaria = null;

                    //SUBSIDIARIA
                    if (!isEmpty(data.idSubsidiaria)) {
                        subsidiaria = data.idSubsidiaria;

                        recordTransac.setValue({
                            fieldId: `subsidiary`,
                            value: subsidiaria
                        });
                    }

                    //MONEDA
                    recordTransac.setValue({
                        fieldId: `currency`,
                        value: data.idMoneda
                    });

                    //FECHA
                    recordTransac.setValue({
                        fieldId: `trandate`,
                        value: format.parse({ value: data.fecha, type: format.Type.DATE })
                    });

                    let contCoincidencias = 0;
                    let countLinesCredit = recordTransac.getLineCount({ sublistId: idSublistC });
                    log.debug(`914`, `countLinesCredit: ${countLinesCredit} - contCoincidencias: ${contCoincidencias}`);

                    for (k = 0; k < countLinesCredit; k++) {
                        let apply = false;
                        let monto = 0.00;
                        let updMonto = false;

                        recordTransac.selectLine({
                            sublistId: idSublistC,
                            line: k
                        });

                        let docNumber = recordTransac.getCurrentSublistValue({
                            sublistId: idSublistC,
                            fieldId: 'doc'
                        });

                        let amount = recordTransac.getCurrentSublistValue({
                            sublistId: idSublistC,
                            fieldId: 'total'
                        });
                        //log.debug(`696`, `Indice: ${k} - docNumber: ${docNumber} amount: ${amount}`);
                        let result = dataFacturas.filter(element => ((element.idFactura == docNumber && element.tipo == `F` && amount > 0) || (element.idFactura == docNumber && element.tipo == `CR` && amount < 0.00)));

                        //log.debug(`699`, `Indice: ${k} - result: ${JSON.stringify(result)}`);
                        if (result.length > 0) {
                            if (result[0].tipo == `F`)
                                updMonto = true;

                            apply = true;
                            monto = result[0].montoRetencion;
                            //log.debug(`706`, `docNumber: ${docNumber} amount: ${amount} - apply: ${apply} - monto: ${monto} - updMonto: ${updMonto} - result[0].tipo: ${result[0].tipo}`);
                        }

                        if (apply) {
                            recordTransac.setCurrentSublistValue({
                                sublistId: idSublistC,
                                fieldId: 'apply',
                                value: false,
                                ignoreFieldChange: false
                            });

                            recordTransac.setCurrentSublistValue({
                                sublistId: idSublistC,
                                fieldId: 'apply',
                                value: true,
                                ignoreFieldChange: false
                            });

                            if (updMonto) {
                                recordTransac.setCurrentSublistValue({
                                    sublistId: idSublistC,
                                    fieldId: 'amount',
                                    value: monto,
                                    ignoreFieldChange: false
                                });
                            }

                            recordTransac.commitLine({
                                sublistId: idSublistC
                            });

                            log.debug(`980`, `k: ${k} - docNumber: ${docNumber} marcada - monto: ${monto} - amount: ${amount}`);
                        }
                    }//END FOR

                    let total = recordTransac.getValue({
                        fieldId: `total`
                    });

                    /* recordTransac.setValue({
                        fieldId: `account`,
                        value: ''
                    }) */

                    let account = recordTransac.getValue({
                        fieldId: `account`
                    });

                    log.debug(proceso, `980. Current Account: ${account}`);

                    if (isEmpty(account)) {

                        try {

                            log.debug(proceso, `981. Subsidiary Id: ${subsidiaria}`);

                            let subsidiaryConfig = getSubsidiaryConfig(subsidiaria);

                            log.debug(proceso, `982. Subsidiary Config: ${JSON.stringify(subsidiaryConfig)}`);

                            let accountFixed = parseFloat(subsidiaryConfig[0].defaultVendorPaymentAcc);

                            if (!isEmpty(accountFixed)) {

                                log.debug(proceso, `985. Default Vendor Payment Account: ${JSON.stringify(accountFixed)}`);

                                recordTransac.setValue({
                                    fieldId: `account`,
                                    value: accountFixed
                                });

                            }
                            else {

                                log.error(proceso, `1090. Error | Account Value: ${accountFixed}`);

                            }
                        }
                        catch (e) {

                            log.error(proceso, `987. Error: ${e.message}`)

                        }
                    }

                    log.debug(`988`, `total: ${total}`);

                    if (total == 0.00 || total == 0) {
                        let id = recordTransac.save();
                        log.debug(`993`, `VendorPayment ID: ${id}`);
                        responseObj.idRec = id;
                    }
                }
            }
            catch (e) {
                responseObj.error = true;
                responseObj.mensaje = `Excepcion inesperada al crear transacción (createPayment) vendor Payment ID Renovacion: ${data.idRenov} - Detalles: ${JSON.stringify(e.message)}`;
            }

            return responseObj;
        }

        let getTypePayment = (idVendorPayment) => {

            let responseObj = { error: false, mensaje: ``, payLetras: false, ccPR: null, status: true };
            try {
                const idSublistC = `apply`;
                let arrTransacciones = [];

                let recordTransac = record.load({
                    type: record.Type.VENDOR_PAYMENT,
                    id: idVendorPayment,
                    isDynamic: true
                });
                log.error('recordTransac.getValue()',recordTransac.getValue('statusRef'))
                if(recordTransac.getValue('statusRef') == 'inTransit'){
                  responseObj.status = false
                }
                if (!isEmpty(recordTransac)) {
                    let countLinesCredit = recordTransac.getLineCount({ sublistId: idSublistC });
                    log.debug(`1035`, `idVendorPayment: ${idVendorPayment} - CountLinesCredit: ${countLinesCredit}`);

                    for (k = 0; k < countLinesCredit; k++) {
                        recordTransac.selectLine({
                            sublistId: idSublistC,
                            line: k
                        });

                        let apply = recordTransac.getCurrentSublistValue({
                            sublistId: idSublistC,
                            fieldId: `apply`
                        });

                        if (apply) {
                            let docNumber = recordTransac.getCurrentSublistValue({
                                sublistId: idSublistC,
                                fieldId: `doc`
                            });

                            arrTransacciones.push(docNumber);
                        }
                    }
                    log.debug(`1059`, `idVendorPayment: ${idVendorPayment} - arrTransacciones: ${JSON.stringify(arrTransacciones)}`);
                    if (arrTransacciones.length > 0) {
                        let resultLetras = getLetras(arrTransacciones);
                        log.debug(`1063`, `idVendorPayment: ${idVendorPayment} - result: ${JSON.stringify(resultLetras)}`);

                        //PAGO DE LETRAS
                        if (resultLetras.length > 0) {
                            responseObj.payLetras = true;
                            responseObj.ccPR = resultLetras[0].ccPR;
                        }
                    }
                }
            }
            catch (e) {
                responseObj.error = true;
                responseObj.mensaje = `Excepcion inesperada en funcion getTypePayment - ID Vendor Payment: ${idVendorPayment} - Detalles: ${JSON.stringify(e.message)}`;
            }

            return responseObj;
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


            for (let j = 0; j < completeResultSet.length; j++) {
                let object = {};
                object.id = completeResultSet[j].getValue(resultSearch.columns[0]);
                object.importeRet = completeResultSet[j].getValue(resultSearch.columns[1]);
                object.ccPR = completeResultSet[j].getValue(resultSearch.columns[2]);
                data.push(object);
            }

            return data;

        }

        let getLetrasPPRetencion = (idVendorPayment) => {

            const processName = `PTLY - Letras PP Generar CR (MR) - getLetrasPPRetencion`;

            let data = []

            try {
                let saveSearch = search.create({
                    type: `customrecord_ptly_letra_pp_ret`,
                    columns: [{
                        name: `internalid`
                    }],
                    filters: [{
                        name: `isinactive`,
                        operator: search.Operator.IS,
                        values: false
                    },
                    {
                        name: `custrecord_ptly_letra_pp_ret_id_trans`,
                        operator: search.Operator.IS,
                        values: idVendorPayment
                    }]
                });

                let saveSearchRun = saveSearch.run();
                let saveSearchRange = saveSearchRun.getRange({
                    start: 0,
                    end: 1000
                });

                for (let j = 0; j < saveSearchRange.length; j++) {
                    let obj = {};
                    obj.id = saveSearchRange[j].getValue(saveSearchRun.columns[0]);
                    data.push(obj);
                }
            }
            catch (e) {
                log.error(processName, `Exception details (getNsConfigTC): ${JSON.stringify(e)}`);
            }
            return data;
        }

        let getLetrasPPFacRel = (idVendorPayment) => {

            const processName = `PTLY - Letras PP Generar CR (MR) - getLetrasPPFacRel`;

            let data = []

            try {
                let saveSearch = search.create({
                    type: `customrecord_ptly_letra_pp_bill_relac`,
                    columns: [{
                        name: `internalid`
                    }],
                    filters: [{
                        name: `isinactive`,
                        operator: search.Operator.IS,
                        values: false
                    },
                    {
                        name: `custrecord_ptly_letra_pp_bill_relac_vpay`,
                        operator: search.Operator.IS,
                        values: idVendorPayment
                    }]
                });

                let saveSearchRun = saveSearch.run();
                let saveSearchRange = saveSearchRun.getRange({
                    start: 0,
                    end: 1000
                });

                for (let j = 0; j < saveSearchRange.length; j++) {
                    let obj = {};
                    obj.id = saveSearchRange[j].getValue(saveSearchRun.columns[0]);
                    data.push(obj);
                }
            }
            catch (e) {
                log.error(processName, `Exception details (getNsConfigTC): ${JSON.stringify(e)}`);
            }
            return data;
        }

        return {
            getInputData: getInputData,
            map: map,
            reduce: reduce,
            summarize: summarize
        }
    });