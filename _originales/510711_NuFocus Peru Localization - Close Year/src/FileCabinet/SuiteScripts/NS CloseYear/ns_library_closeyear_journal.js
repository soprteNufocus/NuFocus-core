/**
 * File: ns_library_closeyear_journal.js
 * ID: customscript_ns_library_closeyear_journa
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 * @NModuleScope Public
 */

 

define(['N/runtime', 'N/log', 'N/search', 'N/record', 'N/query'],
    function (runtime, log, search, record, query) {
        function execute(context) {
            log.debug({
                title: 'Entry',
                details: 'Creating Journal'
            });

            var journalEntry = record.create({
                type: record.Type.JOURNAL_ENTRY,
                isDynamic: true,
                defaultValues: {
                    bookje: 'T' // Setting bookje parameter to T makes the journal book specific.
                }
            });
        }
        function crearJournal(idSubsidiaria, fecha, idPeriodo, idMoneda, memo) {
            log.debug({
                title: 'PARAMETROS OBTENIDOS',
                details: 'idSubsidiaria: ' + idSubsidiaria + ' - ' + 'fecha: ' + fecha + ' - ' + 'idPeriodo: ' + idPeriodo + ' - ' + 'idMoneda: ' + idMoneda + ' - ' + 'memo: ' + memo
            });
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
        return {
            execute: execute,
            crearJournal: crearJournal,
            eliminarJournal: eliminarJournal
        };
    });