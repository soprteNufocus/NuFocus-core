/**
 * @NApiVersion 2.x
 * @NScriptType ClientScript
 * @NModuleScope Public
 */
define(['N/https', 'N/url', 'N/runtime', 'N/ui/message', 'N/search', 'N/log', 'N/ui/dialog'],
    function (https, url, runtime, message, search, log, dialog) {

        var isSuiteTax = runtime.isFeatureInEffect({
            feature: 'tax_overhauling'
        });
        var tieneretencion = false;
        var installmentcount = '';

        function pageInit(scriptContext) {
            try {
                var currentRecord = scriptContext.currentRecord;
                var mode = scriptContext.mode;
                var customerid = currentRecord.getValue('entity')
                var isAgentePerc = false
                var subsidiary = currentRecord.getValue({
                    fieldId: 'subsidiary'
                });
                if(subsidiary != '' && subsidiary != null){
                  var SubsiAgentePerc = search.lookupFields({
                     type: 'subsidiary',
                     id: subsidiary,
                     columns: ['custrecord_ns_is_percep_agent']
                  });
                  isAgentePerc = SubsiAgentePerc.custrecord_ns_is_percep_agent
                }
                if(isAgentePerc){
                  if(customerid != '' && currentRecord.type == "salesorder"){
                    var customerSearch = search.create({
                        type: 'customer',
                        columns: ['custentity_ns_afecto_percepcion'],
                        filters: ['internalid', 'is', customerid]
                    });
                    var result = customerSearch.run().getRange(0,1)
                    currentRecord.setValue('custbody_ns_afecto_percepcion', result[0].getValue('custentity_ns_afecto_percepcion'));
                 }
                }
                
                if (mode == 'copy' || mode == 'create') {
                    currentRecord.setValue('custbody_ns_fe_ticket_id', '');
                    currentRecord.setValue('custbody_ns_printed_xml_request', '');
                    currentRecord.setValue('custbody_ns_printed_xml_response', '');
                    currentRecord.setValue('custbody_ns_printed_cdr_response', '');
                    currentRecord.setValue('custbody_ns_printed_pdf', '');
                    currentRecord.setValue('custbody_ns_afec_ret', false);
                    currentRecord.setValue('custbody_ns_percen_ret', '');
                    currentRecord.setValue('custbody_ns_amt_ret', '');
                }
            } catch (err) {
                console.log("Error", "[ pageInit ] " + err);
            }
        }

        function lineInit(scriptContext) {
            try {

                var currentRecord = scriptContext.currentRecord;
                var sublistId = scriptContext.sublistId;

                if (sublistId == 'item') {

                    var selected_taxcode = currentRecord.getCurrentSublistValue({
                        sublistId: 'item',
                        fieldId: isSuiteTax ? 'custcol_ns_ln_impuesto_st' : 'taxcode'
                    });

                    if (selected_taxcode != null && selected_taxcode != '') {

                        var subsidiary = currentRecord.getValue({
                            fieldId: 'subsidiary'
                        });

                        if (validarFeature(subsidiary, 7)) {

                            var afec_igv = currentRecord.getCurrentSublistValue({
                                sublistId: 'item',
                                fieldId: 'custcol_ns_afec_igv'
                            });

                            if (afec_igv == '' || afec_igv == null) {

                                var selected_taxcode = currentRecord.getCurrentSublistValue({
                                    sublistId: 'item',
                                    fieldId: isSuiteTax ? 'custcol_ns_ln_impuesto_st' : 'taxcode'
                                });
                                var busqFilter = '';
                                if (isSuiteTax) {
                                    busqFilter = [["custrecord_ns_pe_default", "is", true], "AND", ["custrecord_ns_fel_impuesto", "is", selected_taxcode]]
                                } else {
                                    busqFilter = [["custrecord_ns_pe_default", "is", true], "AND", ["custrecord_ns_fel_tax_code", "is", selected_taxcode]]
                                }

                                var busqAfect = search.create({
                                    type: 'customrecord_ns_afec_igv',
                                    columns: [{
                                        name: 'internalid',
                                        sort: search.Sort.ASC
                                    }],
                                    filters: busqFilter
                                });

                                currentRecord.setCurrentSublistValue({
                                    sublistId: 'item',
                                    fieldId: 'custcol_ns_taxcode_id',
                                    value: selected_taxcode,
                                    forceSyncSourcing: true
                                });

                                var resultAfect = busqAfect.run().getRange(0, 100);
                                if (resultAfect != null && resultAfect.length != 0) {
                                    var row = resultAfect[0].columns;
                                    var set_afec = resultAfect[0].getValue(row[0]);

                                    currentRecord.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'custcol_ns_afec_igv',
                                        value: set_afec,
                                        forceSyncSourcing: true
                                    });
                                }
                            }
                        }
                    }
                }
            } catch (err) {
                log.error("Error", "[ lineInit ] " + err);
            }
        }

        function fieldChanged(scriptContext) {
            try {

                var currentRecord = scriptContext.currentRecord;
                var fieldId = scriptContext.fieldId;
                var subsidiary = currentRecord.getValue({
                    fieldId: 'subsidiary'
                });
                var isAgentePerc = false
                if(subsidiary != '' && subsidiary != null){
                  var SubsiAgentePerc = search.lookupFields({
                       type: 'subsidiary',
                       id: subsidiary,
                       columns: ['custrecord_ns_is_percep_agent']
                  });
                  isAgentePerc = SubsiAgentePerc.custrecord_ns_is_percep_agent
                }
                if(fieldId == 'customer' && isAgentePerc){
                  var customerid = currentRecord.getValue('entity')
                  if(customerid != '' && currentRecord.type == "salesorder"){
                      var customerSearch = search.create({
                          type: 'customer',
                          columns: ['custentity_ns_afecto_percepcion'],
                          filters: ['internalid', 'is', customerid]
                      });
                      var result = customerSearch.run().getRange(0,1)
                      currentRecord.setValue('custbody_ns_afecto_percepcion', result[0].getValue('custentity_ns_afecto_percepcion'));
                  }
                }
                if (fieldId == 'taxcode' || isSuiteTax && fieldId == 'custcol_ns_ln_impuesto_st') {
                    // log.error("inicio fieldchanged");
                    // log.error("fieldid : ", fieldId);
                    var selected_taxcode = currentRecord.getCurrentSublistValue({
                        sublistId: 'item',
                        fieldId: isSuiteTax ? 'custcol_ns_ln_impuesto_st' : 'taxcode'
                    });
                    // log.error("selected_taxcode : ", selected_taxcode);
                    if (selected_taxcode != null && selected_taxcode != '') {

                        /*var subsidiary = currentRecord.getValue({
                            fieldId: 'subsidiary'
                        });*/

                        if (validarFeature(subsidiary, 7)) {

                            var busqFilter = '';
                            if (isSuiteTax) {
                                busqFilter = [["custrecord_ns_pe_default", "is", true], "AND", ["custrecord_ns_fel_impuesto", "is", selected_taxcode]]
                            } else {
                                busqFilter = [["custrecord_ns_pe_default", "is", true], "AND", ["custrecord_ns_fel_tax_code", "is", selected_taxcode]]
                            }

                            var busqAfect = search.create({
                                type: 'customrecord_ns_afec_igv',
                                columns: [{
                                    name: 'internalid',
                                    sort: search.Sort.ASC
                                }],
                                filters: busqFilter
                            });

                            currentRecord.setCurrentSublistValue({
                                sublistId: 'item',
                                fieldId: 'custcol_ns_taxcode_id',
                                value: selected_taxcode,
                                forceSyncSourcing: true
                            });

                            var resultAfect = busqAfect.run().getRange(0, 100);
                            if (resultAfect != null && resultAfect.length != 0) {
                                var row = resultAfect[0].columns;
                                var set_afec = resultAfect[0].getValue(row[0]);

                                currentRecord.setCurrentSublistValue({
                                    sublistId: 'item',
                                    fieldId: 'custcol_ns_afec_igv',
                                    value: set_afec,
                                    forceSyncSourcing: true
                                });
                            }
                        }


                    }
                }
            } catch (err) {
                console.log("Error", "[ fieldChanged ] " + err);
            }
        }

        function validateLine(scriptContext) {
            try {

                var currentRecord = scriptContext.currentRecord;
                var sublistId = scriptContext.sublistId;

                if (sublistId == 'item') {

                    var item_type = currentRecord.getCurrentSublistValue({
                        sublistId: 'item',
                        fieldId: 'itemtype'
                    });

                    if (item_type != 'Discount' && item_type != 'OthCharge' && item_type != 'Subtotal' && item_type != 'Payment' && item_type != '' && item_type != null) {

                        var subsidiary = currentRecord.getValue({
                            fieldId: 'subsidiary'
                        });

                        if (validarFeature(subsidiary, 7)) {
                            var afec_igv = currentRecord.getCurrentSublistValue({
                                sublistId: 'item',
                                fieldId: 'custcol_ns_afec_igv'
                            });

                            if (afec_igv == '' || afec_igv == null) {
                                alert("The value of the column field 'NS AFEC IGV' was not selected in the current line and it's a mandatory field.");
                                return false;
                            }
                        }
                    }
                }
            } catch (err) {
                log.error("Error", "[ validateLine ] " + err);
            }

            return true;
        }

        function Consult_PDFandXML(internal_Id, type_Rec) {
            try {
                var _message = '¿Desea consultar el XML y PDF del documento?';
                var script_name = 'customscript_ns_ei_pe_consultfiles_stlt';
                var script_deploy = 'customdeploy_ns_ei_pe_consultfiles_stlt';

                var flag = confirm(_message);
                if (flag) {
                    var _CadUrl = url.resolveScript({
                        scriptId: script_name,
                        deploymentId: script_deploy,
                        returnExternalUrl: false
                    }) + '&internalid=' + internal_Id + '&typerec=' + type_Rec;

                    var host = url.resolveDomain({
                        hostType: url.HostType.APPLICATION,
                        accountId: runtime.accountId
                    });

                    var objResponse = https.get("https://" + host + _CadUrl);

                    var msg_tittle = 'EI Setting PDF and XML - Execution';
                    var msg_confirm = 'Successful Setting';
                    var msg_error = 'Unsuccessful Setting';

                    if (objResponse.body == 'true') {
                        var myMsg = message.create({
                            title: msg_tittle,
                            message: msg_confirm,
                            type: message.Type.CONFIRMATION
                        });
                        myMsg.show({
                            duration: 20000
                        });
                    } else {
                        var myMsg = message.create({
                            title: msg_tittle,
                            message: msg_error,
                            type: message.Type.ERROR
                        });
                        myMsg.show({
                            duration: 20000
                        });
                    }
                    window.location.reload();
                }
            } catch (err) {
                log.error("Error", "[ Consult_PDFandXML ] " + err);
            }
        }


        function saveRecord(scriptContext) {
            //log.error('INICIO saveRecord', 'INICIO saveRecord');
            var currentRecord = scriptContext.currentRecord;
            var doc_type = currentRecord.getValue('custbody_ns_document_type');
            var BaseRetencion = 0;
            var BaseDetraccion = 0;
            var BaseDetraccionSoles = 0;
            var ordertype = currentRecord.getValue('ordertype')
            var subsidiary = currentRecord.getValue('subsidiary');
            var SubsiAgenteWHT = search.lookupFields({
                         type: 'subsidiary',
                         id: subsidiary,
                         columns: ['custrecord_ns_is_wht_agent']
                         });
            var SubsiAgenteRet = SubsiAgenteWHT.custrecord_ns_is_wht_agent;
             console.log("SubsiAgenteRet",SubsiAgenteRet);
            installmentcount = currentRecord.getValue('installmentcount');

            if (doc_type != '' && doc_type != null) {
                // Registro Personalizado NS Template/Document Type
                busqTempDoc = search.create({
                    type: 'customrecord_ns_ei_template_dt',
                    columns: ['custrecord_ns_pe_ei_document_type', 'custrecord_ns_ei_template', 'custrecord_ns_ei_sending_method'],
                    filters: ['custrecord_ns_pe_ei_document_type', 'is', doc_type]
                });
                resultTempDoc = busqTempDoc.run().getRange(0, 30);
                //log.error('resultTempDoc', resultTempDoc);

                if (resultTempDoc != null && resultTempDoc.length != 0) {
                    row = resultTempDoc[0].columns;
                    if(ordertype == 'VendAuth'){
                      var currScript = runtime.getCurrentScript();
                      log.error('currScript',currScript.getParameter('custscript_ns_param_plantilla_proveedor') )
                      if(currScript.getParameter('custscript_ns_param_plantilla_proveedor') != null){
                        var template = currScript.getParameter('custscript_ns_param_plantilla_proveedor')
                      }else{
                        log.error('Falta configurar el parametro de la plantilla del proveedor')
                      }
                    }else{
                      var template = resultTempDoc[0].getValue(row[1]);
                    }
                    //var template = resultTempDoc[0].getValue(row[1]);
                    var method = resultTempDoc[0].getValue(row[2]);

                    currentRecord.setValue('custbody_psg_ei_template', template);
                    currentRecord.setValue('custbody_psg_ei_sending_method', method);
                }
            }
            console.log("validarFeature", validarFeature(subsidiary, 7));
            if (validarFeature(subsidiary, 7)) {
                console.log("installmentcount", installmentcount);
                if (installmentcount != 0 && installmentcount != null) {
                    var tipotrans = currentRecord.type;
                    var TieneIGV = currentRecord.getValue('taxtotal');
                    var ClienteFinal1 = currentRecord.getValue('custbody_ns_end_user_1');
                    var ClienteFinal2 = currentRecord.getValue('custbody_ns_end_user_2');
                    var customer = currentRecord.getValue('entity');
                    var totaldoc = currentRecord.getValue('total');
                    var ExchangeRate = currentRecord.getValue('exchangerate');
                    var totaldocSoles = number_format(Number(totaldoc * ExchangeRate), 2);
                    var Entity;
                    console.log("customer", customer);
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
                    console.log("CustomerAgenWHT", CustomerAgenWHT);
                    if (!SubsiAgenteRet){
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
                            PorcentajeRet = PorcentajeRet.split('%');
                            PorcentajeRet = PorcentajeRet[0];
                            var MontoMinimo = recordResult[0].getValue('custrecord_ns_pe_amount_wht');
                            var TotalSoles = totaldoc * ExchangeRate;
                            var MontoRetencion = number_format(totaldoc * PorcentajeRet / 100, 2);
                            console.log("MontoMinimo", MontoMinimo);
                            if (TotalSoles >= MontoMinimo) {
                                tieneretencion = true;
                                BaseRetencion = totaldoc - MontoRetencion;
                                BaseRetencion = number_format(BaseRetencion, 2);
                                console.log("BaseRetencion", BaseRetencion);
                            }
                        }

                    }
                    }
                   
                }

                var PorcentajeDet = currentRecord.getText('custbody_ns_perce_detrac');
                console.log("PorcentajeDet", PorcentajeDet);
                if (PorcentajeDet != '' && PorcentajeDet != null) {
                    PorcentajeDet = PorcentajeDet.split('%');
                    PorcentajeDet = PorcentajeDet[0];
                    console.log("PorcentajeDet", PorcentajeDet);
                    var tieneDetraccion = false;
                    var MontoDetraccionSoles = number_format(totaldocSoles * PorcentajeDet / 100, 2);
                    MontoDetraccionSoles = Math.round(MontoDetraccionSoles)
                    var MontoDetraccionOther = number_format(MontoDetraccionSoles / ExchangeRate, 2);
                    if (PorcentajeDet > 0) {
                        tieneDetraccion = true;
                        tieneretencion = false;
                        BaseDetraccion = totaldoc - MontoDetraccionOther;
                        BaseDetraccion = number_format(BaseDetraccion, 2);
                        console.log("BaseRetencion", BaseDetraccion);
                    }
                }

                if (tieneDetraccion == true) {
                    if (installmentcount != 0 && installmentcount != null) {
                        var installAmount;
                        var sumacuota = 0;
                        for (var i = 0; i < installmentcount; i++) {
                            installAmount = 0;
                            installAmount = currentRecord.getSublistValue({
                                sublistId: 'installment',
                                fieldId: 'custrecord_ns_pe_cuota',
                                line: i
                            });
                            sumacuota = sumacuota + installAmount;
                        }
                        sumacuota = number_format(sumacuota, 2)
                        console.log("sumacuota", sumacuota);
                        console.log("BaseRetencion", BaseDetraccion);
                        if (BaseDetraccion != sumacuota) {
                            var AlertaDetraccion = {
                                title: 'CUOTAS ERRADAS:',
                                message: '<div style="color:black;">' +
                                    'Este documento esta afecto a Detraccion, la/las cuotas deben cuadrar contra el Monto base de Detraccion' + '<br/>' +
                                    'Total de Documento: ' + totaldoc + '<br/>' +
                                    'Detraccion Soles: ' + MontoDetraccionSoles + '<br/>' +
                                    'Detraccion Moneda Origen: ' + MontoDetraccionOther + '<br/>' +
                                    'Base Detraccion: ' + BaseDetraccion + '<br/>' +
                                    'Sumatoria de Cuota: ' + sumacuota + '<br/>' +
                                    'Deben corregir las cuotas' +
                                    '</div>',
                                buttons: [
                                    { label: 'Ok', value: 2 },
                                ]
                            };
                            dialog.create(AlertaDetraccion).then(success).catch(failure);
                            return false;
                        }
                    }
                }
                if (tieneretencion == true) {
                    if (installmentcount != 0 && installmentcount != null) {
                        var installAmount;
                        var sumacuota = 0;
                        for (var i = 0; i < installmentcount; i++) {
                            installAmount = 0;
                            installAmount = currentRecord.getSublistValue({
                                sublistId: 'installment',
                                fieldId: 'custrecord_ns_pe_cuota',
                                line: i
                            });
                            sumacuota = sumacuota + installAmount;
                        }
                        sumacuota = number_format(sumacuota, 2)
                        console.log("sumacuota", sumacuota);
                        console.log("BaseRetencion", BaseRetencion);
                        if (BaseRetencion != sumacuota) {
                            var AlertaRetencion = {
                                title: 'CUOTAS ERRADAS:',
                                message: '<div style="color:black;">' +
                                    'Este documento esta afecto a Retencion de IGV, la/las cuotas deben cuadrar contra el Monto base de Retencion' + '<br/>' +
                                    'Total de Documento: ' + totaldoc + '<br/>' +
                                    'Retencion: ' + MontoRetencion + '<br/>' +
                                    'Base Retencion: ' + BaseRetencion + '<br/>' +
                                    'Sumatoria de Cuota: ' + sumacuota + '<br/>' +
                                    'Deben corregir las cuotas' +
                                    '</div>',
                                buttons: [
                                    { label: 'Ok', value: 2 },
                                ]
                            };
                            dialog.create(AlertaRetencion).then(success).catch(failure);
                            return false;
                        }
                    }
                }
            }
            console.log('FIN saveRecord', 'FIN saveRecord');
            return true;
        }
        function success() { console.log('Success with value: ') }
        function failure() { console.log('Failure: ') }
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
            pageInit: pageInit,
            lineInit: lineInit,
            validateLine: validateLine,
            fieldChanged: fieldChanged,
            Consult_PDFandXML: Consult_PDFandXML,
            saveRecord: saveRecord
        };
    });