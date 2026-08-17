/**
 * @NApiVersion 2.x
 * @NScriptType UserEventScript
 * @NModuleScope public
 */
define(['N/log', 'N/runtime', 'N/search', '../NS_Library_afect.js', '../NS EI PE COMFIAR/NS_EI_Comfiar_LBRY.js'],

    function (log, runtime, search, LibraryAfect, scriptLibrary) {
        var PROV_WS = '', proveedorEI = '';

        function beforeLoad(scriptContext) {
            try {

                log.error("INI beforeLoad", "INI beforeLoad");
                var type_interface = runtime.executionContext;
                var currentRecord = scriptContext.newRecord;
                var type_event = scriptContext.type;
                var subsidiary = currentRecord.getValue({
                    fieldId: 'subsidiary'
                });
                var form = scriptContext.form;
                log.error("params", type_interface + " - " + type_event + " - " + currentRecord.type);

                if (type_event == scriptContext.UserEventType.VIEW && type_interface == 'USERINTERFACE') {

                    if (validarFeature(subsidiary, 7)) {

                        if (getEnableFeatures(subsidiary)) {
                            log.error('proveedorEI', proveedorEI);
                            if (proveedorEI == 3) {
                                var statusSearchResults = scriptLibrary.createLogStatusSearch(currentRecord.id);
                                log.error('statusSearchResults.length', statusSearchResults.length);
                                if (statusSearchResults.length <= 0) return;
                                log.error('documentStatus - documentId', statusSearchResults[0].documentStatus + ' - ' + statusSearchResults[0].documentId);
                                //if (['PROCESANDO'].indexOf(statusSearchResults[0].documentStatus) < 0) return;
                                var documentId = statusSearchResults[0].documentId;
                                if (!documentId) return;
                                form.addButton({
                                    id: 'custpage_ns_consult_response_files',
                                    label: 'Download PDF y XML',
                                    functionName: 'Consult_PDFandXML_Comfiar(' + currentRecord.id + ', "' + currentRecord.type + '", ' + documentId + ')'
                                });
                                form.clientScriptModulePath = '../NS EI PE COMFIAR/NS_EI_Comfiar_CLNT.js';
                            } else {
                                var ticket = currentRecord.getValue('custbody_ns_fe_ticket_id');
                                log.error("TICKET - PROV_WS", ticket + " - " + PROV_WS + " - " + PROV_WS);
                                if ((ticket != '' && ticket != null) || PROV_WS == 'true') {
                                    log.error("entra3");
                                    form.addButton({
                                        id: 'custpage_ns_consult_response_files',
                                        // label: 'Descarga PDF y XML',
                                        label: 'Download PDF y XML',
                                        functionName: 'Consult_PDFandXML(' + currentRecord.id + ',"' + currentRecord.type + '")'
                                    });
                                    form.clientScriptModulePath = "./NS_EI_CLNT.js";
                                }
                            }
                        }
                    }
                } else if (type_event == scriptContext.UserEventType.CREATE && type_interface == 'USERINTERFACE' && currentRecord.type == 'creditmemo') {

                    var isSuiteTax = runtime.isFeatureInEffect({
                        feature: 'tax_overhauling'
                    });

                    if (validarFeature(subsidiary, 7)) {

                        var numLines = currentRecord.getLineCount({
                            sublistId: 'item'
                        });
                        var createdFrom = currentRecord.getValue('createdfrom');

                        //log.error("numLines", numLines + " _ " + createdFrom);

                        for (var k = 0; k < numLines && createdFrom; k++) {

                            var currItemType = currentRecord.getSublistValue({
                                sublistId: 'item',
                                fieldId: 'itemtype',
                                line: k
                            });

                            if (currItemType == 'Discount') {
                                //log.error("tipo", currItemType);

                                currentRecord.setSublistValue({
                                    sublistId: 'item',
                                    fieldId: isSuiteTax ? 'custcol_ns_ln_impuesto_st' : 'taxcode',
                                    value: 5, //UNDEF-PE
                                    line: k
                                });

                                currentRecord.setSublistValue({
                                    sublistId: 'item',
                                    fieldId: 'custcol_ns_taxcode_id',
                                    value: "5", //UNDEF-PE
                                    line: k
                                });

                                currentRecord.setSublistValue({
                                    sublistId: 'item',
                                    fieldId: 'custcol_ns_afec_igv',
                                    value: null,
                                    line: k
                                });
                            }
                        }

                    }
                }

                log.error("FIN beforeLoad", "FIN beforeLoad");
            } catch (err) {
                log.error("Error", "[ beforeLoad ] " + err);
            }

        }

        function getEnableFeatures(subsiTransac) {
            log.error("subsiTransac", subsiTransac);

            var busqEnabFeat = search.create({
                type: 'customrecord_ns_ei_pe_enab_feat',
                columns: ['custrecord_ns_ei_pe_url_ws', 'custrecord_ns_ei_pe_url_ws_bz', 'custrecord_ns_ei_pe_prov_fel'],
                filters: [
                    ['custrecord_ns_ei_pe_subsidiary', 'anyof', subsiTransac], 'and', ['isinactive', 'is', 'F']
                ]
            });
            var resultEnabFeat = busqEnabFeat.run().getRange(0, 10);

            if (resultEnabFeat != null && resultEnabFeat.length != 0) {
                var row = resultEnabFeat[0].columns;
                var URL_WS = resultEnabFeat[0].getValue(row[0]);
                var URLBZ_WS = resultEnabFeat[0].getValue(row[1]);
                proveedorEI = resultEnabFeat[0].getValue(row[2]);

                if (URL_WS) {
                    PROV_WS = 'false';
                } else if (URLBZ_WS) {
                    PROV_WS = 'true';
                }

                return true;

            } else {
                mensajeError = "The record 'NS EI PE Enable Features' was not configured for this subsidiary.";
                doc_status = "Error";
                log.error(doc_status, mensajeError);
                return false;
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

        function beforeSubmit(scriptContext) {

            try {
                log.error("INI beforeSubmit", "INI beforeSubmit");
                var currentRecord = scriptContext.newRecord;
                var type = scriptContext.type;
                var subsidiary = currentRecord.getValue('subsidiary');
                var tipotrans = currentRecord.type;
                var TieneIGV = currentRecord.getValue('taxtotal');
                var Detraccion = currentRecord.getValue('custbody_ns_perce_detrac');
                var tieneDetraccion = false;
                var totaldoc = currentRecord.getValue('total');
                var ExchangeRate = currentRecord.getValue('exchangerate');
                var totaldocSoles = number_format(Number(totaldoc * ExchangeRate), 2);
                var doc_type = currentRecord.getValue('custbody_ns_document_type');
                var Trans_type = currentRecord.getValue('custbody_ns_document_type');
                var status_ship = currentRecord.getValue('shipstatus');
                var ordertype = currentRecord.getValue('ordertype')
                if (subsidiary != null) {
                    var SubsiAgenteWHT = search.lookupFields({
                        type: 'subsidiary',
                        id: subsidiary,
                        columns: ['custrecord_ns_is_wht_agent']
                    });
                    var SubsiAgenteRet = SubsiAgenteWHT.custrecord_ns_is_wht_agent;
                    log.error("SubsiAgenteRet", SubsiAgenteRet);
                }
                if (doc_type != '' && doc_type != null) {
                    if (getEnableFeatures(subsidiary)) {
                        if (tipotrans == 'itemfulfillment' && status_ship == 'C') {
                            // Registro Personalizado NS Template/Document Type
                            //Cristian Ramirez 18/10/2024
                            busqTempDoc = search.create({
                                type: 'customrecord_ns_ei_template_dt',
                                columns: ['custrecord_ns_pe_ei_document_type', 'custrecord_ns_ei_template', 'custrecord_ns_ei_sending_method', 'custrecord_ns_ei_document_package'],
                                //filters: ['custrecord_ns_pe_ei_document_type', 'is', doc_type]
                                filters: [
                                  ['isinactive', 'is', 'F'],
                                  'AND',
                                  ['custrecord_ns_pe_ei_document_type', 'is', doc_type]
                                ]
                            });
                            resultTempDoc = busqTempDoc.run().getRange(0, 30);
                            //log.error('resultTempDoc', resultTempDoc);

                            if (resultTempDoc != null && resultTempDoc.length != 0) {
                                row = resultTempDoc[0].columns;
                                var package = resultTempDoc[0].getValue(row[3])
                                if(ordertype == 'VendAuth'){
                                  var currScript = runtime.getCurrentScript();
                                  log.error('currScript',currScript.getParameter('custscript_ns_param_planti_provee_uret') )
                                  if(currScript.getParameter('custscript_ns_param_planti_provee_uret') != null){
                                    var template = currScript.getParameter('custscript_ns_param_planti_provee_uret')
                                  }else{
                                    log.error('Falta configurar el parametro de la plantilla del proveedor')
                                  }
                                }else{
                                  var template = resultTempDoc[0].getValue(row[1]);
                                }
                                var method = resultTempDoc[0].getValue(row[2]);
                                log.debug("entra al seteo FEL");
                                currentRecord.setValue('custbody_psg_ei_trans_edoc_standard', package);
                                currentRecord.setValue('custbody_psg_ei_template', template);
                                currentRecord.setValue('custbody_psg_ei_sending_method', method);
                            }
                        }
                        else if (tipotrans != 'itemfulfillment') {
                            // Registro Personalizado NS Template/Document Type
                            //Cristian Ramirez 18/10/2024
                            busqTempDoc = search.create({
                                type: 'customrecord_ns_ei_template_dt',
                                columns: ['custrecord_ns_pe_ei_document_type', 'custrecord_ns_ei_template', 'custrecord_ns_ei_sending_method', 'custrecord_ns_ei_document_package'],
                                //filters: ['custrecord_ns_pe_ei_document_type', 'is', doc_type]
                                filters: [
                                  ['isinactive', 'is', 'F'],
                                  'AND',
                                  ['custrecord_ns_pe_ei_document_type', 'is', doc_type]
                                ]
                            });
                            resultTempDoc = busqTempDoc.run().getRange(0, 30);
                            log.error('resultTempDoc', resultTempDoc);

                            if (resultTempDoc != null && resultTempDoc.length != 0) {
                                row = resultTempDoc[0].columns;
                                var package = resultTempDoc[0].getValue(row[3])
                                var template = resultTempDoc[0].getValue(row[1]);
                                var method = resultTempDoc[0].getValue(row[2]);
                                log.debug("entra al seteo FEL");
                                currentRecord.setValue('custbody_psg_ei_trans_edoc_standard', package);
                                currentRecord.setValue('custbody_psg_ei_template', template);
                                currentRecord.setValue('custbody_psg_ei_sending_method', method);
                            }
                        }
                    }
                }
                if (Detraccion != '') {
                    Detraccion = Detraccion.split('%');
                    Detraccion = Detraccion[0];
                    if (Detraccion != '0.00') {
                        tieneDetraccion = true;
                    }
                }
                if (validarFeature(subsidiary, 7)) {
                    if (!SubsiAgenteRet) {
                        if (!tieneDetraccion) {
                            //var EsAgenteWHT = currentRecord.getValue('custbody_ns_afec_ret');
                            var ClienteFinal1 = currentRecord.getValue('custbody_ns_end_user_1');
                            var ClienteFinal2 = currentRecord.getValue('custbody_ns_end_user_2');
                            var customer = currentRecord.getValue('entity');
                            var Entity;
                            log.error("customer", customer);
                            if (ClienteFinal2 == '') {
                                if (ClienteFinal1 != '') {
                                    Entity = ClienteFinal1;
                                } else {
                                    Entity = customer;
                                }
                            } else {
                                Entity = ClienteFinal2;
                            }
                            var BusquedaCliente = search.create({
                                type: search.Type.CUSTOMER,
                                columns: ['custentity_ns_agen_reten'],
                                filters: ["internalid", "is", Entity]
                            });
                            var searchResultCustomer = BusquedaCliente.run();
                            var CustomerResult = searchResultCustomer.getRange(0, 1);
                            var CustomerAgenWHT = CustomerResult[0].getValue('custentity_ns_agen_reten');
                            var ExchangeRate = currentRecord.getValue('exchangerate');
                            //log.error("CustomerAgenWHT", CustomerAgenWHT);
                            if (CustomerAgenWHT) {
                                if (tipotrans == 'invoice' && TieneIGV > '0') {
                                    var searchRecordType = search.create({
                                        type: 'customrecord_ns_pe_wht',
                                        columns: ['custrecord148', 'custrecord_ns_pe_amount_wht'],
                                        filters: ["custrecord_ns_sub_wht", "is", subsidiary]
                                    });
                                    var searchResultRecord = searchRecordType.run();
                                    var recordResult = searchResultRecord.getRange(0, 1);
                                    var PorcentajeRet = recordResult[0].getValue('custrecord148');
                                    var MontoMinimo = recordResult[0].getValue('custrecord_ns_pe_amount_wht');
                                    if (PorcentajeRet != '') {
                                        PorcentajeRet = PorcentajeRet.split('%');
                                        PorcentajeRet = PorcentajeRet[0];
                                        var totaldoc = currentRecord.getValue('total');
                                        var MontoRetencion = totaldoc * PorcentajeRet / 100;
                                        MontoRetencion = number_format(MontoRetencion, 2);
                                        var montoneto = totaldoc - MontoRetencion;
                                        montoneto = number_format(montoneto, 2);
                                        log.error("totaldocSoles", totaldocSoles);
                                        log.error("MontoMinimo", MontoMinimo);
                                        if (Number(totaldocSoles) >= Number(MontoMinimo)) {
                                            currentRecord.setValue('custbody_ns_afec_ret', CustomerAgenWHT);
                                            currentRecord.setValue('custbody_ns_percen_ret', PorcentajeRet);
                                            currentRecord.setValue('custbody_ns_amt_ret', MontoRetencion);
                                            currentRecord.setValue('custbody_ns_monto_neto_pagar', montoneto);
                                        } else {
                                            currentRecord.setValue('custbody_ns_afec_ret', false);
                                            currentRecord.setValue('custbody_ns_percen_ret', '');
                                            currentRecord.setValue('custbody_ns_amt_ret', '');
                                            currentRecord.setValue('custbody_ns_monto_neto_pagar', '');
                                        }
                                    }
                                }
                            }
                        }
                    } else {
                        currentRecord.setValue('custbody_ns_afec_ret', false);
                        currentRecord.setValue('custbody_ns_percen_ret', '');
                        currentRecord.setValue('custbody_ns_amt_ret', '');
                        currentRecord.setValue('custbody_ns_monto_neto_pagar', '');
                    }


                }
                var respuestaLibreria = LibraryAfect.RunLibraryAfect(scriptContext);
                if (respuestaLibreria.error) {
                    log.error('Error en NS_Library_afect', respuestaLibreria.message)
                }
                log.error("FIN beforeSubmit", "FIN beforeSubmit");
            } catch (error) {
                log.error("beforeSubmit", error);
            }
        }
        function number_format(num, dec) {
            if (num + '' != '') {
                if (Number(num) > 0) {
                    if (Number(dec) != 0) {
                        num = Number(parseFloat(Math.round(num * Math.pow(10, dec)) / Math.pow(10, dec)).toFixed(dec));
                    }
                    var comp = (num + '').split(".")[1];
                    if (comp != '' && comp != null) {
                        var length_dec = comp.length;
                        if (length_dec < 2) {
                            num = num + '0';
                        }
                    } else {
                        num += '.00';
                    }

                } else if (Number(num) == 0) {
                    num = '0.00';
                }
            }
            // TODO: Ver si cuando es 0 devuelve tal cual o ''
            return num;
        }

        return {
            beforeLoad: beforeLoad,
            beforeSubmit: beforeSubmit
        };
    });