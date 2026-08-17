/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
define(['N/record','N/runtime','N/log','N/search'],

    (record,runtime,log,search) => {
        /**
         * Defines the function definition that is executed before record is loaded.
         * @param {Object} scriptContext
         * @param {Record} scriptContext.newRecord - New record
         * @param {string} scriptContext.type - Trigger type; use values from the context.UserEventType enum
         * @param {Form} scriptContext.form - Current form
         * @param {ServletRequest} scriptContext.request - HTTP request information sent from the browser for a client action only.
         * @since 2015.2
         */
        const beforeLoad = (scriptContext) => {
            /* var creadoDesde = currentRecord.getText('createdfrom').split(' ')
                log.error('creadoDesde',creadoDesde)
                if((creadoDesde[0] == 'Autorización' || creadoDesde[0] == 'Return') && currentRecord.getValue('custbody_ns_num_correlativo')){
                    var recordRecepcion = record.load({
                        type: record.Type.RETURN_AUTHORIZATION,
                        id: currentRecord.getValue('createdfrom')
                    });
                    var lines = recordRecepcion.getLineCount({
                        sublistId: 'links'
                    });
                    var serie = currentRecord.getText('custbody_ns_series_cxc') || currentRecord.getText('custbody_ns_serie_cxc_location')
                    log.error('lines',lines)
                    var idRecep
                    for (var i = 0; i < lines; i++) {
                        var seleccion = recordRecepcion.getSublistValue({
                            sublistId: 'links',
                            fieldId: 'type',
                            line: i
                        });
                        if (seleccion.split(' ')[0] == 'Recepción' || seleccion.split(' ')[0] == 'Item') {
                            idRecep = recordRecepcion.getSublistValue({
                                sublistId: 'links',
                                fieldId: 'id',
                                line: i
                            });
                            /*record.submitFields({
                                type: record.Type.ITEM_RECEIPT,
                                id: idRecep,
                                values: {
                                    custbody_ns_num_doc_ref: currentRecord.getValue('custbody_ns_num_correlativo'),
                                    custbody_ns_doc_ref_type: currentRecord.getValue('custbody_ns_document_type'),
                                    custbody_ns_doc_serie_ref: serie,
                                    custbody_ns_doc_ref_date: currentRecord.getValue('trandate'),
                                    custbody_ns_document_type: '',
                                    custbody_ns_series_cxc: '',
                                    custbody_ns_num_correlativo: ''
                                },
                                options: {
                                    enableSourcing: false,
                                    ignoreMandatoryFields: true
                                }
                            });
                            break;
                        } 
                    }
                    log.error('correlativo',currentRecord.getValue('custbody_ns_num_correlativo'))
                    var serie = currentRecord.getText('custbody_ns_series_cxc') || currentRecord.getText('custbody_ns_serie_cxc_location')
                    record.submitFields({
                        type: record.Type.ITEM_RECEIPT,
                        id: idRecep,
                        values: {
                            custbody_ns_num_doc_ref: currentRecord.getValue('custbody_ns_num_correlativo'),
                            custbody_ns_doc_ref_type: currentRecord.getValue('custbody_ns_document_type'),
                            custbody_ns_doc_serie_ref: serie,
                            custbody_ns_doc_ref_date: currentRecord.getValue('trandate'),
                            custbody_ns_document_type: '',
                            custbody_ns_series_cxc: '',
                            custbody_ns_num_correlativo: ''
                        },
                        options: {
                            enableSourcing: false,
                            ignoreMandatoryFields: true
                        }
                    });
                }*/
        }

        /**
         * Defines the function definition that is executed after record is submitted.
         * @param {Object} scriptContext
         * @param {Record} scriptContext.newRecord - New record
         * @param {Record} scriptContext.oldRecord - Old record
         * @param {string} scriptContext.type - Trigger type; use values from the context.UserEventType enum
         * @since 2015.2
         */
        const afterSubmit = (scriptContext) => {
            try {
            var currentRecord = scriptContext.newRecord;
            var serie = currentRecord.getText('custbody_ns_series_cxc') || currentRecord.getText('custbody_ns_serie_cxc_location')
            var savedsearch = search.load({
                id: 'customsearch_ns_lista_nc_recep'
            });
            var ncFilter = search.createFilter({
                name: 'applyingtransaction',
                operator: search.Operator.IS,
                values: currentRecord.id
            });
            savedsearch.filters.push(ncFilter);
            if(runtime.executionContext != 'CSVIMPORT'){
                var resultSetNS = savedsearch.run();
                var j = 0;
                resultSetNS.each(function(result) {
                  //log.error('Credit Memo', result.getValue(resultSetNS.columns[9]))
                  //log.error('Item Receipt', result.getValue(resultSetNS.columns[11]))
                  if(result.getValue(resultSetNS.columns[11]) != '' && result.getValue(resultSetNS.columns[11]) != null){
                    record.submitFields({
                      type: record.Type.ITEM_RECEIPT,
                      id: result.getValue(resultSetNS.columns[11]),
                      values: {
                          custbody_ns_num_doc_ref: currentRecord.getValue('custbody_ns_num_correlativo'),
                          custbody_ns_doc_ref_type: currentRecord.getValue('custbody_ns_document_type'),
                          custbody_ns_doc_serie_ref: serie,
                          custbody_ns_doc_ref_date: currentRecord.getValue('trandate'),
                          custbody_ns_document_type: '',
                          custbody_ns_series_cxc: '',
                          custbody_ns_num_correlativo: ''
                      },
                      options: {
                          enableSourcing: false,
                          ignoreMandatoryFields: true
                      }
                    })
                  }
                  
                  return true
                });
            }
          } catch (error) {
            log.error('Error en script', error)
          }
        }
        

        return {beforeLoad, afterSubmit}

    });