/**
 *@NApiVersion 2.1
 *@NScriptType UserEventScript
 *@NModuleScope SameAccount
 */
/*
 *  Author: Partnersly SA
 *  Date: May 2024
 *  Details:
 */
define([`N/record`, `N/runtime`, `N/search`], function (record, runtime, search) {

    function beforeLoad(context) {

    }

    function beforeSubmit(context) {

        if (context.type == context.UserEventType.CREATE || context.type == context.UserEventType.EDIT || context.type == context.UserEventType.COPY) {

            const proceso = `PTLY - Factura Negociable Validate Payment (UE)`;
            log.debug(proceso, `INICIO`);

            try {

                const newRecord = context.newRecord;
                const recId = newRecord.id;
                const currScript = runtime.getCurrentScript();
                const estadoPagado = currScript.getParameter(`custscript_ns_fact_neg_vldt_pment_ue_1`);

                if (!isEmpty(estadoPagado)) {

                    log.debug(proceso, `26. recId: ${recId} | Record: ${JSON.stringify(newRecord)} | Current Script Usage: ${currScript.getRemainingUsage()}`);

                    if (!isEmpty(newRecord)) {

                        let invoiceSublistId = `apply`;
                        let recordsActualizados = [];

                        let invoiceLineCount = newRecord.getLineCount({
                            sublistId: invoiceSublistId
                        });

                        log.debug(proceso, `41. Line Count: ${invoiceLineCount}`);

                        if (invoiceLineCount > 0) {

                            for (let i = 0; i < invoiceLineCount; i++) {

                                log.debug(proceso, `recId: ${recId} | Line: ${i} | Current Script Usage: ${currScript.getRemainingUsage()}`);

                                let invoiceId = newRecord.getSublistValue({
                                    sublistId: invoiceSublistId,
                                    line: i,
                                    fieldId: `internalid`
                                });

                                let checked = newRecord.getSublistValue({
                                    sublistId: invoiceSublistId,
                                    line: i,
                                    fieldId: `apply`
                                });

                                if (checked == true) {

                                    let type = newRecord.getSublistValue({
                                        sublistId: invoiceSublistId,
                                        line: i,
                                        fieldId: `trantype`
                                    });

                                    let paymentAmount = newRecord.getSublistValue({
                                        sublistId: invoiceSublistId,
                                        line: i,
                                        fieldId: `amount`
                                    });

                                    let pendingAmount = newRecord.getSublistValue({
                                        sublistId: invoiceSublistId,
                                        line: i,
                                        fieldId: `due`
                                    });

                                    log.debug(proceso, `82. recId: ${recId} | Line: ${i} | Type: ${type} | Pending Amount: ${pendingAmount} | Payment Amount: ${paymentAmount} | Invoice ID: ${invoiceId} | Checked? ${checked}`);

                                    if (!isEmpty(invoiceId)) {
                                        if (type == `Custom`) {

                                            let validarTransaccion = customTransactionValidate(invoiceId);
                                            log.debug(proceso, `84. Search Validator Results: ${JSON.stringify(validarTransaccion)}`);

                                            if (validarTransaccion.length > 0) {

                                                if (paymentAmount > 0) {

                                                    if (!isEmpty(pendingAmount)) {
                                                        if (pendingAmount == paymentAmount) {

                                                            let factNegociableRecord = record.load({
                                                                type: `customtransaction_ns_factura_negociable`,
                                                                id: invoiceId,
                                                                isDynamic: false
                                                            });

                                                            if (!isEmpty(factNegociableRecord)) {

                                                                let creditAmount = null;
                                                                let creditAccount = null;

                                                                let subsidiaryFactNeg = factNegociableRecord.getValue({
                                                                    fieldId: `subsidiary`
                                                                });

                                                                let customer = factNegociableRecord.getValue({
                                                                    fieldId: `custbody_ns_fn_cr_clien`
                                                                });

                                                                let invoiceOriginal = factNegociableRecord.getValue({
                                                                    fieldId: `custbody_ns_fn_creado_desde`
                                                                });

                                                                let currency = factNegociableRecord.getValue({
                                                                    fieldId: `currency`
                                                                });

                                                                let accountingLineCount = factNegociableRecord.getLineCount({
                                                                    sublistId: `line`
                                                                });

                                                                log.debug(proceso, `124. recId: ${recId} | Fact. Neg. Values | Subsidiary: ${subsidiaryFactNeg} | Customer: ${customer} | Invoice: ${invoiceOriginal} | Currency: ${currency}.`);

                                                                if (!isEmpty(customer) && !isEmpty(invoiceOriginal) && !isEmpty(currency) && !isEmpty(subsidiaryFactNeg)) {

                                                                    if (accountingLineCount > 0) {

                                                                        for (let b = 0; b < accountingLineCount; b++) {

                                                                            let amount = factNegociableRecord.getSublistValue({
                                                                                sublistId: `line`,
                                                                                fieldId: `credit`,
                                                                                line: b
                                                                            });

                                                                            let account = factNegociableRecord.getSublistValue({
                                                                                sublistId: `line`,
                                                                                fieldId: `account`,
                                                                                line: b
                                                                            });

                                                                            log.debug(proceso, `144. recId: ${recId} | Line: ${i}_${b} | Credit Amount: ${amount} | Credit Account: ${account}.`);

                                                                            if (!isEmpty(amount) && !isEmpty(account)) {
                                                                                creditAmount = amount;
                                                                                creditAccount = account;
                                                                                break;
                                                                            }
                                                                            else {
                                                                                continue;
                                                                            }
                                                                        }

                                                                        if (!isEmpty(creditAmount) && creditAmount > 0 && !isEmpty(creditAccount)) {

                                                                            factNegociableRecord.setValue({
                                                                                fieldId: `custbody_ns_estado_pago`,
                                                                                value: estadoPagado
                                                                            });

                                                                            let saveRecId = factNegociableRecord.save();

                                                                            if (!isEmpty(saveRecId)) {

                                                                                recordsActualizados.push(saveRecId);
                                                                                log.debug(proceso, `168. recId: ${recId} | Factura Negociable Actualizada: ${saveRecId} | Line: ${i} Commited`);

                                                                                let custPaymentRec = record.create({
                                                                                    type: record.Type.CUSTOMER_PAYMENT,
                                                                                    isDynamic: true
                                                                                });

                                                                                if (!isEmpty(custPaymentRec)) {

                                                                                    let paymentTotalAmt = null;

                                                                                    custPaymentRec.setValue({
                                                                                        fieldId: `customer`,
                                                                                        value: customer,
                                                                                        ignoreFieldChange: false
                                                                                    });

                                                                                    custPaymentRec.setValue({
                                                                                        fieldId: `subsidiary`,
                                                                                        value: subsidiaryFactNeg,
                                                                                        ignoreFieldChange: false
                                                                                    });

                                                                                    custPaymentRec.setValue({
                                                                                        fieldId: `currency`,
                                                                                        value: currency,
                                                                                        ignoreFieldChange: false
                                                                                    });

                                                                                    custPaymentRec.setValue({
                                                                                        fieldId: `aracct`,
                                                                                        value: parseInt(creditAccount),
                                                                                        ignoreFieldChange: false
                                                                                    });

                                                                                    let creditSublist = `credit`;

                                                                                    let customerPaymentCreditLineCount = custPaymentRec.getLineCount({
                                                                                        sublistId: creditSublist
                                                                                    });

                                                                                    if (customerPaymentCreditLineCount > 0) {

                                                                                        let continueValidator = false;

                                                                                        for (let d = 0; d < customerPaymentCreditLineCount; d++) {

                                                                                            custPaymentRec.selectLine({
                                                                                                sublistId: creditSublist,
                                                                                                line: d
                                                                                            })

                                                                                            let cpcInvoiceId = custPaymentRec.getCurrentSublistValue({
                                                                                                sublistId: creditSublist,
                                                                                                fieldId: `internalid`
                                                                                            });

                                                                                            if (!isEmpty(cpcInvoiceId)) {
                                                                                                if (cpcInvoiceId == invoiceId) {

                                                                                                    log.debug(proceso, `232. recId: ${recId} | Line: ${i}_${d} | Se encontró factura negociable ${invoiceId}`);

                                                                                                    custPaymentRec.setCurrentSublistValue({
                                                                                                        sublistId: creditSublist,
                                                                                                        fieldId: `apply`,
                                                                                                        value: true
                                                                                                    });

                                                                                                    let cpcAmountDue = custPaymentRec.getCurrentSublistValue({
                                                                                                        sublistId: creditSublist,
                                                                                                        fieldId: `amount`
                                                                                                    });

                                                                                                    if (!isEmpty(cpcAmountDue) && cpcAmountDue == creditAmount) {

                                                                                                        paymentTotalAmt = cpcAmountDue;

                                                                                                        custPaymentRec.commitLine({
                                                                                                            sublistId: creditSublist
                                                                                                        });

                                                                                                        continueValidator = true;

                                                                                                        log.debug(proceso, `255. recId: ${recId} | Line: ${i}_${d} Commited`);
                                                                                                        break;
                                                                                                    }
                                                                                                }
                                                                                            }
                                                                                        }

                                                                                        log.debug(proceso, `262. Continue Validator: ${continueValidator}`);

                                                                                        if (continueValidator == true) {

                                                                                            let customerPaymentLineCount = custPaymentRec.getLineCount({
                                                                                                sublistId: invoiceSublistId
                                                                                            });

                                                                                            log.debug(proceso, `270. recId: ${recId} | Line: ${i} | Customer Payment Apply Count: ${customerPaymentLineCount}`);

                                                                                            if (customerPaymentLineCount > 0) {

                                                                                                for (let c = 0; c < customerPaymentLineCount; c++) {

                                                                                                    custPaymentRec.selectLine({
                                                                                                        sublistId: invoiceSublistId,
                                                                                                        line: c
                                                                                                    })

                                                                                                    let cpInvoiceId = custPaymentRec.getCurrentSublistValue({
                                                                                                        sublistId: invoiceSublistId,
                                                                                                        fieldId: `internalid`
                                                                                                    });

                                                                                                    if (!isEmpty(cpInvoiceId)) {
                                                                                                        if (cpInvoiceId == invoiceOriginal) {

                                                                                                            log.debug(proceso, `289. recId: ${recId} | Line: ${i}_${c} | Se encontró factura ${invoiceOriginal}`);

                                                                                                            custPaymentRec.setCurrentSublistValue({
                                                                                                                sublistId: invoiceSublistId,
                                                                                                                fieldId: `apply`,
                                                                                                                value: true
                                                                                                            });

                                                                                                            let amountDue = custPaymentRec.getCurrentSublistValue({
                                                                                                                sublistId: invoiceSublistId,
                                                                                                                fieldId: `amount`
                                                                                                            });

                                                                                                            log.debug(proceso, `304. Payment Total Amount: ${paymentTotalAmt}`);

                                                                                                            if (!isEmpty(amountDue) && paymentTotalAmt >= amountDue) {

                                                                                                                log.debug(proceso, `308. Llego`)

                                                                                                                custPaymentRec.setCurrentSublistValue({
                                                                                                                    sublistId: invoiceSublistId,
                                                                                                                    fieldId: `amount`,
                                                                                                                    value: amountDue,
                                                                                                                    ignoreFieldChange: false
                                                                                                                });

                                                                                                                custPaymentRec.commitLine({
                                                                                                                    sublistId: invoiceSublistId
                                                                                                                });

                                                                                                                paymentTotalAmt -= amountDue;

                                                                                                                log.debug(proceso, `317. recId: ${recId} | Line: ${i}_${c} | Payment Amount: ${paymentTotalAmt} | Line Commited`);

                                                                                                            }
                                                                                                            else {

                                                                                                                log.debug(proceso, `328. recId: ${recId} | Line: ${i}_${c} | Payment Amount: ${paymentTotalAmt} | Line Commited`);

                                                                                                                custPaymentRec.setCurrentSublistValue({
                                                                                                                    sublistId: invoiceSublistId,
                                                                                                                    fieldId: `amount`,
                                                                                                                    value: paymentTotalAmt,
                                                                                                                    ignoreFieldChange: false
                                                                                                                });

                                                                                                                custPaymentRec.commitLine({
                                                                                                                    sublistId: invoiceSublistId
                                                                                                                });

                                                                                                                break;
                                                                                                            }
                                                                                                        }
                                                                                                    }
                                                                                                }

                                                                                                let custPayment = custPaymentRec.save();
                                                                                                log.debug(proceso, `340. Customer Payment ${custPayment} Guardado Correctamente`);
                                                                                            }
                                                                                        }
                                                                                    }
                                                                                }
                                                                            }
                                                                            else {
                                                                                log.error(proceso, `recId: ${recId} | Line: ${i} | Detail: no se pudo guardar el registro de factura negociable`);
                                                                            }
                                                                        }
                                                                        else {
                                                                            log.error(proceso, `recId: ${recId} | Line: ${i} | Detail: no se obtuvieron datos de líneas contables de factura negociable`);
                                                                        }
                                                                    }
                                                                }
                                                                else {
                                                                    log.error(proceso, `recId: ${recId} | Line: ${i} | Detail: alguno de los campos de línea no tiene valor.`);
                                                                }
                                                            }
                                                        }
                                                    }
                                                }
                                                else {
                                                    log.error(proceso, `recId: ${recId} | Line: ${i} | Detail: payment amount es nulo`);
                                                }
                                            }
                                            else {
                                                log.error(proceso, `recId: ${recId} | Line: ${i} | Detail: factura no se corresponde al tipo factura negociable.`);
                                            }
                                        }
                                        else {
                                            //log.debug(proceso, `recId: ${recId} | Line: ${i} | Sin ejecución, factura no es custom transaction`);
                                        }
                                    }
                                    else {
                                        log.error(proceso, `recId: ${recId} | Line: ${i} | Detail: no se pudo obtener id de factura.`);
                                    }
                                }
                                else {
                                    log.debug(proceso, `379. recId: ${recId} | Line: ${i} | invoice ID: ${invoiceId} | Checked? ${checked}`);
                                }
                            }
                            log.debug(proceso, `382. Facturas Negociables Actualizadas: ${JSON.stringify(recordsActualizados)}`);
                        }
                        else {
                            log.debug(proceso, `385. recId: ${recId} | Sin ejecución. Line count de facturas: ${invoiceLineCount}`);
                        }
                    }
                    else {
                        log.error(proceso, `Error: no se pudo obtener registro de pago.`);
                    }
                }
                else {
                    log.error(proceso, `Error: no se pudo obtener valor de parametro de script.`);
                }
            }
            catch (e) {
                log.error(proceso, `Error: ${e.message}`);
            }

            log.debug(proceso, `FIN`);
        }
    }

    function afterSubmit(context) {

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

    let customTransactionValidate = (id) => {

        let data = [];
        let ssConfig = search.load({
            id: `customsearch_ns_fact_neg_type_filter`
        })

        if (!isEmpty(id)) {
            let filtroInternalId = search.createFilter({
                name: `internalid`,
                operator: search.Operator.IS,
                values: id
            });
            ssConfig.filters.push(filtroInternalId);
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
        //beforeLoad: beforeLoad,
        beforeSubmit: beforeSubmit,
        //afterSubmit: afterSubmit
    }
});
