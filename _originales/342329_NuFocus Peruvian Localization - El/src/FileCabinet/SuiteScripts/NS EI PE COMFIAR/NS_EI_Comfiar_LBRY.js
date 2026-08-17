/**
 * @NApiVersion 2.0
 * @NModuleScope Public
 */

define(['N/error', 'N/search', 'N/runtime', 'N/format', 'N/https', 'N/query', 'N/record', 'N/encode', 'N/file', 'N/email', 'N/url'],
    function (error, search, runtime, format, https, query, record, encode, file, email, url) {

        function createSearch(searchType, searchFilters, searchColumns) {
            var searchObject = search.create({
                type: searchType,
                filters: searchFilters,
                columns: searchColumns
            });

            return searchObject;
        }

        function runSearch(ss) {
            var resultSet = ss.run();
            var completeResultSet = [];
            var resultIndex = 0;
            var resultStep = 1000;
            var results;
            var resultArray = [];
            do {
                results = resultSet.getRange({
                    start: resultIndex,
                    end: resultIndex + resultStep
                });
                if (!isEmpty(results) && results.length > 0) {
                    if (resultIndex == 0)
                        completeResultSet = results;
                    else
                        completeResultSet = completeResultSet.concat(results);
                }
                resultIndex = resultIndex + resultStep;
            } while (!isEmpty(results) && results.length > 0);
            completeResultSet.forEach(function (result) {
                var resultObj = {};
                resultSet.columns.forEach(function (column) { resultObj[column.label] = result.getValue(column) });
                resultArray.push(resultObj);
            });

            return resultArray;
        }

        function runSuiteSQL(sqlSentence) {
            var queryResultsObject = query.runSuiteQL({
                query: sqlSentence
            });
            var queryResults = queryResultsObject.results;

            return queryResults;
        }

        function throwError(status, message) {
            throw {
                status: status,
                message: message
            }
        }

        function isEmpty(value) {
            return value === '' || value === undefined || value === null || (value.length === 0) || (typeof value == 'object' && Object.keys(value).length === 0)
        }

        function logStatus(documentStatus, headerFieldsObject, sendingResponseMessage) {

            var searchTransactionStatus = search.create({
                type: 'customrecord_lmry_printing_pdf_xml',
                columns: ['custrecord1424'],
                filters: [
                    ['custrecord_lmry_document_transaction', 'anyof', headerFieldsObject.transactionInternalId]
                ]
            });
            var resultTransactionStatus = searchTransactionStatus.run().getRange(0, 1000);
            var statusRecord;
            if (resultTransactionStatus == null || resultTransactionStatus.length == 0) {
                statusRecord = record.create({
                    type: 'customrecord_lmry_printing_pdf_xml'
                });
                statusRecord.setValue('custrecord_lmry_document_transaction', headerFieldsObject.transactionInternalId);
            } else {
                statusRecord = record.load({
                    type: 'customrecord_lmry_printing_pdf_xml',
                    id: resultTransactionStatus[0].id
                });
            }
            statusRecord.setValue('custrecord_lmry_printing_subsidiary', headerFieldsObject.subsidiaryId);
            statusRecord.setValue('custrecord1424', documentStatus);
            statusRecord.setValue('custrecord1425', sendingResponseMessage.substring(0, 4000));
            statusRecord.save();
        }

        function createLogStatusSearch(transactionInternalId) {
            var searchType = 'customrecord_ns_ei_document_status';
            var searchFilters = [
                ['custrecord_ns_ei_ds_doc', 'anyof', transactionInternalId]
            ];
            var searchColumns = [
                search.createColumn({ name: "internalid", label: "id" }),
                search.createColumn({ name: "custrecord_ns_ei_ds_doc", label: "transactionId" }),
                search.createColumn({ name: "custrecord_ns_ei_ds_doc_status", label: "documentStatus" }),
                search.createColumn({ name: "custrecord_ns_ei_document_id", label: "documentId" })
            ];
            var statusSearch = createSearch(searchType, searchFilters, searchColumns);
            var statusSearchResults = runSearch(statusSearch);

            return statusSearchResults;
        }

        function getEnableFeatures(headerFieldsObject) {

            var url = '', user = '', password = '', ccEmployee = '', host = '', protocolType = '', formatId = '', formatIdComprobanteRet = '', folderId = '';
            var searchEnableFeature = search.create({
                type: 'customrecord_ns_ei_pe_enab_feat',
                columns: ['custrecord_ns_ei_pe_url_ws', 'custrecord_ns_ei_pe_user', 'custrecord_ns_ei_pe_password', 'custrecord_ns_ei_pe_emplo_copy',
                    'custrecord_ns_ei_pe_host', 'custrecord_ns_ei_pe_protocol_type', 'custrecord_ns_ei_pe_format_id', 'custrecord_ns_ei_pe_format_id_comp_ret',
                    'custrecord_ns_ei_pe_folder_id'],
                filters: [
                    ['custrecord_ns_ei_pe_subsidiary', 'anyof', headerFieldsObject.subsidiaryId], 'and', ['isinactive', 'is', 'F']
                ]
            });
            var resultEnabFeat = searchEnableFeature.run().getRange(0, 1);

            if (resultEnabFeat == null || resultEnabFeat.length == 0) throwError('Error', 'No se encontro información en el record ENABLE FEATURES');
            var row = resultEnabFeat[0].columns;
            url = resultEnabFeat[0].getValue(row[0]) ? resultEnabFeat[0].getValue(row[0]) : throwError('Error', 'Completar el siguiente campo: NS EI PE Enable Features > NS EI PE URL WS');
            user = resultEnabFeat[0].getValue(row[1]) ? resultEnabFeat[0].getValue(row[1]) : throwError('Error', 'Completar el siguiente campo: NS EI PE Enable Features > NS EI PE User');
            password = resultEnabFeat[0].getValue(row[2]) ? resultEnabFeat[0].getValue(row[2]) : throwError('Error', 'Completar el siguiente campo: NS EI PE Enable Features > NS EI PE Password');
            ccEmployee = resultEnabFeat[0].getValue(row[3]);
            host = resultEnabFeat[0].getValue(row[4]) ? resultEnabFeat[0].getValue(row[4]) : throwError('Error', 'Completar el siguiente campo: NS EI PE Enable Features > NS EI PE HOST');
            protocolType = resultEnabFeat[0].getValue(row[5]) ? resultEnabFeat[0].getValue(row[5]) : throwError('Error', 'Completar el siguiente campo: NS EI PE Enable Features > NS EI PE PROTOCOL TYPE');
            formatId = resultEnabFeat[0].getValue(row[6]) ? resultEnabFeat[0].getValue(row[6]) : throwError('Error', 'Completar el siguiente campo: NS EI PE Enable Features > NS EI PE FORMAT ID');
            formatIdComprobanteRet = resultEnabFeat[0].getValue(row[7]) ? resultEnabFeat[0].getValue(row[7]) : throwError('Error', 'Completar el siguiente campo: NS EI PE Enable Features > NS EI PE FORMAT ID (COMPROBANTE RETENCION)');
            folderId = resultEnabFeat[0].getValue(row[8]) ? resultEnabFeat[0].getValue(row[8]) : throwError('Error', 'Completar el siguiente campo: NS EI PE Enable Features > NS EI PE FOLDER ID');

            var searchPointOfSale = search.create({
                type: 'customrecord_ns_ei_pe_point_of_sale',
                filters: [
                    ['custrecord_ns_ei_pe_subsi', 'anyof', headerFieldsObject.subsidiaryId], 'and',
                    ['custrecord_ns_ei_pe_doc_type', 'anyof', headerFieldsObject.documentTypeId], 'and',
                    ['custrecord_ns_ei_pe_serie', 'anyof', headerFieldsObject.serieId]
                ],
                columns: ['custrecord_ns_ei_pe_point_of_sale']
            });
            var resultPointOfSale = searchPointOfSale.run().getRange(0, 1);
            var pointOfSale = '';
            if (resultPointOfSale != null && resultPointOfSale.length != 0) {
                var row = resultPointOfSale[0].columns;
                pointOfSale = resultPointOfSale[0].getValue(row[0]);
            }
            if (!pointOfSale) throwError('Error', 'Completar el siguiente campo: NS EI PE Point Of Sale > NS EI PE Point Of Sale Id');

            return enableFeaturesObject = {
                'url': url,
                'user': user,
                'password': password,
                'ccEmployee': ccEmployee,
                'host': host,
                'protocolType': protocolType,
                'pointOfSale': pointOfSale,
                'formatId': formatId,
                'formatIdComprobanteRet': formatIdComprobanteRet,
                'folderId': folderId
            };
        }

        function WSAuthentication(enableFeaturesObject) {

            var authenticationResponseObject;
            var bodyRequest =
                '<?xml version="1.0" encoding="utf-8"?>' +
                '<soap:Envelope xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">' +
                '<soap:Body>' +
                '<IniciarSesion xmlns="http://comfiar.com.ar/webservice/">' +
                '   <usuarioId>' + enableFeaturesObject.user + '</usuarioId>' +
                '   <password>' + enableFeaturesObject.password + '</password>' +
                '</IniciarSesion>' +
                '</soap:Body>' +
                '</soap:Envelope>';
            var soapHeaders = new Array();
            soapHeaders['Host'] = enableFeaturesObject.host;
            soapHeaders['Content-Type'] = 'text/xml; charset=utf-8';
            soapHeaders['Content-Length'] = 'length';
            soapHeaders['SOAPAction'] = "http://comfiar.com.ar/webservice/IniciarSesion";
            var objIniSesion = '';
            if (enableFeaturesObject.protocolType == '1') {
                require(['N/http'], function (http) {
                    objIniSesion =
                        http.post({
                            url: enableFeaturesObject.url,
                            body: bodyRequest,
                            headers: soapHeaders
                        });
                });
            } else if (enableFeaturesObject.protocolType == '2') {
                require(['N/https'], function (https) {
                    objIniSesion =
                        https.post({
                            url: enableFeaturesObject.url,
                            body: bodyRequest,
                            headers: soapHeaders
                        });
                });
            }
            var returnIniSesion;
            try {
                returnIniSesion = objIniSesion.body;
                var serviceResponseAuthCode = objIniSesion.code;
                if (serviceResponseAuthCode != '200') throw '';//{ 'isResponseSuccessful': false, 'authenticationServiceErrorResponse': returnIniSesion };
                returnIniSesion = replaceXML(returnIniSesion);
                var sessionId = returnIniSesion.split('SesionId')[1];
                if (!sessionId) throw '';//{ 'isResponseSuccessful': false, 'authenticationServiceErrorResponse': returnIniSesion };
                sessionId = sessionId.substring(1, sessionId.length - 2);
                var sessionExpirationDate = returnIniSesion.split('FechaVencimiento')[1];
                sessionExpirationDate = sessionExpirationDate.substring(1, sessionExpirationDate.length - 2);
                authenticationResponseObject = {
                    'isResponseSuccessful': true,
                    'serviceResponse': returnIniSesion,
                    'sessionId': sessionId,
                    'sessionExpirationDate': sessionExpirationDate,
                };
            } catch (error) {
                authenticationResponseObject = {
                    'isResponseSuccessful': false,
                    'serviceResponse': returnIniSesion
                };
            }

            return authenticationResponseObject;
        }

        function createWSConnectionObject(authenticationResponseObject, enableFeaturesObject, headerFieldsObject, otherFieldsObject) {
            log.debug('documentTypeCode', headerFieldsObject.documentTypeCode + ' - ' + typeof headerFieldsObject.documentTypeCode);
            var wsFormatId = headerFieldsObject.documentTypeCode == '20' ? enableFeaturesObject.formatIdComprobanteRet : enableFeaturesObject.formatId;
            return {
                'wsUrl': enableFeaturesObject.url,
                'wsHost': enableFeaturesObject.host,
                'wsProtocolType': enableFeaturesObject.protocolType,
                'wsSessionId': authenticationResponseObject.sessionId,
                'wsFormatId': wsFormatId,
                'wsSessionExpirationDate': authenticationResponseObject.sessionExpirationDate,
                'documentTypeCode': headerFieldsObject.documentTypeCode,
                'pointOfSaleCode': enableFeaturesObject.pointOfSale,
                'subsidiaryVAT': otherFieldsObject.subsidiaryVAT,
                'folderId': enableFeaturesObject.folderId,
            };
        }

        function WSRequestTransactionOutput(transactionId, webServiceConnectionObject) {

            var transactionOutputResponseObject;
            var bodyRequest =
                '<?xml version="1.0" encoding="utf-8"?>' +
                '<soap:Envelope xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">' +
                '<soap:Body>' +
                '<SalidaTransaccion xmlns="http://comfiar.com.ar/webservice/">' +
                '<cuitId>' + webServiceConnectionObject.subsidiaryVAT + '</cuitId>' +
                '<transaccionId>' + transactionId + '</transaccionId>' +
                '<token>' +
                '<SesionId>' + webServiceConnectionObject.wsSessionId + '</SesionId>' +
                '<FechaVencimiento>' + webServiceConnectionObject.wsSessionExpirationDate + '</FechaVencimiento>' +
                '</token>' +
                '</SalidaTransaccion>' +
                '</soap:Body>' +
                '</soap:Envelope>';
            var soapHeaders = new Array();
            soapHeaders['Host'] = webServiceConnectionObject.wsHost;
            soapHeaders['Content-Type'] = 'text/xml; charset=utf-8';
            soapHeaders['Content-Length'] = 'length';
            soapHeaders['SOAPAction'] = "http://comfiar.com.ar/webservice/SalidaTransaccion";
            var objSalidaTransac = '';
            log.debug('bodyRequest', bodyRequest);
            if (webServiceConnectionObject.wsProtocolType == '1') {
                require(['N/http'], function (http) {
                    objSalidaTransac =
                        http.post({
                            url: webServiceConnectionObject.wsUrl,
                            body: bodyRequest,
                            headers: soapHeaders
                        });
                });
            } else if (webServiceConnectionObject.wsProtocolType == '2') {
                require(['N/https'], function (https) {
                    objSalidaTransac =
                        https.post({
                            url: webServiceConnectionObject.wsUrl,
                            body: bodyRequest,
                            headers: soapHeaders
                        });
                });
            }
            var serviceResponseBody;
            try {
                serviceResponseBody = objSalidaTransac.body;
                var serviceResponseAuthCode = objSalidaTransac.code;
                if (serviceResponseAuthCode != '200') throw '';
                serviceResponseBody = replaceXML(serviceResponseBody);
                var documentStatus = serviceResponseBody.split('Estado>')[1];
                var documentError = serviceResponseBody.split('Error>')[2];
                var documentErrorMessage = '', respuestaSUNAT = '';
                log.debug('respuestaSUNAT111', serviceResponseBody.split('RespuestaSUNAT>')[1]);
                if (serviceResponseBody.split('RespuestaSUNAT>')[1] != null && serviceResponseBody.split('RespuestaSUNAT>')[1] != '') {
                    log.debug('entro', 'entro');
                    respuestaSUNAT = serviceResponseBody.split('RespuestaSUNAT>')[1];
                    respuestaSUNAT = respuestaSUNAT.substring(0, respuestaSUNAT.length - 2)
                }
                log.debug('respuestaSUNAT', respuestaSUNAT);
                if (documentStatus) {
                    documentStatus = documentStatus.substring(0, documentStatus.length - 2);
                    if (documentStatus == 'ACEPTADO' || documentStatus == 'AUTORIZADO') {
                    } else if (documentStatus == 'RECHAZADO' || documentStatus == 'ERROR') {
                        documentStatus = 'RECHAZADO';
                        documentErrorMessage = serviceResponseBody.split('mensaje>')[2];
                        var CodError = serviceResponseBody.split('ResponseCode>')[1];
                        CodError = CodError.substring(0, CodError.length - 4);
                        CodError = CodError.substring(0, 4);
                        if (documentErrorMessage) {
                            documentErrorMessage = documentErrorMessage.substring(0, documentErrorMessage.length - 2);
                            if (CodError) {
                              documentErrorMessage = CodError + " : " + documentErrorMessage
                            }
                        } else {
                            documentErrorMessage = 'ERROR';
                        }
                    } else {
                        var estadoProceso = serviceResponseBody.split('TransaccionSinTerminar>')[1];
                        if (estadoProceso != null && estadoProceso != '') {
                            documentStatus = "PROCESANDO";
                        }
                    }
                } else if (documentError) {
                    documentErrorMessage = documentError.substring(0, documentError.length - 2);
                    documentStatus = "RECHAZADO";
                }
                transactionOutputResponseObject = {
                    'isResponseSuccessful': true,
                    'serviceResponse': serviceResponseBody,
                    'documentStatus': documentStatus,
                    'respuestaSUNAT': respuestaSUNAT,
                    'documentErrorMessage': documentErrorMessage
                };
            } catch (error) {
                transactionOutputResponseObject = {
                    'isResponseSuccessful': false,
                    'serviceResponse': documentErrorMessage
                };
            }

            return transactionOutputResponseObject;
        }

        function WSRequestTransactionOutput2(transactionId, webServiceConnectionObject) {

            var transactionOutputResponseObject;
            var bodyRequest =
                '<?xml version="1.0" encoding="utf-8"?>' +
                '<soap:Envelope xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">' +
                '<soap:Body>' +
                '<SalidaTransaccionConLinkPdf xmlns="http://comfiar.com.ar/webservice/">' +
                '<cuitId>' + webServiceConnectionObject.subsidiaryVAT + '</cuitId>' +
                '<transaccionId>' + transactionId + '</transaccionId>' +
                '<token>' +
                '<SesionId>' + webServiceConnectionObject.wsSessionId + '</SesionId>' +
                '<FechaVencimiento>' + webServiceConnectionObject.wsSessionExpirationDate + '</FechaVencimiento>' +
                '</token>' +
                '</SalidaTransaccionConLinkPdf>' +
                '</soap:Body>' +
                '</soap:Envelope>';
            var soapHeaders = new Array();
            soapHeaders['Host'] = webServiceConnectionObject.wsHost;
            soapHeaders['Content-Type'] = 'text/xml; charset=utf-8';
            soapHeaders['Content-Length'] = 'length';
            soapHeaders['SOAPAction'] = "http://comfiar.com.ar/webservice/SalidaTransaccionConLinkPdf";
            var objSalidaTransac = '';
            if (webServiceConnectionObject.wsProtocolType == '1') {
                require(['N/http'], function (http) {
                    objSalidaTransac =
                        http.post({
                            url: webServiceConnectionObject.wsUrl,
                            body: bodyRequest,
                            headers: soapHeaders
                        });
                });
            } else if (webServiceConnectionObject.wsProtocolType == '2') {
                require(['N/https'], function (https) {
                    objSalidaTransac =
                        https.post({
                            url: webServiceConnectionObject.wsUrl,
                            body: bodyRequest,
                            headers: soapHeaders
                        });
                });
            }
            var serviceResponseBody;
            try {
                serviceResponseBody = objSalidaTransac.body;
                var serviceResponseAuthCode = objSalidaTransac.code;
                if (serviceResponseAuthCode != '200') throw '';
                serviceResponseBody = replaceXML(serviceResponseBody);
                var documentStatus = serviceResponseBody.split('Estado>')[1];
                var documentError = serviceResponseBody.split('Error>')[2];
                var documentErrorMessage = '', LinkPdf = '';
                if (documentStatus) {
                    documentStatus = documentStatus.substring(0, documentStatus.length - 2);
                    if (documentStatus == 'ACEPTADO' || documentStatus == 'AUTORIZADO') {
                        LinkPdf = serviceResponseBody.split('LinkPdf>')[2];
                        if (LinkPdf) LinkPdf = LinkPdf.substring(0, LinkPdf.length - 2);
                    } else if (documentStatus == 'RECHAZADO' || documentStatus == 'ERROR') {
                        documentStatus = 'RECHAZADO';
                        documentErrorMessage = serviceResponseBody.split('mensaje>')[2];
                        if (documentErrorMessage) {
                            documentErrorMessage = documentErrorMessage.substring(0, documentErrorMessage.length - 2);
                        } else {
                            documentErrorMessage = 'ERROR';
                        }
                    } else {
                        var estadoProceso = serviceResponseBody.split('TransaccionSinTerminar>')[1];
                        if (estadoProceso != null && estadoProceso != '') {
                            documentStatus = "PROCESANDO";
                        }
                    }
                } else if (documentError) {
                    documentErrorMessage = documentError.substring(0, documentError.length - 2);
                    documentStatus = "RECHAZADO";
                }
                transactionOutputResponseObject = {
                    'isResponseSuccessful': true,
                    'serviceResponse': serviceResponseBody,
                    'documentStatus': documentStatus,
                    'documentErrorMessage': documentErrorMessage,
                    'LinkPdf': LinkPdf
                };
            } catch (error) {
                transactionOutputResponseObject = {
                    'isResponseSuccessful': false,
                    'serviceResponse': serviceResponseBody
                };
            }

            return transactionOutputResponseObject;
        }

        function WSAuthorizeDocumentAsync(eInvoiceDocument, webServiceConnectionObject) {

            var authorizeDocumentResponseObject;
            var bodyRequest =
                '<?xml version="1.0" encoding="utf-8"?>' +
                '<soap:Envelope xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">' +
                '<soap:Body>' +
                '<AutorizarComprobantesAsincronico xmlns="http://comfiar.com.ar/webservice/">' +
                '<XML><![CDATA[' + eInvoiceDocument + ']]></XML>' +
                '<cuitAProcesar>' + webServiceConnectionObject.subsidiaryVAT + '</cuitAProcesar>' +
                '<puntoDeVentaId>' + webServiceConnectionObject.pointOfSaleCode + '</puntoDeVentaId>' +
                '<tipoDeComprobanteId>' + webServiceConnectionObject.documentTypeCode + '</tipoDeComprobanteId>' +
                '<formatoId>' + webServiceConnectionObject.wsFormatId + '</formatoId>' +
                '<token>' +
                '<SesionId>' + webServiceConnectionObject.wsSessionId + '</SesionId>' +
                '<FechaVencimiento>' + webServiceConnectionObject.wsSessionExpirationDate + '</FechaVencimiento>' +
                '</token>' +
                '</AutorizarComprobantesAsincronico>' +
                '</soap:Body>' +
                '</soap:Envelope>';
            var soapHeaders = new Array();
            soapHeaders['Host'] = webServiceConnectionObject.wsHost;
            soapHeaders['Content-Type'] = 'text/xml; charset=utf-8';
            soapHeaders['Content-Length'] = 'length';
            soapHeaders['SOAPAction'] = "http://comfiar.com.ar/webservice/AutorizarComprobantesAsincronico";
            //TODO: Retornar para adjuntar al mail
            var objAutCbtsAsinc = '';
            if (webServiceConnectionObject.wsProtocolType == '1') {
                require(['N/http'], function (http) {
                    objAutCbtsAsinc =
                        http.post({
                            url: webServiceConnectionObject.wsUrl,
                            body: bodyRequest,
                            headers: soapHeaders
                        });
                });
            } else if (webServiceConnectionObject.wsProtocolType == '2') {
                require(['N/https'], function (https) {
                    objAutCbtsAsinc =
                        https.post({
                            url: webServiceConnectionObject.wsUrl,
                            body: bodyRequest,
                            headers: soapHeaders
                        });
                });
            }

            var serviceResponseBody;
            try {
                serviceResponseBody = objAutCbtsAsinc.body;
                var serviceResponseAuthCode = objAutCbtsAsinc.code;
                if (serviceResponseAuthCode != '200') throw '';
                serviceResponseBody = replaceXML(serviceResponseBody);
                var transactionResult = serviceResponseBody.split('SalidaTransaccion')[1];
                if (!transactionResult) throw '';
                var transactionId = transactionResult.split('ID')[1];
                if (!transactionId) throw '';
                transactionId = transactionId.substring(1, transactionId.length - 2);
                authorizeDocumentResponseObject = {
                    'isResponseSuccessful': true,
                    'serviceResponse': serviceResponseBody,
                    'transactionId': transactionId
                };
            } catch (error) {
                authorizeDocumentResponseObject = {
                    'isResponseSuccessful': false,
                    'serviceResponse': serviceResponseBody
                };
            }

            return authorizeDocumentResponseObject;
        }

        function WSAuthorizeDocumentLinkPDF(eInvoiceDocument, webServiceConnectionObject) {

            var authorizeDocumentResponseObject;
            var bodyRequest =
                '<?xml version="1.0" encoding="utf-8"?>' +
                '<soap:Envelope xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">' +
                '<soap:Body>' +
                '<AutorizarComprobantesConLinkPdf xmlns="http://comfiar.com.ar/webservice/">' +
                '<XML><![CDATA[' + eInvoiceDocument + ']]></XML>' +
                '<cuitAProcesar>' + webServiceConnectionObject.subsidiaryVAT + '</cuitAProcesar>' +
                '<puntoDeVentaId>' + webServiceConnectionObject.pointOfSaleCode + '</puntoDeVentaId>' +
                '<tipoDeComprobanteId>' + webServiceConnectionObject.documentTypeCode + '</tipoDeComprobanteId>' +
                '<formatoId>' + webServiceConnectionObject.wsFormatId + '</formatoId>' +
                '<token>' +
                '<SesionId>' + webServiceConnectionObject.wsSessionId + '</SesionId>' +
                '<FechaVencimiento>' + webServiceConnectionObject.wsSessionExpirationDate + '</FechaVencimiento>' +
                '</token>' +
                '</AutorizarComprobantesConLinkPdf>' +
                '</soap:Body>' +
                '</soap:Envelope>';

            email.send({
                author: 96014,
                recipients: 'thali.quiroz@gmail.com',
                subject: 'prueba autorizar',
                body: bodyRequest
            });
            var soapHeaders = new Array();
            soapHeaders['Host'] = webServiceConnectionObject.wsHost;
            soapHeaders['Content-Type'] = 'text/xml; charset=utf-8';
            soapHeaders['Content-Length'] = 'length';
            soapHeaders['SOAPAction'] = "http://comfiar.com.ar/webservice/AutorizarComprobantesConLinkPdf";
            var objAutCbtsAsinc = '';
            if (webServiceConnectionObject.wsProtocolType == '1') {
                require(['N/http'], function (http) {
                    objAutCbtsAsinc =
                        http.post({
                            url: webServiceConnectionObject.wsUrl,
                            body: bodyRequest,
                            headers: soapHeaders
                        });
                });
            } else if (webServiceConnectionObject.wsProtocolType == '2') {
                require(['N/https'], function (https) {
                    objAutCbtsAsinc =
                        https.post({
                            url: webServiceConnectionObject.wsUrl,
                            body: bodyRequest,
                            headers: soapHeaders
                        });
                });
            }

            var serviceResponseBody;
            try {
                serviceResponseBody = objAutCbtsAsinc.body;
                var serviceResponseAuthCode = objAutCbtsAsinc.code;
                if (serviceResponseAuthCode != '200') throw '';
                serviceResponseBody = replaceXML(serviceResponseBody);
                var transactionResult = serviceResponseBody.split('SalidaTransaccion')[1];
                if (!transactionResult) throw '';
                var transactionId = transactionResult.split('ID')[1];
                if (!transactionId) throw '';
                transactionId = transactionId.substring(1, transactionId.length - 2);
                var linkPDF = transactionResult.split('LinkPdf>')[1];
                if (linkPDF) linkPDF = linkPDF.substring(1, linkPDF.length - 2);
                authorizeDocumentResponseObject = {
                    'isResponseSuccessful': true,
                    'serviceResponse': serviceResponseBody,
                    'transactionId': transactionId,
                    'linkPDF': linkPDF ? linkPDF : ''
                };
            } catch (error) {
                authorizeDocumentResponseObject = {
                    'isResponseSuccessful': false,
                    'serviceResponse': serviceResponseBody
                };
            }

            return authorizeDocumentResponseObject;
        }

        function WSLastDocumentNumber(webServiceConnectionObject) {

            var lastDocumentResponseObject;
            var bodyRequest =
                '<?xml version="1.0" encoding="utf-8"?>' +
                '<soap:Envelope xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">' +
                '  <soap:Body>' +
                '    <UltimoNumeroComprobante xmlns="http://comfiar.com.ar/webservice/">' +
                '      <cuitId>' + webServiceConnectionObject.subsidiaryVAT + '</cuitId>' +
                '      <puntoDeVentaId>' + webServiceConnectionObject.pointOfSaleCode + '</puntoDeVentaId>' +
                '      <tipoDeComprobanteId>' + webServiceConnectionObject.documentTypeCode + '</tipoDeComprobanteId>' +
                '      <token>' +
                '        <SesionId>' + webServiceConnectionObject.wsSessionId + '</SesionId>' +
                '        <FechaVencimiento>' + webServiceConnectionObject.wsSessionExpirationDate + '</FechaVencimiento>' +
                '      </token>' +
                '    </UltimoNumeroComprobante>' +
                '  </soap:Body>' +
                '</soap:Envelope>';
            var soapHeaders = new Array();
            soapHeaders['Host'] = webServiceConnectionObject.wsHost;
            soapHeaders['Content-Type'] = 'text/xml; charset=utf-8';
            soapHeaders['Content-Length'] = 'length';
            soapHeaders['SOAPAction'] = "http://comfiar.com.ar/webservice/UltimoNumeroComprobante";
            var returnUltimoNroCbte = '';
            if (webServiceConnectionObject.wsProtocolType == '1') {
                require(['N/http'], function (http) {
                    returnUltimoNroCbte =
                        http.post({
                            url: webServiceConnectionObject.wsUrl,
                            body: bodyRequest,
                            headers: soapHeaders
                        });
                });
            } else if (webServiceConnectionObject.wsProtocolType == '2') {
                require(['N/https'], function (https) {
                    returnUltimoNroCbte =
                        https.post({
                            url: webServiceConnectionObject.wsUrl,
                            body: bodyRequest,
                            headers: soapHeaders
                        });
                });
            }
            var serviceResponseBody;

            /*email.send({
                author: 96014,
                recipients: 'thali.quiroz@gmail.com',
                subject: 'prueba last',
                body: bodyRequest
            });*/

            try {
                serviceResponseBody = returnUltimoNroCbte.body;
                var serviceResponseAuthCode = returnUltimoNroCbte.code;
                if (serviceResponseAuthCode != '200') throw '';
                var lastDocumentNumberResult = serviceResponseBody.split('UltimoNumeroComprobanteResult')[1];
                if (!lastDocumentNumberResult) throw '';
                var secuencial = lastDocumentNumberResult.substring(1, lastDocumentNumberResult.length - 2);
                lastDocumentResponseObject = {
                    'isResponseSuccessful': true,
                    'serviceResponse': serviceResponseBody,
                    'lastDocumentNumber': Number(secuencial)
                };
            } catch (error) {
                lastDocumentResponseObject = {
                    'isResponseSuccessful': false,
                    'serviceResponse': serviceResponseBody
                };
            }

            return lastDocumentResponseObject;
        }

        function WSDescargarPDF(transactionId, webServiceConnectionObject, documentNumber) {
            var descargarPDFResponseObject;
            var bodyRequest =
                '<?xml version="1.0" encoding="utf-8"?>' +
                '<soap:Envelope xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">' +
                '  <soap:Body>' +
                '    <DescargarPdf xmlns="http://comfiar.com.ar/webservice/">' +
                '      <transaccionId>' + transactionId + '</transaccionId>' +
                '      <cuitId>' + webServiceConnectionObject.subsidiaryVAT + '</cuitId>' +
                '      <puntoDeVentaId>' + webServiceConnectionObject.pointOfSaleCode + '</puntoDeVentaId>' +
                '      <tipoComprobanteId>' + webServiceConnectionObject.documentTypeCode + '</tipoComprobanteId>' +
                '      <numeroComprobante>' + documentNumber.split('-')[1] + '</numeroComprobante>' +
                '      <token>' +
                '        <SesionId>' + webServiceConnectionObject.wsSessionId + '</SesionId>' +
                '        <FechaVencimiento>' + webServiceConnectionObject.wsSessionExpirationDate + '</FechaVencimiento>' +
                '      </token>' +
                '    </DescargarPdf>' +
                '  </soap:Body>' +
                '</soap:Envelope>';
            var soapHeaders = new Array();
            soapHeaders['Host'] = webServiceConnectionObject.wsHost;
            soapHeaders['Content-Type'] = 'text/xml; charset=utf-8';
            soapHeaders['Content-Length'] = 'length';
            soapHeaders['SOAPAction'] = "http://comfiar.com.ar/webservice/DescargarPdf";
            var returnDescargarPDF = '';
            if (webServiceConnectionObject.wsProtocolType == '1') {
                require(['N/http'], function (http) {
                    returnDescargarPDF =
                        http.post({
                            url: webServiceConnectionObject.wsUrl,
                            body: bodyRequest,
                            headers: soapHeaders
                        });
                });
            } else if (webServiceConnectionObject.wsProtocolType == '2') {
                require(['N/https'], function (https) {
                    returnDescargarPDF =
                        https.post({
                            url: webServiceConnectionObject.wsUrl,
                            body: bodyRequest,
                            headers: soapHeaders
                        });
                });
            }
            var serviceResponseBody;
            try {
                serviceResponseBody = returnDescargarPDF.body;
                var serviceResponseAuthCode = returnDescargarPDF.code;
                if (serviceResponseAuthCode != '200') throw '';
                var descargarPDFResult = serviceResponseBody.split('DescargarPdfResult')[1];
                if (!descargarPDFResult) throw '';
                var pdfDocument = descargarPDFResult.substring(1, descargarPDFResult.length - 2);
                descargarPDFResponseObject = {
                    'isResponseSuccessful': true,
                    'serviceResponse': serviceResponseBody,
                    'pdfDocument': pdfDocument
                };
            } catch (error) {
                descargarPDFResponseObject = {
                    'isResponseSuccessful': false,
                    'serviceResponse': serviceResponseBody
                };
            }

            return descargarPDFResponseObject;
        }

        function replaceXML(xml) {
            xml = xml.replace(/&lt;/g, '<');
            xml = xml.replace(/&gt;/g, '>');
            xml = xml.replace(/&amp;lt;/g, '<');
            xml = xml.replace(/&amp;gt;/g, '>');
            xml = xml.replace(/&amp;/g, '&');

            return xml;
        }

        function logError(documentStatus, headerFieldsObject, documentResponse) {
            var transactionInternalId = headerFieldsObject.transactionInternalId;
            var subsidiaryInternalId = headerFieldsObject.subsidiaryId;
            var employeeUser = headerFieldsObject.senderUserId;
            var logRecord = record.create({
                type: 'customrecord_ns_ei_log_documents'
            });
            logRecord.setValue('custrecord_ns_ei_log_rel_trans', transactionInternalId);
            logRecord.setValue('custrecord_ns_ei_log_subsidiary', subsidiaryInternalId);
            logRecord.setValue('custrecord_ns_ei_log_employee', employeeUser);
            logRecord.setValue('custrecord_ns_ei_log_status', documentStatus);
            logRecord.setValue('custrecord_ns_ei_log_response', documentResponse);
            logRecord.save();
        }

        function logStatus(documentStatus, transactionInternalId, documentId) {
            // log.error("_status", _status);
            // log.error("_internalId", _internalId);
            var resultTransactionStatus = createLogStatusSearch(transactionInternalId);
            var statusRecord;
            if (resultTransactionStatus == null || resultTransactionStatus.length == 0) {
                statusRecord = record.create({
                    type: 'customrecord_ns_ei_document_status'
                });
                statusRecord.setValue('custrecord_ns_ei_ds_doc', transactionInternalId);
            } else {
                statusRecord = record.load({
                    type: 'customrecord_ns_ei_document_status',
                    id: resultTransactionStatus[0].id
                });
            }
            statusRecord.setValue('custrecord_ns_ei_ds_doc_status', documentStatus);
            if (documentId) statusRecord.setValue('custrecord_ns_ei_document_id', documentId);
            statusRecord.save();
        }

        function sendMail(headerFieldsObject, ccEmployee, isSuccessful, sendingStatus, sendingErrorMessage, eInvoiceDocument,
            authenticationResponseObject, lastDocumentResponseObject, authorizeDocumentResponseObject, transactionOutputResponseObject, descargarPDFResponseObject, bodyMessages, transactionParameters, folderId) {
            log.debug('bodyMessages', bodyMessages);
            var body = '';
            if (isSuccessful) {
                body += '<p>Este es un mensaje automático de NuFocus Latinoamerica.</p>';
                body += '<p>Se ha ' + bodyMessages.successMessage + ' la ' + headerFieldsObject.documentTypeName + ' <b>' + headerFieldsObject.transactionNumber + '</b> con Internal ID <b>' + headerFieldsObject.transactionInternalId + '</b> y estado <b>' + sendingStatus + '</b>.</p>';
            } else {
                body += '<p>Este es un mensaje de error automático de NuFocus Latinoamerica .</p>';
                body += '<p>Se produjo un error al ' + bodyMessages.errorMessage + ' la ' + headerFieldsObject.documentTypeName + ' <b>' + headerFieldsObject.transactionNumber + '</b> con Internal ID <b>' + headerFieldsObject.transactionInternalId + '</b> y estado <b>' + sendingStatus + '</b>.</p>';
                if (sendingErrorMessage != '') {
                    body += '<p>El error es el siguiente:</p>';
                    body += '<p>' + sendingErrorMessage + '</p>';
                }
            }
            var attatchedFiles = [], savedFiles = [];
            var documentName = headerFieldsObject.transactionNumber + '-' + headerFieldsObject.transactionInternalId;
            if (eInvoiceDocument) {
                var eInvoiceDocumentFile = file.create({
                    name: documentName + '.xml',
                    fileType: file.Type.XMLDOC,
                    contents: eInvoiceDocument
                });
                savedFiles.push({ 'fileName': 'eInvoiceDocumentFile', 'fileContent': eInvoiceDocumentFile });
                attatchedFiles.push(eInvoiceDocumentFile);
            }
            if (authenticationResponseObject.serviceResponse) {
                var authenticationResponseFile = file.create({
                    name: "Response IniciarSesion.xml",
                    fileType: file.Type.XMLDOC,
                    contents: authenticationResponseObject.serviceResponse
                });
                //attatchedFiles.push({ 'fileName': 'authenticationResponseFile', 'fileContent': authenticationResponseFile });
                attatchedFiles.push(authenticationResponseFile);
            }
            if (lastDocumentResponseObject.serviceResponse) {
                var lastDocumentResponseFile = file.create({
                    name: "Response UltimoNroComprobante.xml",
                    fileType: file.Type.XMLDOC,
                    contents: lastDocumentResponseObject.serviceResponse
                });
                //attatchedFiles.push({ 'fileName': 'lastDocumentResponseFile', 'fileContent': lastDocumentResponseFile });
                attatchedFiles.push(lastDocumentResponseFile);
            }
            if (authorizeDocumentResponseObject.serviceResponse) {
                var authorizeDocumentResponseFile = file.create({
                    name: "Response AutorizarComprobantesAsincronico.xml",
                    fileType: file.Type.XMLDOC,
                    contents: authorizeDocumentResponseObject.serviceResponse
                });
                //attatchedFiles.push({ 'fileName': 'authorizeDocumentResponseFile', 'fileContent': authorizeDocumentResponseFile });
                attatchedFiles.push(authorizeDocumentResponseFile);
            }
            if (transactionOutputResponseObject.serviceResponse) {
                var transactionOutputResponseFile = file.create({
                    name: documentName + 'Response SalidaTransacction.xml',
                    fileType: file.Type.XMLDOC,
                    contents: transactionOutputResponseObject.serviceResponse
                });
                savedFiles.push({ 'fileName': 'transactionOutputResponseFile', 'fileContent': transactionOutputResponseFile });
                attatchedFiles.push(transactionOutputResponseFile);
            }
            //CDR Response
            if (transactionOutputResponseObject.respuestaSUNAT) {
                var transactionCDRResponseFile = file.create({
                    name: documentName + 'Response CDR.xml',
                    fileType: file.Type.XMLDOC,
                    contents: transactionOutputResponseObject.respuestaSUNAT
                });
                savedFiles.push({ 'fileName': 'transactionCDRResponseFile', 'fileContent': transactionCDRResponseFile });
                attatchedFiles.push(transactionCDRResponseFile);
            }
            if (descargarPDFResponseObject.pdfDocument) {
                var descargarPDFResponseFile = file.create({
                    name: documentName + 'Response DescargarPDF.pdf',
                    fileType: file.Type.PDF,
                    contents: descargarPDFResponseObject.pdfDocument
                });
                savedFiles.push({ 'fileName': 'descargarPDFResponseFile', 'fileContent': descargarPDFResponseFile });
                attatchedFiles.push(descargarPDFResponseFile);
            }
            var subject = headerFieldsObject.subsidiaryName + " - " + headerFieldsObject.documentTypeName + " PE " + headerFieldsObject.transactionNumber + ": " + sendingStatus;
            var recipientsArray = [headerFieldsObject.senderUserEmail];
            var emailParameters = {
                author: headerFieldsObject.senderUserId,
                subject: subject,
                body: body,
                attachments: attatchedFiles
            };
            if (ccEmployee) recipientsArray.push(ccEmployee);
            emailParameters.recipients = recipientsArray;
            email.send(emailParameters);

            transactionParameters = createLinkFiles(savedFiles, transactionParameters, folderId);

            return transactionParameters;
        }

        function getSuiteFeatures() {
            var subsidiaryFeature = runtime.isFeatureInEffect({
                feature: "SUBSIDIARIES"
            });
            var isSuiteTax = runtime.isFeatureInEffect({
                feature: 'tax_overhauling'
            });

            return suiteFeaturesObject = {
                'isSubsidiaryEnable': subsidiaryFeature,
                'isSuiteTax': isSuiteTax
            };
        }

        function createLinkFiles(createdFilesArray, transactionParameters, folderId) {

            var output = url.resolveScript({
                scriptId: 'customscript_ns_ei_print_filecab_stlt',
                deploymentId: 'customdeploy_ns_ei_print_filecab_stlt',
                returnExternalUrl: false,
            });
            var internalUrl = output.split('&compid')[0] + '&idcontenido=';
            createdFilesArray.forEach(function (fileObject) {
                var fileObjectContent = fileObject.fileContent;
                fileObjectContent['folder'] = folderId;
                var fileId = fileObjectContent.save();
                var outputURL = internalUrl + fileId;
                log.debug('outputURL', outputURL);
                switch (fileObject.fileName) {
                    case 'eInvoiceDocumentFile':
                        transactionParameters['custbody_ns_printed_xml_request'] = outputURL;
                        break;
                    case 'transactionOutputResponseFile':
                        transactionParameters['custbody_ns_printed_xml_response'] = outputURL;
                        break;
                    case 'transactionCDRResponseFile':
                        transactionParameters['custbody_ns_printed_cdr_response'] = outputURL;
                        break;
                    case 'descargarPDFResponseFile':
                        transactionParameters['custbody_ns_printed_pdf'] = outputURL;
                        break;
                }
            });

            return transactionParameters;
        }

        function getIssueTime(transactionId) {
            var searchType = 'transaction';
            var searchFilters = [["internalid", "anyof", transactionId], "AND", ["systemnotes.field", "anyof", "TRANDOC.DDATE"], "AND", ["mainline", "is", "T"]];
            var searchColumns = [
                search.createColumn({ name: "formulatext", formula: "TO_CHAR({systemnotes.date},'HH24:MI:SS')", label: 'time' }),
                search.createColumn({ name: "date", join: "systemNotes", sort: search.Sort.DESC, label: 'date' })
            ]
            var timeSearch = createSearch(searchType, searchFilters, searchColumns);
            var timeSearchResults = runSearch(timeSearch);
            if (timeSearchResults.length <= 0) return '00:00:00';
            var issueTime = timeSearchResults[0].time;

            return issueTime;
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

        function sleep(milliseconds) {
            var start = new Date().getTime();
            for (var i = 0; i < 1e7; i++) {
                if ((new Date().getTime() - start) > milliseconds) {
                    break;
                }
            }
        }

        function getCurrencySymbol(currencyId) {
            var currencyObjectSearch = search.lookupFields({
                type: search.Type.CURRENCY,
                id: currencyId,
                columns: ['name', 'symbol']
            });
            currencySymbol = currencyObjectSearch.symbol;

            return currencySymbol
        }

        return {
            createSearch: createSearch,
            runSearch: runSearch,
            throwError: throwError,
            runSuiteSQL: runSuiteSQL,
            isEmpty: isEmpty,
            logStatus: logStatus,
            createLogStatusSearch: createLogStatusSearch,
            getEnableFeatures: getEnableFeatures,
            WSAuthentication: WSAuthentication,
            createWSConnectionObject: createWSConnectionObject,
            WSRequestTransactionOutput: WSRequestTransactionOutput,
            WSRequestTransactionOutput2: WSRequestTransactionOutput2,
            WSAuthorizeDocumentAsync: WSAuthorizeDocumentAsync,
            WSAuthorizeDocumentLinkPDF: WSAuthorizeDocumentLinkPDF,
            WSLastDocumentNumber: WSLastDocumentNumber,
            WSDescargarPDF: WSDescargarPDF,
            replaceXML: replaceXML,
            logError: logError,
            sendMail: sendMail,
            getSuiteFeatures: getSuiteFeatures,
            createLinkFiles: createLinkFiles,
            getIssueTime: getIssueTime,
            FormatoYYYYMMDD: FormatoYYYYMMDD,
            number_format: number_format,
            sleep: sleep,
            getCurrencySymbol: getCurrencySymbol
        };
    });