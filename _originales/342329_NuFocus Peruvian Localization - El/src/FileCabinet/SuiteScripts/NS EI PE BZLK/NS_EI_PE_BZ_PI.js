/**
 * @NApiVersion 2.x
 * @NScriptType plugintypeimpl
 * @NModuleScope Public
 */
define(["N/record", "N/runtime", "N/file", "N/email", "N/encode", "N/search", "N/format", "N/config", "N/http", "N/https", "N/url", "../NS EI Common Scripts/NS_AMOUNT_TO_WORDS.js"],
    function (record, runtime, file, email, encode, search, format, config, http, https, url, lbry_amountword) {

        var userId = '';
        var userMail = '';
        var internalId = '';
        var tranID = '';
        var xmlEnvio = '';
        var rec = '';
        var installmentcount = '';
        //var filter_term = '';
        var idcontenido = new Array();
        var id_printXML = '';
        /*var id_receivedXML = '';
        var id_receivedCDR = '';*/
        //var id_print4 = '';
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
        var TIPO_OPERACION = '';
        var FECHA_EMIS = '';
        var FECHA_EMIS_REF = '';
        var FECHA_VENC = '';
        var FECHA_TRAS = '';
        var NUMERO_DOC = '';
        var HORA = '';
        var NUMERO_DOC_REF = '';
        var TIPO_DOC = '';
        var MOTIVO_REF = '';
        var TIPO_DOC_REF = '';
        var CANT_LINEAS_DOC = '';
        var EMIS_NAME = '';
        var EMIS_CODIGO_UBIGEO = '';
        var EMIS_DIRECCION = '';
        var EMIS_DEPARTAMENTO = '';
        var EMIS_PROVINCIA = '';
        var EMIS_DISTRITO = '';
        var EMIS_CODIGO_PAIS = 'PE';
        var EMIS_RUC = '';
        //var CODIGO_PAIS = '';
        var REC_RUC = '-';
        var REC_NAME = '';
        var REC_CODIGO_UBIGEO = '';
        var REC_DIRECCION = '';
        var REC_DEPARTAMENTO = '';
        var REC_PROVINCIA = '';
        var REC_DISTRITO = '';
        var REC_CODIGO_PAIS = '';
        var REC_DOC_TYPE = '';
        var SERIENUMBEROBAJA = '';
        //el codigo no es el correcto
        var REC_CODIGO_PAIS = 'PE';
        var SOURCE_CODIGO_UBIGEO = '';
        var SOURCE_DIRECCION = '';
        var SOURCE_DEPARTAMENTO = '';
        var SOURCE_PROVINCIA = '';
        var SOURCE_DISTRITO = '';
        var OPER_EXONERADAS = '';
        var OPER_EXPOR = '';
        var OPER_INAFECTAS = '';
        var PORCENT_GRAV = 0;
        var OPER_GRAVADAS = '';
        var OPER_GRATUITAS = '';
        var TOTAL_ANTICIPO = '';
        var BASE_ANTICIPO = '';
        var ACUMULADO_tax_total = 0;
        var SUMTAX_OPGRAT = '';
        var TOTAL_COMPROBANTE = 0;
        var TOTAL_PVENTA = 0;
        var CANT_ANTICIPOS = '';
        var URL_WS = '';
        var USER = '';
        var PASSWORD = '';
        var COPIED_EMPLOYEE = '';
        var FOLDER_ID = '';
        var string_test = '';
        var GLOBAL_AB_DSCT = '';
        var GLOBAL_NOTAB_DSCT = '';
        var TOTAL_VVENTA = 0;
        var TOTAL_AB_DSCT = '';
        var TOTAL_NOTAB_DSCT = '';
        var BASE_DSCT_GLOBAL = '';
        var BASE_DSCT_GLOBAL_NOTAB = '';
        var PRCT_DSCT_GLOBAL = '';
        var PRCT_DSCT_GLOBAL_NOTAB = '';
        var arr_disct = [];
        var flag_correc = false;
        var currencyTxt = '';
        var subsiTransac = '';
        var TOTAL_GRAVADAS = 0;
        var _xmlFileSignUrl = '';
        var _pdfFileUrl = '';
        var _xmlFileSunatUrl = '';
        //Se Agrego Linea (06/08/2022)
        var TOTAL_IMPUESTOS = 0;
        var otros_cargos = '';
        var BASE_RET = '';
        var isSuiteTax = '';
        //Cristian Ramirez 17/10/2024
        var EMAILCUS = '';
        //Luis Hilario 03/02/2025
        var PERCEPCION_VENTAS = 0;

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
                isSuiteTax = runtime.isFeatureInEffect({
                    feature: 'tax_overhauling'
                });
                doc_status = '';
                mensajeError = '';
                exito = false;
                exito_pdf = false;
                TICKET = '';
                flag_correc = false;
                currencyTxt = '';

                if (getTransactionFields()) {
                    //Cristian Ramirez 17/10/2024
                    EMAILCUS = getEmailEntity();
                    if (getLineFields()) {
                        if (getEnableFeatures()) {
                            if (getOtherFields(subsiTransac, subsi)) {
                                replaceTags();
                                //search_folder();
                                /*xmlEnvio = xmlEnvio.replace(/&amp;/gi, "Y");
                                xmlEnvio = xmlEnvio.replace(/&lt;/gi, "<");
                                xmlEnvio = xmlEnvio.replace(/&gt;/gi, ">");
                                xmlEnvio = xmlEnvio.replace(/"/gi, "");*/
                                createFiles(xmlEnvio);
                                var resultResponse = '';
                                var resultRespCDR = '';
                                var resultPDF = '';
                                var resultAuthentication = WSAuthentication();
                                TOKEN = resultAuthentication;
                                var resultInvoicing = '';
                                _xmlFileSignUrl = '';
                                _pdfFileUrl = '';
                                _xmlFileSunatUrl = '';
                                if (TOKEN != '') {
                                    resultInvoicing = WSInvoicing();
                                }

                                if (!exito) {
                                    result.success = false;
                                    result.message = mensajeError;
                                }

                                logError(doc_status, mensajeError);
                                logStatus(doc_status, internalId);
                                sendMail(resultAuthentication, resultInvoicing, _xmlFileSignUrl, _xmlFileSunatUrl);
                                output1 = '';
                                output2 = '';
                                output3 = '';
                                printPDFandXML(internalId);
                                //rec.setValue('custbody_ns_fe_ticket_id', TICKET);
                                rec.setValue('custbody_ns_printed_xml_request', output1);
                                rec.setValue('custbody_ns_printed_xml_response', _xmlFileSignUrl);
                                rec.setValue('custbody_ns_printed_cdr_response', _xmlFileSunatUrl);
                                rec.setValue('custbody_ns_printed_pdf', _pdfFileUrl);
                                rec.save();
                                /*sendMail('', '', '', '');
                                result.success = false;*/
                                //LUIS HILARIO -- 03/02/2025
                                PERCEPCION_VENTAS = rec.getValue('custbody_ns_pe_percepcion');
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

        //===================================================================
        //                      CÓDIGO ANTERIOR
        //===================================================================
        /*
        function getEnableFeatures() {

            var busqEnabFeat = search.create({
                type: 'customrecord_ns_ei_pe_enab_feat',
                columns: ['custrecord_ns_ei_pe_url_ws', 'custrecord_ns_ei_pe_user', 'custrecord_ns_ei_pe_password', 'custrecord_ns_ei_pe_emplo_copy',
                    'custrecord_ns_ei_pe_folder_id', 'custrecord_ns_ei_pe_url_ws_bz', 'custrecord_ns_ei_pe_user_bz', 'custrecord_ns_ei_pe_password_bz'],
                filters: [
                    ['custrecord_ns_ei_pe_subsidiary', 'anyof', subsiTransac]
                ]
            });
            var resultEnabFeat = busqEnabFeat.run().getRange(0, 10);

            if (resultEnabFeat != null && resultEnabFeat.length != 0) {
                var row = resultEnabFeat[0].columns;
                URL_WS = resultEnabFeat[0].getValue(row[5]);
                USER = resultEnabFeat[0].getValue(row[6]);
                PASSWORD = resultEnabFeat[0].getValue(row[7]);
                COPIED_EMPLOYEE = resultEnabFeat[0].getValue(row[3]);
                FOLDER_ID = resultEnabFeat[0].getValue(row[4]);

                if (URL_WS == null || URL_WS == '' || USER == null || USER == '' || PASSWORD == null || PASSWORD == '' || FOLDER_ID == null || FOLDER_ID == '') {
                    mensajeError = "The field 'NS EI PE URL WS' or 'NS EI PE User' or 'NS EI PE Password' or 'NS EI PE Folder ID' in 'NS EI PE Enable Features' is empty.";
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
        */

        //===================================================================
        //                  CÓDIGO ACTUALIZADO
        //===================================================================
        //
        //Se agregó 'custrecord_ns_is_percep_agent' en el array de columns en la búsqueda.
        //Se asignó el valor a la nueva variable PERCEP_AGENT con resultEnabFeat[0].getValue(row[8]);
        function getEnableFeatures() {

            var busqEnabFeat = search.create({
                type: 'customrecord_ns_ei_pe_enab_feat',
                columns: [
                    'custrecord_ns_ei_pe_url_ws', 
                    'custrecord_ns_ei_pe_user', 
                    'custrecord_ns_ei_pe_password', 
                    'custrecord_ns_ei_pe_emplo_copy',
                    'custrecord_ns_ei_pe_folder_id', 
                    'custrecord_ns_ei_pe_url_ws_bz', 
                    'custrecord_ns_ei_pe_user_bz', 
                    'custrecord_ns_ei_pe_password_bz'                    
                ],
                filters: [
                    ['custrecord_ns_ei_pe_subsidiary', 'anyof', subsiTransac]
                ]
            });
        
            var resultEnabFeat = busqEnabFeat.run().getRange(0, 10);
        
            if (resultEnabFeat != null && resultEnabFeat.length != 0) {
                var row = resultEnabFeat[0].columns;
                URL_WS = resultEnabFeat[0].getValue(row[5]);
                USER = resultEnabFeat[0].getValue(row[6]);
                PASSWORD = resultEnabFeat[0].getValue(row[7]);
                COPIED_EMPLOYEE = resultEnabFeat[0].getValue(row[3]);
                FOLDER_ID = resultEnabFeat[0].getValue(row[4]);
        
                if (URL_WS == null || URL_WS == '' || USER == null || USER == '' || PASSWORD == null || PASSWORD == '' || FOLDER_ID == null || FOLDER_ID == '') {
                    mensajeError = "The field 'NS EI PE URL WS' or 'NS EI PE User' or 'NS EI PE Password' or 'NS EI PE Folder ID' in 'NS EI PE Enable Features' is empty.";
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
            TOTAL_ANTICIPO = '';
            BASE_ANTICIPO = '';
            ACUMULADO_tax_total = '';
          CUSTOMER_ID = '';
          TIPO_OPERACION = '';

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
            TIPO_OPERACION = rec.getValue('custbody_ns_pe_oper_type')

            CUSTOMER_ID = rec.getValue('entity');
            if (TIPO_OPERACION == 4){
              CUSTOMER_ID = rec.getValue('custbody_ns_end_user_1');
            }
          //log.error("TIPO_OPERACION",TIPO_OPERACION);  
          //log.error("CUSTOMER_ID",CUSTOMER_ID);
          
            FECHA_EMIS = FormatoYYYYMMDD(rec.getValue('trandate'));
            var nuevafecha = new Date();
            HORA = Horahhmmss(nuevafecha);
            installmentcount = rec.getValue('installmentcount');
            //filter_term = rec.getValue('terms');
            //FECHA_TRAS = FormatoYYYYMMDD(rec.getValue('custbody_ns_fech_traslado'));
            if (rec.getValue('custbody_ns_fech_traslado') != null && rec.getValue('custbody_ns_fech_traslado') != '') {
                FECHA_TRAS = FormatoYYYYMMDD(rec.getValue('custbody_ns_fech_traslado'));
            }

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
            MOTIVO_REF = rec.getValue('custbody_ns_pe_motivo');

            if (rec.getValue('duedate') != null && rec.getValue('duedate') != '') {
                FECHA_VENC = FormatoYYYYMMDD(rec.getValue('duedate'));
            } else if (TIPO_DOC == '07') {
                FECHA_VENC = FECHA_EMIS;
            }
            if (TIPO_DOC == '09' || TIPO_DOC == '10') {
                //Añadido Soledad 29/12/21

                if (rec.getValue('custbody_ns_pe_gr_serie_bj') != null || rec.getValue('custbody_ns_pe_gr_serie_bj') != '') {
                    var docserie_baja = rec.getValue('custbody_ns_pe_gr_serie_bj');
                    var docnumbbaja = rec.getValue('custbody_ns_pe_gr_numero_bj');
                    var pad2 = '00000000';
                    if (docnumbbaja == null) {
                        docnumbbaja = '0';
                    };
                    docnumbbaja = pad2.substring(0, pad2.length - docnumbbaja.length) + docnumbbaja;
                    SERIENUMBEROBAJA = docserie_baja + '-' + docnumbbaja;
                }
              var estadoGR = rec.getValue('shipstatus');
            if (estadoGR != 'C' ) {
                    mensajeError = "La Guia de Remision debe estar en estado Enviado/Shipped para que se envie electrónicamente";
                    doc_status = "Error";
                    catchError(mensajeError, doc_status);
                    return false;
                
                }
            }


            // TODO: limitar para que no entre itemship
            if ((TIPO_DOC == '08' || TIPO_DOC == '07') && (MOTIVO_REF != 13)) {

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
                FECHA_EMIS_REF = FormatoDDMMYYYY(rec.getValue('custbody_ns_doc_ref_date'));
            }

            if (rec_type == 'CustInvc' && (TIPO_DOC == '01' || TIPO_DOC == '03')) {
                var ANTICIPO_REL = '';
                /* Record NS - Reference Record */
                var busqrelRef = search.create({
                    type: 'customrecord_ns_ref_recod',
                    filters: [
                        ['custrecord_ns_related_tx', 'anyof', internalId]
                    ],
                    columns: ['custrecord_ns_ref_serie', 'custrecord_ns_ref_number', 'custrecord_ns_ref_amt', 'custrecord_ns_ref_date', 'custrecord_ns_ref_record', 'custrecord_ns_ref_tax_total', 'custrecord_ns_document_type.custrecord_ns_cod_tipo_documento']
                });

                var resultRef = busqrelRef.run().getRange(0, 1000);
                if (resultRef != null && resultRef.length != 0) {
                    CANT_ANTICIPOS = resultRef.length;
                    var anti_cont = 1;
                    for (var ii = 0; ii < resultRef.length; ii++) {
                        var VALOR_ANTICIPO = 0;
                        var FECHA_ANTICIPO = '';
                        var serie_aux = '';
                        var num_aux = '';
                        var row = resultRef[ii].columns;
                        var ref_document = resultRef[ii].getValue(row[4]);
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
                            if (resultRef[ii].getValue(row[6]) != null && resultRef[ii].getValue(row[6]) != '') {
                                if (resultRef[ii].getValue(row[6]) + '' == '01') {
                                    tipo_anticipo = '02';
                                } else if (resultRef[ii].getValue(row[6]) + '' == '03') {
                                    tipo_anticipo = '03';
                                }
                            }

                            //Venta Interna - Anticipo
                            // if (venta_val == '0102') {
                            if (resultRef[ii].getValue(row[0]) != null && resultRef[ii].getValue(row[0]) != '') {
                                serie_aux = resultRef[ii].getValue(row[0]);
                            }
                            if (resultRef[ii].getValue(row[1]) != null && resultRef[ii].getValue(row[1]) != '') {
                                num_aux = resultRef[ii].getValue(row[1]);
                            }
                            if (resultRef[ii].getValue(row[2]) != null && resultRef[ii].getValue(row[2]) != '') {
                                VALOR_ANTICIPO = resultRef[ii].getValue(row[2]);
                            }
                            if (resultRef[ii].getValue(row[3]) != null && resultRef[ii].getValue(row[3]) != '') {
                                FECHA_ANTICIPO = FormatoYYYYMMDD(resultRef[ii].getValue(row[3]));
                            }
                            if (resultRef[ii].getValue(row[5]) != null && resultRef[ii].getValue(row[5]) != '') {
                                tax_total = resultRef[ii].getValue(row[5]);
                                ACUMULADO_tax_total = Number(ACUMULADO_tax_total) + Math.abs(Number(tax_total));
                                //logError("prueba 2222", "aqui: " + ACUMULADO_tax_total);
                            }

                            var NUMDOC_ANTICIPO = serie_aux + '-' + num_aux;
                            TOTAL_ANTICIPO = Number(TOTAL_ANTICIPO) + Number(VALOR_ANTICIPO);
                            BASE_ANTICIPO = Number(BASE_ANTICIPO) + Number(VALOR_ANTICIPO) + Number(tax_total);

                            //ANTICIPO_REL += 'PEN,' + number_format(VALOR_ANTICIPO, 2) + ',' + tipo_anticipo + ',' + NUMDOC_ANTICIPO + ',' + FECHA_ANTICIPO + ',PREPAID_DOC';

                            ANTICIPO_REL += '<anticipo>'
                                + '\n\t<indicador>A</indicador>'
                                + '\n\t<numeroOrdenAnticipo>' + (anti_cont) + '</numeroOrdenAnticipo>'
                                + '\n\t<totalPrepagadoAnticipo>' + number_format(VALOR_ANTICIPO, 2) + '</totalPrepagadoAnticipo>'
                                + '\n\t<fechaPago>' + FECHA_ANTICIPO + '</fechaPago>'
                                + '\n\t<serieNumeroDocumentoAnticipo>' + NUMDOC_ANTICIPO + '</serieNumeroDocumentoAnticipo>'
                                + '\n\t<tipoDocumentoAnticipo>' + tipo_anticipo + '</tipoDocumentoAnticipo>'
                                + '\n\t<numeroDocumentoEmisorAnticipo>-EMIS_RUC-</numeroDocumentoEmisorAnticipo>'
                                + '\n\t<tipoDocumentoEmisorAnticipo>6</tipoDocumentoEmisorAnticipo>'
                                + '\n</anticipo>';
                            anti_cont++
                            if (ii != resultRef.length - 1) {
                                ANTICIPO_REL += '\n';
                                //ANTICIPO_REL = ANTICIPO_REL.replace('\t','');
                            }
                            // }
                        }
                    }
                }
                /*if (ANTICIPO_REL == '') {
                    ANTICIPO_REL = ',,,,,,,,,,,';
                }*/
                //xmlEnvio = xmlEnvio.replace("<ANTICIPO_REL/>", ANTICIPO_REL);
                xmlEnvio = xmlEnvio.replace("<anticipoTag/>", ANTICIPO_REL);
            }

            //TODO: Aqui podria pasar la funcion de getentity
            if (rec_type == 'ItemShip') {
                var arr_source = [];
                var locationId = rec.getValue('custbody_ns_pe_ubi_origen');
                arr_source = getLocationFields(locationId);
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
            /*id_receivedXML = rec.getValue('custbody_ns_printed_xml_response');
            id_receivedCDR = rec.getValue('custbody_ns_printed_cdr_response');*/
            if (id_printXML != '' && id_printXML != null) {
                id_printXML = id_printXML.split('&idcontenido=')[1];
            }

            /*if (id_receivedXML != '' && id_receivedXML != null) {
                id_receivedXML = id_receivedXML.split('&idcontenido=')[1];
            }
   
            if (id_receivedCDR != '' && id_receivedCDR != null) {
                id_receivedCDR = id_receivedCDR.split('&idcontenido=')[1];
            }*/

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
            OPER_EXPOR = '';
            //TOTAL_ANTICIPO = '';
            SUMTAX_OPGRAT = '';
            GLOBAL_AB_DSCT = '';
            GLOBAL_NOTAB_DSCT = '';
            TOTAL_AB_DSCT = '';
            TOTAL_NOTAB_DSCT = '';
            TOTAL_IMPUESTOS = 0;
            BASE_DSCT_GLOBAL = '';
            PRCT_DSCT_GLOBAL = '';
            PRCT_DSCT_GLOBAL_NOTAB = '';

            if (rec_type == 'ItemShip') {
                CANT_LINEAS_DOC = rec.getLineCount({
                    sublistId: 'item'
                });
            } else {

                var searchLineColumns = '';
                if (isSuiteTax) {
                    searchLineColumns = [search.createColumn({ name: "formulacurrency", formula: "ROUND({discountamount}/{exchangerate}, 2)" }),
                    search.createColumn({ name: "taxcode", join: "taxDetail" }), "line", search.createColumn({ name: "formulacurrency", formula: "{fxamount}" }),
                        "item", "custcol_ns_ispretax", search.createColumn({ name: "formulanumeric", formula: "{taxdetail.taxrate}*100" }), "quantity", "fxrate",
                    search.createColumn({ name: "type", join: "item" }), search.createColumn({ name: "custrecord_ns_afec_cod", join: "CUSTCOL_NS_AFEC_IGV" }),
                    search.createColumn({ name: "custrecordns_cod_trib", join: "CUSTCOL_NS_AFEC_IGV" }), "quantityuom", "custcol_ns_pe_bonus_item", "item", "item"]
                } else {
                    searchLineColumns = [search.createColumn({ name: "formulacurrency", formula: "ROUND({discountamount}/{exchangerate}, 2)" }), "taxcode", "line",
                    search.createColumn({ name: "formulacurrency", formula: "{fxamount}" }), search.createColumn({
                        name: "formulacurrency",
                        formula: "ROUND({grossamount}/{exchangerate}, 2)"
                    }), "custcol_ns_ispretax", search.createColumn({ name: "formulanumeric", formula: "{taxitem.rate}" }),
                        "quantity", "fxrate", "itemtype", search.createColumn({ name: "custrecord_ns_afec_cod", join: "custcol_ns_afec_igv" }),
                    search.createColumn({ name: "custrecordns_cod_trib", join: "custcol_ns_afec_igv" }), "quantityuom", "custcol_ns_pe_bonus_item", "item", "item"]
                }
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
                        /*["formulatext: {grossamount}", "isnot", "0"],
                        "AND",*/
                        ["cogs", "is", "F"],
                        "AND",
                        ["customgl", "is", "F"],
                        "AND",
                        ["transactiondiscount", "is", "F"]
                    ],
                    // TODO: Columnas a currency
                    columns: searchLineColumns
                });

                var searchResultCount = transactionSearchObj.run().getRange(0, 1000);
                if (searchResultCount != null && searchResultCount.length != 0) {
                    var lines_numb = 0;

                    for (var i = 0; i < searchResultCount.length; i++) {
                        var row = searchResultCount[i].columns;
                        // TODO: Validar cuando no hayan descuentos
                        if (searchResultCount[i].getValue(row[4]) != 0 || isSuiteTax) {
                            var itemtype = searchResultCount[i].getValue(row[9]);
                            if (itemtype == 'Discount' || itemtype == 'Payment' || itemtype == 'OthCharge' || itemtype == 'Group' || itemtype == 'EndGroup') {
                                continue;
                            } else if (itemtype == 'Subtotal') {

                                if (TIPO_DOC != '07') {
                                    var iter_glob = Number(i + 1);
                                    var is_pretax = searchResultCount[iter_glob].getValue(row[5]);
                                    if (!is_pretax) {
                                        GLOBAL_AB_DSCT = Math.abs(Number(searchResultCount[iter_glob].getValue(row[3])));
                                        BASE_DSCT_GLOBAL = number_format(searchResultCount[i].getValue(row[3]), 2);
                                        if (searchResultCount[iter_glob].getValue(row[8])) {
                                            var aux_dsct_is_pretax = searchResultCount[iter_glob].getValue(row[8]);
                                            if (searchResultCount[iter_glob].getValue(row[8]).indexOf('%') != -1) {
                                                aux_dsct_is_pretax = Number(searchResultCount[iter_glob].getValue(row[8]).split('%')[0]);
                                                PRCT_DSCT_GLOBAL = Math.abs(number_format((aux_dsct_is_pretax / 100), 5));
                                            } else {
                                              PRCT_DSCT_GLOBAL = Math.abs(number_format((aux_dsct_is_pretax / BASE_DSCT_GLOBAL), 5));
                                            }
                                        }
                                    } else {
                                        GLOBAL_NOTAB_DSCT = Math.abs(Number(searchResultCount[iter_glob].getValue(row[3])));
                                        TOTAL_NOTAB_DSCT = Number(TOTAL_NOTAB_DSCT) + Number(GLOBAL_NOTAB_DSCT);
                                        BASE_DSCT_GLOBAL_NOTAB = number_format(searchResultCount[i].getValue(row[3]), 2);
                                        if (searchResultCount[iter_glob].getValue(row[8])) {
                                            var aux_dsct_isnot_pretax = searchResultCount[iter_glob].getValue(row[8]);
                                            if (searchResultCount[iter_glob].getValue(row[8]).indexOf('%') != -1) {
                                                aux_dsct_isnot_pretax = Number(searchResultCount[iter_glob].getValue(row[8]).split('%')[0]);
                                              PRCT_DSCT_GLOBAL_NOTAB = Math.abs(number_format((aux_dsct_isnot_pretax / 100), 5));
                                            } else {
                                              PRCT_DSCT_GLOBAL_NOTAB = Math.abs(number_format((aux_dsct_isnot_pretax / BASE_DSCT_GLOBAL_NOTAB), 5));
                                            }
                                        }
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
                            var tax_rate = '';
                            var tax_code = '';
                            var item_quantity = '';
                            var item_rate = '';
                            var unit_val = '';
                            var itemCod = '';
                            var itemDescription = '';
                            var item_amount = '';
                            var Item_amount_tax = '';
                            var itemDesc ;
                            tax_rate = searchResultCount[i].getValue(row[6]);
                            tax_code = searchResultCount[i].getValue(row[1]);
                            item_quantity = Math.abs(searchResultCount[i].getValue(row[7]));
                            item_rate = searchResultCount[i].getValue(row[8]);
                            unit_val = Math.abs(searchResultCount[i].getValue(row[12]));
                            item_cod = searchResultCount[i].getText(row[15]);
                            if (itemtype == 'InvtPart' && Number(unit_val) > 0) {
                                if (Number(unit_val) > 0) {
                                    item_rate = Number(item_rate) * Number(item_quantity) / Number(unit_val);
                                    item_quantity = Number(unit_val);
                                }
                            }
                            item_amount = Number(item_rate * item_quantity);
                            item_amount = number_format(item_amount, 2);
                            Item_amount_tax = Number(item_rate * item_quantity);
                            var disc_fact_ab = '';
                            var disc_fact_notab = '';
                            var disc_amount_ab = '';
                            var disc_amount_notab = '';
                            var base_disc_ab = '';
                            var base_disc_notab = '';
                            if (i != searchResultCount.length - 1) {
                                var aux_i = Number(i + 1);
                                var lineDsctAmount = Math.abs(Number(searchResultCount[aux_i].getValue(row[3])));
                                var item_bonus_op = searchResultCount[i].getValue(row[13]);
                                if (searchResultCount[aux_i].getValue(row[9]) == 'Discount' && (!item_bonus_op || item_bonus_op == 'F') && TIPO_DOC != '07') {
                                    var itemdsct_type = searchResultCount[aux_i].getValue(row[5]);
                                    if (!itemdsct_type) {
                                        //es ab
                                        disc_amount_ab = lineDsctAmount;
                                        base_disc_ab = Number(item_amount);
                                        disc_fact_ab = Number(disc_amount_ab) / Number(base_disc_ab);
                                        TOTAL_AB_DSCT = Number(TOTAL_AB_DSCT) + Number(disc_amount_ab);
                                    } else {
                                        //es no ab
                                        disc_amount_notab = lineDsctAmount;
                                        base_disc_notab = Number(item_amount);
                                        disc_fact_notab = Number(disc_amount_notab) / Number(base_disc_notab);
                                        TOTAL_NOTAB_DSCT = Number(TOTAL_NOTAB_DSCT) + Number(disc_amount_notab);
                                    }
                                }
                                //TODO: Cambio Sole 22/09/2022 - Descuento en TTG
                                if (searchResultCount[aux_i].getValue(row[9]) == 'Discount' && rec.getValue('custbody_ns_pe_free_operation') && TIPO_DOC != '07') {
                                    var itemdsct_type = searchResultCount[aux_i].getValue(row[5]);
                                    if (!itemdsct_type) {
                                        //es ab
                                        disc_amount_ab = lineDsctAmount;
                                        base_disc_ab = Number(item_amount);
                                        disc_fact_ab = Number(disc_amount_ab) / Number(base_disc_ab);
                                        TOTAL_AB_DSCT = Number(TOTAL_AB_DSCT) + Number(disc_amount_ab);
                                    } else {
                                        //es no ab
                                        disc_amount_notab = lineDsctAmount;
                                        base_disc_notab = Number(item_amount);
                                        disc_fact_notab = Number(disc_amount_notab) / Number(base_disc_notab);
                                        TOTAL_NOTAB_DSCT = Number(TOTAL_NOTAB_DSCT) + Number(disc_amount_notab);
                                    }
                                }
                                //Termina: Cambio Sole 22/09/2022 - Descuento en TTG
                            }
                            var VVENTA_ITEM = Number(item_amount) - Number(disc_amount_ab);
                            //TODO: Cambio Sole 22/09/2021
                            //var aux_VVENTA_ITEM = Number(item_rate * item_quantity) - Number(disc_amount_ab);
                            var aux_VVENTA_ITEM = VVENTA_ITEM;

                            //14122021. Segun el excel de bizlinks deberia ser asi pero se cambiará segun las observaciones de erik.
                            /*if (searchResultCount[i].getValue(row[13])) {
                                xmlEnvio = xmlEnvio.replace("-VVENTA_ITEM-", number_format(0, 2));
                            } else {*/
                            xmlEnvio = xmlEnvio.replace("-VVENTA_ITEM-", number_format(VVENTA_ITEM, 2));
                            xmlEnvio = xmlEnvio.replace("-COD_ITEM-", item_cod);
                            //}
                            xmlEnvio = xmlEnvio.replace("-VVENTA_ITEM-", number_format(VVENTA_ITEM, 2));
                            //Cambio 19102021
                            /*if (TIPO_DOC == '01' && rec.getValue('custbody_ns_pe_free_operation')) {
                                xmlEnvio = xmlEnvio.replace("-VVENTA_ITEM-", number_format(VVENTA_ITEM, 2));
                            }*/
                            xmlEnvio = xmlEnvio.replace("-ITEM_AB_DSCT-", number_format(disc_amount_ab, 2));
                            xmlEnvio = xmlEnvio.replace("-ITEM_NOTAB_DSCT-", number_format(disc_amount_notab, 2));
                            xmlEnvio = xmlEnvio.replace("-ITEM_FACT_AB_DSCT-", number_format(disc_fact_ab, 5));
                            //xmlEnvio = xmlEnvio.replace("-ITEM_FACT_AB_DSCT-", number_format(disc_fact_ab, 2));
                            xmlEnvio = xmlEnvio.replace("-ITEM_BASE_AB_DSCT-", number_format(base_disc_ab, 2));
                            xmlEnvio = xmlEnvio.replace("-ITEM_BASE_NOTAB_DSCT-", number_format(base_disc_notab, 2));
                            xmlEnvio = xmlEnvio.replace("-ITEM_FACT_NOTAB_DSCT-", number_format(disc_fact_notab, 5));
                            //xmlEnvio = xmlEnvio.replace("-ITEM_FACT_NOTAB_DSCT-", number_format(disc_fact_notab, 2));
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

                                var flag_grav = false;
                                var TTAX_ITEM = 0;
                                // Agregando nueva variable MB 15/10/2024
                                var TTAX_ITEM_TOTAL = 0;
                                if (CODIGO_TRIBUTO == '1000' || (CODIGO_TRIBUTO == '9996' && ['11', '12', '13', '14', '15', '16'].indexOf(ns_afec_igv) != -1)) {
                                    //flag_grav = true;
                                    //TTAX_ITEM = Number(aux_VVENTA_ITEM * tax_rate) / 100;
                                    //Cambio 5Agos
                                    //TTAX_ITEM = number_rounding((aux_VVENTA_ITEM * tax_rate), 0) / 100;
                                    //Cambio Soledad 27/09 - Calculo de IGV NS Answer ID 66602
                                    //TTAX_ITEM = number_format(Number(item_amount * tax_rate)/100, 2) - number_format(Number(disc_amount_ab * tax_rate)/100, 2);
                                    //TTAX_ITEM = number_format(number_format(Number(Item_amount_tax) * (1 + (Number (tax_rate)/100)), 2) - Number(Item_amount_tax), 2) - number_format(number_format(Number(disc_amount_ab) * (1 + (Number (tax_rate)/100)), 2) - Number(disc_amount_ab), 2);
                                    //Cambio 01/12/22 Multiplicacion y decimales    
                                    TTAX_ITEM = number_format(number_format(Math.round((Number(Item_amount_tax) * (1 + (Number(tax_rate) / 100))) * 10000) / 10000, 2) - Number(Item_amount_tax), 2) - number_format(number_format(Math.round((Number(disc_amount_ab) * (1 + (Number(tax_rate) / 100))) * 10000) / 10000, 2) - Number(disc_amount_ab), 2);

                                    // MB 26/07/2024 [I]
                                    TTAX_ITEM_TOTAL = TTAX_ITEM;

                                    if (['11', '12', '13', '14', '15', '16'].indexOf(ns_afec_igv) != -1) {
                                      TTAX_ITEM_TOTAL = 0;
                                    }
                                    // MB 26/07/2024 [F]
                                  
                                    //log.error("Gross",number_format(Math.round((Number(Item_amount_tax) * (1 + (Number (tax_rate)/100))) * 10000) / 10000, 2));
                                    //log.error("GrossDiscount",number_format(Math.round((Number(disc_amount_ab) * (1 + (Number (tax_rate)/100))) * 10000) / 10000, 2));
                                    //log.error("RateDiscount",Number(disc_amount_ab));
                                    //log.error("GrosssinRedondeo", Math.round((Number(disc_amount_ab) * (1 + (Number(tax_rate) / 100))) * 10000) / 10000);
                                    //log.error("IGV", number_format(number_format(Math.round((Number(Item_amount_tax) * (1 + (Number(tax_rate) / 100))) * 10000) / 10000, 2) - Number(Item_amount_tax), 2));
                                    //log.error("IGVDiscount", number_format(number_format(Math.round((Number(disc_amount_ab) * (1 + (Number(tax_rate) / 100))) * 10000) / 10000, 2) - Number(disc_amount_ab), 2));
                                    //Termina Cambio Soledad 27/09 - Calculo de IGV NS Answer ID 66602
                                }
                                if (!rec.getValue('custbody_ns_pe_free_operation')) {
                                    TOTAL_IMPUESTOS += Number(TTAX_ITEM);
                                }
                                //TOTAL_IMPUESTOS += Number(TTAX_ITEM);
                                var TOTAL_LINE = Number(VVENTA_ITEM) + Number(TTAX_ITEM);
                                if (CODIGO_TRIBUTO != null && CODIGO_TRIBUTO != '') {
                                    calculateTaxes(CODIGO_TRIBUTO, aux_VVENTA_ITEM, tax_rate, flag_grav);
                                }

                                xmlEnvio = xmlEnvio.replace("-CODIGO_AFEC-", ns_afec_igv);

                                var PVENTA_ITEM = 0;
                                var VREF_UNIT = '';
                                var COD_VREF_UNIT = '';
                                //var ITEM_RATE = 0;
                                var ITEM_RATE = Number(item_rate);
                                //var VVENTA_ITEM_2 = VVENTA_ITEM;
                                if (CODIGO_TRIBUTO == '9996') {
                                    VREF_UNIT = Number(item_rate);
                                    COD_VREF_UNIT = '02';
                                    ITEM_RATE = 0;
                                    //VVENTA_ITEM_2 = 0;
                                } else {
                                    PVENTA_ITEM = (Number(VVENTA_ITEM) + Number(TOTAL_ITEM) - Number(disc_amount_notab)) / Number(item_quantity);
                                    //ITEM_RATE = Number(item_rate);
                                }
                                //xmlEnvio = xmlEnvio.replace("-VVENTA_ITEM_2-", number_format(VVENTA_ITEM_2, 2));
                                xmlEnvio = xmlEnvio.replace("-PVENTA_ITEM-", number_format(PVENTA_ITEM, 2));
                                //xmlEnvio = xmlEnvio.replace("-PVENTA_ITEM-", number_format(PVENTA_ITEM, 2));
                                if (Number(VREF_UNIT) > 0) {
                                    xmlEnvio = xmlEnvio.replace("-VREF_UNIT-", number_format(VREF_UNIT, 10));
                                    xmlEnvio = xmlEnvio.replace("-COD_VREF_UNIT-", COD_VREF_UNIT);
                                }
                                xmlEnvio = xmlEnvio.replace("-TTAX_ITEM-", number_format(TTAX_ITEM, 3));
                                // MB 15/10/2024 [I]  
                                //xmlEnvio = xmlEnvio.replace("-TTAX_ITEM-", number_format(TTAX_ITEM, 3));
                                xmlEnvio = xmlEnvio.replace("-TTAX_ITEM_TOTAL-", number_format(TTAX_ITEM_TOTAL, 3));
                                // MB 15/10/2024 [F]  
                                xmlEnvio = xmlEnvio.replace("-TOTAL_LINE-", number_format(TOTAL_LINE, 2));
                                xmlEnvio = xmlEnvio.replace("-ITEM_RATE-", number_format(ITEM_RATE, 10));
                                //xmlEnvio = xmlEnvio.replace("-ITEM_AMOUNT-", number_format(ITEM_AMOUNT, 2));
                                xmlEnvio = xmlEnvio.replace("-ITEM_RATE_TAX-", number_format(Number(number_format(tax_rate, 2)) + Number(number_format(ITEM_RATE, 2)), 2));

                            } else {
                                mensajeError = "The value of the field 'TAX CODE' was not selected in the transaction.";
                                doc_status = "Error";
                                catchError(mensajeError, doc_status);
                                return false;
                            }

                            /*xmlEnvio = xmlEnvio.replace("<importeDescuento></importeDescuento>", "");
                            xmlEnvio = xmlEnvio.replace("<importeDescuentoNoAfecto></importeDescuentoNoAfecto>", "");
                            xmlEnvio = xmlEnvio.replace("<importeBaseDescuento></importeBaseDescuento>", "");
                            xmlEnvio = xmlEnvio.replace("<importeBaseDescuentoNoAfecto></importeBaseDescuentoNoAfecto>", "");
                            xmlEnvio = xmlEnvio.replace("<factorDescuento></factorDescuento>", "");
                            xmlEnvio = xmlEnvio.replace("<factorDescuentoNoAfecto></factorDescuentoNoAfecto>", "");*/
                        }
                    }
                    CANT_LINEAS_DOC = lines_numb;
                    // TOTAL_PVENTA = number_rounding(TOTAL_PVENTA, 2);
                }
            }

            return true;

        }

        function calculateTaxes(cod_trib, valor_venta, percent, flag_grav) {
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
                    break;
                case '9996':
                    if (flag_grav) {
                        PORCENT_GRAV = percent;
                        OPER_GRAVADAS = Number(OPER_GRAVADAS) + Number(valor_venta);
                    }
                    OPER_GRATUITAS = Number(OPER_GRATUITAS) + Number(valor_venta);
                    break;
                case '9995':
                    OPER_EXPOR = Number(OPER_EXPOR) + Number(valor_venta);
                    break;
            }
        }

        function getLocationFields(location_id) {

            var col_locadd = ['address.custrecord_ns_pe_codubigeo', 'address.address1',
                'address.state', 'address.city', 'address.address3', 'address.country'
            ];

            var busqLocation = search.create({
                type: 'location',
                columns: col_locadd,
                filters: [
                    ["internalid", "anyof", location_id]
                ]
            });
            var busqLocation_id = busqLocation.run().getRange(0, 10);

            // TODO: Falta agregar validacion en caso esten vacios
            if (busqLocation_id != null && busqLocation_id.length != 0) {
                row = busqLocation_id[0].columns;
                var codigo_ubigeo = busqLocation_id[0].getValue(row[0]);
                var direccion = busqLocation_id[0].getValue(row[1]);
                var departamento = busqLocation_id[0].getText(row[2]);
                var provincia = busqLocation_id[0].getText(row[3]);
                var distrito = busqLocation_id[0].getText(row[4]);
            }  /*
          // TODO: Falta agregar validacion en caso esten vacios
            var codigo_ubigeo = busqLocation["address.custrecord_ns_pe_codubigeo"];
            var direccion = busqLocation["address.address1"];
            var departamento = busqLocation["address.state"];
            var provincia = busqLocation["address.city"];
            var distrito = busqLocation["address.address3"];*/

            return arr_address = [true, codigo_ubigeo, direccion, departamento, provincia, distrito];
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
                EMIS_RUC = !isSuiteTax ? busqAddressEmis["taxidnum"] : "";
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
                EMIS_RUC = !isSuiteTax ? configCompany.getValue('employerid') : "";
                var add_info = configCompany.getSubrecord({
                    fieldId: 'mainaddress'
                })
                EMIS_CODIGO_UBIGEO = add_info.getValue('custrecord_ns_pe_codubigeo');
                EMIS_DIRECCION = add_info.getValue('addr1');
                EMIS_DEPARTAMENTO = add_info.getValue('state');
                EMIS_PROVINCIA = add_info.getValue('city');
                EMIS_DISTRITO = add_info.getValue('addr3');
            }

            if (isSuiteTax) {
                if (rec_type == 'CustInvc' || rec_type == 'CustCred'){
                EMIS_RUC = rec.getText('subsidiarytaxregnum');
                if (EMIS_RUC != '' && EMIS_RUC != null) {
                    EMIS_RUC = EMIS_RUC.split(" ")[0];
                }
              } else {
                var busqRUCSubsi = search.lookupFields({
                    type: 'subsidiary',
                    id: _subsiTransac,
                    columns: 'taxregistrationnumber'
                });
                EMIS_RUC = busqRUCSubsi["taxregistrationnumber"];
              }
            }
            var entityId = '';
            var busqEntity = '';
            REC_RUC = "-";
            //log.error ("REC_RUC 1", REC_RUC);
          if (rec.getValue('ordertype') != 'TrnfrOrd'){
                entityId = rec.getValue('entity');
            if (rec.getValue('custbody_ns_end_user_1')) {
                entityId = rec.getValue('custbody_ns_end_user_1');
            } else if (rec.getValue('custbody_ns_end_user_2')) {
                entityId = rec.getValue('custbody_ns_end_user_2');
            } else if (isSuiteTax) {
                REC_RUC = rec.getText('entitytaxregnum');
            }

            var entityColumn = isSuiteTax ? ['defaulttaxreg'] : ['vatregnumber'];
            entityColumn.push('isperson', 'companyname', 'firstname', 'lastname');
            
                busqEntity = search.lookupFields({
                type: 'customer',
                id: entityId,
                columns: entityColumn
            });
                //log.error ("entitytaxregnum",rec.getText('entitytaxregnum'))
                //log.error ("REC_RUC 2", REC_RUC);
            if (REC_RUC == "-") {
                REC_RUC = isSuiteTax ? busqEntity["defaulttaxreg"] : busqEntity["vatregnumber"];
            }

            REC_NAME = !busqEntity["isperson"] ? busqEntity["companyname"] : busqEntity["firstname"] + " " + busqEntity["lastname"];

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
            }
      

            var col_txnadd = '';

            if (rec_type == 'ItemShip' && rec.getValue('ordertype') == 'TrnfrOrd') {
                var locationId = rec.getValue('transferlocation');
                var arr_source = getLocationFields(locationId);
                if (arr_source[0] != false) {
                    REC_CODIGO_UBIGEO = arr_source[1];
                    REC_DIRECCION = arr_source[2];
                }
            } else {
                if (rec_type == 'CustInvc' || rec_type == 'CustCred') {
                    col_txnadd = ['billingAddress.custrecord_ns_pe_codubigeo', 'billingAddress.address1',
                        'billingAddress.state', 'billingAddress.city', 'billingAddress.address3', 'billingAddress.country'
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

                var tipoOperacion = xmlEnvio.split('tipoOperacion>')[1];
                if (tipoOperacion != null && tipoOperacion != '') {
                    tipoOperacion = tipoOperacion.substring(0, tipoOperacion.length - 2);
                }

                if (resultAddress != null && resultAddress.length != 0) {
                    row = resultAddress[0].columns;
                    REC_CODIGO_UBIGEO = resultAddress[0].getValue(row[0]);
                    REC_DIRECCION = resultAddress[0].getValue(row[1]);
                    REC_DEPARTAMENTO = resultAddress[0].getValue(row[2]);
                    REC_PROVINCIA = resultAddress[0].getValue(row[3]);
                    REC_DISTRITO = resultAddress[0].getValue(row[4]);
                    REC_CODIGO_PAIS = 'PE';
                }

                if (['0200', '0201', '0203', '0204', '0205', '0206', '0207', '0208'].indexOf(tipoOperacion) == -1 && (REC_DIRECCION == '' || REC_DIRECCION == null)) {
                    mensajeError = "Check that the mandatory fields have been entered in the corresponding Customer's Address form and re-select the updated address from the 'Billing' tab in the transaction.";
                    doc_status = "Error";
                    catchError(mensajeError, doc_status);
                    return false;
                } else if (['0200', '0201', '0203', '0204', '0205', '0206', '0207', '0208', ''].indexOf(tipoOperacion) != -1) {
                    REC_CODIGO_UBIGEO = '';
                    REC_DIRECCION = resultAddress[0].getValue(row[1]);
                    REC_DEPARTAMENTO = '';
                    REC_PROVINCIA = '';
                    REC_DISTRITO = '';
                }
            }

            return true;
        }

        function replaceTags() {

            xmlEnvio = xmlEnvio.replace(/-FECHA_EMIS-/gi, FECHA_EMIS);
            xmlEnvio = xmlEnvio.replace("-FECHA_EMIS_REF-", FECHA_EMIS_REF);
            xmlEnvio = xmlEnvio.replace("-HORA-", HORA);
            xmlEnvio = xmlEnvio.replace(/-FECHA_TRAS-/gi, FECHA_TRAS);
            xmlEnvio = xmlEnvio.replace("-FECHA_VENC-", FECHA_VENC);
            xmlEnvio = xmlEnvio.replace("-NUMERO_DOC-", NUMERO_DOC);
            xmlEnvio = xmlEnvio.replace("-NUMERO_DOC_REF-", NUMERO_DOC_REF);
            xmlEnvio = xmlEnvio.replace("-NUMERO_DOC_REF_ADIC-", NUMERO_DOC_REF);
            xmlEnvio = xmlEnvio.replace("-SERIENUMBEROBAJA-", SERIENUMBEROBAJA);
            xmlEnvio = xmlEnvio.replace("-TIPO_DOC-", TIPO_DOC);
            xmlEnvio = xmlEnvio.replace("-TIPO_DOC_REF-", TIPO_DOC_REF);
            xmlEnvio = xmlEnvio.replace("-CANT_LINEAS_DOC-", CANT_LINEAS_DOC);
            xmlEnvio = xmlEnvio.replace(/-EMIS_NAME-/gi, EMIS_NAME);
            xmlEnvio = xmlEnvio.replace(/-EMIS_RUC-/gi, EMIS_RUC);
            //Cristian Ramirez 17/10/2024
            xmlEnvio = xmlEnvio.replace("-EMAILCUS-", EMAILCUS);
            ////Fin cambio
            xmlEnvio = xmlEnvio.replace("-REC_RUC-", REC_RUC);
            xmlEnvio = xmlEnvio.replace("-REC_NAME-", REC_NAME.replace("&","&amp;"));
            xmlEnvio = xmlEnvio.replace("-EMIS_CODIGO_UBIGEO-", EMIS_CODIGO_UBIGEO);
            xmlEnvio = xmlEnvio.replace("-EMIS_DIRECCION-", EMIS_DIRECCION);
            xmlEnvio = xmlEnvio.replace("-EMIS_DEPARTAMENTO-", EMIS_DEPARTAMENTO);
            xmlEnvio = xmlEnvio.replace("-EMIS_PROVINCIA-", EMIS_PROVINCIA);
            xmlEnvio = xmlEnvio.replace("-EMIS_DISTRITO-", EMIS_DISTRITO);
            xmlEnvio = xmlEnvio.replace("-EMIS_CODIGO_PAIS-", EMIS_CODIGO_PAIS);
            xmlEnvio = xmlEnvio.replace(/-REC_CODIGO_UBIGEO-/gi, REC_CODIGO_UBIGEO);
            xmlEnvio = xmlEnvio.replace(/-REC_DIRECCION-/gi, REC_DIRECCION);
            xmlEnvio = xmlEnvio.replace(/-REC_DEPARTAMENTO-/gi, REC_DEPARTAMENTO);
            xmlEnvio = xmlEnvio.replace(/-REC_PROVINCIA-/gi, REC_PROVINCIA);
            xmlEnvio = xmlEnvio.replace(/-REC_DISTRITO-/gi, REC_DISTRITO);
            xmlEnvio = xmlEnvio.replace("-REC_CODIGO_PAIS-", REC_CODIGO_PAIS);
            //LUIS HILARIO 03/02/2025
            xmlEnvio = xmlEnvio.replace("-PERCEPCION_VENTAS-", number_format(PERCEPCION_VENTAS, 2));
            if (REC_DOC_TYPE != '') {
                var replacableTags = xmlEnvio.split('-REC_DOC_TYPE-')[1];
                var toBeReplace = '-REC_DOC_TYPE-' + replacableTags + '-REC_DOC_TYPE-';
                xmlEnvio = xmlEnvio.replace(toBeReplace, REC_DOC_TYPE);
            } else {
                xmlEnvio = xmlEnvio.replace("-REC_DOC_TYPE-", REC_DOC_TYPE);
            }
            xmlEnvio = xmlEnvio.replace("-BASE_DSCT_GLOBAL-", BASE_DSCT_GLOBAL);
            xmlEnvio = xmlEnvio.replace("-PRCT_DSCT_GLOBAL-", number_format(PRCT_DSCT_GLOBAL, 5));
            xmlEnvio = xmlEnvio.replace("-BASE_DSCT_GLOBAL_NOTAB-", BASE_DSCT_GLOBAL_NOTAB);
            xmlEnvio = xmlEnvio.replace("-PRCT_DSCT_GLOBAL_NOTAB-", number_format(PRCT_DSCT_GLOBAL_NOTAB, 5));

            if (rec_type == 'ItemShip') {
                xmlEnvio = xmlEnvio.replace("-SOURCE_CODIGO_UBIGEO-", SOURCE_CODIGO_UBIGEO);
                xmlEnvio = xmlEnvio.replace("-SOURCE_DIRECCION-", SOURCE_DIRECCION);
                xmlEnvio = xmlEnvio.replace("-SOURCE_DEPARTAMENTO-", SOURCE_DEPARTAMENTO);
                xmlEnvio = xmlEnvio.replace("-SOURCE_PROVINCIA-", SOURCE_PROVINCIA);
                xmlEnvio = xmlEnvio.replace("-SOURCE_DISTRITO-", SOURCE_DISTRITO);
            }

            SUM_BASE_GRAV = Number(OPER_GRAVADAS) - Number(GLOBAL_AB_DSCT);
            xmlEnvio = xmlEnvio.replace("-SUM_BASE_GRAV-", number_format(SUM_BASE_GRAV, 2));
            //Cambio Soledad 5Ago
            //var TOTAL_GRAVADAS = Number((SUM_BASE_GRAV) * PORCENT_GRAV) / 100;
            //var TOTAL_GRAVADAS = number_format(Number(OPER_GRAVADAS * PORCENT_GRAV) / 100, 2) - number_format(Number(GLOBAL_AB_DSCT * PORCENT_GRAV) / 100, 2);

            //Cambio Richard Galvez
            TOTAL_GRAVADAS = 0;
            TOTAL_GRAVADAS = number_format(Number(TOTAL_IMPUESTOS), 2) - number_format(Number(GLOBAL_AB_DSCT * PORCENT_GRAV) / 100, 2);

            xmlEnvio = xmlEnvio.replace("-OPER_INAFECTAS-", number_format(OPER_INAFECTAS, 2));
            xmlEnvio = xmlEnvio.replace("-OPER_EXONERADAS-", number_format(OPER_EXONERADAS, 2));
            xmlEnvio = xmlEnvio.replace("-OPER_GRATUITAS-", number_format(OPER_GRATUITAS, 2));
            xmlEnvio = xmlEnvio.replace("-OPER_EXPOR-", number_format(OPER_EXPOR, 2));
            xmlEnvio = xmlEnvio.replace("-CANT_ANTICIPOS-", CANT_ANTICIPOS);

            //var totalPercepcion = getPercepcion(rec,subsiTransac)
            
            TOTAL_VVENTA = Number(OPER_GRAVADAS) + Number(OPER_INAFECTAS) + Number(OPER_EXONERADAS) + Number(OPER_EXPOR) - Number(GLOBAL_AB_DSCT)
            xmlEnvio = xmlEnvio.replace("-TOTAL_VVENTA-", number_format(TOTAL_VVENTA, 2));

            var PRCT_ANTICIPO = '';
            var BASE_DSCT_ANTICIPO = '';
            if (Number(BASE_ANTICIPO) > 0) {
                BASE_DSCT_ANTICIPO = number_format(TOTAL_VVENTA, 2);
                PRCT_ANTICIPO = number_format((Number(BASE_ANTICIPO) / Number(TOTAL_VVENTA)), 5);
                BASE_ANTICIPO = number_format(BASE_ANTICIPO, 2);
                TOTAL_ANTICIPO = number_format(TOTAL_ANTICIPO, 2);
                //OPER_GRAVADAS - BASE_ANTICIPO
                //ACUMULADO_tax_total
            }
            xmlEnvio = xmlEnvio.replace("-BASE_ANTICIPO-", BASE_ANTICIPO);
            xmlEnvio = xmlEnvio.replace("-BASE_DSCT_ANTICIPO-", BASE_DSCT_ANTICIPO);
            xmlEnvio = xmlEnvio.replace("-PRCT_ANTICIPO-", PRCT_ANTICIPO);
            xmlEnvio = xmlEnvio.replace("-TOTAL_ANTICIPO-", TOTAL_ANTICIPO);

            //Cambio 15122021
            /*if (Number(SUMTAX_OPGRAT) > 0 && rec.getValue('custbody_ns_pe_free_operation')) {
                xmlEnvio = xmlEnvio.replace(/-TOTAL_GRAVADAS-/gi, number_format(SUMTAX_OPGRAT, 2));
            } else {
                xmlEnvio = xmlEnvio.replace(/-TOTAL_GRAVADAS-/gi, number_format(TOTAL_GRAVADAS - Number(ACUMULADO_tax_total), 2));
            }*/

            //Cambio 19102021 . el 14122021 se descomento y see comento la linea de abajo
            xmlEnvio = xmlEnvio.replace(/-TOTAL_GRAVADAS-/gi, number_format(TOTAL_GRAVADAS - Number(ACUMULADO_tax_total), 2));

            //xmlEnvio = xmlEnvio.replace(/-TOTAL_GRAVADAS-/gi, number_format(TOTAL_GRAVADAS, 2));
            TOTAL_PVENTA = Number(TOTAL_VVENTA) + Number(TOTAL_IMPUESTOS) - (Number(GLOBAL_AB_DSCT) * Number(PORCENT_GRAV) / 100);
            xmlEnvio = xmlEnvio.replace("-TOTAL_PVENTA-", number_format(TOTAL_PVENTA, 2));
            //LUIS HILARIO -- SE AGREGA PERCEPCION DE VENTA--
            TOTAL_COMPROBANTE = (Number(TOTAL_PVENTA * 100) - Number(TOTAL_ANTICIPO * 100) - Number(TOTAL_NOTAB_DSCT * 100)) / 100;
            xmlEnvio = xmlEnvio.replace(/-TOTAL_COMPROBANTE-/gi, number_format(Number(TOTAL_COMPROBANTE), 2));
            xmlEnvio = xmlEnvio.replace("-GLOBAL_AB_DSCT-", number_format(GLOBAL_AB_DSCT, 2));
            xmlEnvio = xmlEnvio.replace("-GLOBAL_NOTAB_DSCT-", number_format(GLOBAL_NOTAB_DSCT, 2));
            xmlEnvio = xmlEnvio.replace("-TOTAL_NOTAB_DSCT-", number_format(TOTAL_NOTAB_DSCT, 2));
            var pre_eval = number_format(Number(OPER_GRAVADAS) - Number(GLOBAL_AB_DSCT) - Number(BASE_ANTICIPO), 2)
            if (Number(pre_eval) > 0) {
                xmlEnvio = xmlEnvio.replace("-OPER_GRAVADAS-", number_format(Number(OPER_GRAVADAS) - Number(GLOBAL_AB_DSCT) - Number(BASE_ANTICIPO), 2));
            } else {
                xmlEnvio = xmlEnvio.replace("-OPER_GRAVADAS-", '0.00');
            }

            xmlEnvio = xmlEnvio.replace("-SUMTAX_OPGRAT-", number_format(Number(SUMTAX_OPGRAT), 2));

            if (TIPO_DOC == '01' || TIPO_DOC == '07') {
                var FORMA_PAGO = '';
                var MONTO_PAGO = '';
                var MONTO_PAGO_1 = '';
                var MONTO_DET = 0 ;
                var MONTO_RET = 0 ;
                var DOCS_REL = '';
                var exchangerate = rec.getValue('exchangerate');
                if (TIPO_DOC == '01' && rec.getValue('custbody_ns_pe_free_operation')) {
                    FORMA_PAGO = '0';
                } else {
                    var formaPago = rec.getText('custbody_ns_ei_forma_pago');
                    if (formaPago == 'Credito' && TIPO_DOC != '07') {
                        FORMA_PAGO = '1';
                        var porcentajeDetraccion = 1;
                        var porcentajeRetencion = 1;
                        var isDetrac = false;
                        var isRete = false;
                        if (rec.getValue('custbody_ns_concept_detracc') != '' && rec.getValue('custbody_ns_concept_detracc') != null && rec.getText('custbody_ns_concept_detracc') != '000 Sin Detraccion') {
                            isDetrac = true;
                        }
                        if (rec.getValue('custbody_ns_afec_ret') == true) {
                            var isRete = true;
                        }
                        if (isDetrac) {
                            porcentajeDetraccion = rec.getValue('custbody_ns_perce_detrac');
                            porcentajeDetraccion = Number(porcentajeDetraccion * 0.01);
                            MONTO_DET = number_format(Math.round((TOTAL_COMPROBANTE * exchangerate) * porcentajeDetraccion)/exchangerate, 2);
                        }
                        if (isRete) {
                            porcentajeRetencion = rec.getValue('custbody_ns_percen_ret');
                            porcentajeRetencion = Number(porcentajeRetencion * 0.01);
                            BASE_RET = number_format(Number(TOTAL_COMPROBANTE) * Number(1 - porcentajeRetencion), 2);
                            MONTO_RET = Number(TOTAL_COMPROBANTE) * porcentajeRetencion;

                        }
                        MONTO_PAGO = number_format(Number(TOTAL_COMPROBANTE) - Number(MONTO_DET) - Number(MONTO_RET), 2);

                        var sum_install = 0;
                        if (installmentcount != 0 && installmentcount != null) {
                            var installAmount = 0;
                            for (var i = 0; i < installmentcount; i++) {
                                var installDate = rec.getSublistValue({
                                    sublistId: 'installment',
                                    fieldId: 'duedate',
                                    line: i
                                });

                                if (isDetrac || isRete) {
                                    installAmount = rec.getSublistValue({
                                        sublistId: 'installment',
                                        fieldId: 'custrecord_ns_pe_cuota',
                                        line: i
                                    });
                                } else {
                                    installAmount = rec.getSublistValue({
                                        sublistId: 'installment',
                                        fieldId: 'amount',
                                        line: i
                                    });
                                }

                                var numbering = Number(i + 1);
                                var DUP_DATE = FormatoYYYYMMDD(installDate);
                                //DOCS_REL += '\n\t<montoPagoCuota' + numbering + '>' + number_format(installAmount, 2) + '</montoPagoCuota' + numbering + '>\n\t<fechaPagoCuota' + numbering + '>' + DUP_DATE + '</fechaPagoCuota' + numbering + '>';
                                //DOCS_REL += '\n\t<montoPagoCuota' + numbering + '>' + '4,270.68' + '</montoPagoCuota' + numbering + '>\n\t<fechaPagoCuota' + numbering + '>' + FormatoYYYYMMDD(installDate, '', '') + '</fechaPagoCuota' + numbering + '>'; 
                                DOCS_REL += '\n<cuota>\n\t'+
                                            '<numeroCuota>'+numbering+'</numeroCuota>\n\t'+
                                            '<fechaPago>' + DUP_DATE + '</fechaPago>\n\t'+
                                            '<montoPago>'+number_format(installAmount, 2) + '</montoPago>\n'+
                                            '</cuota>';
                                }
                            } else {
                                //DOCS_REL += '\n\t<montoPagoCuota1>' + number_format(MONTO_PAGO, 2) + '</montoPagoCuota1>\n\t<fechaPagoCuota1>' + FECHA_VENC + '</fechaPagoCuota1>';
                                DOCS_REL += '\n<cuota>\n\t'+
                                            '<numeroCuota>1</numeroCuota>\n\t'+
                                            '<fechaPago>' + FECHA_VENC + '</fechaPago>\n\t'+
                                            '<montoPago>'+number_format(MONTO_PAGO, 2) + '</montoPago>\n'+
                                            '</cuota>';
                            }
                        
                        } else if (formaPago == 'Credito' && TIPO_DOC == '07') {
                            FORMA_PAGO = '1';
                            var BusqNC13 = search.create({
                                type: 'customrecord_ns_ns_13_cuotas',
                                columns: ['custrecord_ns_id_cuota', 'custrecord_ns_fecha_cuota','custrecord_ns_monto_cuota'],
                                filters: [
                                        ['custrecord_ns_reg_relacionado', 'anyof', internalId]
                                        ]
                            });
                            var searchResultNC13 = BusqNC13.run().getRange(0, 1000);
                            var montocuota = 0;
                            var fechacuota = '';
                            var idcuota = 0;
                            var DOCS_REL = '<formaPagoNegociable>1</formaPagoNegociable>';
                            var totalcuota=0;
                            for (var i = 0; i < searchResultNC13.length; i++) {
                                var row = searchResultNC13[i].columns;
                                idcuota=searchResultNC13[i].getValue(row[0]);
                                fechacuota=searchResultNC13[i].getValue(row[1]);
                                montocuota = searchResultNC13[i].getValue(row[2]);
                                fechacuota = FormatoYYYYMMDD(fechacuota);
                                totalcuota += Number(montocuota);
                                //DOCS_REL += '\n\t<montoPagoCuota' + idcuota + '>' + number_format(montocuota,2) + '</montoPagoCuota' + idcuota + '>\n\t<fechaPagoCuota' + idcuota + '>' + fechacuota + '</fechaPagoCuota' + idcuota + '>';
                                DOCS_REL += '\n<cuota>\n\t'+
                                        '<numeroCuota>'+idcuota+'</numeroCuota>\n\t'+
                                        '<fechaPago>' + fechacuota + '</fechaPago>\n\t'+
                                        '<montoPago>'+number_format(montocuota, 2) + '</montoPago>\n'+
                                        '</cuota>';
                            }
                             MONTO_PAGO = number_format(totalcuota, 2);

                    } else if (formaPago == 'Contado') {
                        FORMA_PAGO = '0';
                    }
                  
                    MONTO_PAGO_1 = number_format(Number(TOTAL_COMPROBANTE) - Number(MONTO_DET) - Number(MONTO_RET), 2);
                }
                xmlEnvio = xmlEnvio.replace("<infoCuotas/>", DOCS_REL);
                xmlEnvio = xmlEnvio.replace("-FORMA_PAGO-", FORMA_PAGO);
                xmlEnvio = xmlEnvio.replace(/-MONTO_PAGO-/gi, number_format(MONTO_PAGO, 2));
              xmlEnvio = xmlEnvio.replace(/-MONTO_PAGO_1-/gi, number_format(MONTO_PAGO_1, 2));
                xmlEnvio = xmlEnvio.replace("-BASE_RET-", number_format(BASE_RET, 2));
            }
            if (xmlEnvio.split('-cup-') != null && xmlEnvio.split('-cup-') != '') {
                var cup_aux = xmlEnvio.split('-cup-')[1] + '';
                if (flag_correc == true || flag_correc == 'T') {
                    xmlEnvio = xmlEnvio.replace('-cup-' + cup_aux + '-cup-', lbry_amountword.montoLetras(number_format(Number(TOTAL_COMPROBANTE), 2), currencyTxt));
                }
                xmlEnvio = xmlEnvio.replace("-cup-", '');
            }

            var temp_xmlEnvio = xmlEnvio;
            xmlEnvio = '';
            if (TIPO_DOC == '09') {
                xmlEnvio = '<SignOnLineDespatchCmd';
            } else {
                xmlEnvio = '<SignOnLineCmd';
            }
            xmlEnvio +=
                ' declare-sunat="0" declare-direct-sunat="1" publish="1" output="PDF">' +
                '<parameter value="' + EMIS_RUC + '" name="idEmisor" />' +
                '<parameter value="' + TIPO_DOC + '" name="tipoDocumento" />' +
                removeDiacritics(temp_xmlEnvio);
            if (TIPO_DOC == '09') {
                xmlEnvio += '</SignOnLineDespatchCmd>';
            } else {
                xmlEnvio += '</SignOnLineCmd>';
            }
        }

        function createFiles(content) {

            FileName = EMIS_RUC + '-' + TIPO_DOC + '-' + NUMERO_DOC;

            if (content != null && content != '') {
                if (id_printXML == null || id_printXML == '') {
                    fileXML[0] = file.create({
                        name: FileName + '.xml',
                        fileType: file.Type.XMLDOC,
                        contents: content
                    });
                    //fileXML[0].folder = id_print4;
                    fileXML[0].folder = FOLDER_ID;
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
                            fileType: file.Type.XMLDOC,
                            contents: content,
                            //folder: id_print4
                            folder: FOLDER_ID
                        });
                        idcontenido[0] = fileXML[0].save()
                    }

                    if (namePrintXML != FileName + '.xml') {
                        fileXML[0] = file.load({
                            id: idcontenido[0]
                        });
                        fileXML[0].name = FileName + '.xml';
                        idcontenido[0] = fileXML[0].save();
                    }
                    // i++;
                }
            }
        }

        function WSAuthentication() {

            var InputString = USER + ':' + PASSWORD;
            var _token = CodificarXML(InputString);
            _token = 'Basic ' + _token;

            return _token;
        }

        function WSInvoicing() {

            var _url = URL_WS;

            var Testing = /testing/i;

            var Amb_Testing = Testing.test(_url);
          
            log.error("Amb_Testing", Amb_Testing);

            var soapHeaders = {
                "Content-Type": "text/xml",
                "Authorization": TOKEN
            }; 
            //xmlns:ws="http://ws.ce.ebiz.com/"
            var bodyString =
                '<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:ws="http://pse.bizlinks.com/">' +
                '<soapenv:Header/>' +
                '<soapenv:Body>' +
                '<ws:invoke>' +
                '<command>' +
                '<![CDATA[' + xmlEnvio + ']]>' +
                '</command>' +
                '</ws:invoke>' +
                '</soapenv:Body>' +
                '</soapenv:Envelope>';

            if (Amb_Testing)  {
            var documentRequest =
                https.post({
                    url: _url,
                    body: bodyString,
                    headers: soapHeaders
                });
          } else {
            var documentRequest =
                https.post({
                    url: _url,
                    body: bodyString,
                    headers: soapHeaders
                });
          }

            var authCode = documentRequest.code;
            var documentResponse = documentRequest.body;
            log.error("documentResponse: headers", documentRequest.headers);
            log.error("documentResponse: Body", documentResponse);
            documentResponse = replaceInXML(documentResponse);

            if (authCode == '200') {
                var _xmlSection = documentResponse.split('xmlResult>')[1];
                if (_xmlSection != null && _xmlSection != '') {

                    //xmlFileSignUrl
                    _xmlFileSignUrl = _xmlSection.split('xmlFileSignUrl>')[1];
                    if (_xmlFileSignUrl != null && _xmlFileSignUrl != '') {
                        _xmlFileSignUrl = _xmlFileSignUrl.substring(0, _xmlFileSignUrl.length - 2);
                    }

                    //pdfFileUrl
                    _pdfFileUrl = _xmlSection.split('pdfFileUrl>')[1];
                    if (_pdfFileUrl != null && _pdfFileUrl != '') {
                        _pdfFileUrl = _pdfFileUrl.substring(0, _pdfFileUrl.length - 2);
                    }

                    //xmlFileSunatUrl
                    _xmlFileSunatUrl = _xmlSection.split('xmlFileSunatUrl>')[1];
                    if (_xmlFileSunatUrl != null && _xmlFileSunatUrl != '') {
                        _xmlFileSunatUrl = _xmlFileSunatUrl.substring(0, _xmlFileSunatUrl.length - 2);

                        //messageSunat
                        var _messageSunat = _xmlSection.split('messageSunat>')[1];
                        if (_messageSunat != null && _messageSunat != '') {
                            _messageSunat = _messageSunat.substring(0, _messageSunat.length - 2);
                            _messageSunat = JSON.parse(_messageSunat);
                            mensajeError = _messageSunat.mensaje;
                        }
                        exito = true;
                        doc_status = 'EMITIDO';
                    } else {
                        var _CodeStatusResponse = _xmlSection.split('codeStatus>')[1];
                        if (_CodeStatusResponse != null && _CodeStatusResponse != '') {
                            _CodeStatusResponse = _CodeStatusResponse.substring(0, _CodeStatusResponse.length - 2);
                            var _DescripDetail = _xmlSection.split('descriptionDetail>')[1];
                            if (_DescripDetail != null && _DescripDetail != '') {
                                _DescripDetail = _DescripDetail.substring(0, _DescripDetail.length - 2);
                                mensajeError = _DescripDetail;
                                doc_status = 'Error - ' + authCode;
                            } else {
                                mensajeError = documentResponse;
                                doc_status = 'Error - ' + authCode;
                            }
                            //xmlFileSignUrl
                            _xmlFileSignUrl = _xmlSection.split('xmlFileSignUrl>')[1];
                            if (_xmlFileSignUrl != null && _xmlFileSignUrl != '') {
                                _xmlFileSignUrl = _xmlFileSignUrl.substring(0, _xmlFileSignUrl.length - 2);
                            }
                        } else {
                            doc_status = 'Error - ' + authCode;
                            mensajeError = documentResponse;
                        }
                    }
                }
            } else {
                mensajeError = documentResponse;
                doc_status = 'Error - ' + authCode;
            }

            return documentResponse;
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

            return fechaOrden;
        }

        function Horahhmmss(_hora) {

            var fecha = new Date();
            var h = fecha.getHours() + 3;
            var m = fecha.getMinutes();
            var s = fecha.getSeconds();
            h = h + '';
            if (h.length == 1) {
                h = '0' + h;
            }
            m = m + '';
            if (m.length == 1) {
                m = '0' + m;
            }
            s = s + '';
            if (s.length == 1) {
                s = '0' + s;
            }
            var Nuevahora = h + ':' + m + ':' + s;
            return Nuevahora;
        }

        function FormatoDDMMYYYY(_fecha) {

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
            var fechaOrden = d + '-' + m + '-' + y;

            return fechaOrden;
        }

        function sendMail(WSAuthentication, WSInvoicing, WSResponse, WSRespCDR) {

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

            /*if (WSResponse != null && WSResponse != '') {
                var WSResponse_get = http.get({
                    url: WSResponse
                });
                WSResponse = DecodificarBASE64(WSResponse_get.body);

                fileXML[i] = file.create({
                    name: FileName + " - RECEIVE.xml",
                    fileType: file.Type.XMLDOC,
                    contents: WSResponse
                });
                i++;
            }

            if (WSRespCDR != null && WSRespCDR != '') {
                var WSRespCDR_get = http.get({
                    url: WSRespCDR
                });
                WSRespCDR = DecodificarBASE64(WSRespCDR_get.body);

                fileXML[i] = file.create({
                    name: FileName + " - CDR.xml",
                    // name: namereceived + ".txt",
                    fileType: file.Type.XMLDOC,
                    contents: WSRespCDR
                });
                i++;
            }*/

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
                    //body: string_test,
                    body: body,
                    attachments: fileXML
                });
            } else {
                email.send({
                    author: currentuser,
                    recipients: emailUser,
                    subject: subject,
                    //body: string_test,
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

        function removeDiacritics(str) {

            var defaultDiacriticsRemovalMap = [
                //{ 'base': '&#38;', 'letters': /&/g },
                { 'base': '&#162;', 'letters': /¢/g },
                { 'base': '&#163;', 'letters': /£/g },
                { 'base': '&#164;', 'letters': /¤/g },
                { 'base': '&#165;', 'letters': /¥/g },
                { 'base': '&#166;', 'letters': /¦/g },
                { 'base': '&#167;', 'letters': /§/g },
                { 'base': '&#168;', 'letters': /¨/g },
                { 'base': '&#169;', 'letters': /©/g },
                { 'base': '&#170;', 'letters': /ª/g },
                { 'base': '&#171;', 'letters': /«/g },
                { 'base': '&#172;', 'letters': /¬/g },
                { 'base': '&#174;', 'letters': /®/g },
                { 'base': '&#175;', 'letters': /¯/g },
                { 'base': '&#176;', 'letters': /°/g },
                { 'base': '&#177;', 'letters': /±/g },
                { 'base': '&#178;', 'letters': /²/g },
                { 'base': '&#179;', 'letters': /³/g },
                { 'base': '&#180;', 'letters': /´/g },
                { 'base': '&#181;', 'letters': /µ/g },
                { 'base': '&#182;', 'letters': /¶/g },
                { 'base': '&#183;', 'letters': /·/g },
                { 'base': '&#184;', 'letters': /¸/g },
                { 'base': '&#185;', 'letters': /¹/g },
                { 'base': '&#186;', 'letters': /º/g },
                { 'base': '&#187;', 'letters': /»/g },
                { 'base': '&#188;', 'letters': /¼/g },
                //{ 'base': '&#64;', 'letters': /@/g },
                { 'base': '&#189;', 'letters': /½/g },
                { 'base': '&#190;', 'letters': /¾/g },
                { 'base': '&#191;', 'letters': /¿/g },
                //{ 'base': '&#209;', 'letters': /Ñ/g },
                { 'base': '&#192;', 'letters': /À/g },
                { 'base': '&#193;', 'letters': /Á/g },
                { 'base': '&#194;', 'letters': /Â/g },
                { 'base': '&#195;', 'letters': /Ã/g },
                { 'base': '&#196;', 'letters': /Ä/g },
                { 'base': '&#197;', 'letters': /Å/g },
                { 'base': '&#198;', 'letters': /Æ/g },
                { 'base': '&#199;', 'letters': /Ç/g },
                { 'base': '&#200;', 'letters': /È/g },
                { 'base': '&#201;', 'letters': /É/g },
                { 'base': '&#202;', 'letters': /Ê/g },
                { 'base': '&#203;', 'letters': /Ë/g },
                { 'base': '&#204;', 'letters': /Ì/g },
                { 'base': '&#205;', 'letters': /Í/g },
                { 'base': '&#206;', 'letters': /Î/g },
                { 'base': '&#207;', 'letters': /Ï/g },
                { 'base': '&#208;', 'letters': /Ð/g },
                //{ 'base': '&#209;', 'letters': /Ñ/g },
                { 'base': '&#210;', 'letters': /Ò/g },
                { 'base': '&#211;', 'letters': /Ó/g },
                { 'base': '&#212;', 'letters': /Ô/g },
                { 'base': '&#213;', 'letters': /Õ/g },
                { 'base': '&#214;', 'letters': /Ö/g },
                { 'base': '&#215;', 'letters': /×/g },
                { 'base': '&#216;', 'letters': /Ø/g },
                { 'base': '&#217;', 'letters': /Ù/g },
                { 'base': '&#218;', 'letters': /Ú/g },
                { 'base': '&#219;', 'letters': /Û/g },
                { 'base': '&#220;', 'letters': /Ü/g },
                { 'base': '&#221;', 'letters': /Ý/g },
                { 'base': '&#222;', 'letters': /Þ/g },
                { 'base': '&#223;', 'letters': /ß/g },
                { 'base': '&#224;', 'letters': /à/g },
                //{ 'base': '&#225;', 'letters': /á/g },
                { 'base': '&#226;', 'letters': /â/g },
                { 'base': '&#227;', 'letters': /ã/g },
                { 'base': '&#228;', 'letters': /ä/g },
                { 'base': '&#229;', 'letters': /å/g },
                { 'base': '&#230;', 'letters': /æ/g },
                { 'base': '&#231;', 'letters': /ç/g },
                { 'base': '&#232;', 'letters': /è/g },
                { 'base': '&#233;', 'letters': /é/g },
                { 'base': '&#234;', 'letters': /ê/g },
                { 'base': '&#235;', 'letters': /ë/g },
                { 'base': '&#236;', 'letters': /ì/g },
                { 'base': '&#237;', 'letters': /í/g },
                { 'base': '&#238;', 'letters': /î/g },
                { 'base': '&#239;', 'letters': /ï/g },
                { 'base': '&#240;', 'letters': /ð/g },
                //{ 'base': '&#241;', 'letters': /ñ/g },
                { 'base': '&#242;', 'letters': /ò/g },
                { 'base': '&#243;', 'letters': /ó/g },
                { 'base': '&#244;', 'letters': /ô/g },
                { 'base': '&#245;', 'letters': /õ/g },
                { 'base': '&#246;', 'letters': /ö/g },
                { 'base': '&#247;', 'letters': /÷/g },
                { 'base': '&#248;', 'letters': /ø/g },
                { 'base': '&#249;', 'letters': /ù/g },
                { 'base': '&#250;', 'letters': /ú/g },
                { 'base': '&#251;', 'letters': /û/g },
                { 'base': '&#252;', 'letters': /ü/g },
                { 'base': '&#253;', 'letters': /ý/g },
                { 'base': '&#254;', 'letters': /þ/g },
                { 'base': '&#255;', 'letters': /ÿ/g },
                { 'base': '&#8215;', 'letters': /‗/g },
                { 'base': '&#8216;', 'letters': /‘/g },
                { 'base': '&#8217;', 'letters': /’/g },
                { 'base': '&#8218;', 'letters': /‚/g },
                { 'base': '&#8219;', 'letters': /‛/g },
                { 'base': '&#8222;', 'letters': /„/g },
                { 'base': '&#8224;', 'letters': /†/g },
                { 'base': '&#8225;', 'letters': /‡/g },
                { 'base': '&#8226;', 'letters': /•/g },
                { 'base': '&#8230', 'letters': /…/g },
                { 'base': '&#8240;', 'letters': /‰/g },
                { 'base': '&#8242;', 'letters': /′/g },
                { 'base': '&#8243;', 'letters': /″/g },
                { 'base': '&#8252;', 'letters': /‼/g },
                { 'base': '&#8254;', 'letters': /‾/g },
                { 'base': '&#8260;', 'letters': /⁄/g },
            ];

            for (var i = 0; i < defaultDiacriticsRemovalMap.length; i++) {
                str = str.replace(defaultDiacriticsRemovalMap[i].letters, defaultDiacriticsRemovalMap[i].base);
            }

            return str;

        }

        function replaceInXML(strXML) {
            strXML = strXML.replace(/<!\[CDATA\[/g, '');
            strXML = strXML.replace(/&lt;!\[CDATA\[/g, '');
            strXML = strXML.replace(/]]>/g, '');
            strXML = strXML.replace(/]]&gt;/g, '');
            strXML = strXML.replace(/&gt;/g, '>');
            strXML = strXML.replace(/&lt;/g, '<');

            return strXML;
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

        function CodificarXML(stringInput) {

            var hexEncodedString = encode.convert({
                string: stringInput,
                inputEncoding: encode.Encoding.UTF_8,
                outputEncoding: encode.Encoding.BASE_64
            });

            return hexEncodedString;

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
            logRecord.setValue('custrecord_ns_ei_log_response', resp);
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

        //Cristian Ramirez 17/10/2024
        function getEmailEntity() {
            var emailReturn = '-'
            log.error('CUSTOMER_ID',CUSTOMER_ID)
            if(CUSTOMER_ID != ''){
              var customer = search.create({
                    type: 'customer',
                    columns: ['email', 'custentity_ns_ei_ml_email', 'custentity_ns_ei_email'],
                    filters: [
                        ['internalid', 'is', CUSTOMER_ID]
                    ]
                });
                var resultEnabFeat = customer.run().getRange(0, 1);
                if(resultEnabFeat[0].getValue('email') != '' && resultEnabFeat[0].getValue('email') != null && resultEnabFeat[0].getValue('email') != 'null'){
                   emailReturn = resultEnabFeat[0].getValue('email')
                }else if(resultEnabFeat[0].getValue('custentity_ns_ei_email') != '' && resultEnabFeat[0].getValue('custentity_ns_ei_email') != null && resultEnabFeat[0].getValue('custentity_ns_ei_email') != 'null'){
                   emailReturn = resultEnabFeat[0].getValue('custentity_ns_ei_email')
                }else if(resultEnabFeat[0].getValue('custentity_ns_ei_ml_email') != '' && resultEnabFeat[0].getValue('custentity_ns_ei_ml_email') != null && resultEnabFeat[0].getValue('custentity_ns_ei_ml_email') != 'null'){
                  emailReturn = resultEnabFeat[0].getValue('custentity_ns_ei_ml_email')
                }
              log.error('CUSTOMER_ID_RETURN', emailReturn) 
            }
            return emailReturn
            
        }
        //Fin cambio

        //===================================================================
        //                  CÓDIGO ANTERIOR
        //===================================================================
        //function getPercepcion(rec) {
        //  var itemscount = rec.getLineCount({ sublistId: 'item' });
        //  var importe = 0
        //  var percepcion = search.create({
        //        type: 'customrecord_ns_pe_percepcion',
        //        columns: ['custrecord_ns_percentage_percepcion'],
        //        filters: []
        //    });
        //    var porcentPercep = percepcion.run().getRange(0, 1);
        //  for (var i = 0; i < itemscount; i++) {
        //    var item = rec.getSublistValue({
        //        sublistId: 'item',
        //        fieldId: 'amount',
        //        line: i
        //    });
        //    if(item != 645){
        //      var importeBrt = rec.getSublistValue({
        //        sublistId: 'item',
        //        fieldId: 'grossamt',
        //        line: i
        //      });
        //      log.error('Porcentaje',porcentPercep[0].getValue('custrecord_ns_percentage_percepcion'))
        //    }
        //  }
        //  
        //  return importe
        //}

        //return {
        //    send: send
        //};

        //===================================================================
        //                  CÓDIGO CORREGIDO
        //===================================================================
        /*function getPercepcion(rec, subsiTransac) {
            var itemscount = rec.getLineCount({ sublistId: 'item' });
            var importe = 0;
            var percepcionPorcentaje1 = 0;
            var percepcionPorcentaje2 = 0;
            var tieneNotaCredito = false;
        
            // Verificar si la subsidiaria es agente de percepción
            var subsidiariaData = search.lookupFields({
                type: 'subsidiary',
                id: subsiTransac,
                columns: ['custrecord_ns_is_percep_agent']
            });
        
            var isPercepcion = subsidiariaData.custrecord_ns_is_percep_agent || false;
            log.error('Flag Agente de Percepción', isPercepcion);
        
            // Obtener los porcentajes de percepción si NO es agente de percepción
            if (!isPercepcion) {
                var percepcionData = search.lookupFields({
                    type: 'customrecord_ns_pe_percepcion',
                    id: 1, // ID del registro personalizado (ajustar si es necesario)
                    columns: ['custrecord_ns_percentage_percepcion', 'custrecord_ns_percentage_percepcion_2']
                });
        
                percepcionPorcentaje1 = parseFloat(percepcionData.custrecord_ns_percentage_percepcion) || 0;
                percepcionPorcentaje2 = parseFloat(percepcionData.custrecord_ns_percentage_percepcion_2) || 0;
            } else {
                percepcionPorcentaje1 = 0.005; // 0.5% si es agente
                percepcionPorcentaje2 = 0.02; // 0.2% adicional si no es agente
            }
        
            log.error('Porcentajes de Percepción Aplicados', {
                'Porcentaje 1': percepcionPorcentaje1,
                'Porcentaje 2': percepcionPorcentaje2
            });
        
            // Verificar si el documento actual es una FACTURA con Nota de Crédito aplicada
            if (rec.type === 'invoice') {
                var paymentCount = rec.getLineCount({ sublistId: 'apply' });
        
                for (var j = 0; j < paymentCount; j++) {
                    var docType = rec.getSublistValue({
                        sublistId: 'apply',
                        fieldId: 'trantype',
                        line: j
                    });
        
                    var appliedAmount = rec.getSublistValue({
                        sublistId: 'apply',
                        fieldId: 'amount',
                        line: j
                    });
        
                    if (docType === 'creditmemo' && appliedAmount > 0) {
                        tieneNotaCredito = true;
                        log.debug('Nota de Crédito Aplicada', 'Monto aplicado: ' + appliedAmount);
                        break;
                    }
                }
            }
        
            // Calcular la percepción en base a cada ítem
            for (var i = 0; i < itemscount; i++) {
                var importeBrt = rec.getSublistValue({
                    sublistId: 'item',
                    fieldId: 'grossamt',
                    line: i
                });
        
                var item = rec.getSublistValue({
                    sublistId: 'item',
                    fieldId: 'amount',
                    line: i
                });
        
                if (item != 645) { // Excluir código específico
                    var percepcionCalculada1 = (importeBrt * percepcionPorcentaje1) / 100;
                    var percepcionCalculada2 = (importeBrt * percepcionPorcentaje2) / 100;
                    var percepcionTotal = percepcionCalculada1 + percepcionCalculada2;
        
                    // Si hay Nota de Crédito, la percepción debe ser 0
                    if (tieneNotaCredito) {
                        percepcionTotal = 0;
                        log.debug('Percepción Anulada', 'Nota de Crédito aplicada.');
                    }
        
                    importe += percepcionTotal;
                    log.debug('Percepción Calculada para línea ' + i, {
                        'Importe Bruto': importeBrt,
                        'Percepción 1': percepcionCalculada1,
                        'Percepción 2': percepcionCalculada2,
                        'Total Percepción Línea': percepcionTotal
                    });
                }
            }
        
            // Guardar la percepción en el campo del registro
            rec.setValue({
                fieldId: 'custbody_ns_pe_percepcion',
                value: importe
            });
        
            return importe;
        }*/        
        return {
            send: send
        };
   });
