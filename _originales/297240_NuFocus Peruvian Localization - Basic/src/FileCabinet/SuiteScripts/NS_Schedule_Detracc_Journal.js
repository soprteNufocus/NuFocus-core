/**
 *@NApiVersion 2.x
 *@NScriptType ScheduledScript
*/

define(['N/record', 'N/email', 'N/runtime', 'N/log'],
    function (record, email, runtime, log) {

        function execute() {

            var journalId = getJournalId();

            log.debug({
                title: 'journalId',
                details: 'journalId es ' + journalId
            });
            updateDetractionStatus(journalId);
            processJournalLines(journalId);

        }

        function getJournalId() {
            var scriptObj = runtime.getCurrentScript();
            return scriptObj.getParameter({ name: 'custscript_ns_journal_id' });
        }

        function updateDetractionStatus(journalId) {
            record.submitFields({
                type: record.Type.JOURNAL_ENTRY,
                id: journalId,
                values: {
                    'custbody_ns_pe_status_detraccion': 'Procesando'
                },
                options: {
                    disableTriggers: true
                }
            });
        }

        function processJournalLines(journalId) {
            var journalEntry = record.load({
                id: journalId,
                type: record.Type.JOURNAL_ENTRY,
                isDynamic: true
            });

            var lineCount = journalEntry.getLineCount({
                sublistId: 'line'
            });

            var areThereChanges = false;
            var countErrors = 0;
            for (var i = 0; i < lineCount; i++) {
                /*
                NS LN VENDOR DETRACCION {custcol_ns_vendor_detraccion}, 
                NS LN BILL DETRACCION {custcol_ns_detracc_bill}, 
                NS LN DETRACCION NUMBER {custcol_ns_detraccion_number}, 
                NS LN DETRACCION DATE {custcol_ns_detraccion_date},
                NS LN DETRACCION {custcol_ns_is_detraccion},
                NS LN UNIQUE LINE NUMBER {custcol_ns_transaction_line_id}
                */
                var detraccionVendorId = getSublistValue(journalEntry, 'line', 'custcol_ns_vendor_detraccion', i);
                var invoiceId = getSublistValue(journalEntry, 'line', 'custcol_ns_detracc_inv', i);
                var detraccionCustomerId = getSublistValue(journalEntry, 'line', 'custcol_ns_customer_detraccion', i);
                var detraccionBillId = getSublistValue(journalEntry, 'line', 'custcol_ns_detracc_bill', i);
                var detraccionNumber = getSublistValue(journalEntry, 'line', 'custcol_ns_detraccion_number', i);
                var detraccionDate = getSublistValue(journalEntry, 'line', 'custcol_ns_detraccion_date', i);
                var isDetraccion = getSublistValue(journalEntry, 'line', 'custcol_ns_is_detraccion', i);
                var lineIdNumber = getSublistValue(journalEntry, 'line', 'custcol_ns_transaction_line_id', i);

                log.debug({
                    title: 'Informacion de línea',
                    details: detraccionVendorId + ' - ' + invoiceId +' - ' + detraccionBillId + ' - ' + detraccionNumber + ' - ' + detraccionDate + ' - ' + isDetraccion + ' - ' + lineIdNumber
                });

                var canBeADetractionBillExpense = isDetraccion && (detraccionVendorId != null && detraccionBillId != null && detraccionNumber != null && detraccionDate != null);
                var canBeADetractionInv = isDetraccion && (detraccionCustomerId != null && detraccionNumber != null && detraccionDate != null && invoiceId != null);
                log.debug('CanBe','canBeADetractionBillExpense: '+ canBeADetractionBillExpense + ' canBeADetractionInv: ' + canBeADetractionInv)
                if (canBeADetractionBillExpense) {
                    try {
                        //var isBillDetraction = lineIdNumber == '0';
                        var isBillDetraction = lineIdNumber == '' || lineIdNumber == null || lineIdNumber == '0' ;
                        if (isBillDetraction) {
                            updateBill(detraccionBillId, detraccionNumber, detraccionDate);
                        }
                        else {
                            updateExpenseReport(detraccionBillId, lineIdNumber, detraccionNumber, detraccionDate);
                        }
                        selectLine(journalEntry, 'line', i);
                        setSublistValue(journalEntry, 'line', 'custcol_ns_is_detraccion', false);
                        commitLine(journalEntry, 'line');
                        areThereChanges = true;
                    } catch (error) {
                        countErrors++;
                        log.debug({
                            title: 'Error encontrado',
                            details: 'Error encontrado: ' + error.message
                        });
                    }
                }
                if (canBeADetractionInv) {
                    try {
                        //var isBillDetraction = lineIdNumber == '0';
                        var isBillDetraction = lineIdNumber == '' || lineIdNumber == null || lineIdNumber == '0' ;
                        if (isBillDetraction) {
                          if (invoiceId != '' && invoiceId != null && invoiceId != 'null' ){
                            updateInvoice(invoiceId,detraccionNumber, detraccionDate)
                          }
                        }
                        selectLine(journalEntry, 'line', i);
                        setSublistValue(journalEntry, 'line', 'custcol_ns_is_detraccion', false);
                        commitLine(journalEntry, 'line');
                        areThereChanges = true;
                    } catch (error) {
                        countErrors++;
                        log.debug({
                            title: 'Error encontrado',
                            details: 'Error encontrado: ' + error.message
                        });
                    }
                }
            }

            if (areThereChanges) {
                journalEntry.save({
                    enableSourcing: false,
                    ignoreMandatoryFields: true
                });
            }

            updateJournalStatus(journalId, lineCount, countErrors);
        }

        function updateBill(detraccionBillId, detraccionNumber, detraccionDate) {
            record.submitFields({
                type: 'vendorbill',
                id: detraccionBillId,
                values: {
                    custbody_ns_detraccion_number: detraccionNumber,
                    custbody_ns_detraccion_date: detraccionDate
                },
                options: {
                    enableSourcing: false,
                    ignoreMandatoryFields: true
                }
            });
        }

        function updateExpenseReport(expenseReportId, lineIdNumber, detraccionNumber, detraccionDate) {
            var expenseReport = record.load({
                id: expenseReportId,
                type: record.Type.EXPENSE_REPORT,
                isDynamic: true
            });

            var expenseReportLines = expenseReport.getLineCount({
                sublistId: 'expense'
            });

            for (var i = 0; i < expenseReportLines; i++) {
                var lineId = getSublistValue(expenseReport, 'expense', 'line', i);
                if (lineId == lineIdNumber) {
                    selectLine(expenseReport, 'expense', i);
                    setSublistValue(expenseReport, 'expense', 'custcol_ns_detraccion_date', detraccionDate);
                    setSublistValue(expenseReport, 'expense', 'custcol_ns_detraccion_number', detraccionNumber);
                    commitLine(expenseReport, 'expense');
                    expenseReport.save({
                        enableSourcing: false,
                        ignoreMandatoryFields: true,
                        disableTriggers: true
                    });
                    break;
                }
            }
        }

        function updateJournalStatus(journalId, lineCount, countErrors) {

            var status = "";
            var detalle = "";

            if (countErrors == 0) {
                status = "Procesado";
                detalle = "Todas las facturas han sido actualizadas";
            }
            if (countErrors > 0 && countErrors < lineCount) {
                status = "Procesado con error";
                detalle = "Una o más líneas no se pudieron actualizar";
            }
            if (countErrors > 0 && countErrors == lineCount) {
                status = "Error";
                detalle = "No se pudo procesar, valide si los campos de detraccion son correctos";
            }

            record.submitFields({
                type: record.Type.JOURNAL_ENTRY,
                id: journalId,
                values: {
                    'custbody_ns_pe_status_detraccion': status,
                    'custbody_ns_pe_det_detracc': detalle
                },
                options: {
                    disableTriggers: true
                }
            });

            sendEmail(journalId, status, detalle);
        }

        function sendEmail(journalId, estadoDetraccion, detalleDetraccion) {
            var senderId = -5;
            var usuarioReceptor = runtime.getCurrentUser();
            log.debug({
                title: 'ID USUARIO',
                details: 'ID DE USUARIO ' + usuarioReceptor
            });
            email.send({
                author: senderId,
                recipients: usuarioReceptor.id,
                subject: 'NuSuite - Proceso de pago detracción finalizado - Asiento ' + journalId + '',
                body: '<table width="100%" border="0" align="center" cellpadding="0" cellspacing="0">' +
                    '<tr>' +
                    '<td width="100%" colspan="2"><img style="display: block;" src="https://5091977.app.netsuite.com/core/media/media.nl?id=41187&c=5091977&h=f781a246d54269e76c37" width="645" alt="main banner"/></td>' +
                    '</tr>' +
                    '</table>' +
                    '<table width="100%" border="0" align="center" cellpadding="0" cellspacing="0">' +
                    '<p>Hola ' + usuarioReceptor.name + ',</p>' +
                    '<p>Se ha procesado el pago de la Detraccion. El estado es el siguiente:</p>' +
                    '<p><strong> ' + estadoDetraccion + '. ' + detalleDetraccion + '. </strong></p>' +
                    '<p>Si tienes algun inconveniente no dudes en comunicarte con nosotros a: soporte@nusuite.la </p>' +
                    '<p>Saludos,</p>' +
                    '<p>Equipo NuSuite</p>' +
                    '</table>' +
                    '<table width="100%" border="0" align="center" cellpadding="0" cellspacing="0">' +
                    '<tr>' +
                    '<td width="100%" colspan="2"><img style="display: block;" src="https://5091977.app.netsuite.com/core/media/media.nl?id=41188&c=5091977&h=ceb9f85133238aae531c" width="645" alt="main banner"/></td>' +
                    '</tr>' +
                    '</table>'
            });
        }

        function getSublistValue(transaction, sublist, fieldId, line) {
            return transaction.getSublistValue({
                sublistId: sublist,
                fieldId: fieldId,
                line: line
            });
        }

        function setSublistValue(transaction, sublist, fieldId, line) {
            transaction.setCurrentSublistValue({
                sublistId: sublist,
                fieldId: fieldId,
                value: line,
                ignoreFieldChange: true
            });
        }

        function commitLine(transaction, sublistId) {
            transaction.commitLine({
                sublistId: sublistId
            });
        }

        function selectLine(transaction, sublistId, line) {
            transaction.selectLine({
                sublistId: sublistId,
                line: line
            });
        }

        function updateInvoice(invoiceId, detraccionNumber, detraccionDate) {
            record.submitFields({
                type: 'invoice',
                id: invoiceId,
                values: {
                    custbody_ns_detraccion_number: detraccionNumber,
                    custbody_ns_detraccion_date: detraccionDate
                },
                options: {
                    enableSourcing: false,
                    ignoreMandatoryFields: true
                }
            });
        }

        return {
            execute: execute
        }
    }
)