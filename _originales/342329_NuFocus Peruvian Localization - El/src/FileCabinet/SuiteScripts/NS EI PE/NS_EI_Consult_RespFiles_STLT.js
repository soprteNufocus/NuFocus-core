/**
 * @NApiVersion 2.x
 * @NScriptType Suitelet
 * @NModuleScope public
 */
define(["N/record", "N/https", "N/http", "N/file", "N/email", "N/encode", "N/search", "N/format", "N/config", "N/runtime", "N/url", "N/log","N/transaction"],
    function (record, https, http, file, email, encode, search, format, config, runtime, url, log,transaction) {

        var internalId = '';
        var nTypeRec = '';
        var typeRecord = '';
        var rec = '';
        var TOKEN = '';
        var TICKET = '';
        var id_print4 = '';
        var subsiTransactext = '';
        var subsiTransac = '';
        var nameTypeDoc = '';
        var tranID = '';
        var doc_status = '';
        var EMIS_RUC = '';
        var EMIS_NAME = '';
        var FileName = '';
        var TIPO_DOC = '';
        var NUMERO_DOC = '';
        var output1 = '';
        var output2 = '';
        var output3 = '';
        var subsi = '';
        var id_receivedXML = '';
        var id_receivedCDR = '';
        var idcontenido = new Array();
        var exito = false;
        var exito_pdf = false;
        var currentuser = '';
        var URL_WS = '';
        var PROV_WS = false;
        var USER = '';
        var PASSWORD = '';
        var COPIED_EMPLOYEE = '';
        var _xmlFileSignUrl = '';
        var _pdfFileUrl = '';
        var _xmlFileSunatUrl = '';
        var mensajeError = '';

        function onRequest(context) {
            try {

                log.error("INICIO STLT", "INICIO STLT");

                internalId = context.request.parameters.internalid;
                nTypeRec = context.request.parameters.typerec;

                subsi = runtime.isFeatureInEffect({
                    feature: "SUBSIDIARIES"
                });

                if (getTransactionFields()) {
                    if (getEnableFeatures()) {
                        if (getEntityFields(subsiTransac, subsi)) {
                            search_folder();
                            FileName = EMIS_RUC + '-' + TIPO_DOC + '-' + NUMERO_DOC;
                            var resultResponse = '';
                            var resultRespCDR = '';
                            var resultPDF = '';
                            var resultDownResp = '';
                            var resultAuthentication = WSAuthentication();
                            if (TOKEN != '') {
                                if (TICKET != null && TICKET != '') {
                                    log.error("Ticket", TICKET);
                                    resultResponse = WSResponse();
                                    if (exito && doc_status != 'Procesando' && doc_status != 'Error') {
                                        resultRespCDR = WSRespCDR();
                                        if (exito && doc_status != 'Procesando' && doc_status != 'Error') {
                                            resultPDF = WSDownloadPDF();
                                        }
                                    }
                                } else if (PROV_WS) {
                                    resultDownResp = WSDownloadResponse();
                                }
                            }
                            sendMail(resultAuthentication, resultResponse, resultRespCDR, resultPDF, _xmlFileSignUrl, _xmlFileSunatUrl);
                            logError(doc_status, mensajeError);
                            logStatus(doc_status, internalId);
                            ActualizaStatus(internalId);

                            if (PROV_WS) {
                                //rec.setValue('custbody_ns_printed_xml_response', _xmlFileSignUrl);
                                //rec.setValue('custbody_ns_printed_cdr_response', _xmlFileSunatUrl);
                                //rec.setValue('custbody_ns_printed_pdf', _pdfFileUrl);
                                var id = record.submitFields({
                                     type: nTypeRec,
                                     id: internalId,
                                     values: {
                                     custbody_ns_printed_xml_response: _xmlFileSignUrl,
                                     custbody_ns_printed_cdr_response: _xmlFileSunatUrl,
                                     custbody_ns_printed_pdf: _pdfFileUrl
                                     },
                                     options: {
                                      enableSourcing: false,
                                      ignoreMandatoryFields : true
                                     }
                                  });
                            } else {
                                printPDFandXML(internalId);
                                //rec.setValue('custbody_ns_printed_xml_response', output1);
                                //rec.setValue('custbody_ns_printed_cdr_response', output2);
                                //rec.setValue('custbody_ns_printed_pdf', output3);
                                var id = record.submitFields({
                                     type: nTypeRec,
                                     id: internalId,
                                     values: {
                                     custbody_ns_printed_xml_response: output1,
                                     custbody_ns_printed_cdr_response: output2,
                                     custbody_ns_printed_pdf: output3
                                     },
                                     options: {
                                      enableSourcing: false,
                                      ignoreMandatoryFields : true
                                     }
                                  });
                            }
                            //rec.save();
                            //voidTransaccion(doc_status, typeRecord,internalId);
                            log.error("FIN STLT", "FIN STLT");
                        }
                    }
                }
            } catch (e) {
                mensajeError = e.valueOf().toString();
                log.error("Error catch", mensajeError);
                doc_status = "Error";
                logError(doc_status, mensajeError);
            }

            context.response.write(exito.toString());
        }

        function getEnableFeatures() {

            var busqEnabFeat = search.create({
                type: 'customrecord_ns_ei_pe_enab_feat',
                columns: ['custrecord_ns_ei_pe_url_ws', 'custrecord_ns_ei_pe_user', 'custrecord_ns_ei_pe_password', 'custrecord_ns_ei_pe_emplo_copy',
                    'custrecord_ns_ei_pe_url_ws_bz', 'custrecord_ns_ei_pe_user_bz', 'custrecord_ns_ei_pe_password_bz'],
                filters: [
                    ['custrecord_ns_ei_pe_subsidiary', 'anyof', subsiTransac]
                ]
            });
            var resultEnabFeat = busqEnabFeat.run().getRange(0, 10);

            if (resultEnabFeat != null && resultEnabFeat.length != 0) {
                var row = resultEnabFeat[0].columns;

                if (resultEnabFeat[0].getValue(row[0])) {
                    URL_WS = resultEnabFeat[0].getValue(row[0]);
                    USER = resultEnabFeat[0].getValue(row[1]);
                    PASSWORD = resultEnabFeat[0].getValue(row[2]);
                } else if (resultEnabFeat[0].getValue(row[4])) {
                    URL_WS = resultEnabFeat[0].getValue(row[4]);
                    USER = resultEnabFeat[0].getValue(row[5]);
                    PASSWORD = resultEnabFeat[0].getValue(row[6]);
                }
                COPIED_EMPLOYEE = resultEnabFeat[0].getValue(row[3]);

                if (URL_WS == null || URL_WS == '' || USER == null || USER == '' || PASSWORD == null || PASSWORD == '') {
                    mensajeError = "The field 'NS EI PE URL WS' or 'NS EI PE User' or 'NS EI PE Password' in 'NS EI PE Enable Features' is empty.";
                    doc_status = "Error";
                    logError(doc_status, mensajeError);
                    return false;
                } else {
                    if (URL_WS.indexOf('bizlinks') > 0) {
                        PROV_WS = true;
                    }
                    return true;
                }
            } else {
                mensajeError = "The record 'NS EI PE Enable Features' was not configured for this subsidiary.";
                doc_status = "Error";
                logError(doc_status, mensajeError);
                return false;
            }
        }

        function getTransactionFields() {

            log.error("nTypeRec", nTypeRec);
            if (nTypeRec == 'invoice' || nTypeRec == 'custinvc') {
                typeRecord = record.Type.INVOICE;
            } else if (nTypeRec == 'custcred' || nTypeRec == 'creditmemo') {
                typeRecord = record.Type.CREDIT_MEMO;
            } else if (nTypeRec == 'itemfulfillment' || nTypeRec == 'itemship') {
                typeRecord = record.Type.ITEM_FULFILLMENT;
            } else if (nTypeRec == 'customtransaction_ns_comp_ret') {
                typeRecord = 'customtransaction_ns_comp_ret'
            } else if (nTypeRec == 'cashsale') {
                typeRecord = record.Type.CASH_SALE;
            }

            rec = record.load({
                type: typeRecord,
                id: internalId
            });

            var codTypeDocument = '';
            if (typeRecord == 'customtransaction_ns_comp_ret') {
                codTypeDocument = rec.getValue('custbody_ns_lt_tip_doc');
            } else {
                codTypeDocument = rec.getValue('custbody_ns_document_type');
            }
            if (codTypeDocument == null || codTypeDocument == '') {
                mensajeError = "The value of the field 'NS DOCUMENT TYPE' or 'NS TIPO DE DOCUMENTO' was not selected in the transaction.";
                doc_status = "Error";
                logError(doc_status, mensajeError);
                return false;
            }

            var docNumber = '';
            var docSerie = '';
            if (typeRecord == 'customtransaction_ns_comp_ret') {
                docNumber = rec.getValue('custbody_ns_lt_num_doc');
                docSerie = rec.getValue('custbody_ns_lt_serie_doc');
                nameTypeDoc = rec.getText('custbody_ns_lt_tip_doc');
            } else {
                docNumber = rec.getValue('custbody_ns_num_correlativo');
                if (docNumber == null || docNumber == '') {
                    mensajeError = "The value of the field 'NS NUMBER' was not filled in the transaction.";
                    doc_status = "Error";
                    logError(doc_status, mensajeError);
                    return false;
                }

                var serie = rec.getValue('custbody_ns_series_cxc');
                if (serie == null || serie == '') {
                    serie = rec.getValue('custbody_ns_serie_cxc_location');
                    if (serie == null || serie == '') {
                        mensajeError = "The value of the field 'NS SERIE' or 'NS SERIE LOCATION' was not selected in the transaction.";
                        doc_status = "Error";
                        logError(doc_status, mensajeError);
                        return false;
                    }
                }

                var serie_type_search = search.lookupFields({
                    type: 'customrecord_ns_serie_cxc',
                    id: serie,
                    columns: ['custrecord_ns_serie_impresion']
                });
                docSerie = serie_type_search.custrecord_ns_serie_impresion;
                nameTypeDoc = rec.getText('custbody_ns_document_type');
            }

            var pad = '00000000';
            docNumber = pad.substring(0, pad.length - docNumber.length) + docNumber;

            NUMERO_DOC = docSerie + '-' + docNumber;

            var docu_type_search = search.lookupFields({
                type: 'customrecord_ns_tipo_documento',
                id: codTypeDocument,
                columns: ['custrecord_ns_cod_tipo_documento']
            });

            TIPO_DOC = docu_type_search.custrecord_ns_cod_tipo_documento;

            TICKET = rec.getValue('custbody_ns_fe_ticket_id');
            tranID = rec.getValue('tranid');
            subsiTransac = rec.getValue('subsidiary');
            subsiTransactext = rec.getText('subsidiary');
            id_receivedXML = rec.getValue('custbody_ns_printed_xml_response');
            if (id_receivedXML != '' && id_receivedXML != null) {
                id_receivedXML = id_receivedXML.split('&idcontenido=')[1];
            }
            id_receivedCDR = rec.getValue('custbody_ns_printed_cdr_response');
            if (id_receivedCDR != '' && id_receivedCDR != null) {
                id_receivedCDR = id_receivedCDR.split('&idcontenido=')[1];
            }

            return true;
        }

        function getEntityFields(_subsiTransac, _subsi) {

            var isSuiteTax = runtime.isFeatureInEffect({
                feature: 'tax_overhauling'
            });

            if (_subsi) {
                var busqAddressEmis = search.lookupFields({
                    type: 'subsidiary',
                    id: _subsiTransac,
                    columns: ['taxidnum', 'legalname']
                });
                //EMIS_RUC = busqAddressEmis["taxidnum"];
                EMIS_RUC = !isSuiteTax ? busqAddressEmis["taxidnum"] : "";
                EMIS_NAME = busqAddressEmis["legalname"];
            } else {

                var configCompany = config.load({
                    type: config.Type.COMPANY_INFORMATION
                });

                //EMIS_RUC = configCompany.getValue('employerid');
                EMIS_RUC = !isSuiteTax ? configCompany.getValue('employerid') : "";
                EMIS_NAME = configCompany.getValue('legalname');
            }

            if (isSuiteTax) {
                 var busqRUCSubsi = search.lookupFields({
                    type: 'subsidiary',
                    id: _subsiTransac,
                    columns: 'taxregistrationnumber'
                });
                EMIS_RUC = busqRUCSubsi["taxregistrationnumber"];
            }

            if (EMIS_RUC == null || EMIS_RUC == '') {
                mensajeError = "The value of the field 'VAT REGISTRATION NO.' was not filled in the transaction.";
                doc_status = "Error";
                logError(doc_status, mensajeError);
                return false;
            }

            return true;
        }

        function sendMail(WSAuthentication, WSResponse, WSRespCDR, WSDownloadPDF, WSBZResponse, WSBZRespCDR) {

            var fileXML = new Array();

            currentuser = runtime.getCurrentUser().id;
            var emailUser = runtime.getCurrentUser().email;

            var recEmp = search.lookupFields({
                type: search.Type.EMPLOYEE,
                id: currentuser,
                columns: 'firstname'
            });

            var nameUser = recEmp.firstname;
            var body = '';
            if (exito) {
                body += '<p>Este es un mensaje automático de NuFocus Latinoamerica.</p>';
                body += '<p>Se han descargado los adjuntos: PDF y XML de Respuesta de la ' + nameTypeDoc + ' <b>' + tranID + '</b> con Internal ID <b>' + internalId + '</b> y estado <b>' + doc_status + '</b>.</p>';
            } else {
                body += '<p>Este es un mensaje de error automático de NuFocus Latinoamerica .</p>';
                body += '<p>Se produjo un error al descargar los adjuntos de la ' + nameTypeDoc + ' <b>' + tranID + '</b> con Internal ID <b>' + internalId + '</b> y estado <b>' + doc_status + '</b>.</p>';
                if (mensajeError != '') {
                    body += '<p>El error es el siguiente:</p>';
                    body += '<p>' + mensajeError + '</p>';
                }
            }

            var i = 0;

            if (WSAuthentication != null && WSAuthentication != '') {
                fileXML[i] = file.create({
                    name: "Response Authentication.txt",
                    fileType: file.Type.XMLDOC,
                    contents: WSAuthentication
                });
                i++;
            }

            if (WSResponse != null && WSResponse != '') {

                log.error("Response");
                var existe = '';
                try {
                    var fileOBJ = file.load(id_receivedXML);
                    existe = true;
                    log.error("existe en true");
                } catch (err) {
                    existe = false;
                    log.error("existe en false");
                }

                if (id_receivedXML == null || id_receivedXML == '' || existe == false) {
                    fileXML[i] = file.create({
                        name: FileName + " - RECEIVE.xml",
                        // name: namereceived + ".txt",
                        fileType: file.Type.XMLDOC,
                        contents: WSResponse
                    });
                    fileXML[i].folder = id_print4;
                    idcontenido[0] = fileXML[i].save();
                    i++;
                } else {
                    fileXML[i] = file.load({
                        id: id_receivedXML
                    });
                    nameReceivedXML = fileXML[i].name;
                    contentReceivedXML = fileXML[i].getContents();
                    idcontenido[0] = fileXML[i].save();

                    if (contentReceivedXML != WSResponse) {
                        fileXML[i] = file.create({
                            name: nameReceivedXML,
                            fileType: file.Type.XMLDOC,
                            contents: WSResponse,
                            folder: id_print4
                        });
                        idcontenido[0] = fileXML[i].save();
                    }

                    if (nameReceivedXML != FileName + " - RECEIVE.xml") {
                        fileXML[i] = file.load({
                            id: idcontenido[0]
                        });
                        fileXML[i].name = FileName + " - RECEIVE.xml";
                        idcontenido[0] = fileXML[i].save();
                    }
                    i++;
                }
            }

            if (WSRespCDR != null && WSRespCDR != '') {

                var existe = '';
                try {
                    var fileOBJ = file.load(id_receivedCDR);
                    existe = true;
                } catch (err) {
                    existe = false;
                }

                if (id_receivedCDR == null || id_receivedCDR == '' || existe == false) {
                    fileXML[i] = file.create({
                        name: FileName + " - CDR.xml",
                        // name: namereceived + ".txt",
                        fileType: file.Type.XMLDOC,
                        contents: WSRespCDR
                    });
                    fileXML[i].folder = id_print4;
                    idcontenido[1] = fileXML[i].save();
                    i++;
                } else {
                    fileXML[i] = file.load({
                        id: id_receivedCDR
                    });
                    nameReceivedCDR = fileXML[i].name;
                    contentReceivedCDR = fileXML[i].getContents();
                    idcontenido[1] = fileXML[i].save();

                    if (contentReceivedCDR != WSRespCDR) {
                        fileXML[i] = file.create({
                            name: nameReceivedCDR,
                            fileType: file.Type.XMLDOC,
                            contents: WSRespCDR,
                            folder: id_print4
                        });
                        idcontenido[1] = fileXML[i].save();
                    }

                    if (nameReceivedCDR != FileName + " - CDR.xml") {
                        fileXML[i] = file.load({
                            id: idcontenido[1]
                        });
                        fileXML[i].name = FileName + " - CDR.xml";
                        idcontenido[1] = fileXML[i].save();
                    }
                    i++;
                }
            }

            if (WSDownloadPDF != null && WSDownloadPDF != '') {

                var namepdf = FileName;

                if (exito_pdf) {
                    fileXML[i] = file.create({
                        name: namepdf + ".pdf",
                        fileType: file.Type.PDF,
                        contents: WSDownloadPDF
                    });

                    fileXML[i].folder = id_print4;
                    idcontenido[2] = fileXML[i].save();
                } else {
                    namepdf = 'ResponsePDF';
                    fileXML[i] = file.create({
                        name: namepdf + ".xml",
                        fileType: file.Type.XMLDOC,
                        contents: WSDownloadPDF
                    });
                }

            }

            if (WSBZResponse != null && WSBZResponse != '') {
                var WSResponse_get = http.get({
                    url: WSBZResponse
                });
                WSBZResponse = DecodificarBASE64(WSResponse_get.body);

                fileXML[i] = file.create({
                    name: FileName + " - RECEIVE.xml",
                    fileType: file.Type.XMLDOC,
                    contents: WSBZResponse
                });
                i++;
            }

            if (WSBZRespCDR != null && WSBZRespCDR != '') {
                var WSRespCDR_get = http.get({
                    url: WSBZRespCDR
                });
                WSBZRespCDR = DecodificarBASE64(WSRespCDR_get.body);

                fileXML[i] = file.create({
                    name: FileName + " - CDR.xml",
                    // name: namereceived + ".txt",
                    fileType: file.Type.XMLDOC,
                    contents: WSBZRespCDR
                });
                i++;
            }

            var subject = '';
            if (exito) {
                // subject = "NuFocus - " + nameTypeDoc + " PE " + tranID + ": " + doc_status;
                subject = EMIS_NAME + " - " + nameTypeDoc + " PE " + tranID + ": " + "Descarga de PDF y XML";
            } else {
                subject = EMIS_NAME + " - " + nameTypeDoc + " PE " + tranID + ": Error";
            }

            if (COPIED_EMPLOYEE != '') {
                email.send({
                    author: currentuser,
                    recipients: [emailUser, COPIED_EMPLOYEE],
                    subject: subject,
                    body: body,
                    attachments: fileXML
                });
            } else {
                email.send({
                    author: currentuser,
                    recipients: emailUser,
                    subject: subject,
                    body: body,
                    attachments: fileXML
                });
            }
        }

        function WSAuthentication() {

            if (PROV_WS) {
                var InputString = USER + ':' + PASSWORD;
                var _token = CodificarXML(InputString);
                tokenResponse = 'Basic ' + _token;
                TOKEN = tokenResponse;
            } else {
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
            }

            return tokenResponse;
        }

        function CodificarXML(stringInput) {

            var hexEncodedString = encode.convert({
                string: stringInput,
                inputEncoding: encode.Encoding.UTF_8,
                outputEncoding: encode.Encoding.BASE_64
            });

            return hexEncodedString;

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
                mensajeError = 'Descarga de XML de respuesta y PDF';
                exito_pdf = true;
            } else if (authCode == '202') {
                doc_status = "Validado";
                mensajeError = 'Descarga de XML de respuesta con PDF en proceso';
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

        function WSDownloadResponse() {

            var _url = URL_WS;

            var soapHeaders = {
                "Content-Type": "text/xml",
                "Authorization": TOKEN
            };

            var xmlEnvio =
                '<ConsultCmd output="PDF">' +
                '<parametros/>' +
                '<parameter value="' + EMIS_RUC + '" name="idEmisor"/>' +
                '<parameter value="' + TIPO_DOC + '" name="tipoDocumento"/>' +
                '<parameter value="' + NUMERO_DOC.split('-')[0] + '" name="serieGrupoDocumento"/>' +
                '<parameter value="' + NUMERO_DOC.split('-')[1] + '" name="numeroCorrelativoInicio"/>' +
                '<parameter value="' + NUMERO_DOC.split('-')[1] + '" name="numeroCorrelativoFin"/>' +
                '</ConsultCmd>';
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

            var __fileXML = new Array();

            var documentRequest =
                https.post({
                    url: _url,
                    body: bodyString,
                    headers: soapHeaders
                });
          log.error("_url", _url); 
          log.error("bodyString", bodyString);
          log.error("soapHeaders", soapHeaders);
          log.error("documentRequest", documentRequest);

            var authCode = documentRequest.code;
            var documentResponse = documentRequest.body;

            /*__fileXML[0] = file.create({
                name: "pruebaaa.xml",
                fileType: file.Type.XMLDOC,
                contents: documentResponse
            });

            __fileXML[1] = file.create({
                name: "pruebaaa22222.xml",
                fileType: file.Type.XMLDOC,
                contents: replaceInXML(documentResponse)
            });

            email.send({
                author: 96014,
                recipients: 'thali.quiroz@gmail.com',
                subject: 'prueba2 test',
                body: 'body',
                attachments: __fileXML
            });*/

            documentResponse = replaceInXML(documentResponse);
            if (authCode == '200') {
                var _xmlSection = documentResponse.split('xmlResult>')[1];
                if (_xmlSection != null && _xmlSection != '') {

                    //xmlFileSignUrl
                    _xmlFileSignUrl = _xmlSection.split('xmlFileSignUrl>')[1];
                    if (_xmlFileSignUrl != null && _xmlFileSignUrl != '') {
                        _xmlFileSignUrl = _xmlFileSignUrl.substring(0, _xmlFileSignUrl.length - 2);
                    }
                    //log.error("_xmlFileSignUrl", _xmlFileSignUrl);

                    //pdfFileUrl
                    _pdfFileUrl = _xmlSection.split('pdfFileUrl>')[1];
                    if (_pdfFileUrl != null && _pdfFileUrl != '') {
                        _pdfFileUrl = _pdfFileUrl.substring(0, _pdfFileUrl.length - 2);
                    }
                    //log.error("_pdfFileUrl", _pdfFileUrl);

                    //xmlFileSunatUrl
                    _xmlFileSunatUrl = _xmlSection.split('xmlFileSunatUrl>')[1];
                    if (_xmlFileSunatUrl != null && _xmlFileSunatUrl != '') {
                        _xmlFileSunatUrl = _xmlFileSunatUrl.substring(0, _xmlFileSunatUrl.length - 2);

                        //messageSunat
                        var _messageSunat = _xmlSection.split('messageSunat>')[1];
                        if (_messageSunat != null && _messageSunat != '') {
                            _messageSunat = _messageSunat.substring(0, _messageSunat.length - 2);
                            if (typeRecord == 'customtransaction_ns_comp_ret') {
                                mensajeError = _messageSunat;
                            } else {
                                //_messageSunat = JSON.parse(_messageSunat);
                                //mensajeError = _messageSunat.mensaje;
                              mensajeError = _messageSunat;
                            }
                        }
                        var _xmlstatusSunat = _xmlSection.split('statusSunat>')[1];
                        //log.error("_xmlstatusSunat", _xmlstatusSunat);
                        if (_xmlstatusSunat != null && _xmlstatusSunat != '') {
                            _xmlstatusSunat = _xmlstatusSunat.substring(0, _xmlstatusSunat.length - 2);
                           // log.error("_xmlstatusSunat", _xmlstatusSunat);
                            if (_xmlstatusSunat == 'AC_03') {
                                doc_status = 'ACEPTADO SUNAT';
                            } else if (_xmlstatusSunat == 'RC_05') {
                                doc_status = 'RECHAZADO';
                            } else if (_xmlstatusSunat == 'ED_06') {
                                doc_status = 'ENVIADO A DECLARAR';
                            } else if (_xmlstatusSunat == 'PE_09') {
                                doc_status = 'PENDIENTE DE ENVIO';
                            } else if (_xmlstatusSunat == 'AN_04') {
                                doc_status = 'ANULADO';
                            } else {
                                doc_status = 'EMITIDO';
                            }
                        }
                      exito = true;
                    } else {
                        var _CodeStatusResponse = _xmlSection.split('codeStatus>')[1];
                        if (_CodeStatusResponse != null && _CodeStatusResponse != '') {
                            _CodeStatusResponse = _CodeStatusResponse.substring(0, _CodeStatusResponse.length - 2);
                            var _DescripDetail = _xmlSection.split('descriptionDetail>')[1];
                            if (_DescripDetail != null && _DescripDetail != '') {
                                _DescripDetail = _DescripDetail.substring(0, _DescripDetail.length - 2);
                                mensajeError = _DescripDetail;
                            } else {
                                mensajeError = _xmlSection;
                            }
                        }
                        doc_status = 'Error';
                    }
                    //log.error("_xmlFileSunatUrl", _xmlFileSunatUrl);
                }
            } else {
                mensajeError = documentResponse;
                doc_status = "Error";
            }

            return documentResponse;
        }

        function printPDFandXML(_internalId) {

            var output = url.resolveScript({
                scriptId: 'customscript_ns_ei_print_filecab_stlt',
                deploymentId: 'customdeploy_ns_ei_print_filecab_stlt',
                returnExternalUrl: false,
            });

            if (idcontenido[0] != null && idcontenido[0] != '' && idcontenido[0] != 'undefined') {
                output1 = output.split('&compid')[0] + '&idcontenido=' + idcontenido[0];
            }

            if (idcontenido[1] != null && idcontenido[1] != '' && idcontenido[1] != 'undefined') {
                output2 = output.split('&compid')[0] + '&idcontenido=' + idcontenido[1];
            }

            if (idcontenido[1] != null && idcontenido[1] != '' && idcontenido[1] != 'undefined') {
                output3 = output.split('&compid')[0] + '&idcontenido=' + idcontenido[2];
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

            //var subsidixmlpdf = 'XML and PDF ' + initialCountry;
            var subsidixmlpdf = 'XML and PDF PE';
            var id_print3 = Consult_folder(subsidixmlpdf, id_print1);

            if (subsi) {
                id_print4 = Consult_folder(subsiTransactext, id_print3);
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
            var resultado_busqueda = busfolder.run().getRange(0, 100);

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

        function replaceInXML(strXML) {
            strXML = strXML.replace(/<!\[CDATA\[/g, '');
            strXML = strXML.replace(/&lt;!\[CDATA\[/g, '');
            strXML = strXML.replace(/]]>/g, '');
            strXML = strXML.replace(/]]&gt;/g, '');
            strXML = strXML.replace(/&gt;/g, '>');
            strXML = strXML.replace(/&lt;/g, '<');

            return strXML;
        }

        // function catchError(p_msg, p_status) {
        //     logError(p_status, p_msg);
        //     // result.success = false;
        //     // result.message = p_msg;
        // }

        function logError(doc_status, resp) {
            var logRecord = record.create({
                type: 'customrecord_ns_ei_log_documents'
            });
            logRecord.setValue('custrecord_ns_ei_log_rel_trans', internalId);
            logRecord.setValue('custrecord_ns_ei_log_subsidiary', subsiTransac);
            logRecord.setValue('custrecord_ns_ei_log_employee', currentuser);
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

        function ActualizaStatus(_internalId) {
           
            var busqEIStatus = search.create({
                type: 'customrecord_ns_ei_document_status',
                columns: ['custrecord_ns_ei_ds_id_resu_baja'],
                filters: [
                    ['custrecord_ns_ei_ds_doc', 'anyof', _internalId]
                ]
            });
            var resultEIStatus = busqEIStatus.run().getRange(0, 1000);
             log.debug('ActualizaStatus resultEIStatus', resultEIStatus);
            if (resultEIStatus != null && resultEIStatus.length != 0) {
              if(resultEIStatus[0].getValue('custrecord_ns_ei_ds_id_resu_baja') != ''){
                var resumenID = resultEIStatus[0].getValue('custrecord_ns_ei_ds_id_resu_baja');
                var status = WSResponseBaja(resumenID.split('-'));
                log.debug('ActualizaStatus STATUSRA', status);
                record.submitFields({
                     type: 'customrecord_ns_ei_document_status',
                     id: resultEIStatus[0].id,
                     values: {
                         custrecord_ns_ei_ds_status_resu_baja: status
                     },
                     options: {
                         enableSourcing: false,
                         ignoreMandatoryFields: true
                     }
                });
                voidTransaccion(status, typeRecord,internalId);
              } 
            } 

        }

        function WSResponseBaja(resumenID) {

            var _url = URL_WS;

            var soapHeaders = {
                "Content-Type": "text/xml",
                "Authorization": TOKEN
            };

            var xmlEnvio =
                '<ConsultCmd output="PDF">' +
                '<parametros/>' +
                '<parameter value="' + EMIS_RUC + '" name="idEmisor"/>' +
                '<parameter value="RA" name="tipoDocumento"/>' +
                '<parameter value="' + resumenID[0]+'-'+resumenID[1] + '" name="serieGrupoDocumento"/>' +
                '<parameter value="' + resumenID[2]+ '" name="numeroCorrelativoInicio"/>' +
                '<parameter value="' + resumenID[2] + '" name="numeroCorrelativoFin"/>' +
                '</ConsultCmd>';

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

            var __fileXML = new Array();

            var documentRequest =
                https.post({
                    url: _url,
                    body: bodyString,
                    headers: soapHeaders
                });

            var authCode = documentRequest.code;
            var documentResponse = documentRequest.body;

            documentResponse = replaceInXML(documentResponse);
            if (authCode == '200') {
                var _xmlSection = documentResponse.split('xmlResult>')[1];
                if (_xmlSection != null && _xmlSection != '') {
                    //xmlFileSunatUrl
                    _xmlFileSunatUrl = _xmlSection.split('xmlFileSunatUrl>')[1];
                    if (_xmlFileSunatUrl != null && _xmlFileSunatUrl != '') {
                        _xmlFileSunatUrl = _xmlFileSunatUrl.substring(0, _xmlFileSunatUrl.length - 2);

                        var _xmlstatusSunat = _xmlSection.split('statusSunat>')[1];
                        //log.error("_xmlstatusSunat", _xmlstatusSunat);
                        if (_xmlstatusSunat != null && _xmlstatusSunat != '') {
                            _xmlstatusSunat = _xmlstatusSunat.substring(0, _xmlstatusSunat.length - 2);
                            log.error("_xmlstatusSunat", _xmlstatusSunat);
                            if (_xmlstatusSunat == 'AC_03') {
                                doc_status = 'ACEPTADO SUNAT';
                            } else if (_xmlstatusSunat == 'RC_05') {
                                doc_status = 'RECHAZADO';
                            } else if (_xmlstatusSunat == 'ED_06') {
                                doc_status = 'ENVIADO A DECLARAR';
                            } else if (_xmlstatusSunat == 'PE_09') {
                                doc_status = 'PENDIENTE DE ENVIO';
                            } else if (_xmlstatusSunat == 'AN_04') {
                                doc_status = 'ANULADO';
                            } else {
                                doc_status = 'EMITIDO';
                            }
                        }
                      exito = true;
                    } else {
                        var _CodeStatusResponse = _xmlSection.split('codeStatus>')[1];
                        if (_CodeStatusResponse != null && _CodeStatusResponse != '') {
                            _CodeStatusResponse = _CodeStatusResponse.substring(0, _CodeStatusResponse.length - 2);
                            var _DescripDetail = _xmlSection.split('descriptionDetail>')[1];
                            if (_DescripDetail != null && _DescripDetail != '') {
                                _DescripDetail = _DescripDetail.substring(0, _DescripDetail.length - 2);
                                mensajeError = _DescripDetail;
                            } else {
                                mensajeError = _xmlSection;
                            }
                        }
                        doc_status = 'Error';
                    }
                    //log.error("_xmlFileSunatUrl", _xmlFileSunatUrl);
                }
            } else {
                mensajeError = documentResponse;
                doc_status = "Error";
            }

            return doc_status;
        }

        function voidTransaccion(doc_status,transaccion, idTransaccion){
          if(doc_status == 'ACEPTADO SUNAT'){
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
             var voidSalesOrderId = transaction.void({
                type: transaccion, //disable Void Transactions Using Reversing Journals in Account Pref
                id: idTransaccion
             });
             configValue = accountingConfig.getValue({
                  fieldId: 'REVERSALVOIDING'
             });
             if(!configValue){
              accountingConfig.setValue({
                  fieldId: 'REVERSALVOIDING',
                  value: true
              });
              accountingConfig.save();
            }
            }else{
              var voidSalesOrderId = transaction.void({
                type: transaccion, //disable Void Transactions Using Reversing Journals in Account Pref
                id: idTransaccion
             });
            }
            
             log.debug('voidSalesOrderId',voidSalesOrderId)
          }
            
        }


        return {
            onRequest: onRequest
        };
    });