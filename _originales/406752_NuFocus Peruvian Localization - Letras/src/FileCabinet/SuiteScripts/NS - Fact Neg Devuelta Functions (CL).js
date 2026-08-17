/**
 *@NApiVersion 2.1
 *@NScriptType ClientScript
 */
/*
 *  Author: Partnersly SA
 *  Date: May 2024
 *  Details:
 */
define([`N/currentRecord`, `N/search`], function (currentRecord, search) {

    function saveRecord(context) {

        const proceso = `PTLY - Factura Negociable Devuelta Functions - saveRecord (CL)`;
        log.debug(proceso, `INICIO`);

        try {

            let curRecord = currentRecord.get();

            if (!isEmpty(curRecord)) {

                let mainSublistId = 'recmachcustrecord_ns_fact_neg_dev_det_mainfn';

                let lineCount = curRecord.getLineCount({
                    sublistId: mainSublistId
                })

                log.debug(proceso, `28. Line Count de Detalle: ${lineCount}`);

                if (lineCount > 0) {

                    let subsidiary = curRecord.getValue({
                        fieldId: `custrecord_ns_fact_neg_devuelta_subs`
                    });

                    if (!isEmpty(subsidiary)) {

                        let habilitarFunciones = getNufocusFunctions(subsidiary);
                        log.debug(proceso, `40. NuFocus Subsidiary Config: ${JSON.stringify(habilitarFunciones)}`);

                        if (habilitarFunciones.length > 0) {

                            let factNegChecked = habilitarFunciones[0].custrecord_ns_hab_fact_nego;

                            if (factNegChecked == true) {
                                return true;
                            }
                            else {
                                alert("La subsidiaria elegida no tiene habilitadas las funciones de Factura Negociable");
                                return false;
                            }
                        }
                        else {
                            alert("La subsidiaria elegida no tiene configuración de procesos de Factura Negociable");
                            return false;
                        }
                    }
                    else {
                        alert("Para guardar el registro el campo subsidiaria debe tener valor");
                        return false
                    }
                }
                else {
                    alert("Para guardar el registro debe agregar por lo menos 1 factura");
                    return false;
                }
            }
        }
        catch (e) {
            log.error(proceso, `Error: ${e.message}`);
        }

        log.debug(proceso, `FIN`);
    }

    function validateField(context) {

        if (context.fieldId == `custrecord_ns_fact_neg_devuelta_subs`) {
            const proceso = `PTLY - Factura Negociable Functions Devuelta - fieldChanged (CL)`;
            log.debug(proceso, `INICIO`);

            try {

                let curRecord = currentRecord.get();

                if (!isEmpty(curRecord)) {

                    let subsidiary = curRecord.getValue({
                        fieldId: `custrecord_ns_fact_neg_devuelta_subs`
                    });

                    if (!isEmpty(subsidiary)) {

                        let habilitarFunciones = getNufocusFunctions(subsidiary);
                        log.debug(proceso, `96. NuFocus Subsidiary Config: ${JSON.stringify(habilitarFunciones)}`);

                        if (habilitarFunciones.length > 0) {

                            let factNegChecked = habilitarFunciones[0].custrecord_ns_hab_fact_nego;
                            log.debug(proceso, `101. Factura Negociable Availability: ${factNegChecked}`)

                            if (factNegChecked == true) {
                                return true;
                            }
                            else {
                                alert("La subsidiaria elegida no tiene habilitadas las funciones de Factura Negociable");
                                return false;
                            }
                        }
                        else {
                            alert("La subsidiaria elegida no tiene configuración de procesos de Factura Negociable");
                            return false;
                        }
                    }
                }
            }
            catch (e) {
                log.error(proceso, `Error: ${e.message}`);
            }
        }
        else {
            return true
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

    let buscarInvoices = () => {

        const proceso = `NS - Fact. Neg. Devuelta Functions (CL) - buscarFacturas()`;
        let curRecord = currentRecord.get();
        let recId = curRecord.id;
        log.debug(proceso, `78. RecId: ${recId} | Record: ${JSON.stringify(curRecord)}`);

        try {

            let subsidiary = curRecord.getValue({
                fieldId: `custrecord_ns_fact_neg_devuelta_subs`
            });

            let customer = curRecord.getValue({
                fieldId: `custrecord_ns_fact_neg_devuelta_cust`
            });

            let currency = curRecord.getValue({
                fieldId: `custrecord_ns_fact_neg_devuelta_currency`
            });

            let fechaDesde = curRecord.getValue({
                fieldId: `custrecord_ns_fact_neg_devuelta_ddate`
            });

            let fechaHasta = curRecord.getValue({
                fieldId: `custrecord_ns_fact_neg_devuelta_hdate`
            });

            if (!isEmpty(subsidiary) && !isEmpty(customer) && !isEmpty(currency) && !isEmpty(fechaDesde) && !isEmpty(fechaHasta)) {

                let data = [];
                let ssConfig = search.load({
                    id: `customsearch_ns_fact_neg_pendientes`
                });

                if (!isEmpty(subsidiary)) {
                    let subsidiaryFilter = search.createFilter({
                        name: `subsidiary`,
                        operator: search.Operator.IS,
                        values: subsidiary
                    });
                    ssConfig.filters.push(subsidiaryFilter);
                }

                if (!isEmpty(customer)) {
                    let customerFilter = search.createFilter({
                        name: `entity`,
                        operator: search.Operator.IS,
                        values: customer
                    });
                    ssConfig.filters.push(customerFilter);
                }

                if (!isEmpty(currency)) {
                    let currencyFilter = search.createFilter({
                        name: `currency`,
                        operator: search.Operator.IS,
                        values: currency
                    });
                    ssConfig.filters.push(currencyFilter);
                }

                if (!isEmpty(fechaDesde)) {

                    let newDate = new Date(fechaDesde);
                    let days = newDate.getDate();
                    let month = newDate.getMonth() + 1;
                    let year = newDate.getFullYear();
                    let fechaDesdeFix = `${days}/${month}/${year}`;

                    log.debug(proceso, `Fecha Desde: ${fechaDesdeFix}`)

                    let ssfechaDesdeFilter = search.createFilter({
                        name: `trandate`,
                        operator: search.Operator.ONORAFTER,
                        values: fechaDesdeFix
                    });

                    ssConfig.filters.push(ssfechaDesdeFilter);
                }

                if (!isEmpty(fechaHasta)) {

                    let newDate = new Date(fechaHasta);
                    let days = newDate.getDate();
                    let month = newDate.getMonth() + 1;
                    let year = newDate.getFullYear();
                    let fechaHastaFix = `${days}/${month}/${year}`;

                    log.debug(proceso, `Fecha Hasta: ${fechaHastaFix}`)

                    let ssfechaHastaFilter = search.createFilter({
                        name: `trandate`,
                        operator: search.Operator.ONORBEFORE,
                        values: fechaHastaFix
                    });

                    ssConfig.filters.push(ssfechaHastaFilter);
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

                log.debug(proceso, `180. Search Results ${data.length}: ${JSON.stringify(data)}`);

                let invoiceQuantityResult = 0;

                if (data.length > 0) {

                    const mainSublistId = 'recmachcustrecord_ns_fact_neg_dev_det_mainfn';
                    const sublistId = 'custpage_sublistfacturas';
                    let invoiceAlreadySelected = [];

                    let whtConfig = getConfigWHT(subsidiary);
                    log.debug(proceso, `184. getConfigWHT Results: ${JSON.stringify(whtConfig)}`);

                    if (whtConfig.length > 0) {

                        let porcentajeRetencion = parseFloat(whtConfig[0].custrecord148);
                        let montoLimiteRetencion = whtConfig[0].custrecord_ns_pe_amount_wht;
                        log.debug(proceso, `189. Subsidiary WHT Config Index | Porcentaje Retencion: ${porcentajeRetencion} | Monto Retencion: ${montoLimiteRetencion}`);

                        let newLineCount = curRecord.getLineCount({
                            sublistId: mainSublistId
                        })

                        log.debug(proceso, `216. Main Sublist Line Count: ${newLineCount}`);

                        for (let t = 0; t < newLineCount; t++) {

                            curRecord.selectLine({
                                sublistId: mainSublistId,
                                line: t
                            })

                            let invoiceToCheck = curRecord.getCurrentSublistValue({
                                sublistId: mainSublistId,
                                fieldId: `custrecord_ns_fact_neg_dev_det_docnumber`
                            });

                            log.debug(proceso, `Invoice To Check: ${invoiceToCheck}`);

                            if (!isEmpty(invoiceToCheck)) {
                                invoiceAlreadySelected.push(parseInt(invoiceToCheck));
                                log.debug(proceso, `Invoice To Check Added: ${invoiceToCheck}`);
                            }
                        }

                        log.debug(proceso, `238. Invoices Already Selected: ${JSON.stringify(invoiceAlreadySelected)}`);

                        let currentLineCount = curRecord.getLineCount({
                            sublistId: sublistId
                        });

                        if (currentLineCount > 0) {
                            for(let a = 0; a < currentLineCount; a++) {
                                curRecord.removeLine({
                                    sublistId: sublistId,
                                    line: 0
                                });
                            }
                        }

                        for (let i = 0; i < data.length; i++) {

                            let invoiceId = data[i].internalid;
                            let documentNumber = data[i].tranid;
                            let montoDisponible = data[i].fxamountremaining;

                            let transactionObj = {
                                invoiceId: invoiceId,
                                documentNumber: documentNumber,
                                montoDisponible: montoDisponible
                            }

                            log.debug(proceso, `254. recId: ${recId} | Line ${i} | Transaction Object: ${JSON.stringify(transactionObj)}`);

                            if (!isEmpty(invoiceId) && !isEmpty(montoDisponible)) {

                                curRecord.selectNewLine({
                                    sublistId: sublistId
                                });

                                curRecord.setCurrentSublistValue({
                                    sublistId: sublistId,
                                    fieldId: `custrecord_sublistfacturas_docnumber`,
                                    value: invoiceId
                                });

                                curRecord.setCurrentSublistValue({
                                    sublistId: sublistId,
                                    fieldId: `custrecord_sublistfacturas_id`,
                                    value: invoiceId
                                });

                                if (invoiceAlreadySelected.length > 0) {

                                    let invoiceFilter = invoiceAlreadySelected.filter(element => (element == invoiceId));
                                    log.debug(proceso, `288. Line ${i} | Filter Result: ${JSON.stringify(invoiceFilter)}`);

                                    if (invoiceFilter.length > 0) {
                                        curRecord.setCurrentSublistValue({
                                            sublistId: sublistId,
                                            fieldId: `custrecord_sublistfacturas_checkbox`,
                                            value: true
                                        });
                                    }
                                    else {
                                        curRecord.setCurrentSublistValue({
                                            sublistId: sublistId,
                                            fieldId: `custrecord_sublistfacturas_checkbox`,
                                            value: false
                                        });
                                    }
                                }

                                curRecord.setCurrentSublistValue({
                                    sublistId: sublistId,
                                    fieldId: `custrecord_sublistfacturas_monto_disp`,
                                    value: montoDisponible
                                });

                                curRecord.commitLine({
                                    sublistId: sublistId,
                                })

                                invoiceQuantityResult++;
                            }
                        }
                    }
                }
                alert(`Cantidad de facturas encontradas: ${invoiceQuantityResult}`);

                return data;
            }
            else {
                alert("Debe completar los campos obligatorios antes de buscar facturas");
            }
        }
        catch (e) {
            log.error(proceso, `Error: ${e.message}`);
            console.log(`Error: ${e.message}`);
        }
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

    let agregarInvoices = () => {

        const proceso = `PTLY - agregarInvoices()`;

        try {

            let curRecord = currentRecord.get();
            let sublistId = 'custpage_sublistfacturas';
            let mainSublistId = `recmachcustrecord_ns_fact_neg_dev_det_mainfn`;

            let lineCount = curRecord.getLineCount({
                sublistId: sublistId
            })

            if (lineCount > 0) {

                if (!isEmpty(curRecord)) {

                    let mainLineCount = curRecord.getLineCount({
                        sublistId: mainSublistId
                    });

                    if (mainLineCount > 0) {
                        for (let i = 0; i < mainLineCount; i++) {
                            curRecord.removeLine({
                                sublistId: mainSublistId,
                                line: 0
                            });
                        }
                    }

                    for (let i = 0; i < lineCount; i++) {

                        curRecord.selectLine({
                            sublistId: sublistId,
                            line: i
                        });

                        let invoiceId = curRecord.getCurrentSublistValue({
                            sublistId: sublistId,
                            fieldId: `custrecord_sublistfacturas_docnumber`
                        });

                        let montoDisponible = curRecord.getCurrentSublistValue({
                            sublistId: sublistId,
                            fieldId: `custrecord_sublistfacturas_monto_disp`
                        })

                        let isChecked = curRecord.getCurrentSublistValue({
                            sublistId: sublistId,
                            fieldId: `custrecord_sublistfacturas_checkbox`
                        })

                        log.debug(proceso, `519. Line ${i} Index | isChecked: ${isChecked} | Invoice Id: ${invoiceId} | Monto Disponible: ${montoDisponible}.`);

                        if (!isEmpty(invoiceId) && !isEmpty(montoDisponible) && isChecked == true) {

                            curRecord.selectNewLine({
                                sublistId: mainSublistId,
                            })

                            curRecord.setCurrentSublistValue({
                                sublistId: mainSublistId,
                                fieldId: `custrecord_ns_fact_neg_dev_det_docnumber`,
                                value: invoiceId
                            });

                            curRecord.setCurrentSublistValue({
                                sublistId: mainSublistId,
                                fieldId: `custrecord_ns_fact_neg_dev_det_montodisp`,
                                value: montoDisponible
                            });

                            curRecord.commitLine({
                                sublistId: mainSublistId
                            });

                            log.debug(proceso, `565. Line ${i} Commited`);

                        }
                        else {
                            curRecord.cancelLine({
                                sublistId: sublistId
                            });
                        }
                    }
                }
            }
            else {
                alert("Primero debe buscar y seleccionar facturas");
            }
        }
        catch (e) {
            log.error(proceso, `Error: ${e.message}`);
        }
    }

    let getNufocusFunctions = (subsidiaria) => {

        let data = [];
        let ssConfig = search.load({
            id: `customsearch_ns_fact_neg_get_nsconfig`
        });

        if (!isEmpty(subsidiaria)) {
            let filtroSubsidiaria = search.createFilter({
                name: `custrecordnufocus_subsidiaria`,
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
        saveRecord: saveRecord,
        validateField: validateField,
        buscarInvoices: buscarInvoices,
        agregarInvoices: agregarInvoices
    }
});
