/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(['N/search', 'N/record', 'N/ui/dialog','N/runtime','N/redirect','N/log'],

    (search, record, dialog, runtime,redirect,log) => {
        /**
         * Defines the Suitelet script trigger point.
         * @param {Object} scriptContext
         * @param {ServerRequest} scriptContext.request - Incoming request
         * @param {ServerResponse} scriptContext.response - Suitelet response
         * @since 2015.2
         */
        const onRequest = (scriptContext) => {
            var name = scriptContext.request.parameters.employee;
            var repordType = scriptContext.request.parameters.repordType;
            var transaccion = scriptContext.request.parameters.transaccion;
            var numberER
                try {
                    var searchEmployee = search.create({
                        type: search.Type.EMPLOYEE,
                        columns: [],
                        filters: ["internalid", "is", name]
                    });
                    var searchRecordType = search.create({
                        type: 'customrecord_ns_report_type',
                        columns: ['custrecord_ns_cod_report_type', 'custrecord_ns_report_number'],
                        filters: ["internalid", "is", repordType]
                    });
                    var searchresult = searchEmployee.run();
                    var employeeResult = searchresult.getRange(0, 2);
                  
                    var searchResultRecord = searchRecordType.run();
                    var recordResult = searchResultRecord.getRange(0, 2);

                    var objRecord = record.load({
                        type: record.Type.EMPLOYEE,
                        id: employeeResult[0].id
                    });
                    var nsRecord = record.load({
                        type: 'customrecord_ns_report_type',
                        id: recordResult[0].id
                    });

                    if (recordResult[0].getValue('custrecord_ns_report_number') === '') {
                        numberER = recordResult[0].getValue('custrecord_ns_cod_report_type') + objRecord.getValue('initials') + '00000000'
                        nsRecord.setValue({
                            fieldId: 'custrecord_ns_report_number',
                            value: 1,
                        })
                        nsRecord.save();
                    } else {
                        numberER = recordResult[0].getValue('custrecord_ns_cod_report_type') + objRecord.getValue('initials') +
                            numeroCorrelativo(recordResult[0].getValue('custrecord_ns_report_number'))
                        var correlativo = parseInt(recordResult[0].getValue('custrecord_ns_report_number'));
                        correlativo++;
                        nsRecord.setValue({
                            fieldId: 'custrecord_ns_report_number',
                            value: correlativo,
                        });
                        nsRecord.save();
                    }
                    var nsNumberEr = record.create({
                        type: 'customrecord_ns_number_er',
                        isDynamic: true
                    });
                    nsNumberEr.setValue({
                        fieldId: 'name',
                        value: numberER
                    });
                    nsNumberEr.setValue({
                        fieldId: 'custrecord_ns_employee',
                        value: employeeResult[0].id
                    })
                    nsNumberEr.setValue({
                        fieldId: 'custrecord_ns_report_type',
                        value: recordResult[0].id
                    })
                    var idnumberER = nsNumberEr.save();
                    dialog.alert({
                        title: 'Exito!',
                        message: '<div style="color:black;"><b>' + 'NS NUMBER ER se creo exitosamente con el siguiente valor: ' + '</b>'
                            + '<b style="color: green">' + numberER + '</b></div>'
                    });
                    var userObj = runtime.getCurrentUser();
                    var userPref = userObj.getPreference ({
                        name: 'custscript_ns_url_deployments'
                    });
                    if(transaccion == 'check'){
                        var url = userPref+'/app/accounting/transactions/check.nl?entity='+employeeResult[0].id+'&whence=&custbody_ns_report_type='+recordResult[0].id+
                            '&custbody_ns_number_er='+idnumberER+'&numberName='+numberER;
                    }else{
                        var url = userPref+'/app/accounting/transactions/exprept.nl?entity='+employeeResult[0].id+'&whence=&custbody_ns_report_type='+recordResult[0].id+
                            '&custbody_ns_number_er='+idnumberER+'&numberName='+numberER;
                    }

                    return scriptContext.response.write(url);

            } catch (e) {
                log.error('error en Suitelet', e);
            }

        }

        function numeroCorrelativo(valor) {
            if(valor.length >= 8){
                return valor;
            }else{
                var numero = '';
                for (var i = 0; i < (8 - valor.length); i++) {
                    numero = numero + 0;
                }
                numero = numero + valor;
                return numero;
            }

        }


        return {onRequest}

    });
