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

        const proceso = `PTLY - Factura Negociable Functions - saveRecord (CL)`;
        log.debug(proceso, `INICIO`);

        try {

            let curRecord = currentRecord.get();

            if (!isEmpty(curRecord)) {

                let mainSublistId = 'recmachcustrecord_ns_fact_neg_det_factura';

                let lineCount = curRecord.getLineCount({
                    sublistId: mainSublistId
                })

                log.debug(proceso, `28. Line Count de Detalle: ${lineCount}`);

                if (lineCount > 0) {

                    let subsidiary = curRecord.getValue({
                        fieldId: `custrecord_ns_fact_negociable_subs`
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
        
        if (context.fieldId == `custrecord_ns_fact_negociable_subs`) {
            const proceso = `PTLY - Factura Negociable Functions - fieldChanged (CL)`;
            log.debug(proceso, `INICIO`);

            try {

                let curRecord = currentRecord.get();

                if (!isEmpty(curRecord)) {

                    let subsidiary = curRecord.getValue({
                        fieldId: `custrecord_ns_fact_negociable_subs`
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

        const proceso = `PTLY - buscarInvoices()`;
        let curRecord = currentRecord.get();
        log.debug(proceso, `49. RecId: ${curRecord.id} | Record: ${JSON.stringify(curRecord)}`);

        try {

            let subsidiary = curRecord.getValue({
                fieldId: `custrecord_ns_fact_negociable_subs`
            });

            let customer = curRecord.getValue({
                fieldId: `custrecord_ns_fact_negociable_entity`
            });

            let currency = curRecord.getValue({
                fieldId: `custrecord_ns_fact_negociable_currency`
            });

            let fechaDesde = curRecord.getValue({
                fieldId: `custrecord_ns_fact_negociable_ddate`
            });

            let fechaHasta = curRecord.getValue({
                fieldId: `custrecord_ns_fact_negociable_hdate`
            });

            if (!isEmpty(subsidiary) && !isEmpty(customer) && !isEmpty(currency) && !isEmpty(fechaDesde) && !isEmpty(fechaHasta)) {

                let searchObjFilter = search.load({
                    id: `customsearch_ns_fact_neg_filter_v2`
                });

                let dataFilter = [];

                let resultSearchFilter = searchObjFilter.run();
                let completeResultSetFilter = [];
                let resultIndexFilter = 0;
                let resultStepFilter = 1000; // Number of records returned in one step (maximum is 1000)
                let resultFilter; // temporary variable used to store the result set

                do {
                    // fetch one result set
                    resultFilter = resultSearchFilter.getRange({
                        start: resultIndexFilter,
                        end: resultIndexFilter + resultStepFilter
                    });
                    if (!isEmpty(resultFilter) && resultFilter.length > 0) {
                        if (resultIndexFilter == 0) completeResultSetFilter = resultFilter;
                        else completeResultSetFilter = completeResultSetFilter.concat(resultFilter);
                    }
                    // increase pointer
                    resultIndexFilter = resultIndexFilter + resultStepFilter;
                    // once no records are returned we already got all of them
                } while (!isEmpty(resultFilter) && resultFilter.length > 0 && resultFilter.length == 1000)

                for (let j = 0; j < completeResultSetFilter.length; j++) {
                    let objFilter = {};

                    for (let k = 0; k < resultSearchFilter.columns.length; k++) {
                        objFilter[`${resultSearchFilter.columns[k].name}`] = completeResultSetFilter[j].getValue(resultSearchFilter.columns[k]);
                    }

                    dataFilter.push(objFilter);
                }

                log.debug(proceso, `86. Filter Search Results ${dataFilter.length}: ${JSON.stringify(dataFilter)}`);
                let mainSublistId = 'recmachcustrecord_ns_fact_neg_det_factura';
                let idsFilter = [];

                if (dataFilter.length > 0) {

                    for (let c = 0; c < dataFilter.length; c++) {

                        let filterInvoiceId = parseFloat(dataFilter[c].custrecord_ns_fact_neg_det_docnumber);
                        let mainRecId = parseFloat(dataFilter[c].formulatext);

                        if (mainRecId != curRecord.id) {
                            if (!isEmpty(filterInvoiceId)) {
                                idsFilter.push(filterInvoiceId);
                            }
                            else {
                                log.error(proceso, `Error: no se pudo obtener valor de tabla de detalle de facturas.`);
                            }
                        }
                    }
                }

                let termsSearch = getTerms();
                log.debug(proceso, `160. Terms Filter Result ${termsSearch.length}: ${JSON.stringify(termsSearch)}`);
                let termsFilter = [];

                if (termsSearch.length > 0) {
                    for (let a = 0; a < termsSearch.length; a++) {
                        termsFilter.push(parseInt(termsSearch[a].internalid));
                    }
                }

                var data = [];

                let searchObj = search.load({
                    id: `customsearch_ns_fact_neg_get_inv`
                });

                console.log(proceso + `Values | Subsidiary: ${subsidiary} | Customer: ${customer} | Currency: ${currency} | Fecha Desde: ${fechaDesde} | Fecha Hasta: ${fechaHasta}`)

                console.log(proceso + `SearchObj: ${JSON.stringify(searchObj)}`);
                log.debug(proceso, `IDs Filtrados: ${JSON.stringify(idsFilter)}`);

                if (idsFilter.length > 0) {
                    let ssIdFilter = search.createFilter({
                        name: `internalid`,
                        operator: search.Operator.NONEOF,
                        values: idsFilter
                    });
                    searchObj.filters.push(ssIdFilter);
                }

                if (termsFilter.length > 0) {
                    let terminosFilter = search.createFilter({
                        name: `terms`,
                        operator: search.Operator.NONEOF,
                        values: termsFilter
                    });
                    searchObj.filters.push(terminosFilter);
                }

                if (!isEmpty(subsidiary)) {
                    let subsidiaryFilter = search.createFilter({
                        name: `subsidiary`,
                        operator: search.Operator.IS,
                        values: subsidiary
                    });
                    searchObj.filters.push(subsidiaryFilter);
                }

                if (!isEmpty(customer)) {
                    let customerFilter = search.createFilter({
                        name: `entity`,
                        operator: search.Operator.IS,
                        values: customer
                    });
                    searchObj.filters.push(customerFilter);
                }

                if (!isEmpty(currency)) {
                    let currencyFilter = search.createFilter({
                        name: `currency`,
                        operator: search.Operator.IS,
                        values: currency
                    });
                    searchObj.filters.push(currencyFilter);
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

                    searchObj.filters.push(ssfechaDesdeFilter);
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

                    searchObj.filters.push(ssfechaHastaFilter);
                }

                let resultSearch = searchObj.run();
                let completeResultSet = [];
                let resultIndex = 0;
                let resultStep = 1000; // Number of records returned in one step (maximum is 1000)
                let result; // temporary variable used to store the result set

                do {
                    // fetch one result set
                    result = resultSearch.getRange({
                        start: resultIndex,
                        end: resultIndex + resultStep
                    });
                    if (!isEmpty(result) && result.length > 0) {
                        if (resultIndex == 0) completeResultSet = result;
                        else completeResultSet = completeResultSet.concat(result);
                    }
                    // increase pointer
                    resultIndex = resultIndex + resultStep;
                    // once no records are returned we already got all of them
                } while (!isEmpty(result) && result.length > 0 && result.length == 1000)

                for (let j = 0; j < completeResultSet.length; j++) {
                    let obj = {};

                    for (let k = 0; k < resultSearch.columns.length; k++) {
                        obj[`${resultSearch.columns[k].name}`] = completeResultSet[j].getValue(resultSearch.columns[k]);
                    }

                    data.push(obj)

                }

                log.debug(proceso, `179. Search Results ${data.length}: ${JSON.stringify(data)}`);

                let sublistId = 'custpage_sublistfacturas';
                let invoiceQuantityResult = 0;

                if (data.length > 0) {

                    let whtConfig = getConfigWHT(subsidiary);
                    log.debug(proceso, `184. getConfigWHT Results: ${JSON.stringify(whtConfig)}`);

                    if (whtConfig.length > 0) {

                        let porcentajeRetencion = parseFloat(whtConfig[0].custrecord148);
                        let montoLimiteRetencion = whtConfig[0].custrecord_ns_pe_amount_wht;
                        log.debug(proceso, `189. Subsidiary WHT Config Index | Porcentaje Retencion: ${porcentajeRetencion} | Monto Retencion: ${montoLimiteRetencion}`);

                        if (!isEmpty(porcentajeRetencion) && !isEmpty(montoLimiteRetencion)) {

                            let newLineCount = curRecord.getLineCount({
                                sublistId: mainSublistId
                            })

                            let invoiceAlreadySelected = [];

                            log.debug(proceso, `190. Main Sublist Line Count: ${newLineCount}`);

                            for (let t = 0; t < newLineCount; t++) {

                                curRecord.selectLine({
                                    sublistId: mainSublistId,
                                    line: t
                                })

                                let invoiceToCheck = curRecord.getCurrentSublistValue({
                                    sublistId: mainSublistId,
                                    fieldId: `custrecord_ns_fact_neg_det_docnumber`
                                });

                                log.debug(proceso, `Invoice To Check: ${invoiceToCheck}`);

                                if (!isEmpty(invoiceToCheck)) {
                                    invoiceAlreadySelected.push(parseInt(invoiceToCheck));
                                    log.debug(proceso, `Invoice To Check Added: ${invoiceToCheck}`);
                                }
                            }

                            log.debug(proceso, `Invoices Already Selected: ${JSON.stringify(invoiceAlreadySelected)}`);

                            for (let i = 0; i < data.length; i++) {

                                let invoiceId = data[i].internalid;
                                let documentNumber = data[i].tranid;
                                let montoPendiente = data[i].fxamountremaining;
                                let montoPendienteSoles = data[i].formulacurrency;
                                let agenteRet = data[i].formulatext;
                                let montoRetencion = ``;
                                let montoDisponible = ``;
                                let porcentajeRetencionLista = 0;

                                let transactionObj = {
                                    invoiceId: invoiceId,
                                    documentNumber: documentNumber,
                                    montoPendiente: montoPendiente,
                                    montoPendienteSoles: montoPendienteSoles,
                                    clienteAgenteRetencion: agenteRet
                                }

                                log.debug(proceso, `195. Transaction Object: ${JSON.stringify(transactionObj)}`);

                                if (!isEmpty(invoiceId) && !isEmpty(documentNumber) && !isEmpty(montoPendiente) && !isEmpty(agenteRet) && !isEmpty(montoPendienteSoles)) {

                                    curRecord.selectLine({
                                        sublistId: sublistId,
                                        line: i
                                    })

                                    curRecord.setCurrentSublistValue({
                                        sublistId: sublistId,
                                        fieldId: `custrecord_sublistfacturas_docnumber`,
                                        value: invoiceId
                                    })

                                    if (invoiceAlreadySelected.length > 0) {

                                        let invoiceFilter = invoiceAlreadySelected.filter(element => (element == invoiceId));
                                        log.debug(proceso, `200. Line ${i} | Filter Result: ${JSON.stringify(invoiceFilter)}`);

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
                                        fieldId: `custrecord_sublistfacturas_id`,
                                        value: invoiceId
                                    })

                                    if (agenteRet == 'T') {
                                        if (parseFloat(montoPendienteSoles) > parseFloat(montoLimiteRetencion)) {
                                            porcentajeRetencionLista = porcentajeRetencion;
                                            montoRetencion = montoPendiente * porcentajeRetencion / 100;
                                            montoDisponible = montoPendiente - montoRetencion;
                                            //log.debug(proceso, `Line ${i} Llego 1`);
                                        }
                                        else {
                                            montoRetencion = 0;
                                            montoDisponible = montoPendiente;
                                            //log.debug(proceso, `Line ${i} Llego 2`);
                                        }
                                    }
                                    else {
                                        montoRetencion = 0;
                                        montoDisponible = montoPendiente;
                                        //log.debug(proceso, `Line ${i} Llego 3`);
                                    }

                                    log.debug(proceso, `245. Line ${i} Index | Monto Pendiente: ${montoPendiente} | Porcentaje Retencion: ${porcentajeRetencionLista}% | Monto Retencion: ${montoRetencion} | Monto Disponible: ${montoDisponible}.`);

                                    curRecord.setCurrentSublistValue({
                                        sublistId: sublistId,
                                        fieldId: `custrecord_sublistfacturas_retencion`,
                                        value: porcentajeRetencionLista
                                    })

                                    curRecord.setCurrentSublistValue({
                                        sublistId: sublistId,
                                        fieldId: `custrecord_sublistfacturas_monto_pend`,
                                        value: montoPendiente
                                    })

                                    curRecord.setCurrentSublistValue({
                                        sublistId: sublistId,
                                        fieldId: `custrecord_sublistfacturas_monto_ret`,
                                        value: montoRetencion
                                    })

                                    curRecord.setCurrentSublistValue({
                                        sublistId: sublistId,
                                        fieldId: `custrecord_sublistfacturas_monto_disp`,
                                        value: montoDisponible
                                    })

                                    curRecord.commitLine({
                                        sublistId: sublistId,
                                    })

                                    invoiceQuantityResult++;
                                }

                            }
                        }
                    }
                }
                else {

                    let lineCount = curRecord.getLineCount({
                        sublistId: sublistId
                    });

                    if (lineCount > 0) {
                        for (let i = 0; i < lineCount; i++) {
                            curRecord.removeLine({
                                sublistId: sublistId,
                                line: 0
                            });
                        }
                    }
                }
                alert(`Cantidad de facturas encontradas: ${invoiceQuantityResult}`);
            }
            else {
                alert("Debe completar los campos obligatorios antes de buscar facturas");
            }
        }
        catch (e) {
            console.log(proceso + `Error: ${e.message}`);
            log.error(proceso, `Error: ${e.message}`);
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

    let getTerms = () => {

        let data = [];
        let ssConfig = search.create({
            type: `term`,
            columns: [{ name: `internalid` }, { name: `daysuntilnetdue` }]
        })

        let filtroDays = search.createFilter({
            name: `daysuntilnetdue`,
            operator: search.Operator.ISEMPTY
        });

        ssConfig.filters.push(filtroDays);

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

    let agregarInvoices = () => {

        const proceso = `PTLY - agregarInvoices()`;

        try {

            let curRecord = currentRecord.get();
            let sublistId = 'custpage_sublistfacturas';
            let mainSublistId = `recmachcustrecord_ns_fact_neg_det_factura`;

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

                        let porcentajeRetencion = curRecord.getCurrentSublistValue({
                            sublistId: sublistId,
                            fieldId: `custrecord_sublistfacturas_retencion`
                        })

                        let montoPendiente = curRecord.getCurrentSublistValue({
                            sublistId: sublistId,
                            fieldId: `custrecord_sublistfacturas_monto_pend`
                        })

                        let montoRetencion = curRecord.getCurrentSublistValue({
                            sublistId: sublistId,
                            fieldId: `custrecord_sublistfacturas_monto_ret`
                        })

                        let montoDisponible = curRecord.getCurrentSublistValue({
                            sublistId: sublistId,
                            fieldId: `custrecord_sublistfacturas_monto_disp`
                        })

                        let isChecked = curRecord.getCurrentSublistValue({
                            sublistId: sublistId,
                            fieldId: `custrecord_sublistfacturas_checkbox`
                        })

                        log.debug(proceso, `519. Line ${i} Index | isChecked: ${isChecked} | Invoice Id: ${invoiceId} | Monto Pendiente: ${montoPendiente} | Porcentaje Retencion: ${porcentajeRetencion}% | Monto Retencion: ${montoRetencion} | Monto Disponible: ${montoDisponible}.`);

                        if (!isEmpty(invoiceId) && !isEmpty(porcentajeRetencion) && !isEmpty(montoPendiente) && !isEmpty(montoRetencion) && !isEmpty(montoDisponible) && isChecked == true) {

                            curRecord.selectNewLine({
                                sublistId: mainSublistId,
                            })

                            curRecord.setCurrentSublistValue({
                                sublistId: mainSublistId,
                                fieldId: `custrecord_ns_fact_neg_det_docnumber`,
                                value: invoiceId
                            });

                            curRecord.setCurrentSublistValue({
                                sublistId: mainSublistId,
                                fieldId: `custrecord_ns_fact_neg_det_retencion`,
                                value: porcentajeRetencion
                            });

                            curRecord.setCurrentSublistValue({
                                sublistId: mainSublistId,
                                fieldId: `custrecord_ns_fact_neg_det_monto_pend`,
                                value: montoPendiente
                            });

                            curRecord.setCurrentSublistValue({
                                sublistId: mainSublistId,
                                fieldId: `custrecord_ns_fact_neg_det_monto_ret`,
                                value: montoRetencion
                            });

                            curRecord.setCurrentSublistValue({
                                sublistId: mainSublistId,
                                fieldId: `custrecord_ns_fact_neg_det_monto_disp`,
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

    return {
        saveRecord: saveRecord,
        validateField: validateField,
        buscarInvoices: buscarInvoices,
        agregarInvoices: agregarInvoices
    }
});