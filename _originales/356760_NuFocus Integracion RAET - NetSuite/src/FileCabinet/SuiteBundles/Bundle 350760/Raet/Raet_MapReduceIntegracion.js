/**
 * @NApiVersion 2.x
 * @NScriptType MapReduceScript
 * @NModuleScope Public
 */
define(['N/search', 'N/record', 'N/email', 'N/runtime', 'N/transaction', 'N/task', 'N/redirect', 'N/format', 'N/config', './lib/Raet_ModuleIntegration'],

    function (search, record, email, runtime, transaction, task, redirect, format, config, libraryRaet) {

        var featureSubs = runtime.isFeatureInEffect({
            feature: "SUBSIDIARIES"
        });

        var userObj = runtime.getCurrentUser();
        var scriptObj = runtime.getCurrentScript();
        var subsidiaryParameter;
        var state;
        var periodParameter;
        var idLog;

        function getInputData() {

            var prueba_json = [];
            var contador = 0;
            try {

                subsidiaryParameter = scriptObj.getParameter({
                    name: 'custscript_raet_subsidiary_mapred'
                });
                state = scriptObj.getParameter({
                    name: 'custscript_raet_state_mapred'
                });
                periodParameter = scriptObj.getParameter({
                    name: 'custscript_raet_period_mapred'
                });
                idLog = scriptObj.getParameter({
                    name: 'custscript_raet_idlog_mapred'
                });

                if (state == 1) {

                    inactivarRegistros(subsidiaryParameter, periodParameter);

                    var searchPeriod = search.lookupFields({
                        type: 'accountingperiod',
                        id: periodParameter,
                        columns: ['startdate', 'enddate']
                    });
                    var startDate = format.parse({
                        value: searchPeriod.startdate,
                        type: format.Type.DATE
                    });
                    startDate = startDate.toISOString().substring(0, 10);
                    var endDate = format.parse({
                        value: searchPeriod.enddate,
                        type: format.Type.DATE
                    });
                    endDate = endDate.toISOString().substring(0, 10);

                    var parameterTrama = {
                        subsidiary: subsidiaryParameter,
                        dateFrom: startDate,
                        dateTo: endDate
                    };
                    //log.error("parameterTrama", parameterTrama);

                    var trama;

                    try {
                        trama = libraryRaet.GetJournal(parameterTrama);
                    } catch (error) {
                        generarLog(idLog, "Error: " + error.message);
                        return;
                    }

                    if (trama == null || trama == '') {
                        generarLog(idLog, "No existen registros");
                        return;
                    }
                    trama = JSON.stringify(trama);
                    //trama = '{"totalCount":3,"values":[{"description":"PlanillaJunio2020","amountCredit":8823.18,"amountDebit":8823.18,"journalDate":"2020-06-30","processDate":"2020-08-19","companyId":26,"companyName":"ASOCIACIONUNACEM","journals":1,"journalLines":5,"id":500,"lines":[{"account":"01100-10411-01-14-02","amount":8361,"sign":"Debit","description":"HABERBASICO","number":1,"id":null},{"account":"10105-10411","amount":4100,"sign":"Credit","description":"PRESTAMO","number":22,"id":null},{"account":"09520-10411-001","amount":2592.37,"sign":"Credit","description":"ADELANTODESUELDO","number":23,"id":null},{"account":"11010-10411-02-13-04","amount":462.18,"sign":"Debit","description":"CREDITOEPS","number":28,"id":null},{"account":"10024-10411-3","amount":2130.81,"sign":"Credit","description":"AFPHABITAT-SEGURO","number":43,"id":null}]},{"description":"ProvisionVacacionesJunio2020","amountCredit":1102.59,"amountDebit":1102.59,"journalDate":"2020-06-30","processDate":"2020-08-19","companyId":26,"companyName":"ASOCIACIONUNACEM","journals":1,"journalLines":3,"id":502,"lines":[{"account":"12185-10411-01-14-02","amount":959.59,"sign":"Debit","description":"PROVISIONVACACIONES","number":1,"id":null},{"account":"12185-10411-03-14-02","amount":143,"sign":"Debit","description":"PROVISIONVACACIONES","number":1,"id":null},{"account":"12185-10411-03-14-04","amount":1102.59,"sign":"Credit","description":"PROVISIONVACACIONES","number":1,"id":null}]},{"description":"ProvisionGratiJunio2020","amountCredit":496.67,"amountDebit":496.67,"journalDate":"2020-06-30","processDate":"2020-08-19","companyId":26,"companyName":"ASOCIACIONUNACEM","journals":1,"journalLines":2,"id":503,"lines":[{"account":"12100-10411-01-13","amount":496.67,"sign":"Credit","description":"PROVISIONGRATIFICACION","number":1,"id":null},{"account":"12230-10411-02-14-02","amount":496.67,"sign":"Debit","description":"PROVISIONBONOGRATIFICACION","number":2,"id":null}]}]}';
                    var nCabecera = trama.substring(14, trama.indexOf(','));
                    nCabecera = parseInt(nCabecera);

                    if (nCabecera == 0) {
                        generarLog(idLog, "No existen registros");
                        return;
                    }

                    var cabecera = trama.split("amountCredit");

                    for (var i = 0; i < nCabecera; i++) {
                        var cabeceraI = cabecera[i + 1];

                        var indexFirst = parseInt(cabeceraI.indexOf('id')) + 4;
                        var indexLast = parseInt(cabeceraI.indexOf(',', indexFirst));
                        var externalID = cabeceraI.substring(indexFirst, indexLast);

                        indexFirst = parseInt(cabeceraI.indexOf('journalLines')) + 14;
                        indexLast = parseInt(cabeceraI.indexOf(',', indexFirst));
                        var journalLines = cabeceraI.substring(indexFirst, indexLast);
                        journalLines = parseInt(journalLines);

                        var lines = cabeceraI.split("account");

                        for (var j = 0; j < journalLines; j++) {

                            var linesI = lines[j + 1];

                            indexFirst = 3;
                            indexLast = parseInt(linesI.indexOf(',', indexFirst)) - 1;
                            var accountArray = linesI.substring(indexFirst, indexLast).split('-');

                            indexFirst = parseInt(linesI.indexOf('amount')) + 8;
                            indexLast = parseInt(linesI.indexOf(',', indexFirst));
                            var amount = linesI.substring(indexFirst, indexLast);

                            indexFirst = parseInt(linesI.indexOf('sign')) + 7;
                            indexLast = parseInt(linesI.indexOf(',', indexFirst)) - 1;
                            var sign = linesI.substring(indexFirst, indexLast);

                            indexFirst = parseInt(linesI.indexOf('description')) + 14;
                            indexLast = parseInt(linesI.indexOf(',', indexFirst)) - 1;
                            var description = linesI.substring(indexFirst, indexLast);
                            
                            var amountDebit = 0;
                            var amountCredit = 0;
                            switch (sign) {
                                case "Debit":
                                    amountDebit = parseFloat(amount);
                                    break;
                                case "Credit":
                                    amountCredit = parseFloat(amount);
                                    break;
                            }
                            var department = parseInt(quitarCeros(accountArray[2]));
                            var location = parseInt(quitarCeros(accountArray[3]));
                            var clase = parseInt(quitarCeros(accountArray[4]));

                            prueba_json.push({
                                key: contador,
                                values: {
                                    custrecord_raet_external_id: 'NSRAET' + externalID,
                                    custrecord_raet_subsidiary: parseInt(subsidiaryParameter),
                                    custrecord_raet_period: parseInt(periodParameter),
                                    custrecord_raet_memo: description,
                                    custrecord_raet_account_number: accountArray[1],
                                    custrecord_raet_debit: amountDebit,
                                    custrecord_raet_credit: amountCredit,
                                    custrecord_raet_department: department,
                                    custrecord_raet_location: location,
                                    custrecord_raet_class: clase,
                                    custrecord_raet_state: 1
                                }
                            });
                            contador++;

                        }
                    }
                } else { //state == 2

                    // Busqueda Record "NS Raet Data"
                    var filtros = new Array();
                    filtros[0] = search.createFilter({
                        name: 'isinactive',
                        operator: 'is',
                        values: ['F']
                    });
                    filtros[1] = search.createFilter({
                        name: 'custrecord_raet_state',
                        operator: 'noneof',
                        values: [3]
                    });
                    filtros[2] = search.createFilter({
                        name: 'custrecord_raet_period',
                        operator: 'anyof',
                        values: [periodParameter]
                    });
                    if (featureSubs) {
                        filtros[3] = search.createFilter({
                            name: 'custrecord_raet_subsidiary',
                            operator: 'anyof',
                            values: [subsidiaryParameter]
                        });
                    }

                    var searchRaetDATA = search.create({
                        type: 'customrecord_raet_data',
                        columns: [{
                            name: 'custrecord_raet_external_id',
                            sort: search.Sort.ASC
                        }, "internalid", "custrecord_raet_subsidiary", "custrecord_raet_date", "custrecord_raet_currency", "custrecord_raet_exchange_rate", "custrecord_raet_memo", "custrecord_raet_account_number", "custrecord_raet_debit", "custrecord_raet_credit", "custrecord_raet_department", "custrecord_raet_location", "custrecord_raet_class"],
                        filters: filtros
                    });

                    var resultRaetDATA = searchRaetDATA.run();
                    var firstLine = 0;
                    var i = 0;
                    var j = 0;

                    var resultRaetDATA2;
                    var bandera2 = true;

                    resultRaetDATA.each(function (result) {
                        if (i == firstLine) {

                            var lines = new Array();
                            var externalID = result.getValue({
                                name: 'custrecord_raet_external_id'
                            });
                            var trandate = result.getValue({
                                name: 'custrecord_raet_date'
                            });
                            var currency = result.getValue({
                                name: 'custrecord_raet_currency'
                            });

                            var bandera = true;
                            while (bandera) {
                                if (bandera2) {
                                    resultRaetDATA2 = resultRaetDATA.getRange({
                                        start: firstLine,
                                        end: parseInt(firstLine) + 1000
                                    });
                                    j = 0;
                                }
                                for (j; j < resultRaetDATA2.length; j++) {
                                    var externalIdAux = resultRaetDATA2[j].getValue({
                                        name: 'custrecord_raet_external_id'
                                    });
                                    if (externalID != externalIdAux) {
                                        bandera = false;
                                        bandera2 = false;
                                        firstLine = j;
                                        break;
                                    }
                                    var internalid = resultRaetDATA2[j].getValue({
                                        name: 'internalid'
                                    });
                                    lines.push(internalid);
                                    var account = resultRaetDATA2[j].getValue({
                                        name: 'custrecord_raet_account_number'
                                    });
                                    lines.push(account);
                                    var amountDebit = resultRaetDATA2[j].getValue({
                                        name: 'custrecord_raet_debit'
                                    });
                                    lines.push(amountDebit);
                                    var amountCredit = resultRaetDATA2[j].getValue({
                                        name: 'custrecord_raet_credit'
                                    });
                                    lines.push(amountCredit);
                                    var memo = resultRaetDATA2[j].getValue({
                                        name: 'custrecord_raet_memo'
                                    });
                                    lines.push(memo);
                                    var departmentJournal = resultRaetDATA2[j].getValue({
                                        name: 'custrecord_raet_department'
                                    });
                                    lines.push(departmentJournal);
                                    var classJournal = resultRaetDATA2[j].getValue({
                                        name: 'custrecord_raet_class'
                                    });
                                    lines.push(classJournal);
                                    var locJournal = resultRaetDATA2[j].getValue({
                                        name: 'custrecord_raet_location'
                                    });
                                    lines.push(locJournal);
                                }
                                if (resultRaetDATA2.length == 1000) {
                                    bandera2 = true;
                                    bandera = true;
                                    firstLine = parseInt(firstLine) + 1000;
                                } else {
                                    bandera2 = false;
                                    bandera = false;
                                }
                            }
                            prueba_json.push({
                                key: contador,
                                values: {
                                    custrecord_raet_external_id: externalID,
                                    custrecord_raet_date: trandate,
                                    custrecord_raet_currency: currency,
                                    lines: lines
                                }
                            });
                            contador++;
                        }
                        i = i + 1;
                        return true;
                    });
                }

            } catch (e) {
                log.error('NS - Error - getInputData', e);
            }

            return prueba_json
        }

        function map(context) {

            try {

                subsidiaryParameter = scriptObj.getParameter({
                    name: 'custscript_raet_subsidiary_mapred'
                });
                state = scriptObj.getParameter({
                    name: 'custscript_raet_state_mapred'
                });
                periodParameter = scriptObj.getParameter({
                    name: 'custscript_raet_period_mapred'
                });

                if (state == 1) {
                    var massive_log = JSON.parse(context.value);

                    var internalIDAccount = '';

                    if (massive_log.values.custrecord_raet_account_number != null && massive_log.values.custrecord_raet_account_number != '') {
                        var searchAccount = search.create({
                            type: "account",
                            filters: [
                                ["isinactive", "is", "F"],
                                "AND",
                                ["number", "is", massive_log.values.custrecord_raet_account_number]
                            ],
                            columns: ["internalid"]
                        });
                        var resultAccount = searchAccount.run().getRange({
                            start: 0,
                            end: 2
                        });
                        if (resultAccount != null && resultAccount.length > 0) {
                            internalIDAccount = resultAccount[0].getValue({
                                name: 'internalid'
                            });
                        }
                    }

                    var newRecordData = record.create({
                        type: 'customrecord_raet_data',
                        isDynamic: true
                    });
                    newRecordData.setValue({
                        fieldId: 'custrecord_raet_external_id',
                        value: massive_log.values.custrecord_raet_external_id
                    });
                    newRecordData.setValue({
                        fieldId: 'custrecord_raet_subsidiary',
                        value: parseInt(massive_log.values.custrecord_raet_subsidiary)
                    });
                    newRecordData.setValue({
                        fieldId: 'custrecord_raet_period',
                        value: parseInt(massive_log.values.custrecord_raet_period)
                    });
                    newRecordData.setValue({
                        fieldId: 'custrecord_raet_currency',
                        value: 1
                    });
                    newRecordData.setValue({
                        fieldId: 'custrecord_raet_exchange_rate',
                        value: 1.00
                    });
                    newRecordData.setValue({
                        fieldId: 'custrecord_raet_memo',
                        value: massive_log.values.custrecord_raet_memo
                    });

                    newRecordData.setValue({
                        fieldId: 'custrecord_raet_account_number',
                        value: internalIDAccount
                    });
                    newRecordData.setValue({
                        fieldId: 'custrecord_raet_debit',
                        value: massive_log.values.custrecord_raet_debit
                    });
                    newRecordData.setValue({
                        fieldId: 'custrecord_raet_credit',
                        value: massive_log.values.custrecord_raet_credit
                    });
                    if (massive_log.values.custrecord_raet_department != 0) {
                        newRecordData.setValue({
                            fieldId: 'custrecord_raet_department',
                            value: parseInt(massive_log.values.custrecord_raet_department)
                        });
                    }
                    if (massive_log.values.custrecord_raet_location != 0) {
                        newRecordData.setValue({
                            fieldId: 'custrecord_raet_location',
                            value: parseInt(massive_log.values.custrecord_raet_location)
                        });
                    }
                    if (massive_log.values.custrecord_raet_class != 0) {
                        newRecordData.setValue({
                            fieldId: 'custrecord_raet_class',
                            value: parseInt(massive_log.values.custrecord_raet_class)
                        });
                    }
                    newRecordData.setValue({
                        fieldId: 'custrecord_raet_state',
                        value: 1
                    });
                    var fecha = new Date();
                    fecha = format.parse({
                        value: fecha,
                        type: format.Type.DATE
                    });
                    newRecordData.setValue({
                        fieldId: 'custrecord_raet_registration_date',
                        value: fecha
                    });
                    var idRecordData = newRecordData.save();
                } else { //state = 2
                    var massive_log = JSON.parse(context.value);

                    var recordJE = record.create({
                        type: 'journalentry',
                        isDynamic: true
                    });
                    recordJE.setValue({
                        fieldId: 'subsidiary',
                        value: subsidiaryParameter
                    });
                    recordJE.setValue({
                        fieldId: 'postingperiod',
                        value: periodParameter
                    });

                    var trandateFormat = format.parse({
                        value: massive_log.values.custrecord_raet_date,
                        type: format.Type.DATE
                    });
                    recordJE.setValue({
                        fieldId: 'trandate',
                        value: trandateFormat
                    });
                    recordJE.setValue({
                        fieldId: 'currency',
                        value: massive_log.values.custrecord_raet_currency
                    });
                    recordJE.setValue({
                        fieldId: 'memo',
                        value: massive_log.values.custrecord_raet_external_id
                    });

                    var lines = massive_log.values.lines;

                    var idJournals_Array = new Array();
                    for (var i = 0; i < lines.length; i++) {
                        idJournals_Array.push(lines[i]);
                        recordJE.selectNewLine({
                            sublistId: 'line'
                        });
                        recordJE.setCurrentSublistValue({
                            sublistId: 'line',
                            fieldId: 'account',
                            value: lines[i + 1]
                        });
                        recordJE.setCurrentSublistValue({
                            sublistId: 'line',
                            fieldId: 'debit',
                            value: parseFloat(lines[i + 2])
                        });
                        recordJE.setCurrentSublistValue({
                            sublistId: 'line',
                            fieldId: 'credit',
                            value: parseFloat(lines[i + 3])
                        });
                        recordJE.setCurrentSublistValue({
                            sublistId: 'line',
                            fieldId: 'memo',
                            value: lines[i + 4]
                        });
                        if (lines[i + 5] != null && lines[i + 5] != '') {
                            recordJE.setCurrentSublistValue({
                                sublistId: 'line',
                                fieldId: 'department',
                                value: lines[i + 5]
                            });
                        }
                        if (lines[i + 6] != null && lines[i + 6] != '') {
                            recordJE.setCurrentSublistValue({
                                sublistId: 'line',
                                fieldId: 'class',
                                value: lines[i + 6]
                            });
                        }
                        if (lines[i + 7] != null && lines[i + 7] != '') {
                            recordJE.setCurrentSublistValue({
                                sublistId: 'line',
                                fieldId: 'location',
                                value: lines[i + 7]
                            });
                        }
                        i = i + 7;
                        recordJE.commitLine({
                            sublistId: 'line'
                        });
                    }

                    try {
                        var idJournal = recordJE.save({
                            enableSourcing: true,
                            ignoreMandatoryFields: true
                        });
                        for (k = 0; k < idJournals_Array.length; k++) {
                            context.write({
                                key: k,
                                value: {
                                    idRecord: idJournals_Array[k],
                                    idJournal: idJournal
                                }
                            });
                        }
                    } catch (e) {
                        log.error('NS - Error - guardado Journal', e);
                    }
                }
            } catch (error) {
                log.error("NS - Error - map", error);
            }
        }

        function reduce(context) {

            try {
                context.values.forEach(function (value) {
                    var massive_log = JSON.parse(value);
                    var idRecord = massive_log.idRecord;
                    var idJournal = massive_log.idJournal;
                    record.submitFields({
                        type: 'customrecord_raet_data',
                        id: parseInt(idRecord),
                        values: {
                            custrecord_raet_journal_id: parseInt(idJournal),
                            custrecord_raet_state: 2
                        },
                        options: {
                            enableSourcing: false,
                            ignoreMandatoryFields: true
                        }
                    });
                });

            } catch (error) {
                log.error("NS - Error - reduce", error);
            }
        }

        function summarize(context) {

            try {

                state = scriptObj.getParameter({
                    name: 'custscript_raet_state_mapred'
                });
                idLog = scriptObj.getParameter({
                    name: 'custscript_raet_idlog_mapred'
                });

                var id = search.lookupFields({
                    type: 'customrecord_raet_generation_log',
                    id: idLog,
                    columns: ['custrecord_raet_estatus_log']
                });

                if (id.custrecord_raet_estatus_log == "Procesando...") {
                    generarLog(idLog, "Finalizado");
                }

            } catch (error) {
                log.error("NS - Error - summarize", error);
            }

        }



        function quitarCeros(txt) {

            try {
                if (txt != '' && txt != null) {
                    var txtNumber = txt.replace(/^0+/, '');
                    if (txtNumber != '' && txtNumber != null)
                        return txtNumber;
                }
                return 0;
            } catch (e) {
                log.error('NS - Error - quitarCeros', e);
            }
        }

        function generarLog(idLog, estadoLog) {
            try {
                if (idLog == 0) {
                    return;
                }
                record.submitFields({
                    type: 'customrecord_raet_generation_log',
                    id: idLog,
                    values: {
                        custrecord_raet_estatus_log: estadoLog
                    },
                    options: {
                        enableSourcing: false,
                        ignoreMandatoryFields: true
                    }
                });

            } catch (e) {
                log.error('NS - Error - generarLog', e);
            }
        }

        function inactivarRegistros(subsidiaryParameter, periodParameter) {
            try {

                // Busqueda Record "NS Raet Data"
                var filtros = new Array();
                filtros[0] = search.createFilter({
                    name: 'isinactive',
                    operator: 'is',
                    values: ['F']
                });
                filtros[1] = search.createFilter({
                    name: 'custrecord_raet_state',
                    operator: 'noneof',
                    values: 3
                });
                filtros[2] = search.createFilter({
                    name: 'custrecord_raet_period',
                    operator: 'anyof',
                    values: [periodParameter]
                });
                if (featureSubs) {
                    filtros[3] = search.createFilter({
                        name: 'custrecord_raet_subsidiary',
                        operator: 'anyof',
                        values: [subsidiaryParameter]
                    });
                }

                var searchRaetDATA = search.create({
                    type: 'customrecord_raet_data',
                    columns: [{
                        name: 'custrecord_raet_external_id',
                        sort: search.Sort.ASC
                    }, "internalid", "custrecord_raet_state", "custrecord_raet_journal_id"],
                    filters: filtros
                });

                var resultRaetDATA = searchRaetDATA.run();
                var blnVoid = false;
                var prefVoid = userObj.getPreference({
                    name: "REVERSALVOIDING"
                });
                var accountingConfig;
                if (prefVoid == true) {
                    blnVoid = true;
                    accountingConfig = config.load({
                        type: config.Type.ACCOUNTING_PREFERENCES
                    });
                    accountingConfig.setValue({
                        fieldId: 'REVERSALVOIDING',
                        value: false
                    });
                    accountingConfig.save();
                }

                var idJournalAux = 0;
                resultRaetDATA.each(function (result) {
                    var internalID = result.getValue(resultRaetDATA.columns[1]);
                    var stateRecord = result.getValue(resultRaetDATA.columns[2]);
                    if (stateRecord == 2) {
                        var idJournal = result.getValue(resultRaetDATA.columns[3]);
                        if (idJournal != idJournalAux) {
                            transaction.void({
                                type: 'journalentry',
                                id: idJournal
                            });
                            idJournalAux = idJournal;
                        }
                    }
                    record.submitFields({
                        type: 'customrecord_raet_data',
                        id: internalID,
                        values: {
                            custrecord_raet_state: 3
                        },
                        options: {
                            enableSourcing: false,
                            ignoreMandatoryFields: true
                        }
                    });
                    return true;
                });

                if (blnVoid) {
                    accountingConfig.setValue({
                        fieldId: 'REVERSALVOIDING',
                        value: true
                    });
                    accountingConfig.save();
                }
            } catch (e) {
                log.error('NS - Error - inactivarRegistros', e);
            }
        }


        return {
            getInputData: getInputData,
            map: map,
            reduce: reduce,
            summarize: summarize
        };

    });