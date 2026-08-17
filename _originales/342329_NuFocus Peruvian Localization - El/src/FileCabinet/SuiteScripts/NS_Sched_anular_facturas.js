/**
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 */
define(['N/log', 'N/record', 'N/search','N/config','N/transaction','N/task','N/runtime'],
    /**
     * @param{log} log
     * @param{record} record
     * @param{search} search
     */
    (log, record, search,config,transaction,task,runtime) => {

        /**
         * Defines the Scheduled script trigger point.
         * @param {Object} scriptContext
         * @param {string} scriptContext.type - Script execution context. Use values from the scriptContext.InvocationType enum.
         * @since 2015.2
         */
        const execute = (scriptContext) => {
            //try {
                var scriptObj = runtime.getCurrentScript();
                var idTransaccion = scriptObj.getParameter({
                    name: 'custscript_ns_id_aux'
                });
                var busqueda = scriptObj.getParameter({
                    name: 'custscript_ns_id_busqueda'
                }); 
                var search_document_status = search.load({
                    id: busqueda
                });
                /*var search_document_status = search.create({
                    type: "customrecord_ns_ei_document_status",
                    filters:
                        [
                            [["custrecord_ns_ei_ds_doc_status","is","RECHAZADO"],"OR",["custrecord_ns_ei_ds_doc_status","is","ANULADO"]], 
                            "AND", 
                            ["custrecord_ns_ei_ds_doc.voided","is","F"]
                        ],
                    columns:
                        [
                            search.createColumn({name: "custrecord_ns_ei_ds_doc", label: "NS EI Document"}),
                            search.createColumn({name: "custrecord_ns_ei_ds_doc_status", label: "NS EI Document Status"}),
                            search.createColumn({name: "custrecord_ns_ei_ds_id_resu_baja", label: "NS EI ID Resumen Baja"}),
                            search.createColumn({
                                name: "custrecord_ns_ei_ds_status_resu_baja",
                                label: "NS EI Resumen Status"
                            }),
                            search.createColumn({
                               name: "formulatext",
                               formula: "{custrecord_ns_ei_ds_doc.abbrev}",
                               label: "Formula (Text)"
                            })
                        ]
                });*/
                var accountingConfig = config.load({
                 type: config.Type.ACCOUNTING_PREFERENCES
                });
                var configValue = accountingConfig.getValue({
                    fieldId: 'REVERSALVOIDING'
                });
                log.debug('configValue',configValue);
                if(configValue){
                accountingConfig.setValue({
                    fieldId: 'REVERSALVOIDING',
                    value: false
                });
                accountingConfig.save();
                }
              
                search_document_status.run().each(function (result) {
                    try {
                    var transaccion = result.getValue(search_document_status.columns[4])
                    log.debug('transaccion',transaccion)
                    log.debug('transaccion',result.getValue(search_document_status.columns[0]))
                    if(transaccion == 'CREDMEM' ||  transaccion == 'INV' || transaccion == 'RCPT'){
                      //if(result.getValue(search_document_status.columns[0]) != idTransaccion){
                        idTransaccion = result.getValue(search_document_status.columns[0]);
                        voidTransaccion(transaccion,result.getValue(search_document_status.columns[0]))
                        log.debug('Transaccion anulada', result.getText(search_document_status.columns[0])+' Id: '+result.getValue(search_document_status.columns[0]))
                      //}
                        
                    }
                  } catch (error) {
                    log.error('ERROR EN SCRIPT', error)
                  }
                  return true;
                });
              
                configValue = accountingConfig.getValue({
                    fieldId: 'REVERSALVOIDING'
                });
                log.debug('configValue2',configValue);
                if(!configValue){
                  accountingConfig.setValue({
                      fieldId: 'REVERSALVOIDING',
                      value: true
                  });
                  accountingConfig.save();
                }
                
            /*} catch (error) {
                log.error('ERROR EN SCRIPT', error)
                var scriptTask = task.create({
                    taskType: task.TaskType.SCHEDULED_SCRIPT,
                    scriptId: 'customscript_ns_schdl_fel_void',
                    deploymentId: 'customdeploy_ns_sched_anular_facturas',
                    params: {
                        custscript_ns_id_aux: idTransaccion
                    }
                });
                var scriptTaskId = scriptTask.submit();
                
            }*/

        }

        function voidTransaccion(transaccion, idTransaccion){
            var transaccionType
            if(transaccion == 'INV'){
                transaccionType = record.Type.INVOICE
            }else if(transaccion == 'CREDMEM'){
                transaccionType = record.Type.CREDIT_MEMO
            }else if(transaccion == 'RCPT'){
                transaccionType = record.Type.CASH_SALE
            }
            var voidSalesOrderId = transaction.void({
                type: transaccionType, //disable Void Transactions Using Reversing Journals in Account Pref
                id: idTransaccion
             });
             log.debug('voidSalesOrderId',voidSalesOrderId)
        }

        return {execute}

    });
