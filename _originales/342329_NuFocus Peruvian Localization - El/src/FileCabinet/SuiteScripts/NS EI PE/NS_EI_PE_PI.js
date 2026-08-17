/**
 * @NApiVersion 2.x
 * @NScriptType plugintypeimpl
 * @NModuleScope Public
 */
define(["N/record", "N/runtime", "N/file", "N/email", "N/encode", "N/search", "N/format", "N/config", "N/http", "N/https", "N/url", "./NS_AMOUNT_TO_WORDS.js"],
    function (record, runtime, file, email, encode, search, format, config, http, https, url, lbry_amountword) {

        var userId = '';
        var userMail = '';
        var internalId = '';
        var tranID = '';
        var xmlEnvio = '';
        var rec = '';
        var installmentcount = '';
        var idcontenido = new Array();
        var id_printXML = '';
        var id_receivedXML = '';
        var id_receivedCDR = '';
        var id_print4 = '';
        var subsiTransactext = '';
        var nameTypeDoc = '';
        var result = {};
        var exito = false;
        var exito_pdf = false;
        var subsi = '';
        var doc_status = '';
        var TOKEN = '';
        var TICKET = '';
        var output1 = '';
        var output2 = '';
        var output3 = '';
        var output4 = '';
        var fileXML = new Array();
        var mensajeError = '';
        var FileName = '';
        var CUSTOMER_ID = '';
        var FECHA_EMIS = '';
        var FECHA_EMIS_REF = '';
        var FECHA_VENC = '';
        var NUMERO_DOC = '';
        var NUMERO_DOC_REF = '';
        var TIPO_DOC = '';
        var TIPO_DOC_REF = '';
        var CANT_LINEAS_DOC = '';
        var EMIS_NAME = '';
        var EMIS_RUC = '';
        var EMIS_CODIGO_UBIGEO = '';
        var EMIS_DIRECCION = '';
        var EMIS_DEPARTAMENTO = '';
        var EMIS_PROVINCIA = '';
        var EMIS_DISTRITO = '';
        var EMIS_CODIGO_PAIS = 'PE';
        var EMIS_RUC = '';
        var REC_CODIGO_UBIGEO = '';
        var REC_DIRECCION = '';
        var REC_DEPARTAMENTO = '';
        var REC_PROVINCIA = '';
        var REC_DISTRITO = '';
        var REC_CODIGO_PAIS = '';
        var REC_PUNTO_LLEGADA = '';
        //el codigo no es el correcto
        var REC_CODIGO_PAIS = 'PE';
        var SOURCE_CODIGO_UBIGEO = '';
        var SOURCE_DIRECCION = '';
        var SOURCE_DEPARTAMENTO = '';
        var SOURCE_PROVINCIA = '';
        var SOURCE_DISTRITO = '';
        var OPER_EXONERADAS = '';
        var OPER_INAFECTAS = '';
        var PORCENT_GRAV = 0;
        var OPER_GRAVADAS = '';
        var OPER_GRATUITAS = '';
        var TOTAL_ANTICIPO = '';
        var SUMTAX_OPGRAT = '';
        // var TOTAL_COMPROBANTE = 0;
        var TOTAL_PVENTA = 0;
        var CANT_ANTICIPOS = '';
        var FORMA_PAGO = '';
        var MONTO_PAGO = '';
        var CANT_DOC_ASOC = '';
        var DOCS_REL = '\n,,,,,,';
        var URL_WS = '';
        var USER = '';
        var PASSWORD = '';
        var COPIED_EMPLOYEE = '';
        var string_test = '';
        var GLOBAL_AB_DSCT = '';
        var GLOBAL_NOTAB_DSCT = '';
        var TOTAL_VVENTA = 0;
        var TOTAL_AB_DSCT = '';
        var TOTAL_NOTAB_DSCT = '';
        var arr_disct = [];
        var flag_correc = false;
        var currencyTxt = '';

        var subsiTransac = '';

        function send(plugInContext) {

            result = {
                success: true,
                message: "Success!"
            };

            try {

                userId = plugInContext.sender.id;
                userMail = plugInContext.sender.email;
                internalId = plugInContext.transaction.id;
                tranID = plugInContext.transaction.number;
                xmlEnvio = plugInContext.eInvoiceContent;
                xmlEnvio = xmlEnvio.replace(/<br\s*[\/]?>/gi, " ");
                // xmlEnvio = xmlEnvio.replace(/&amp;/gi, "Y");
                // xmlEnvio = xmlEnvio.replace(/&lt;/gi, "<");
                // xmlEnvio = xmlEnvio.replace(/&gt;/gi, ">");
                // xmlEnvio = xmlEnvio.replace(/"/gi, "");
                xmlEnvio = xmlEnvio.split('XML>')[1];
                xmlEnvio = xmlEnvio.substring(0, xmlEnvio.length - 2);
                //scriptObj = runtime.getCurrentScript();

                subsi = runtime.isFeatureInEffect({
                    feature: "SUBSIDIARIES"
                });
                doc_status = '';
                mensajeError = '';
                exito = false;
                exito_pdf = false;
                TICKET = '';
                flag_correc = false;
                currencyTxt = '';

                if (getTransactionFields()) {
                    if (getLineFields()) {
                        if (getEnableFeatures()) {
                            if (getOtherFields(subsiTransac, subsi)) {
                                replaceTags();
                                search_folder();
                                xmlEnvio = xmlEnvio.replace(/&amp;/gi, "Y");
                                xmlEnvio = xmlEnvio.replace(/&lt;/gi, "<");
                                xmlEnvio = xmlEnvio.replace(/&gt;/gi, ">");
                                xmlEnvio = xmlEnvio.replace(/"/gi, "");
                                createFiles(xmlEnvio);
                                var resultResponse = '';
                                var resultRespCDR = '';
                                var resultPDF = '';
                                var resultAuthentication = WSAuthentication();
                                var resultInvoicing = '';
                                if (TOKEN != '') {
                                    resultInvoicing = WSInvoicing();
                                    if (TICKET != null && TICKET != '') {
                                        sleep(3500);
                                        resultResponse = WSResponse();
                                        if (exito && doc_status != 'Procesando' && doc_status != 'Error') {
                                            resultRespCDR = WSRespCDR();
                                            if (exito && doc_status != 'Procesando' && doc_status != 'Error') {
                                                resultPDF = WSDownloadPDF();
                                            }
                                        }
                                    }
                                }

                                if (!exito) {
                                    result.success = false;
                                    result.message = mensajeError;
                                }

                                logError(doc_status, mensajeError);
                                logStatus(doc_status, internalId);
                                sendMail(resultAuthentication, resultInvoicing, resultResponse, resultRespCDR, resultPDF);
                                output1 = '';
                                output2 = '';
                                output3 = '';
                                printPDFandXML(internalId);
                                rec.setValue('custbody_ns_fe_ticket_id', TICKET);
                                rec.setValue('custbody_ns_printed_xml_request', output1);
                                rec.setValue('custbody_ns_printed_xml_response', output2);
                                rec.setValue('custbody_ns_printed_cdr_response', output3);
                                rec.setValue('custbody_ns_printed_pdf', output4);
                                rec.save();
                                // sendMail('', '', '', '');
                                // result.success = false;
                            }
                        }
                    }
                }
            } catch (e) {
                mensajeError = e.valueOf().toString();
                doc_status = "Error";
                catchError(mensajeError, doc_status);
            }

            return result;
        };

        function getEnableFeatures() {

            var busqEnabFeat = search.create({
                type: 'customrecord_ns_ei_pe_enab_feat',
                columns: ['custrecord_ns_ei_pe_url_ws', 'custrecord_ns_ei_pe_user', 'custrecord_ns_ei_pe_password', 'custrecord_ns_ei_pe_emplo_copy'],
                filters: [
                    ['custrecord_ns_ei_pe_subsidiary', 'anyof', subsiTransac]
                ]
            });
            var resultEnabFeat = busqEnabFeat.run().getRange(0, 10);

            if (resultEnabFeat != null && resultEnabFeat.length != 0) {
                var row = resultEnabFeat[0].columns;
                URL_WS = resultEnabFeat[0].getValue(row[0]);
                USER = resultEnabFeat[0].getValue(row[1]);
                PASSWORD = resultEnabFeat[0].getValue(row[2]);
                COPIED_EMPLOYEE = resultEnabFeat[0].getValue(row[3]);

                if (URL_WS == null || URL_WS == '' || USER == null || USER == '' || PASSWORD == null || PASSWORD == '') {
                    mensajeError = "The field 'NS EI PE URL WS' or 'NS EI PE User' or 'NS EI PE Password' in 'NS EI PE Enable Features' is empty.";
                    doc_status = "Error";
                    catchError(mensajeError, doc_status);
                    return false;
                } else {
                    return true;
                }

            } else {
                mensajeError = "The record 'NS EI PE Enable Features' was not configured for this subsidiary.";
                doc_status = "Error";
                catchError(mensajeError, doc_status);
                return false;
            }
        }

        function getTransactionFields() {

            rec = '';
            typeRecord = '';
            var obj_type = search.lookupFields({
                type: 'transaction',
                id: internalId,
                columns: ['type']
            });
            rec_type = obj_type.type[0].value;

            if (rec_type == 'CustInvc') {
                typeRecord = record.Type.INVOICE;
            } else if (rec_type == 'CustCred') {
                typeRecord = record.Type.CREDIT_MEMO;
            } else if (rec_type == 'ItemShip') {
                typeRecord = record.Type.ITEM_FULFILLMENT;
            }

            rec = record.load({
                type: typeRecord,
                id: internalId
            });

            CUSTOMER_ID = rec.getValue('entity');
            FECHA_EMIS = FormatoYYYYMMDD(rec.getValue('trandate'));
            installmentcount = rec.getValue('installmentcount');

            var codTypeDocument = rec.getValue('custbody_ns_document_type');
            if (codTypeDocument == null || codTypeDocument == '') {
                mensajeError = "The value of the field 'NS DOCUMENT TYPE' was not selected in the transaction.";
                doc_status = "Error";
                catchError(mensajeError, doc_status);
                return false;
            }

            var serie = rec.getValue('custbody_ns_series_cxc');
            if (serie == null || serie == '') {
                serie = rec.getValue('custbody_ns_serie_cxc_location');
                if (serie == null || serie == '') {
                    mensajeError = "The value of the field 'NS SERIE' or 'NS SERIE LOCATION' was not selected in the transaction.";
                    doc_status = "Error";
                    catchError(mensajeError, doc_status);
                    return false;
                }
            }

            var docNumber = rec.getValue('custbody_ns_num_correlativo');
            // docNumber = '25';
            if (docNumber == null || docNumber == '') {
                mensajeError = "The value of the field 'NS NUMBER' was not filled in the transaction.";
                doc_status = "Error";
                catchError(mensajeError, doc_status);
                return false;
            }

            var serie_type_search = search.lookupFields({
                type: 'customrecord_ns_serie_cxc',
                id: serie,
                columns: ['custrecord_ns_serie_impresion']
            });

            var docSerie = serie_type_search.custrecord_ns_serie_impresion;

            var pad = '00000000';
            docNumber = pad.substring(0, pad.length - docNumber.length) + docNumber;

            NUMERO_DOC = docSerie + '-' + docNumber;

            var docu_type_search = search.lookupFields({
                type: 'customrecord_ns_tipo_documento',
                id: codTypeDocument,
                columns: ['custrecord_ns_cod_tipo_documento']
            });

            TIPO_DOC = docu_type_search.custrecord_ns_cod_tipo_documento;

            if (rec.getValue('duedate') != null && rec.getValue('duedate') != '') {
                FECHA_VENC = FormatoYYYYMMDD(rec.getValue('duedate'));
            } else if (TIPO_DOC == '07') {
                FECHA_VENC = FECHA_EMIS;
            }

            // TODO: limitar para que no entre itemship
            if (TIPO_DOC == '08' || TIPO_DOC == '07') {

                var codTypeDocument_ref = rec.getValue('custbody_ns_doc_ref_type');
                if (codTypeDocument_ref == null || codTypeDocument_ref == '') {
                    mensajeError = "The value of the field 'NS DOCUMENT TYPE REF' was not selected in the transaction.";
                    doc_status = "Error";
                    catchError(mensajeError, doc_status);
                    return false;
                }

                var serie_ref = rec.getValue('custbody_ns_doc_serie_ref');
                if (serie_ref == null || serie_ref == '') {
                    mensajeError = "The value of the field 'NS DOCUMENT SERIES REF' was not filled in the transaction.";
                    doc_status = "Error";
                    catchError(mensajeError, doc_status);
                    return false;
                }

                var docNumber_ref = rec.getValue('custbody_ns_num_doc_ref');
                if (docNumber_ref == null || docNumber_ref == '') {
                    mensajeError = "The value of the field 'NS DOCUMENT NUMBER REF' was not filled in the transaction.";
                    doc_status = "Error";
                    catchError(mensajeError, doc_status);
                    return false;
                }

                NUMERO_DOC_REF = serie_ref + '-' + docNumber_ref;

                var docu_type_search_ref = search.lookupFields({
                    type: 'customrecord_ns_tipo_documento',
                    id: codTypeDocument_ref,
                    columns: ['custrecord_ns_cod_tipo_documento']
                });

                var codDoc_ref = docu_type_search_ref.custrecord_ns_cod_tipo_documento;

                TIPO_DOC_REF = codDoc_ref;

                if (rec.getValue('custbody_ns_doc_ref_date') == null || rec.getValue('custbody_ns_doc_ref_date') == '') {
                    mensajeError = "The value of the field 'NS DOCUMENT DATE REF' was not selected in the transaction.";
                    doc_status = "Error";
                    catchError(mensajeError, doc_status);
                    return false;
                }
                FECHA_EMIS_REF = FormatoYYYYMMDD(rec.getValue('custbody_ns_doc_ref_date'));
            }

            if (rec_type == 'CustInvc' && (TIPO_DOC == '01' || TIPO_DOC == '03')) {
                var ANTICIPO_REL = '';
                /* Record NS - Reference Record */
                var busqrelRef = search.create({
                    type: 'customrecord_ns_ref_recod',
                    filters: [
                        ['custrecord_ns_related_tx', 'anyof', internalId]
                    ],
                    columns: ['custrecord_ns_ref_serie', 'custrecord_ns_ref_number', 'custrecord_ns_ref_amt', 'custrecord_ns_ref_date', 'custrecord_ns_ref_record']
                });

                var resultRef = busqrelRef.run().getRange(0, 1000);
                if (resultRef != null && resultRef.length != 0) {
                    CANT_ANTICIPOS = resultRef.length;
                    for (var i = 0; i < resultRef.length; i++) {
                        var VALOR_ANTICIPO = 0;
                        var FECHA_ANTICIPO = 0;
                        var serie_aux = '';
                        var num_aux = '';
                        var row = resultRef[0].columns;
                        var ref_document = resultRef[i].getValue(row[4]);
                        if (ref_document != null && ref_document != '') {

                            // var refDoc_search = search.lookupFields({
                            //     type: 'invoice',
                            //     id: ref_document,
                            //     columns: ['custbody_ns_ei_op_type.custrecord_ns_cod_fact', 'custbody_ns_document_type.custrecord_ns_cod_tipo_documento']
                            // });

                            // var venta_val = refDoc_search['custbody_ns_ei_op_type.custrecord_ns_cod_fact'] + '';
                            // TODO: Probar cuando el campo este vacio
                            // var ref_tipoDoc = refDoc_search['custbody_ns_document_type.custrecord_ns_cod_tipo_documento'] + '';
                            var tipo_anticipo = '';
                            if (TIPO_DOC == '01') {
                                tipo_anticipo = '02';
                            } else if (TIPO_DOC == '03') {
                                tipo_anticipo = '03';
                            }

                            //Venta Interna - Anticipo
                            // if (venta_val == '0102') {
                            if (resultRef[i].getValue(row[0]) != null && resultRef[i].getValue(row[0]) != '') {
                                serie_aux = resultRef[i].getValue(row[0]);
                            }
                            if (resultRef[i].getValue(row[1]) != null && resultRef[i].getValue(row[1]) != '') {
                                num_aux = resultRef[i].getValue(row[1]);
                            }
                            if (resultRef[i].getValue(row[2]) != null && resultRef[i].getValue(row[2]) != '') {
                                VALOR_ANTICIPO = resultRef[i].getValue(row[2]);
                            }
                            if (resultRef[i].getValue(row[3]) != null && resultRef[i].getValue(row[3]) != '') {
                                FECHA_ANTICIPO = FormatoYYYYMMDD(resultRef[i].getValue(row[3]));
                            }

                            var NUMDOC_ANTICIPO = serie_aux + '-' + num_aux;
                            TOTAL_ANTICIPO = Number(TOTAL_ANTICIPO) + Number(VALOR_ANTICIPO);

                            ANTICIPO_REL += 'PEN,' + number_format(VALOR_ANTICIPO, 2) + ',' + tipo_anticipo + ',' + NUMDOC_ANTICIPO + ',' + FECHA_ANTICIPO + ',PREPAID_DOC';
                            if (i != resultRef.length - 1) {
                                ANTICIPO_REL += '\n';
                            }
                            // }
                        }
                    }
                }

                if (ANTICIPO_REL == '') {
                    ANTICIPO_REL = ',,,,,,,,,,,';
                }
                xmlEnvio = xmlEnvio.replace("<ANTICIPO_REL/>", ANTICIPO_REL);
            }

            //TODO: Aqui podria pasar la funcion de getentity
            if (rec_type == 'ItemShip') {
                var arr_source = [];
                arr_source = getLocationFields(rec.getValue('custbody_ns_pe_ubi_origen'));
                if (arr_source[0] != false) {
                    SOURCE_CODIGO_UBIGEO = arr_source[1];
                    SOURCE_DIRECCION = arr_source[2];
                    SOURCE_DEPARTAMENTO = arr_source[3];
                    SOURCE_PROVINCIA = arr_source[4];
                    SOURCE_DISTRITO = arr_source[5];
                }
            }

            subsiTransac = rec.getValue('subsidiary');
            subsiTransactext = rec.getText('subsidiary');
            nameTypeDoc = rec.getText('custbody_ns_document_type');
            id_printXML = rec.getValue('custbody_ns_printed_xml_request');
            id_receivedXML = rec.getValue('custbody_ns_printed_xml_response');
            id_receivedCDR = rec.getValue('custbody_ns_printed_cdr_response');
            if (id_printXML != '' && id_printXML != null) {
                id_printXML = id_printXML.split('&idcontenido=')[1];
            }

            if (id_receivedXML != '' && id_receivedXML != null) {
                id_receivedXML = id_receivedXML.split('&idcontenido=')[1];
            }

            if (id_receivedCDR != '' && id_receivedCDR != null) {
                id_receivedCDR = id_receivedCDR.split('&idcontenido=')[1];
            }

            var currency_val = rec.getValue('currency');
            switch (currency_val) {
                case '1':
                    currencyTxt = 'SOLES';
                    break;
                case '2':
                    currencyTxt = 'DÓLARES AMERICANOS';
                    break;
            }

            return true;
        }

        function getLineFields() {

            OPER_EXONERADAS = '';
            OPER_INAFECTAS = '';
            PORCENT_GRAV = 0;
            OPER_GRAVADAS = '';
            OPER_GRATUITAS = '';
            TOTAL_ANTICIPO = '';
            SUMTAX_OPGRAT = '';
            GLOBAL_AB_DSCT = '';
            GLOBAL_NOTAB_DSCT = '';
            TOTAL_AB_DSCT = '';
            TOTAL_NOTAB_DSCT = '';

            if (rec_type == 'ItemShip') {
                CANT_LINEAS_DOC = rec.getLineCount({
                    sublistId: 'item'
                });
            } else {

                //TODO: Limitar para que no salga en NC y ND
                var transactionSearchObj = search.create({
                    type: "transaction",
                    filters: [
                        ["internalidnumber", "equalto", internalId],
                        "AND",
                        ["mainline", "is", "F"],
                        "AND",
                        ["taxline", "is", "F"],
                        "AND",
                        ["formulatext: {grossamount}", "isnot", "0"],
                        "AND",
                        ["cogs", "is", "F"],
                        "AND",
                        ["customgl", "is", "F"]
                    ],
                    // TODO: Columnas a currency
                    columns: [
                        search.createColumn({
                            name: "formulacurrency",
                            formula: "ROUND({discountamount}/{exchangerate}, 2)"
                        }),
                        "taxcode",
                        "line",
                        search.createColumn({
                            name: "formulacurrency",
                            formula: "{fxamount}"
                        }),
                        search.createColumn({
                            name: "formulacurrency",
                            formula: "ROUND({grossamount}/{exchangerate}, 2)"
                        }),
                        "custcol_ns_ispretax",
                        search.createColumn({
                            name: "formulanumeric",
                            formula: "{taxitem.rate}",
                            label: "Formula (Numeric)"
                        }),
                        "quantity",
                        "rate",
                        "itemtype",
                        search.createColumn({
                            name: "custrecord_ns_afec_cod",
                            join: "custcol_ns_afec_igv"
                        }),
                        search.createColumn({
                            name: "custrecordns_cod_trib",
                            join: "custcol_ns_afec_igv"
                        }),
                        "quantityuom",
                        "custcol_ns_pe_bonus_item"
                    ]
                });

                var searchResultCount = transactionSearchObj.run().getRange(0, 1000);
                if (searchResultCount != null && searchResultCount.length != 0) {
                    var lines_numb = 0;
                    for (var i = 0; i < searchResultCount.length; i++) {
                        var row = searchResultCount[i].columns;
                        // TODO: Validar cuando no hayan descuentos
                        if (searchResultCount[i].getValue(row[4]) != 0) {
                            var itemtype = searchResultCount[i].getValue(row[9]);
                            if (itemtype == 'Discount' || itemtype == 'Payment') {
                                continue;
                            } else if (itemtype == 'Subtotal') {
                                if (TIPO_DOC != '07') {
                                    // if (!rec.getValue('custbody_ns_pe_free_operation')) {
                                    var iter_glob = Number(i + 1);
                                    var is_pretax = searchResultCount[iter_glob].getValue(row[5]);
                                    if (!is_pretax) {
                                        GLOBAL_AB_DSCT = Math.abs(Number(searchResultCount[iter_glob].getValue(row[3])));
                                        TOTAL_AB_DSCT = Number(TOTAL_AB_DSCT) + Number(GLOBAL_AB_DSCT);
                                    } else {
                                        GLOBAL_NOTAB_DSCT = Math.abs(Number(searchResultCount[iter_glob].getValue(row[3])));
                                        TOTAL_NOTAB_DSCT = Number(TOTAL_NOTAB_DSCT) + Number(GLOBAL_NOTAB_DSCT);
                                    }
                                    // }
                                } else if (TIPO_DOC == '07') {
                                    var iter_glob = Number(i + 1);
                                    if (Math.abs(Number(searchResultCount[iter_glob].getValue(row[3])))) {
                                        flag_correc = true;
                                    }
                                }
                                // }
                                break;
                            }
                            lines_numb += 1;
                            var tax_rate = searchResultCount[i].getValue(row[6]);
                            var tax_code = searchResultCount[i].getValue(row[1]);
                            var item_quantity = Math.abs(searchResultCount[i].getValue(row[7]));
                            var item_rate = searchResultCount[i].getValue(row[8]);
                            var unit_val = Math.abs(searchResultCount[i].getValue(row[12]));
                            if (itemtype == 'InvtPart' && Number(unit_val) > 0) {
                                if (Number(unit_val) > 0) {
                                    item_rate = Number(item_rate) * Number(item_quantity) / Number(unit_val);
                                    item_quantity = Number(unit_val);
                                }
                            }
                            var item_amount = Number(item_rate * item_quantity);
                            item_amount = number_format(item_amount, 2);
                            var disc_fact_ab = '';
                            var disc_fact_notab = '';
                            var disc_amount_ab = '';
                            var disc_amount_notab = '';
                            var base_disc_ab = '';
                            var base_disc_notab = '';
                            if (i != searchResultCount.length - 1) {
                                var aux_i = Number(i + 1);
                                var item_bonus_op = searchResultCount[i].getValue(row[13]);
                                if (searchResultCount[aux_i].getValue(row[9]) == 'Discount' && (!rec.getValue('custbody_ns_pe_free_operation') && (!item_bonus_op || item_bonus_op == 'F')) && TIPO_DOC != '07') {
                                    var itemdsct_type = searchResultCount[aux_i].getValue(row[5]);
                                    if (!itemdsct_type) {
                                        //es ab
                                        disc_amount_ab = Math.abs(Number(searchResultCount[aux_i].getValue(row[4])));
                                        base_disc_ab = Number(item_amount);
                                        disc_fact_ab = Number(disc_amount_ab) / Number(base_disc_ab);
                                        TOTAL_AB_DSCT = Number(TOTAL_AB_DSCT) + Number(disc_amount_ab);
                                    } else {
                                        //es no ab
                                        disc_amount_notab = Math.abs(Number(searchResultCount[aux_i].getValue(row[4])));
                                        base_disc_notab = Number(item_amount);
                                        disc_fact_notab = Number(disc_amount_notab) / Number(base_disc_notab);
                                        TOTAL_NOTAB_DSCT = Number(TOTAL_NOTAB_DSCT) + Number(disc_amount_notab);
                                    }
                                }
                            }
                            var VVENTA_ITEM = Number(item_amount) - Number(disc_amount_ab);
                            var aux_VVENTA_ITEM = Number(item_rate * item_quantity) - Number(disc_amount_ab);

                            xmlEnvio = xmlEnvio.replace("-VVENTA_ITEM-", number_format(VVENTA_ITEM, 2));
                            xmlEnvio = xmlEnvio.replace("-VVENTA_ITEM-", number_format(VVENTA_ITEM, 2));
                            xmlEnvio = xmlEnvio.replace("-ITEM_AB_DSCT-", number_format(disc_amount_ab, 2));
                            xmlEnvio = xmlEnvio.replace("-ITEM_NOTAB_DSCT-", number_format(disc_amount_notab, 2));
                            // xmlEnvio = xmlEnvio.replace("-ITEM_FACT_AB_DSCT-", number_format(disc_fact_ab, 5));
                            xmlEnvio = xmlEnvio.replace("-ITEM_FACT_AB_DSCT-", number_format(disc_fact_ab, 2));
                            xmlEnvio = xmlEnvio.replace("-ITEM_BASE_AB_DSCT-", number_format(base_disc_ab, 2));
                            xmlEnvio = xmlEnvio.replace("-ITEM_BASE_NOTAB_DSCT-", number_format(base_disc_notab, 2));
                            // xmlEnvio = xmlEnvio.replace("-ITEM_FACT_NOTAB_DSCT-", number_format(disc_fact_notab, 5));
                            xmlEnvio = xmlEnvio.replace("-ITEM_FACT_NOTAB_DSCT-", number_format(disc_fact_notab, 2));
                            // xmlEnvio = xmlEnvio.replace("-ITEM_TAXRATE-", number_format(tax_rate, 5));
                            xmlEnvio = xmlEnvio.replace("-ITEM_TAXRATE-", number_format(tax_rate, 2));

                            // TODO: Preguntar si los descuentos deben o no llevar tax code
                            if (tax_code != null && tax_code != '') {

                                var ns_afec_igv = searchResultCount[i].getValue(row[10]);
                                var CODIGO_TRIBUTO = searchResultCount[i].getValue(row[11]);
                                xmlEnvio = xmlEnvio.replace("-CODIGO_TRIBUTO-", CODIGO_TRIBUTO);
                                var TOTAL_ITEM = '';
                                if (['10', '11', '12', '13', '14', '15', '16', '17'].indexOf(ns_afec_igv) != -1) {
                                    //aqui
                                    // TOTAL_ITEM = Number(VVENTA_ITEM * tax_rate) / 100;
                                    TOTAL_ITEM = Number(aux_VVENTA_ITEM * tax_rate) / 100;
                                    if (CODIGO_TRIBUTO == '9996' && ['11', '12', '13', '14', '15', '16'].indexOf(ns_afec_igv) != -1) {
                                        SUMTAX_OPGRAT = Number(SUMTAX_OPGRAT) + Number(TOTAL_ITEM);
                                    }
                                } else if (['20', '21', '30', '31', '32', '33', '34', '35', '36', '37', '40'].indexOf(ns_afec_igv) != -1) {
                                    TOTAL_ITEM = 0;
                                }

                                xmlEnvio = xmlEnvio.replace("-TOTAL_ITEM-", number_format(TOTAL_ITEM, 2));

                                var TTAX_ITEM = 0;
                                if (CODIGO_TRIBUTO == '1000') {
                                    //aqui
                                    // TTAX_ITEM = Number(VVENTA_ITEM * tax_rate) / 100;
                                    TTAX_ITEM = Number(aux_VVENTA_ITEM * tax_rate) / 100;
                                }
                                var TOTAL_LINE = Number(VVENTA_ITEM) + Number(TTAX_ITEM);
                                if (CODIGO_TRIBUTO != null && CODIGO_TRIBUTO != '') {
                                    // calculateTaxes(CODIGO_TRIBUTO, VVENTA_ITEM, tax_rate);
                                    calculateTaxes(CODIGO_TRIBUTO, aux_VVENTA_ITEM, tax_rate);
                                }

                                xmlEnvio = xmlEnvio.replace("-CODIGO_AFEC-", ns_afec_igv);

                                var PVENTA_ITEM = 0;
                                var VREF_UNIT = '';
                                var COD_VREF_UNIT = '';
                                var ITEM_RATE = 0;

                                if (CODIGO_TRIBUTO == '9996') {
                                    VREF_UNIT = Number(item_rate);
                                    COD_VREF_UNIT = '02';
                                } else {
                                    PVENTA_ITEM = (Number(VVENTA_ITEM) + Number(TOTAL_ITEM) - Number(disc_amount_notab)) / Number(item_quantity);
                                    ITEM_RATE = Number(item_rate);
                                }

                                // xmlEnvio = xmlEnvio.replace("-PVENTA_ITEM-", number_format(PVENTA_ITEM, 10));
                                xmlEnvio = xmlEnvio.replace("-PVENTA_ITEM-", number_format(PVENTA_ITEM, 2));
                                // xmlEnvio = xmlEnvio.replace("-VREF_UNIT-", number_format(VREF_UNIT, 10));
                                xmlEnvio = xmlEnvio.replace("-VREF_UNIT-", number_format(VREF_UNIT, 2));
                                xmlEnvio = xmlEnvio.replace("-COD_VREF_UNIT-", COD_VREF_UNIT);
                                xmlEnvio = xmlEnvio.replace("-TTAX_ITEM-", number_format(TTAX_ITEM, 2));
                                xmlEnvio = xmlEnvio.replace("-TOTAL_LINE-", number_format(TOTAL_LINE, 2));
                                // xmlEnvio = xmlEnvio.replace("-ITEM_RATE-", number_format(ITEM_RATE, 10));
                                xmlEnvio = xmlEnvio.replace("-ITEM_RATE-", number_format(ITEM_RATE, 2));

                            } else {
                                mensajeError = "The value of the field 'TAX CODE' was not selected in the transaction.";
                                doc_status = "Error";
                                catchError(mensajeError, doc_status);
                                return false;
                            }
                        }
                    }
                    CANT_LINEAS_DOC = lines_numb;
                    // TOTAL_PVENTA = number_rounding(TOTAL_PVENTA, 2);
                }
            }

            return true;

        }

        function calculateTaxes(cod_trib, valor_venta, percent) {
            switch (cod_trib) {
                case '9997':
                    OPER_EXONERADAS = Number(OPER_EXONERADAS) + Number(valor_venta);
                    break;
                case '9998':
                    OPER_INAFECTAS = Number(OPER_INAFECTAS) + Number(valor_venta);
                    break;
                case '1000':
                    if (Number(OPER_GRAVADAS) == 0) {
                        // TODO: verificar que traiga el número o decimal completo
                        // PORCENT_GRAV = Number(percent / 100);
                        PORCENT_GRAV = percent;
                    }
                    OPER_GRAVADAS = Number(OPER_GRAVADAS) + Number(valor_venta);
                    // string_test += "OPER_GRAVADAS : " + OPER_GRAVADAS + " ";
                    break;
                case '9996':
                    OPER_GRATUITAS = Number(OPER_GRATUITAS) + Number(valor_venta);
                    break;
            }
        }

        function getLocationFields(location_id) {

            var col_locadd = ['address.custrecord_ns_pe_codubigeo', 'address.address1',
                'address.state', 'address.city', 'address.address3', 'address.country'
            ];

            var busqLocation = search.lookupFields({
                type: 'location',
                id: location_id,
                columns: col_locadd
            });

            // TODO: Falta agregar validacion en caso esten vacios
            var codigo_ubigeo = busqLocation["address.custrecord_ns_pe_codubigeo"];
            var direccion = busqLocation["address.address1"];
            var departamento = busqLocation["address.state"];
            var provincia = busqLocation["address.city"];
            var distrito = busqLocation["address.address3"];

            return arr_address = [true, codigo_ubigeo, direccion, departamento, departamento, distrito];
        }

        function getOtherFields(_subsiTransac, _subsi) {

            if (_subsi) {

                var col_addr = ['address.custrecord_ns_pe_codubigeo', 'address.address1',
                    'address.state', 'address.city', 'address.address3', 'country',
                    'taxidnum', 'legalname'
                ];

                var busqAddressEmis = search.lookupFields({
                    type: 'subsidiary',
                    id: _subsiTransac,
                    columns: col_addr
                });

                EMIS_NAME = busqAddressEmis["legalname"];
                EMIS_RUC = busqAddressEmis["taxidnum"];
                EMIS_CODIGO_UBIGEO = busqAddressEmis["address.custrecord_ns_pe_codubigeo"];
                EMIS_DIRECCION = busqAddressEmis["address.address1"];
                EMIS_DEPARTAMENTO = busqAddressEmis["address.state"];
                EMIS_PROVINCIA = busqAddressEmis["address.city"];
                EMIS_DISTRITO = busqAddressEmis["address.address3"];

            } else {

                var configCompany = config.load({
                    type: config.Type.COMPANY_INFORMATION
                });

                EMIS_NAME = configCompany.getValue('legalname');
                EMIS_RUC = configCompany.getValue('employerid');
                var add_info = configCompany.getSubrecord({
                    fieldId: 'mainaddress'
                })
                EMIS_CODIGO_UBIGEO = add_info.getValue('custrecord_ns_pe_codubigeo');
                EMIS_DIRECCION = add_info.getValue('addr1');
                EMIS_DEPARTAMENTO = add_info.getValue('state');
                EMIS_PROVINCIA = add_info.getValue('city');
                EMIS_DISTRITO = add_info.getValue('addr3');

            }

            if (EMIS_NAME == null || EMIS_NAME == '') {
                mensajeError = "The value of the field 'LEGAL NAME' was not filled in the transaction in the subsidiary or company.";
                doc_status = "Error";
                catchError(mensajeError, doc_status);
                return false;
            }

            if (EMIS_RUC == null || EMIS_RUC == '') {
                mensajeError = "The value of the field 'VAT REGISTRATION NO.' was not filled in the subsidiary or company.";
                doc_status = "Error";
                catchError(mensajeError, doc_status);
                return false;
            }

            if (EMIS_CODIGO_UBIGEO == '' || EMIS_CODIGO_UBIGEO == null || EMIS_DIRECCION == '' || EMIS_DIRECCION == null ||
                EMIS_DEPARTAMENTO == '' || EMIS_DEPARTAMENTO == null || EMIS_PROVINCIA == '' || EMIS_PROVINCIA == null ||
                EMIS_DISTRITO == '' || EMIS_DISTRITO == null) {
                mensajeError = "Check that the mandatory fields have been entered in the Address form of the corresponding subsidiary or company.";
                doc_status = "Error";
                catchError(mensajeError, doc_status);
                return false;
            }

            var col_txnadd = '';

            if (rec_type == 'CustInvc' || rec_type == 'CustCred') {
                col_txnadd = ['billingAddress.custrecord_ns_pe_codubigeo', 'billingAddress.address1',
                    'billingAddress.state', 'billingAddress.city', 'billingAddress.address3', 'billingAddress.country', 'shipaddress'
                ]
            } else if (rec_type == 'ItemShip') {
                col_txnadd = ['shippingAddress.custrecord_ns_pe_codubigeo', 'shippingAddress.address1',
                    'shippingAddress.state', 'shippingAddress.city', 'shippingAddress.address3', 'shippingAddress.country'
                ]
            }

            var busqAddressRece = search.create({
                type: 'transaction',
                columns: col_txnadd,
                filters: [
                    ["internalid", "anyof", internalId],
                    "AND",
                    ["mainline", "is", "T"]
                ]
            });

            var resultAddress = busqAddressRece.run().getRange(0, 10);

            if (resultAddress != null && resultAddress.length != 0) {
                row = resultAddress[0].columns;
                REC_CODIGO_UBIGEO = resultAddress[0].getValue(row[0]);
                REC_DIRECCION = resultAddress[0].getValue(row[1]);
                REC_DEPARTAMENTO = resultAddress[0].getValue(row[2]);
                REC_PROVINCIA = resultAddress[0].getValue(row[3]);
                REC_DISTRITO = resultAddress[0].getValue(row[4]);
                REC_CODIGO_PAIS = 'PE';
                REC_PUNTO_LLEGADA = (rec_type == 'ItemShip') ? '' : (resultAddress[0].getValue(row[6])).replace(/(\r\n|\n|\r)/gm, " ").replace(/,/g, " ");
            }

            if (REC_DIRECCION == '' || REC_DIRECCION == null) {
                mensajeError = "Check that the mandatory fields have been entered in the corresponding Customer's Address form and re-select the updated address from the 'Billing' tab in the transaction.";
                doc_status = "Error";
                catchError(mensajeError, doc_status);
                return false;
            }

            return true;
        }

        function replaceTags() {

            xmlEnvio = xmlEnvio.replace(/-FECHA_EMIS-/gi, FECHA_EMIS);
            xmlEnvio = xmlEnvio.replace("-FECHA_EMIS_REF-", FECHA_EMIS_REF);
            xmlEnvio = xmlEnvio.replace("-FECHA_VENC-", FECHA_VENC);
            xmlEnvio = xmlEnvio.replace("-NUMERO_DOC-", NUMERO_DOC);
            xmlEnvio = xmlEnvio.replace("-NUMERO_DOC_REF-", NUMERO_DOC_REF);
            xmlEnvio = xmlEnvio.replace("-TIPO_DOC-", TIPO_DOC);
            xmlEnvio = xmlEnvio.replace("-TIPO_DOC_REF-", TIPO_DOC_REF);
            xmlEnvio = xmlEnvio.replace("-CANT_LINEAS_DOC-", CANT_LINEAS_DOC);
            xmlEnvio = xmlEnvio.replace(/-EMIS_NAME-/gi, EMIS_NAME);
            xmlEnvio = xmlEnvio.replace("-EMIS_RUC-", EMIS_RUC);
            xmlEnvio = xmlEnvio.replace("-EMIS_CODIGO_UBIGEO-", EMIS_CODIGO_UBIGEO);
            xmlEnvio = xmlEnvio.replace("-EMIS_DIRECCION-", EMIS_DIRECCION);
            xmlEnvio = xmlEnvio.replace("-EMIS_DEPARTAMENTO-", EMIS_DEPARTAMENTO);
            xmlEnvio = xmlEnvio.replace("-EMIS_PROVINCIA-", EMIS_PROVINCIA);
            xmlEnvio = xmlEnvio.replace("-EMIS_DISTRITO-", EMIS_DISTRITO);
            xmlEnvio = xmlEnvio.replace("-EMIS_CODIGO_PAIS-", EMIS_CODIGO_PAIS);
            xmlEnvio = xmlEnvio.replace(/-REC_CODIGO_UBIGEO-/gi, REC_CODIGO_UBIGEO);
            xmlEnvio = xmlEnvio.replace(/-REC_DIRECCION-/gi, REC_DIRECCION);
            xmlEnvio = xmlEnvio.replace(/-REC_DEPARTAMENTO-/gi, REC_DEPARTAMENTO);
            xmlEnvio = xmlEnvio.replace("-REC_PUNTO_LLEGADA-", REC_PUNTO_LLEGADA);
            xmlEnvio = xmlEnvio.replace(/-REC_PROVINCIA-/gi, REC_PROVINCIA);
            xmlEnvio = xmlEnvio.replace(/-REC_DISTRITO-/gi, REC_DISTRITO);
            xmlEnvio = xmlEnvio.replace("-REC_CODIGO_PAIS-", REC_CODIGO_PAIS);

            if (rec_type == 'ItemShip') {
                xmlEnvio = xmlEnvio.replace("-SOURCE_CODIGO_UBIGEO-", SOURCE_CODIGO_UBIGEO);
                xmlEnvio = xmlEnvio.replace("-SOURCE_DIRECCION-", SOURCE_DIRECCION);
                xmlEnvio = xmlEnvio.replace("-SOURCE_DEPARTAMENTO-", SOURCE_DEPARTAMENTO);
                xmlEnvio = xmlEnvio.replace("-SOURCE_PROVINCIA-", SOURCE_PROVINCIA);
                xmlEnvio = xmlEnvio.replace("-SOURCE_DISTRITO-", SOURCE_DISTRITO);
            }

            SUM_BASE_GRAV = Number(OPER_GRAVADAS) - Number(GLOBAL_AB_DSCT);
            xmlEnvio = xmlEnvio.replace("-SUM_BASE_GRAV-", number_format(SUM_BASE_GRAV, 2));
            var TOTAL_GRAVADAS = Number(SUM_BASE_GRAV * PORCENT_GRAV) / 100;
            xmlEnvio = xmlEnvio.replace(/-TOTAL_GRAVADAS-/gi, number_format(TOTAL_GRAVADAS, 2));
            xmlEnvio = xmlEnvio.replace("-OPER_INAFECTAS-", number_format(OPER_INAFECTAS, 2));
            xmlEnvio = xmlEnvio.replace("-OPER_EXONERADAS-", number_format(OPER_EXONERADAS, 2));
            xmlEnvio = xmlEnvio.replace("-OPER_GRATUITAS-", number_format(OPER_GRATUITAS, 2));
            xmlEnvio = xmlEnvio.replace("-CANT_ANTICIPOS-", CANT_ANTICIPOS);
            xmlEnvio = xmlEnvio.replace("-TOTAL_ANTICIPO-", number_format(TOTAL_ANTICIPO, 2));
            TOTAL_VVENTA = Number(OPER_GRAVADAS) + Number(OPER_INAFECTAS) + Number(OPER_EXONERADAS) - Number(GLOBAL_AB_DSCT);
            xmlEnvio = xmlEnvio.replace("-TOTAL_VVENTA-", number_format(TOTAL_VVENTA, 2));
            TOTAL_PVENTA = Number(TOTAL_VVENTA) + ((Number(OPER_GRAVADAS) - Number(GLOBAL_AB_DSCT)) * Number(PORCENT_GRAV)) / 100;
            xmlEnvio = xmlEnvio.replace("-TOTAL_PVENTA-", number_format(TOTAL_PVENTA, 2));
            var TOTAL_COMPROBANTE = (Number(TOTAL_PVENTA * 100) - Number(TOTAL_ANTICIPO * 100) - Number(TOTAL_NOTAB_DSCT * 100)) / 100;
            // xmlEnvio = xmlEnvio.replace("-TOTAL_COMPROBANTE-", number_format(TOTAL_COMPROBANTE, 2));
            xmlEnvio = xmlEnvio.replace(/-TOTAL_COMPROBANTE-/gi, number_format(TOTAL_COMPROBANTE, 2));
            xmlEnvio = xmlEnvio.replace("-GLOBAL_AB_DSCT-", number_format(GLOBAL_AB_DSCT, 2));
            xmlEnvio = xmlEnvio.replace("-GLOBAL_NOTAB_DSCT-", number_format(GLOBAL_NOTAB_DSCT, 2));
            xmlEnvio = xmlEnvio.replace("-TOTAL_NOTAB_DSCT-", number_format(TOTAL_NOTAB_DSCT, 2));
            xmlEnvio = xmlEnvio.replace("-TOTAL_AB_DSCT-", number_format(TOTAL_AB_DSCT, 2));
            xmlEnvio = xmlEnvio.replace("-OPER_GRAVADAS-", number_format(Number(OPER_GRAVADAS) - Number(GLOBAL_AB_DSCT), 2));
            xmlEnvio = xmlEnvio.replace("-SUMTAX_OPGRAT-", number_format(Number(SUMTAX_OPGRAT), 2));

            if (TIPO_DOC == '01' || TIPO_DOC == '07') {
                var formaPago = rec.getText('custbody_ns_ei_forma_pago');
                if (formaPago == 'Credito') {
                    DOCS_REL = '';
                    FORMA_PAGO = formaPago;
                    var porcentajeDetraccion = 1;
                    var isDetrac = false;
                    if (rec.getValue('custbody_ns_concept_detracc') != '' && rec.getValue('custbody_ns_concept_detracc') != null && rec.getValue('custbody_ns_concept_detracc') != '000 Sin Detraccion') {
                        isDetrac = true;
                    }
                    if (isDetrac) {
                        porcentajeDetraccion = xmlEnvio.split('-PORCDET-')[1];
                        //porcentajeDetraccion = Number(porcentajeDetraccion.substring(0, porcentajeDetraccion.length - 2));
                        porcentajeDetraccion = Number(porcentajeDetraccion * 0.01);
                        porcentajeDetraccion = Number(1 - porcentajeDetraccion);
                    }
                    MONTO_PAGO = number_format(Number(TOTAL_COMPROBANTE) * Number(porcentajeDetraccion), 2);
                    var sum_install = 0;

                    if (installmentcount != 0 && installmentcount != null) {
                        var installAmount = 0;
                        for (var i = 0; i < installmentcount; i++) {
                            var installDate = rec.getSublistValue({
                                sublistId: 'installment',
                                fieldId: 'duedate',
                                line: i
                            });

                            if (isDetrac) {
                                if (i == installmentcount - 1) {
                                    installAmount = number_format(MONTO_PAGO, 2) - sum_install;
                                } else {
                                    installAmount = number_format(MONTO_PAGO, 2) / Number(installmentcount);
                                    sum_install = Number(sum_install) + Number(number_format(installAmount, 2));
                                }
                            } else {
                                installAmount = rec.getSublistValue({
                                    sublistId: 'installment',
                                    fieldId: 'amount',
                                    line: i
                                });
                            }

                            var numbering = Number(i + 1) + '';
                            var padInstallment = '000';
                            numbering = padInstallment.substring(0, padInstallment.length - numbering.length) + numbering;
                            var DUP_DATE = FormatoYYYYMMDD(installDate, '', '');
                            DOCS_REL += '\n,,,,Cuota' + numbering + ',' + number_format(Number(installAmount), 2) + ',' + DUP_DATE + ',ATTACH_DOC,';
                        }
                        CANT_DOC_ASOC = installmentcount;
                    } else {
                        //Cambio by Sole 02.02.2022
                        //DOCS_REL += '\n,,,,Cuota001,' + number_format(Number(installAmount), 2) + ',' + FECHA_VENC + ',ATTACH_DOC,';
                        DOCS_REL += '\n,,,,Cuota001,' + number_format(Number(MONTO_PAGO), 2) + ',' + FECHA_VENC + ',ATTACH_DOC,';
                        CANT_DOC_ASOC = 1;
                    }
                } else if (formaPago == 'Contado') {
                    FORMA_PAGO = formaPago;
                    if (rec.getValue('custbody_ns_concept_detracc') != '' && rec.getValue('custbody_ns_concept_detracc') != null && rec.getValue('custbody_ns_concept_detracc') != '000 Sin Detraccion') {
                        isDetrac = true;
                    }
                    if (isDetrac) {
                        porcentajeDetraccion = xmlEnvio.split('-PORCDET-')[1];
                        //porcentajeDetraccion = Number(porcentajeDetraccion.substring(0, porcentajeDetraccion.length - 2));
                      porcentajeDetraccion = Number(porcentajeDetraccion * 0.01);
                      porcentajeDetraccion = Number(1 - porcentajeDetraccion);
                    }
                    MONTO_PAGO = number_format(Number(TOTAL_COMPROBANTE) * Number(porcentajeDetraccion), 2);
                }
            }

            xmlEnvio = xmlEnvio.replace("-CANT_DOC_ASOC-", CANT_DOC_ASOC);
            xmlEnvio = xmlEnvio.replace("-FORMA_PAGO-", FORMA_PAGO);
            xmlEnvio = xmlEnvio.replace(/-MONTO_PAGO-/gi, MONTO_PAGO);
            xmlEnvio = xmlEnvio.replace("<DOCS_REL/>", DOCS_REL);
            xmlEnvio = xmlEnvio.replace(/-PORCDET-/gi, "");

            if (xmlEnvio.split('-cup-') != null && xmlEnvio.split('-cup-') != '') {
                var cup_aux = xmlEnvio.split('-cup-')[1] + '';
                if (flag_correc == true || flag_correc == 'T') {
                    logError('prueba3', lbry_amountword.montoLetras(number_format(Number(TOTAL_COMPROBANTE), 2), currencyTxt));
                    xmlEnvio = xmlEnvio.replace('-cup-' + cup_aux + '-cup-', lbry_amountword.montoLetras(number_format(Number(TOTAL_COMPROBANTE), 2), currencyTxt));
                }
                xmlEnvio = xmlEnvio.replace("-cup-", '');
                //logError('sale', 'sale');
            }
        }

        function createFiles(content) {

            FileName = EMIS_RUC + '-' + TIPO_DOC + '-' + NUMERO_DOC;

            if (content != null && content != '') {
                if (id_printXML == null || id_printXML == '') {
                    fileXML[0] = file.create({
                        name: FileName + '.txt',
                        fileType: file.Type.PLAINTEXT,
                        contents: content
                    });
                    fileXML[0].folder = id_print4;
                    idcontenido[0] = fileXML[0].save();
                    // i++;
                } else {
                    fileXML[0] = file.load({
                        id: Number(id_printXML)
                    });
                    var namePrintXML = fileXML[0].name;
                    contentPrintXML = fileXML[0].getContents();
                    idcontenido[0] = fileXML[0].save();
                    if (contentPrintXML != content) {
                        fileXML[0] = file.create({
                            name: namePrintXML,
                            fileType: file.Type.PLAINTEXT,
                            contents: content,
                            folder: id_print4
                        });
                        idcontenido[0] = fileXML[0].save()
                    }

                    if (namePrintXML != FileName + '.txt') {
                        fileXML[0] = file.load({
                            id: idcontenido[0]
                        });
                        fileXML[0].name = FileName + '.txt';
                        idcontenido[0] = fileXML[0].save();
                    }
                    // i++;
                }
            }
        }

        function WSAuthentication() {

            // _url = 'https://ose-gw1.efact.pe:443/api-efact-ose/oauth/token';
            var _url = URL_WS + 'oauth/token';
            // _body = "username=20605164588&password=4288cb647fe901363216be1d0d1954f4cbfac7cdbf88d620f756005a3a4e842b&grant_type=password";
            _body = 'username=' + USER + '&password=' + PASSWORD + '&grant_type=password';

            var soapHeaders = new Array();
            soapHeaders['Content-Type'] = 'application/x-www-form-urlencoded';
            soapHeaders['Authorization'] = 'Basic Y2xpZW50OnNlY3JldA==';
            soapHeaders['Accept'] = 'application/json';

            var tokenRequest =
                https.post({
                    url: _url,
                    body: _body,
                    headers: soapHeaders
                });

            var authCode = tokenRequest.code;
            var tokenResponse = tokenRequest.body;

            if (authCode == '200') {
                var _aux = tokenResponse.split('","token_type"')[0];
                TOKEN = _aux.split('"access_token":"')[1];
            } else {
                var _aux = tokenResponse.split('error_description":"')[1];
                if (_aux != null && _aux != '' && authCode == '400') {
                    mensajeError = _aux.substring(0, _aux.length - 2);
                } else {
                    mensajeError = tokenResponse;
                }
                doc_status = "Error";
                // catchError(mensajeError, doc_status);
            }

            return tokenResponse;
        }

        function WSInvoicing() {

            // var _url = 'https://ose-gw1.efact.pe:443/api-efact-ose/v1/document/';
            var _url = URL_WS + 'v1/document/';

            var soapHeaders = new Array();
            soapHeaders['Authorization'] = 'Bearer ' + TOKEN;
            soapHeaders['Accept'] = '*/*';
            var boundary = '--------------------------123456789012345678901234';
            soapHeaders['content-type'] = 'multipart/form-data; boundary=' + boundary;

            var fileObj = {
                name: 'file',
                value: file.load({
                    id: idcontenido[0]
                })
            };

            var bodyString = [];
            bodyString.push('--' + boundary);
            bodyString.push('Content-Disposition: form-data; name="' + fileObj.name + '"; filename="' + FileName + '.txt"');
            bodyString.push('Content-Type: text/plain');
            bodyString.push('');
            bodyString.push(fileObj.value.getContents());
            bodyString.push('--' + boundary + '--');
            bodyString.push('');

            bodyString = bodyString.join('\r\n');

            var documentRequest =
                https.post({
                    url: _url,
                    body: bodyString,
                    headers: soapHeaders
                });

            var authCode = documentRequest.code;
            var documentResponse = documentRequest.body;

            if (authCode == '200') {
                var _documentResponse = documentResponse.split('"description":"')[1];
                if (_documentResponse != null && _documentResponse != '') {
                    TICKET = _documentResponse.substring(0, _documentResponse.length - 2)
                }
            } else if (authCode == '400') {
                var _documentResponse = documentResponse.split('"error_description":"')[1];
                if (_documentResponse != null && _documentResponse != '') {
                    mensajeError = _documentResponse.substring(0, _documentResponse.length - 2)
                } else {
                    mensajeError = documentResponse;
                }
                doc_status = "Error";
            } else {
                mensajeError = documentResponse;
                doc_status = "Error";
                // catchError(mensajeError, doc_status);
            }

            return documentResponse;

        }

        function WSResponse() {

            // var aux_url = 'https://ose-gw1.efact.pe:443/api-efact-ose/v1/xml/' + TICKET;
            var aux_url = URL_WS + 'v1/xml/' + TICKET;

            var _soapHeaders = new Array();
            _soapHeaders['Authorization'] = 'Bearer ' + TOKEN;
            _soapHeaders['Accept'] = 'application/json';

            var documentReq =
                https.get({
                    url: aux_url,
                    headers: _soapHeaders
                });

            var authCode = documentReq.code;
            var documentResp = documentReq.body;

            if (authCode == '200') {
                documentResp = DecodificarBASE64(documentResp);
                // doc_status = 'Validado';
                exito = true;
            } else if (authCode == '202') {
                doc_status = "Procesando";
                mensajeError = 'El documento se encuentra en proceso de validación';
                exito = true;
                // catchError(mensajeError, doc_status);
            } else if (authCode == '404' || authCode == '412') {
                var _aux = documentResp.split('"description":"')[1];
                if (_aux != null && _aux != '') {
                    mensajeError = _aux.substring(0, _aux.length - 2)
                } else {
                    mensajeError = documentResp;
                }
                doc_status = "Error";
                // catchError(mensajeError, doc_status);
            } else {
                mensajeError = documentResp;
                doc_status = "Error";
                // catchError(mensajeError, doc_status);
            }

            return documentResp;
        }

        function WSRespCDR() {

            // var aux_url = 'https://ose-gw1.efact.pe:443/api-efact-ose/v1/xml/' + TICKET;
            var aux_url = URL_WS + 'v1/cdr/' + TICKET;

            var _soapHeaders = new Array();
            _soapHeaders['Authorization'] = 'Bearer ' + TOKEN;
            _soapHeaders['Accept'] = 'application/json';

            var documentReq =
                https.get({
                    url: aux_url,
                    headers: _soapHeaders
                });

            var authCode = documentReq.code;
            var documentResp = documentReq.body;

            if (authCode == '200') {
                documentResp = DecodificarBASE64(documentResp);
                // doc_status = 'Validado';
                exito = true;
            } else if (authCode == '202') {
                doc_status = "Procesando";
                mensajeError = 'El documento se encuentra en proceso de validación';
                exito = true;
                // catchError(mensajeError, doc_status);
            } else if (authCode == '404' || authCode == '412') {
                var _aux = documentResp.split('"description":"')[1];
                if (_aux != null && _aux != '') {
                    mensajeError = _aux.substring(0, _aux.length - 2)
                } else {
                    mensajeError = documentResp;
                }
                doc_status = "Error";
                // catchError(mensajeError, doc_status);
            } else {
                mensajeError = documentResp;
                doc_status = "Error";
                // catchError(mensajeError, doc_status);
            }

            return documentResp;
        }

        function WSDownloadPDF() {

            // var _url = 'https://ose-gw1.efact.pe:443/api-efact-ose/v1/pdf/' + TICKET;
            var _url = URL_WS + 'v1/pdf/' + TICKET;

            var soapHeaders = new Array();
            // soapHeaders['Content-Type'] = 'application/x-www-form-urlencoded';
            soapHeaders['Authorization'] = 'Bearer ' + TOKEN;
            soapHeaders['Accept'] = 'application/json';

            var pdfRequest =
                https.get({
                    url: _url,
                    headers: soapHeaders
                });

            var authCode = pdfRequest.code;
            var pdfResponse = pdfRequest.body;

            if (authCode == '200') {
                documentResp = DecodificarBASE64(pdfResponse);
                doc_status = 'Validado';
                mensajeError = 'Documento validado';
                exito_pdf = true;
            } else if (authCode == '202') {
                doc_status = "Validado";
                mensajeError = 'Documento validado con PDF en proceso';
            } else if (authCode == '404' || authCode == '412') {
                var _aux = pdfResponse.split('"description":"')[1];
                if (_aux != null && _aux != '') {
                    mensajeError = _aux.substring(0, _aux.length - 2)
                } else {
                    mensajeError = pdfResponse;
                }
                doc_status = "Error";
                // catchError(mensajeError, doc_status);
            } else {
                mensajeError = documentResp;
                doc_status = "Error";
            }

            return pdfResponse;
        }

        function FormatoYYYYMMDD(_fecha) {

            var f = format.parse({
                value: _fecha,
                type: format.Type.DATE
            });
            var d = f.getDate();
            var m = f.getMonth() + 1;
            var y = f.getFullYear();
            m = m + '';
            if (m.length == 1) {
                m = '0' + m;
            }
            d = d + '';
            if (d.length == 1) {
                d = '0' + d;
            }

            var fechaOrden = y + '-' + m + '-' + d;
            //fechaOrden = retornaValorFecha(fechaOrden);

            return fechaOrden;
        }

        function sendMail(WSAuthentication, WSInvoicing, WSResponse, WSRespCDR, WSDownloadPDF) {

            var currentuser = userId;
            var emailUser = userMail;

            var recEmp = search.lookupFields({
                type: search.Type.EMPLOYEE,
                id: currentuser,
                columns: 'firstname'
            });

            var nameUser = recEmp.firstname;
            var body = '';
            if (exito) {
                body += '<p>Este es un mensaje automático de NuFocus Latinoamerica.</p>';
                body += '<p>Se ha generado la ' + nameTypeDoc + ' <b>' + tranID + '</b> con Internal ID <b>' + internalId + '</b> y estado <b>' + doc_status + '</b>.</p>';
            } else {
                body += '<p>Este es un mensaje de error automático de NuFocus Latinoamerica .</p>';
                body += '<p>Se produjo un error al emitir la ' + nameTypeDoc + ' <b>' + tranID + '</b> con Internal ID <b>' + internalId + '</b> y estado <b>' + doc_status + '</b>.</p>';
                if (mensajeError != '') {
                    body += '<p>El error es el siguiente:</p>';
                    body += '<p>' + mensajeError + '</p>';
                }
            }

            var i = 1;

            if (WSAuthentication != null && WSAuthentication != '') {
                fileXML[i] = file.create({
                    name: "Response Authentication.txt",
                    fileType: file.Type.XMLDOC,
                    contents: WSAuthentication
                });
                i++;
            }

            if (WSInvoicing != null && WSInvoicing != '') {
                fileXML[i] = file.create({
                    name: "Response Invoicing.txt",
                    fileType: file.Type.PLAINTEXT,
                    contents: WSInvoicing
                });
                i++;
            }

            if (WSResponse != null && WSResponse != '') {

                if (id_receivedXML == null || id_receivedXML == '') {
                    fileXML[i] = file.create({
                        name: FileName + " - RECEIVE.xml",
                        // name: namereceived + ".txt",
                        fileType: file.Type.XMLDOC,
                        contents: WSResponse
                    });
                    fileXML[i].folder = id_print4;
                    idcontenido[1] = fileXML[i].save();
                    i++;
                } else {
                    fileXML[i] = file.load({
                        id: id_receivedXML
                    });
                    nameReceivedXML = fileXML[i].name;
                    contentReceivedXML = fileXML[i].getContents();
                    idcontenido[1] = fileXML[i].save();

                    if (contentReceivedXML != WSResponse) {
                        fileXML[i] = file.create({
                            name: nameReceivedXML,
                            fileType: file.Type.XMLDOC,
                            contents: WSResponse,
                            folder: id_print4
                        });
                        idcontenido[1] = fileXML[i].save();
                    }

                    if (nameReceivedXML != FileName + " - RECEIVE.xml") {
                        fileXML[i] = file.load({
                            id: idcontenido[1]
                        });
                        fileXML[i].name = FileName + " - RECEIVE.xml";
                        idcontenido[1] = fileXML[i].save();
                    }
                    i++;
                }
            }

            if (WSRespCDR != null && WSRespCDR != '') {

                if (id_receivedCDR == null || id_receivedCDR == '') {
                    fileXML[i] = file.create({
                        name: FileName + " - CDR.xml",
                        // name: namereceived + ".txt",
                        fileType: file.Type.XMLDOC,
                        contents: WSRespCDR
                    });
                    fileXML[i].folder = id_print4;
                    idcontenido[2] = fileXML[i].save();
                    i++;
                } else {
                    fileXML[i] = file.load({
                        id: id_receivedCDR
                    });
                    nameReceivedCDR = fileXML[i].name;
                    contentReceivedCDR = fileXML[i].getContents();
                    idcontenido[2] = fileXML[i].save();

                    if (contentReceivedCDR != WSRespCDR) {
                        fileXML[i] = file.create({
                            name: nameReceivedCDR,
                            fileType: file.Type.XMLDOC,
                            contents: WSRespCDR,
                            folder: id_print4
                        });
                        idcontenido[2] = fileXML[i].save();
                    }

                    if (nameReceivedCDR != FileName + " - CDR.xml") {
                        fileXML[i] = file.load({
                            id: idcontenido[2]
                        });
                        fileXML[i].name = FileName + " - CDR.xml";
                        idcontenido[2] = fileXML[i].save();
                    }
                    i++;
                }
            }

            if (WSDownloadPDF != null && WSDownloadPDF != '') {

                // var namepdf = FileName + ' - ' + internalId;
                var namepdf = FileName;

                if (exito_pdf) {

                    fileXML[i] = file.create({
                        name: namepdf + ".pdf",
                        fileType: file.Type.PDF,
                        contents: WSDownloadPDF
                    });

                    fileXML[i].folder = id_print4;
                    idcontenido[3] = fileXML[i].save();

                } else {
                    namepdf = 'ResponsePDF';
                    fileXML[i] = file.create({
                        name: namepdf + ".xml",
                        fileType: file.Type.XMLDOC,
                        contents: WSDownloadPDF
                    });
                }
            }

            var subject = '';
            if (exito) {
                subject = EMIS_NAME + " - " + nameTypeDoc + " PE " + tranID + ": " + doc_status;
            } else {
                subject = EMIS_NAME + " - " + nameTypeDoc + " PE " + tranID + ": Error";
            }

            if (COPIED_EMPLOYEE != '') {
                email.send({
                    author: currentuser,
                    recipients: [emailUser, COPIED_EMPLOYEE],
                    subject: subject,
                    // body: string_test,
                    body: body,
                    attachments: fileXML
                });
            } else {
                email.send({
                    author: currentuser,
                    recipients: emailUser,
                    subject: subject,
                    // body: string_test,
                    body: body,
                    attachments: fileXML
                });
            }
        }

        function printPDFandXML(_internalId) {

            var output = url.resolveScript({
                scriptId: 'customscript_ns_ei_print_filecab_stlt',
                deploymentId: 'customdeploy_ns_ei_print_filecab_stlt',
                returnExternalUrl: false,
            });

            output1 = output.split('&compid')[0] + '&idcontenido=' + idcontenido[0];

            if (idcontenido[1] != null && idcontenido[1] != '' && idcontenido[1] != 'undefined') {
                output2 = output.split('&compid')[0] + '&idcontenido=' + idcontenido[1];
            }

            if (idcontenido[2] != null && idcontenido[2] != '' && idcontenido[2] != 'undefined') {
                output3 = output.split('&compid')[0] + '&idcontenido=' + idcontenido[2];
            }

            if (idcontenido[3] != null && idcontenido[2] != '' && idcontenido[3] != 'undefined') {
                output4 = output.split('&compid')[0] + '&idcontenido=' + idcontenido[3];
            }
        }

        function search_folder() {

            var busquedafolder = search.create({
                type: 'folder',
                columns: ['internalid', 'name'],
                filters: [
                    ['name', 'is', 'NuSuite']
                ]
            });

            var ResultSet = busquedafolder.run().getRange(0, 100);
            var SubOf = '';
            if (ResultSet == null || ResultSet.length == 0) {
                SubOf = record.create({
                    type: 'folder'
                });
                SubOf.setValue('name', 'NuSuite');
            } else {
                SubOf = record.load({
                    type: 'folder',
                    id: ResultSet[0].id
                });
            }
            var id_print1 = SubOf.save();
            //var id_print1 = 760409;

            //var subsidixmlpdf = 'XML and PDF ' + initialCountry;
            var subsidixmlpdf = 'XML and PDF PE';
            var id_print3 = Consult_folder(subsidixmlpdf, id_print1);
            //var id_print3 = 760410;
            if (subsi) {
                id_print4 = Consult_folder(subsiTransactext, id_print3);
                //id_print4 = 760411;
            } else {
                id_print4 = Consult_folder('Parent Company', id_print3);
            }
        }

        function Consult_folder(name_folder, parent_folder) {

            var busfolder = search.create({
                type: 'folder',
                columns: ['internalid', 'name'],
                filters: [
                    ['name', 'is', name_folder], 'and', ['parent', 'is', parent_folder]
                ]
            });
            resultado_busqueda = busfolder.run().getRange(0, 100);

            var subof2 = '';
            if (resultado_busqueda == null || resultado_busqueda.length == 0) {
                subof2 = record.create({
                    type: 'folder'
                });
                subof2.setValue('name', name_folder);
                subof2.setValue('parent', parent_folder);
            } else {
                subof2 = record.load({
                    type: 'folder',
                    id: resultado_busqueda[0].id
                });
            }
            var id_folder = subof2.save();

            return id_folder;
        }

        function DecodificarBASE64(stringInput) {

            var hexEncodedString = encode.convert({
                string: stringInput,
                inputEncoding: encode.Encoding.BASE_64,
                outputEncoding: encode.Encoding.UTF_8
            });

            return hexEncodedString;

        }

        function sleep(milliseconds) {
            var start = new Date().getTime();
            for (var i = 0; i < 1e7; i++) {
                if ((new Date().getTime() - start) > milliseconds) {
                    break;
                }
            }
        }

        function catchError(p_msg, p_status) {
            logError(p_status, p_msg);
            result.success = false;
            result.message = p_msg;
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

        function number_rounding(num, dec) {
            return parseFloat(Math.round(num * Math.pow(10, dec)) / Math.pow(10, dec)).toFixed(dec);
        }

        function logError(doc_status, resp) {
            var logRecord = record.create({
                type: 'customrecord_ns_ei_log_documents'
            });
            logRecord.setValue('custrecord_ns_ei_log_rel_trans', internalId);
            logRecord.setValue('custrecord_ns_ei_log_subsidiary', subsiTransac);
            logRecord.setValue('custrecord_ns_ei_log_employee', userId);
            logRecord.setValue('custrecord_ns_ei_log_status', doc_status);
            logRecord.setValue('custrecord_ns_ei_log_response', resp.substring(0, 4000));
            logRecord.save();
        }

        function logStatus(_status, _internalId) {
            // log.error("_status", _status);
            // log.error("_internalId", _internalId);

            var busqEIStatus = search.create({
                type: 'customrecord_ns_ei_document_status',
                columns: ['custrecord_ns_ei_ds_doc', 'custrecord_ns_ei_ds_doc_status'],
                filters: [
                    ['custrecord_ns_ei_ds_doc', 'anyof', _internalId]
                ]
            });
            var resultEIStatus = busqEIStatus.run().getRange(0, 1000);

            var statusRecord;
            if (resultEIStatus == null || resultEIStatus.length == 0) {
                statusRecord = record.create({
                    type: 'customrecord_ns_ei_document_status'
                });
                statusRecord.setValue('custrecord_ns_ei_ds_doc', _internalId);
            } else {
                statusRecord = record.load({
                    type: 'customrecord_ns_ei_document_status',
                    id: resultEIStatus[0].id
                });
            }
            statusRecord.setValue('custrecord_ns_ei_ds_doc_status', _status);
            statusRecord.save();

        }

        return {
            send: send
        };
    });