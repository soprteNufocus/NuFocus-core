/**
 * @NApiVersion 2.x
 * @NModuleScope Public
 */

define(['N', 'N/ui/dialog', 'N/url', 'N/https', "N/ui/message"],

    function (N, dialog, url, https, message) {

        /* Define Modules */
        var search = N.search;
        var record = N.record;
        var log = N.log;
        /* Global Variables */

        function RunSuiteletCreateNumber(employee, repordType, transaccion) {
            if (employee === '' || repordType === '') {
                dialog.alert({
                    title: 'Precaución ',
                    message: 'Por favor Ingresar valores a Empleado (Beneficiario) y NS Tipo de Informe.'
                });
            } else if (repordType == 2 && transaccion == 'check') {
                dialog.alert({
                    title: '¡Alerta! ',
                    message: 'No se puede crear un número de Reembolso a Empleados desde un cheque '
                });
            } else if (repordType != 2 && transaccion == 'expensereport') {
                dialog.alert({
                    title: '¡Alerta! ',
                    message: 'No se puede crear un numero desde el tipo de reporte seleccionado'
                });
            } else {
                var messageBox = message.create({
                    title: 'Aviso',
                    message: '<div style="color:black;"><b>' + 'Creando Número...' + '</b></div>',
                    type: message.Type.INFORMATION
                })
                messageBox.show(5000);
                var suiteletURL = url.resolveScript({
                    scriptId: 'customscript_ns_suit_cheque',
                    deploymentId: 'customdeploy_ns_suit_deploy_cheque',
                    returnExternalUrl: false,
                    params: {
                        'employee': employee,
                        'repordType': repordType,
                        'transaccion': transaccion
                    }
                });
                https.get.promise({
                    url: suiteletURL
                }).then(function (response) {
                    window.onbeforeunload = null;
                    window.location.replace(response.body);
                }).catch(function (reason) {
                    console.log("failed", reason)
                });
            }
        }

        /*if( employee !== null){
            var searchEmployee = search.create({
                type: search.Type.EMPLOYEE,
                columns: [],
                filters: ["internalid", "is", employee]
            });
            var searchresult = searchEmployee.run();
            var employeeResult = searchresult.getRange(0, 2);
            dialog.alert({
                title: 'Precaución ',
                message: employeeResult[0]
            });
            if(!employeeResult[0]){
                MsgError = message.create({
                    title: "Aviso!",
                    message: '<div style="color:black;"><b>'+'Por favor verificar que el empleado existe '+'</b></div>',
                    type: message.Type.ERROR
                });
                MsgError.show();
            }
        }*/

        var idnumberER = '';

        function crearNumberER(employee, subsidiary, reportType, currentRecord) {
            var numberER = '';
            if (employee === '' || subsidiary === '' || reportType === '') {
                dialog.alert({
                    title: 'Precaución ',
                    message: 'Por favor Ingresar valores a Empleado (Beneficiario) y NS Tipo de Informe.'
                });
            } else {
                try {
                    var searchEmployee = search.create({
                        type: search.Type.EMPLOYEE,
                        columns: [],
                        filters: ["entityid", "is", employee]
                    });
                    var searchRecordType = search.create({
                        type: 'customrecord_ns_report_type',
                        columns: ['custrecord_ns_cod_report_type', 'custrecord_ns_report_number'],
                        filters: ["name", "is", reportType]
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
                    idnumberER = nsNumberEr.save();
                    dialog.alert({
                        title: 'Exito!',
                        message: '<div style="color:black;"><b>' + 'NS NUMBER ER se creo exitosamente con el siguiente valor: ' + '</b>'
                            + '<b style="color: green">' + numberER + '</b></div>'
                    });
                    cambiarValores(currentRecord);
                    currentRecord.setValue({
                        fieldId: 'custbody_ns_report_type',
                        value: recordResult[0].id
                    });
                    currentRecord.setValue({
                        fieldId: 'custbody_ns_number_er',
                        value: 66
                    });
                    return idnumberER;
                } catch (e) {
                    log.error('ERROR', e);
                }
            }

        }
        function cambiarValores(scriptContext) {

            scriptContext.setValue({
                fieldId: 'custbody_ns_report_type',
                value: ''
            });
        }
        function numeroCorrelativo(valor) {
            if (valor.length >= 8) {
                return valor;
            } else {
                var numero = '';
                for (var i = 0; i < (8 - valor.length); i++) {
                    numero = numero + 0;
                }
                numero = numero + valor;
                return numero;
            }

        }

        return {
            RunSuiteletCreateNumber: RunSuiteletCreateNumber,
            crearNumberER: crearNumberER
        }
    });