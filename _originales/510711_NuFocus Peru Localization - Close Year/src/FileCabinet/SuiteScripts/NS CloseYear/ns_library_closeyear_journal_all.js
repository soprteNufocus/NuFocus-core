/**
 * File: ns_library_closeyear_journal_all.js
 * ID: customscript_ns_library_closeyear_journx
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 * @NModuleScope Public
 */



define(['N/runtime', 'N/log', 'N/search', 'N/record', 'N/query', 'N/format'],
    function (runtime, log, search, record, query, format) {
        function beforeLoad(context) {
            log.debug({
                title: 'Entry',
                details: 'Creating Journal'
            });
        }

        function crearJournal(idSubsidiaria, fecha, periodo, memo, moneda, approvalStatus, isClosingJournal, isOpeningJournal, data) {
            log.debug({
                title: 'Crear Journal - Parametros obtenidos',
                details: 'idSubsidiaria: ' + idSubsidiaria + ' - ' + 'fecha: ' + fecha + ' - ' + 'idPeriodo: ' + periodo + ' - ' + 'idMoneda: ' + moneda + ' - ' + 'memo: ' + memo
            });
 
            var parseDate = format.parse({
                value: fecha,
                type: format.Type.DATE
            }); 
            
            log.debug('Fecha:', parseDate); 
          
             
            /*
            CABECERA:
            IDPERIODO|MEMO|IDMONEDA|FECHA|IDSUBSIDIARIA
            */
            /*log.debug({
                title: 'Entry',
                details: 'Crear Journal'
            });*/ 
            var journalRecord = record.create({
                type: record.Type.JOURNAL_ENTRY,
                isDynamic: true 
            });
            journalRecord.setValue({
                fieldId: 'subsidiary',
                value: idSubsidiaria
            });
            journalRecord.setValue({
                fieldId: 'trandate',
                //value: new Date() // Fecha del asiento contable, se debe establecer al 31/12 del año seleccionado
                //value: fecha,
                value: parseDate
            });
            journalRecord.setValue({
                fieldId: 'currency',
                value: moneda
            });
            journalRecord.setValue({
                fieldId: 'postingperiod',
                value: periodo
                //value: data.memo // Descripción o memo del asiento contable, "Asiento de Cancelacion"
            });

            journalRecord.setValue({
                fieldId: 'memo',
                value: memo
                //value: data.memo // Descripción o memo del asiento contable, "Asiento de Cancelacion"
            });

          journalRecord.setValue({
                fieldId: 'approvalstatus',
                value: approvalStatus 
            });

            journalRecord.setValue({
                fieldId: 'custbody_ns_closing_journal',
                value: isClosingJournal
            });

            journalRecord.setValue({
                fieldId: 'custbody_ns_opening_journal',
                value: isOpeningJournal
            });

            


            log.debug('Guardar - Cabecera:', idSubsidiaria + ' - ' + fecha + ' - ' + periodo + ' - ' + memo + ' - ' + moneda);
            log.debug('Guardar - Total Detalle:', data.length);


            /*
            DETALLE:
            IDCUENTA|DEBE|HABER|MEMO|DPTO|CLASE|UBICACION
            */
            for (var i = 0; i < data.length; i++) {
                //log.debug('Linea0 ' + i, data[i]);
                //new line again
                journalRecord.selectNewLine({
                    sublistId: "line",
                });

                journalRecord.setCurrentSublistValue({
                    sublistId: "line",
                    fieldId: "account",
                    value: data[i][0],
                });
                journalRecord.setCurrentSublistValue({
                    sublistId: "line",
                    fieldId: "account_display",
                    value: data[i][1],
                });
                journalRecord.setCurrentSublistValue({
                    sublistId: "line",
                    fieldId: "debit",
                    value: data[i][2],
                });
                journalRecord.setCurrentSublistValue({
                    sublistId: "line",
                    fieldId: "credit",
                    value: data[i][3],
                });
                journalRecord.setCurrentSublistValue({
                    sublistId: "line",
                    fieldId: "memo",
                    value: data[i][4],
                });
                journalRecord.setCurrentSublistValue({
                    sublistId: "line",
                    fieldId: "department",
                    value: data[i][5],
                });
                journalRecord.setCurrentSublistValue({
                    sublistId: "line",
                    fieldId: "class",
                    value: data[i][6],
                });
                journalRecord.setCurrentSublistValue({
                    sublistId: "line",
                    fieldId: "location",
                    value: data[i][7],
                });
                //close of line
                journalRecord.commitLine({
                    sublistId: "line",
                });
 
            }

            // Guardar el registro de asiento contable
            var recordId = journalRecord.save({
                enableSourcing: false,
                ignoreMandatoryFields: false
            });

            return recordId;

        }
        function eliminarJournal(id) {
            try {
                record.delete({
                    type: record.Type.JOURNAL_ENTRY,
                    id: id
                });

                return true;
            } catch (error) {
                log.debug('Error al eliminar el asiento contable:', error);
                return false;
            }

        }

        function obtenerJournal(journalId){
        var journalRecord = record.load({
            type: record.Type.JOURNAL_ENTRY,
            id: journalId
          });

          return journalRecord;
        
          
        }
        return {
            beforeLoad: beforeLoad,
            crearJournal: crearJournal,
            obtenerJournal: obtenerJournal,
            eliminarJournal: eliminarJournal
        };
    });