/**
 *@NApiVersion 2.x
 *@NScriptType ClientScript
 */
define(['N/currentRecord', 'N/runtime', 'N/record', 'N/search', './NS Reporte de Gastos PE/NS_Library_AutomatedExpensesRequest', 'N/url', './NS_Library_duplicado_compras.js'],

    function (currentRecord, runtime, record, search, ProcesoReporteDeGastosPeRequest, url, validateER) {

        var mode = "";
        var number = '';

        function pageInit(context) {
            checkAndHideNumberERField(context);
            saveCurrentNumberER(context);
            mode = context.mode;
            return true;

        }

        function fieldChanged(context) {
            var transactionRecord = context.currentRecord;
            var field = context.fieldId;
            var currentUrl = document.location.href;
            var url = new URL(currentUrl);
            if (url.searchParams.get("custbody_ns_number_er") == '') {
                number = url.searchParams.get("custbody_ns_number_er");
                transactionRecord.setValue('custbody_ns_number_er', number);
            }
            if (field == 'custpage_custbody_ns_number_er') {
                number = transactionRecord.getValue('custpage_custbody_ns_number_er');
                transactionRecord.setValue('custbody_ns_number_er', number);
            }
            updateReporteGastosPE(context, number);
            return true;
        }

        function saveRecord(context) {
          var respuesta
          var userObj = runtime.getCurrentUser();
            try {
                var current = context.currentRecord;
                if (mode == 'create' || mode == 'edit' || mode == 'copy') {
                  var subsidiary = current.getValue({
                            fieldId: 'subsidiary'
                        });

                  if (validarFeature(subsidiary, 7)) {
                      var lines = current.getLineCount('expense')
                  for(var i=0;i<lines;i++){
                    var serie = current.getSublistValue({
                        sublistId: 'expense',
                        fieldId: 'custcol_ns_serie_cxp',
                        line: i
                    });
                    var numCorrelativo = current.getSublistValue({
                        sublistId: 'expense',
                        fieldId: 'custcol_ns_num_correlativo',
                        line: i
                    });
                    var documentType = current.getSublistValue({
                        sublistId: 'expense',
                        fieldId: 'custcol_ns_document_type',
                        line: i
                    });
                    if(userObj.role != 15){
                      var vendor = current.getSublistValue({
                          sublistId: 'expense',
                          fieldId: 'custcol_ns_vendor',
                          line: i
                      });
                    }else{
                      var vendor = current.getSublistValue({
                          sublistId: 'expense',
                          fieldId: 'custcol_ns_pe_doc_num_id',
                          line: i
                      });
                    }
                    var vendorName = current.getSublistValue({
                          sublistId: 'expense',
                          fieldId: 'custcol_ns_vendor_display',
                          line: i
                    });
                    
                    

                    respuesta = validateER.validateExpense(current.type, current.id, documentType, serie, numCorrelativo, vendor, mode,vendorName)
                    console.log('respuesta CLNT',respuesta)
                    if(respuesta.error){
                      alert(respuesta.message)
                      return false
                    }
                  }
                    return true
                  }
    
                }

            } catch (e) {
                log.error('NS - Error - saveRecord', e);
            }
          return true
        }

        function validateLine(context) {

            try {

                var currentRecord = context.currentRecord;

                if (mode == 'create' || mode == 'edit' || mode == 'copy') {
                    var sublistId = context.sublistId;

                    if (sublistId == 'expense') {

                        var subsidiary = currentRecord.getValue({
                            fieldId: 'subsidiary'
                        });

                        if (validarFeature(subsidiary, 7)) {

                            var exchangeRate = currentRecord.getCurrentSublistValue({
                                sublistId: sublistId,
                                fieldId: 'exchangerate'
                            });

                            if (exchangeRate != '' || exchangeRate != null) {
                                currentRecord.setCurrentSublistValue({
                                    sublistId: sublistId,
                                    fieldId: 'custcol_ns_pe_exchan_rate',
                                    value: exchangeRate
                                });
                            }
                        }
                    }
                }

            } catch (e) {
                log.error('NS - validateLine', e);
            }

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

        function checkAndHideNumberERField(context) {
            var transactionRecord = context.currentRecord;

            var subsidiary = transactionRecord.getValue('subsidiary');

            var reportTypeValue = transactionRecord.getValue('custbody_ns_report_type')

            var standardField = transactionRecord.getField('custbody_ns_number_er');
            var customField = transactionRecord.getField('custpage_custbody_ns_number_er');

            if (!isFeatureReporteGastoPEEnabled(subsidiary)) {
                console.log("visi 1");
                standardField.isVisible = true;
                customField.isVisible = false;
                return false;
            }

            if (!reportTypeValue) {
                console.log("visi 2");

                standardField.isVisible = false;
                customField.isVisible = false;
                return false;
            } else {
                if (ProcesoReporteDeGastosPeRequest.theReporthasEnableFlow(reportTypeValue).status) {

                    standardField.isVisible = false;
                    customField.isVisible = true;
                    return true;
                } else {
                    standardField.isVisible = true;
                    customField.isVisible = false;//aqui
                    return false;
                }

            }
        }

        /****
         * Update  : 19/07/2022
         * Summary : Update the field "Advance the Apply" when the Number ER
         * is related with a cheque
         *
         */
        function isFeatureReporteGastoPEEnabled(subsidiary) {
            var feature = ProcesoReporteDeGastosPeRequest.subsidiaryIsAvailable(subsidiary);
            return feature.status;
        }


        function updateReporteGastosPE(context, number) {

            var field = context.fieldId;
            var recordContext = context.currentRecord;
            try {

                var subsidiary = recordContext.getValue('subsidiary');

                if (field == 'expensereportexchangerate') {
                    setTimeout(function () {
                        var type = recordContext.getValue('custbody_ns_report_type');
                        if (type == 2) {
                            recordContext.setValue("advance", 0)
                        }
                    }, 1000);
                }

                if (field == 'custbody_ns_report_type' || field == 'subsidiary') {

                    var employee = recordContext.getValue('entity');
                    var report = recordContext.getValue('custbody_ns_report_type');

                    var isCustomFieldVisibled = checkAndHideNumberERField(context);

                    var numberERField = recordContext.getField('custpage_custbody_ns_number_er');
                    recordContext.setValue('advance', 0);
                    numberERField.removeSelectOption({
                        value: null
                    });
                    numberERField.insertSelectOption({
                        value: '',
                        text: ' '
                    });

                    if (!isCustomFieldVisibled) return;

                    var numberErList = ProcesoReporteDeGastosPeRequest.getRelatedNumbers(employee, report);
                    console.log('numberErList', numberErList)

                    if (numberErList.status == true) {
                        numberErList.data.forEach(function (option) {
                            if (isFeatureReporteGastoPEEnabled(subsidiary)) {
                                if (option.remainingAmount > 0 || window["_NF_numberER"] == option.id) {
                                    numberERField.insertSelectOption({
                                        value: option.id,
                                        text: option.text
                                    });
                                }
                            } else {
                                numberERField.insertSelectOption({
                                    value: option.id,
                                    text: option.text
                                });
                            }
                        })
                    }
                }
                if (field == 'custpage_custbody_ns_number_er') {

                    var value = recordContext.getValue(field);
                    recordContext.setValue('custbody_ns_number_er', value);
                }


                if (['expensereportcurrency', 'custbody_ns_number_er', 'expensereportexchangerate'].indexOf(field) > -1) {
                    if (!isFeatureReporteGastoPEEnabled(subsidiary)) {
                        return
                    } else {
                        console.log('Feature Reporte PE', "Enabled (" + field + ")");
                    }
                } else {
                    return
                }
                var expenseReport = recordContext.getValue('custbody_ns_report_type');

                if (field == 'expensereportcurrency' && expenseReport && ProcesoReporteDeGastosPeRequest.theReporthasEnableFlow(expenseReport).status) {
                    recordContext.setValue('custpage_custbody_ns_number_er', '');
                }

                if (field == 'custbody_ns_number_er' || field == 'expensereportexchangerate') {
                    var report = recordContext.getValue('custbody_ns_report_type');
                    var numberEr = recordContext.getValue('custbody_ns_number_er');
                    var subsidiary = recordContext.getValue('subsidiary');

                    if (numberEr && subsidiary && report) {
                        var resultRequest = ProcesoReporteDeGastosPeRequest.getAmountRelatedInTheNumberER(subsidiary, numberEr, report);

                        if (resultRequest.status == true) {

                            var amount = resultRequest.data.amount;
                            var expense = resultRequest.data.expense;
                            var rate = Number(resultRequest.data.exrate);
                            var transactionRate = recordContext.getValue('expensereportexchangerate');
                            var totalAmount = amount - expense;
                            //The currency is PEN
                            if (transactionRate == 1) {
                                if (rate > 1) {
                                    totalAmount = totalAmount * rate;
                                }
                            }
                            //The currency is USD
                            else {
                                if (rate == 1) {
                                    totalAmount = totalAmount / transactionRate;
                                }
                            }
                            console.log(field, {
                                total: totalAmount,
                                rate: rate,
                                transactionRate: transactionRate
                            });
                            recordContext.setValue('advance', totalAmount);
                            if (numberEr == window["_NF_numberER"]) {
                                recordContext.setValue('advance', window["_NF_numberER_Amount"]);
                            }
                        } //End Status
                    }
                }

            } catch (err) {
                console.error(err);
            }

        }

        function saveCurrentNumberER(scriptContext) {
            window["_NF_numberER"] = scriptContext.currentRecord.getValue('custbody_ns_number_er');
            window["_NF_numberER_Amount"] = scriptContext.currentRecord.getValue('advance');

        }


        return {
            pageInit: pageInit,
            //validateLine: validateLine,
            fieldChanged: fieldChanged,
            saveRecord: saveRecord
        };

    });