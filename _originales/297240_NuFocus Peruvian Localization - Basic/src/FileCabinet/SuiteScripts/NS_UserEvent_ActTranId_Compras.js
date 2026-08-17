/**
 *@NApiVersion 2.1
 *@NScriptType UserEventScript
 */
define(['N/runtime', 'N/record', 'N/search', 'N/log','N/error', './NF.PE.Detraction/NS_Library_PE_WHT_Detractions.js', './NF Wht/NS_Library_WHT_Uret.Transaction','./NS_Library_duplicado_compras.js'],

    function (runtime, record, search, log,error, DetractionModule, Wht_Flow,validateER) {
        
        function beforeLoad(context) {
            let form = context.form;
            let newRecord = context.newRecord;
            Wht_Flow.hideFields(form);
            Wht_Flow.updateStoreFields(newRecord)
        }

        function beforeSubmit(context) {
            try {
                var mode
                var currentRecord = context.newRecord;
                mode = context.type;
                if (context.type !== context.UserEventType.CREATE && context.type !== context.UserEventType.EDIT && context.type !== context.UserEventType.COPY) {
                    return;
                }
                var subsidiary = currentRecord.getValue({
                    fieldId: 'subsidiary'
                });

                
                
                // Validación de Feature
                if (validarFeature(subsidiary, 2)) {

                    var nsDocument = currentRecord.getValue('custbody_ns_document_type');
                    var nsNumber = currentRecord.getValue('custbody_ns_num_correlativo');
                    var nsSerie = currentRecord.getValue('custbody_ns_serie_cxp');

                    //log.error('nsDocument - nsNumber - nsSerie', nsDocument + ' - ' + nsNumber + ' - ' + nsSerie);
                    if (nsDocument != null && nsDocument != '' && nsNumber != null && nsNumber != '') {

                        var docuType = search.lookupFields({
                            type: 'customrecord_ns_tipo_documento',
                            id: nsDocument,
                            columns: ['custrecord_ns_prefix_tipo_documento']
                        });
                        docuType = docuType.custrecord_ns_prefix_tipo_documento;

                        if (docuType != '' && docuType != null) {
                            currentRecord.setValue({
                                fieldId: 'tranid',
                                value: docuType + ' ' + nsSerie + '-' + nsNumber
                            });
                        }
                    }
                }

                if (validarFeature(subsidiary, 10)) {
                    if (currentRecord.type == 'vendorbill')
                        DetractionModule.roundAmount(currentRecord);
                }

                if (runtime.executionContext != 'USERINTERFACE') {
                  if (mode == 'create' || mode == 'edit' || mode == 'copy') {
                  if (validarFeature(subsidiary, 7)) {
                        var serie = currentRecord.getValue('custbody_ns_serie_cxp')
                        var numCorrelativo = currentRecord.getValue('custbody_ns_num_correlativo')
                        var documentType = currentRecord.getValue('custbody_ns_document_type')
                        var vendor = currentRecord.getValue('entity')

                        var respuesta = validateER.validateExpense(currentRecord.type, currentRecord.id, documentType, serie, numCorrelativo, vendor, mode)
                        log.debug('respuesta CLNT', respuesta)
                        if (respuesta.error) {
                            throw new Error(respuesta.message);
                        }
                   
                  }
                
                }
                }
              
                // Withholding Flow
                if (context.type == 'delete') return;

                Wht_Flow.purchase(context.newRecord);

                return true;

            } catch (e) {
                log.error('NS - Error - beforeSubmit', e);
                throw ('NS - Error - beforeSubmit', e)
            }
            return true;
        }

        function afterSubmitVendorBill(context) {
            if (context.type != context.UserEventType.DELETE) { // && context.type == context.UserEventType.EDIT) {
                //Get the internal ID of the newly created record
                try {

                    var currentRecord = context.newRecord;

                    var newRecord = record.load({type: currentRecord.type, id: currentRecord.id})

                    //Wht_Flow.purchase(newRecord);

                    newRecord.save({ignoreMandatoryFields: true})

                    var subsidiary = currentRecord.getValue({
                        fieldId: 'subsidiary'
                    });
                    if (validarFeature(subsidiary, 7)) {
                        /*WFCG - 11/02/2020 - BALANCE OPENING*/
                        var recId = context.newRecord.id;
                        log.debug({
                            title: 'recId',
                            details: recId
                        });
                        var vendorBillRecord = record.load({
                            type: record.Type.VENDOR_BILL,
                            id: recId,
                            isDynamic: true,
                        });
                        var nsOpenBalance = vendorBillRecord.getValue({fieldId: 'custbody_ns_ope_balance'});
                        var nsTaxtotal = vendorBillRecord.getValue({fieldId: 'taxtotal'});
                        var nsRetentionApplied = vendorBillRecord.getValue({fieldId: 'custbody_ph4014_wtax_applied'});
                        log.debug({
                            title: 'nsRetentionApplied',
                            details: nsRetentionApplied
                        });
                        log.debug({
                            title: 'nsTaxtotal',
                            details: nsTaxtotal
                        });
                        if ((nsRetentionApplied == null || nsRetentionApplied == 'F') && nsTaxtotal == 0) {
                            vendorBillRecord.setValue({
                                fieldId: 'custbody_ns_ope_balance',
                                value: true
                            });
                        }
                        var recordId = vendorBillRecord.save({
                            enableSourcing: false,
                            ignoreMandatoryFields: true
                        });
                    }
                } catch (e) {
                    log.debug({
                        title: 'recId',
                        details: recId
                    });
                    log.error(e);
                }
            }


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
            beforeLoad: beforeLoad,
            beforeSubmit: beforeSubmit,
            afterSubmit: afterSubmitVendorBill
        };
    });
