/**
 *@NApiVersion 2.1
 *@NScriptType ClientScript
 */
define([
        'N/runtime',
        'N/search',
        './NF.PE.Detraction/NS_Library_PE_WHT_Detractions.js',
        './NF Wht/NS_Library_WHT_Client.Transaction',
        './NS_Library_duplicado_compras.js'
    ],

    function (
        runtime,
        search,
        DetractionModule,
        WhtClient,
        validateER
    ) {

        var mode = "";

        function pageInit(context) {

            mode = context.mode;

            DetractionModule.removeLine(context.currentRecord);

            WhtClient.pageInit(context);

            return true;
        }

        function saveRecord(context) {

            var userObj = runtime.getCurrentUser();
            var language = userObj.getPreference({
                name: "LANGUAGE"
            });
            var language = language.substring(0, 2);

            try {

                var currentRecord = context.currentRecord;
                var subsidiary = currentRecord.getValue({
                    fieldId: 'subsidiary'
                });

                if (mode == 'create' || mode == 'edit' || mode == 'copy') {
                    // Porcentaje de Detraccion
                    if (validarFeature(subsidiary, 6)) {

                        var appliesTo = currentRecord.getValue('custpage_4601_appliesto');

                        if (appliesTo == 'T') {

                            var conceptoDetracc = currentRecord.getValue({
                                fieldId: 'custbody_ns_concept_detracc'
                            });

                            if (conceptoDetracc != 1) {
                                var porcentajeDetracc = currentRecord.getValue({
                                    fieldId: 'custbody_ns_perce_detrac'
                                });
                                var whtRate = currentRecord.getValue({
                                    fieldId: 'custpage_4601_witaxrate'
                                });

                                if (porcentajeDetracc != whtRate) {

                                    if (porcentajeDetracc == '' || porcentajeDetracc == null) {
                                        porcentajeDetracc = 0;
                                    }
                                    if (whtRate == '' || whtRate == null) {
                                        whtRate = 0;
                                    }
                                    if (language == 'es') {
                                        alert('Los porcentajes de Detracción de cabecera y detalle deben ser igual. El porcentaje del Concepto es ' + porcentajeDetracc + '% y el porcentaje del detalle es ' + whtRate + '%');
                                    } else {
                                        alert('The percentage of header and detail Detraction must be equal. The percentage of the Concept is ' + porcentajeDetracc + '% and the percentage of the detail is ' + whtRate + '%');
                                    }
                                    return false;

                                }
                            }
                        } else {
                            var conceptoDetracc = currentRecord.getValue('custbody_ns_concept_detracc');
                            if (conceptoDetracc && conceptoDetracc != 1) {
                                var porcentajeDetracc = currentRecord.getValue('custbody_ns_perce_detrac');

                                var lineItem = currentRecord.findSublistLineWithValue({
                                    sublistId: 'item',
                                    fieldId: 'custcol_4601_witaxapplies',
                                    value: 'T'
                                });
                                console.log("lineitem", lineItem);

                                if (lineItem > -1) {
                                    var whtRate = currentRecord.getSublistValue('item', 'custcol_4601_witaxrate', lineItem);
                                    if (whtRate != porcentajeDetracc) {
                                        if (language == 'es') {
                                            alert('Los porcentajes de Detracción de cabecera y del articulo (linea ' + (lineItem + 1) + ') deben ser igual. El porcentaje del Concepto es ' + porcentajeDetracc + '% y el porcentaje del detalle es ' + whtRate + '%');
                                        } else {
                                            alert('The percentage of header and item (line ' + (lineItem + 1) + ') Detraction must be equal. The percentage of the Concept is ' + porcentajeDetracc + '% and the percentage of the detail is ' + whtRate + '%');
                                        }
                                        return false;
                                    }
                                }


                                var lineExpense = currentRecord.findSublistLineWithValue({
                                    sublistId: 'expense',
                                    fieldId: 'custcol_4601_witaxapplies',
                                    value: 'T'
                                });

                                console.log("lineExpense", lineExpense);

                                if (lineExpense > -1) {
                                    var whtRate = currentRecord.getSublistValue('expense', 'custcol_4601_witaxrate_exp', lineExpense);
                                    if (whtRate != porcentajeDetracc) {
                                        if (language == 'es') {
                                            alert('Los porcentajes de Detracción de cabecera y del gasto (linea ' + (lineExpense + 1) + ') deben ser igual. El porcentaje del Concepto es ' + porcentajeDetracc + '% y el porcentaje del detalle es ' + whtRate + '%');
                                        } else {
                                            alert('The percentage of header and expense (line ' + (lineItem + 1) + ') Detraction must be equal. The percentage of the Concept is ' + porcentajeDetracc + '% and the percentage of the detail is ' + whtRate + '%');
                                        }
                                        return false;
                                    }
                                }

                            }
                        }
                    }
                    if (validarFeature(subsidiary, 7)) {
                            var serie = currentRecord.getValue('custbody_ns_serie_cxp')
                            var numCorrelativo = currentRecord.getValue('custbody_ns_num_correlativo')
                            var documentType = currentRecord.getValue('custbody_ns_document_type')
                            var vendor = currentRecord.getValue('entity')
                            var respuesta = validateER.validateExpense(currentRecord.type, currentRecord.id, documentType, serie, numCorrelativo, vendor, mode)
                            console.log('respuesta CLNT', respuesta)
                            if (respuesta.error) {
                                alert(respuesta.message)
                                return false
                            } else {
                                return true;
                            }
                        
                    }
                }

            } catch (e) {
                log.error('NS - Error - saveRecord', e);
            }

            return WhtClient.saveVendorBill(context);
        }

        function fieldChanged(scriptContext) {
            try {
                //log.error("inicio fieldchanged");
                var currentRecord = scriptContext.currentRecord;
                var fieldId = scriptContext.fieldId;
                var subsidiary = currentRecord.getValue({
                    fieldId: 'subsidiary'
                });

                if (fieldId == 'custbody_ns_record_ref' && currentRecord.getValue('custbody_ns_record_ref')) {

                    if (validarFeature(subsidiary, 7)) {
                        var busqSeries = search.create({
                            type: 'transaction',
                            columns: ['custbody_ns_series_cxc.custrecord_ns_serie_impresion', 'custbody_ns_serie_cxc_location.custrecord_ns_serie_impresion', 'custbody_ns_serie_cxp'],
                            filters: [['internalid', 'anyof', currentRecord.getValue('custbody_ns_record_ref')]]
                        });

                        var resultSeries = busqSeries.run().getRange(0, 100);
                        if (resultSeries != null && resultSeries.length != 0) {
                            var row = resultSeries[0].columns;
                            if (resultSeries[0].recordType == 'vendorbill' || resultSeries[0].recordType == 'vendcred') {
                                currentRecord.setValue('custbody_ns_doc_serie_ref', resultSeries[0].getValue(row[2]));
                            } else {
                                if (resultSeries[0].getValue(row[0])) {
                                    currentRecord.setValue('custbody_ns_doc_serie_ref', resultSeries[0].getValue(row[0]));
                                } else if (serie_loc = resultSeries[0].getValue(row[1])) {
                                    currentRecord.setValue('custbody_ns_doc_serie_ref', resultSeries[0].getValue(row[1]));
                                }
                            }
                        }
                    }
                }
            } catch (err) {
                log.error("Error", "[ fieldChanged ] " + err);
            }
        }

        function validateField(scriptContext) {
            WhtClient.validateField(scriptContext);
            return true;
        }

        function validarFeature(subsidiary, idFeature) {

            try {

                if (subsidiary == null || subsidiary == '')
                    return false;

                var filtros = new Array();
                filtros[0] = search.createFilter({
                    name: 'isinactive',
                    operator: 'is',
                    values: ['F']
                });
                filtros[1] = search.createFilter({
                    name: 'internalid',
                    operator: 'is',
                    values: idFeature
                });
                filtros[2] = search.createFilter({
                    name: 'custrecord_ns_feature_subsidiary',
                    operator: 'anyof',
                    values: subsidiary
                });
                var searchFeatures = search.create({
                    type: "customrecord_ns_features",
                    filters: filtros,
                    columns: ['internalid']
                });
                resultSearchFeatures = searchFeatures.run().getRange({
                    start: 0,
                    end: 10
                });
                if (resultSearchFeatures.length != null && resultSearchFeatures.length > 0) {
                    return true;
                }

            } catch (e) {
                log.error('NS - Error - validarFeature', e);
            }

            return false;

        }

        return {
            pageInit: pageInit,
            saveRecord: saveRecord,
            fieldChanged: fieldChanged,
            validateField: validateField
        };

    });