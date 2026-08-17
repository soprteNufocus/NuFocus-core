/* = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = =\
  ||   This script for customer center (Time)                     ||
  ||                                                              ||
  ||  File Name: NS_EI_PE_Resumen_Comprobante_Retencion_SCHDL.js  ||
  ||                                                              ||
  ||  Version Date           Author        Remarks                ||
  ||  2.0     Oct 12 2022  NuFocus    Use Script 2.0              ||
  \= = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = */
/**
 * @NApiVersion 2.x
 * @NScriptType ScheduledScript
 * @NModuleScope Public
 */
define(["N/record", "N/https", "N/http", "N/file", "N/email", "N/encode", "N/search", "N/format", "N/config", "N/runtime", "N/url", "N/log"],
    function (record, https, http, file, email, encode, search, format, config, runtime, url, log) {

        var TOKEN = '';
        var tranID = '';
        var doc_status = '';
        var EMIS_RUC = '';
        var EMIS_NAME = '';
        var EMIS_EMAIL = '';
        var subsi = '';
        var FileName = '';
        var exito = false;
        var URL_WS = '';
        var USER = '';
        var PASSWORD = '';
        var COPIED_EMPLOYEE = '';
        var user_emp = '';
        var nameUser = '';
        var emailUser = '';
        var scriptObj = '';
        var _xmlFileSignUrl = '';
        var _xmlFileSunatUrl = '';
        var Transacsubsi = '';

        function execute(context) {
            try {

                log.error("INICIO", "INICIO");
                scriptObj = runtime.getCurrentScript();
                var arrayTransacciones = scriptObj.getParameter({
                    name: 'custscript_ns_pe_ret_txn'
                });

                log.error("arrayTransacciones", arrayTransacciones + ' - ' + arrayTransacciones.length);
                var p_subsidiaria = scriptObj.getParameter({
                    name: 'custscript_ns_pe_ret_subsi'
                });
                log.error("subsi", p_subsidiaria);

                user_emp = scriptObj.getParameter({
                    name: 'custscript_ns_pe_ret_employee'
                });
                if (user_emp == '' || user_emp == null) {
                    myError.prototype = Object.create(Error.prototype);
                    myError.prototype.constructor = myError;
                    throw new myError("Must have an assigned employee in 'NS PE EMAIL EMPLOYEE E-INVOICE' of GENERAL PREFERENCE.");
                }

                var recEmp = search.lookupFields({
                    type: search.Type.EMPLOYEE,
                    id: user_emp,
                    columns: ['firstname', 'email']
                });
                nameUser = recEmp.firstname;
                emailUser = recEmp.email;

                if (emailUser == '' || emailUser == null) {
                    myError.prototype = Object.create(Error.prototype);
                    myError.prototype.constructor = myError;
                    throw new myError("The assigned employee in 'General Preference' does not have an email.");
                }

                subsi = runtime.isFeatureInEffect({
                    feature: "SUBSIDIARIES"
                });

                var busqTxAcept = search.load({
                    id: 'customsearch_ns_ei_pe_consult_txn_2'
                });

                if (p_subsidiaria) {
                    Transacsubsi = p_subsidiaria;
                }

                log.error("88");
                if (arrayTransacciones) {
                    var aux_arrayTransacciones = arrayTransacciones.match(/\b\d*\b/g);
                    arrayTransacciones = [];
                    if (aux_arrayTransacciones) {
                        for (i = 0; i < aux_arrayTransacciones.length; i++) {
                            if (aux_arrayTransacciones[i]) arrayTransacciones.push(aux_arrayTransacciones[i]);
                        }
                    }

                    log.error("arrayTransacciones", arrayTransacciones);

                    var filterArrayTransacciones = search.createFilter({
                        name: 'internalid',
                        operator: 'anyof',
                        values: arrayTransacciones
                    })
                    busqTxAcept.filters.push(filterArrayTransacciones);
                }

                var contTransacciones = 0;
                var resultTxAcept = busqTxAcept.run().getRange(0, 1000);
                var flag_feat = false;
                log.error("longitud", resultTxAcept.length);
                var reversionItem = '';
                var fechaReversion = FormatoYYYYMMDD(new Date());
                tranID = 'RR-' + fechaReversion.replace(/-/gi, '') + '-001';
                log.error("tranID", tranID);
                FileName = tranID;
                for (var i = 0; i < resultTxAcept.length && resultTxAcept != null; i++) {
                    log.error("resultTxAcept", resultTxAcept);
                    log.error("# Transaccion", contTransacciones);
                    var col = resultTxAcept[i].columns;
                    var internalId = resultTxAcept[i].getValue(col[7]);
                    var fechaComprobante = FormatoYYYYMMDD(resultTxAcept[i].getValue(col[8]));
                    var serie = resultTxAcept[i].getValue(col[3]);
                    var docNumber = resultTxAcept[i].getValue(col[4]);
                    var subsiTransac = Transacsubsi;
                    log.error("subsiTransac", subsiTransac);
                    if (!flag_feat) {
                        if (!getEnableFeatures(subsiTransac) || !getEntityFields(subsiTransac, subsi)) {
                            log.error("Algo fallo en enable feature o en el entity fields, se debe salir.");
                        } else {
                            var resultAuthentication = WSAuthentication();
                            TOKEN = resultAuthentication;
                            if (TOKEN == '') {
                                log.error("No hay servicio efact, se debe salir.");
                            }
                        }
                        flag_feat = true;
                    }

                    if (flag_feat) {
                        reversionItem += '\n<ReversionItem>' +
                            '\n<indicador>D</indicador>' +
                            '\n<tipoDocumentoRevertido>20</tipoDocumentoRevertido>' +
                            '\n<serieDocumentoRevertido>' + serie + '</serieDocumentoRevertido>' +
                            '\n<correlativoDocRevertido>' + docNumber + '</correlativoDocRevertido>' +
                            '\n<motivoReversion>ERROR</motivoReversion>' +
                            '\n<numeroOrdenItem>' + Number(i + 1) + '</numeroOrdenItem>' +
                            '\n</ReversionItem>';
                    }
                    if (arrayTransacciones) {
                        arrayTransacciones.shift();
                        log.error('Transaccion procesada', internalId)
                        log.error('Transacciones restantes', arrayTransacciones)
                    }
                    contTransacciones++;
                }

                var documentoReversion = '';
                var resultInvoicing = '';
                log.error("reversionItem", reversionItem);
                if (reversionItem != '') {
                    documentoReversion = '<SignOnLineReversionCmd' +
                        ' declare-sunat="1" replicate="1" output="">' +
                        '<parametros/>' +
                        '<parameter value="' + EMIS_RUC + '" name="idEmisor"/>' +
                        '<parameter value="RR" name="tipoDocumento"/>' +
                        '<documento>' +
                        '<correoEmisor>' + EMIS_EMAIL + '</correoEmisor>' +
                        '<reversionTipo>RR</reversionTipo>' +
                        '<razonSocialEmisor>' + EMIS_NAME + '</razonSocialEmisor>' +
                        '<numeroRucEmisor>' + EMIS_RUC + '</numeroRucEmisor>' +
                        '<tipoDocumentoEmisor>6</tipoDocumentoEmisor>' +
                        '<fechaDocumentoRevertido>' + fechaComprobante + '</fechaDocumentoRevertido>' +
                        '<serieNumeroReversion>' + tranID + '</serieNumeroReversion>' +
                        '<fechaGeneracionReversion>' + fechaReversion + '</fechaGeneracionReversion>' +
                        reversionItem +
                        '</documento>' +
                        '</SignOnLineReversionCmd>';
                    log.error("documentoReversion", documentoReversion);
                    resultInvoicing = WSInvoicing(documentoReversion);
                }

                sendMail(resultAuthentication, resultInvoicing);
                //log.error("doc_status", doc_status);

                log.error("FIN", "FIN");

            } catch (e) {
                log.error("Catch", e.valueOf().toString().substring(0, 299));
            }
        }

        function WSInvoicing(processedRendererString) {

            var _url = URL_WS;

            var soapHeaders = {
                "Content-Type": "text/xml",
                "Authorization": TOKEN
            };

            var bodyString =
                '<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:ws="http://ws.ce.ebiz.com/">' +
                '<soapenv:Header/>' +
                '<soapenv:Body>' +
                '<ws:invoke>' +
                '<command>' +
                '<![CDATA[' + processedRendererString + ']]>' +
                '</command>' +
                '</ws:invoke>' +
                '</soapenv:Body>' +
                '</soapenv:Envelope>';

            /*email.send({
                author: 96014,
                recipients: '11200158@unmsm.edu.pe',
                subject: 'subject88' + TOKEN,
                body: bodyString + '\n url: ' + _url + '\n headers: ' + soapHeaders + '\n TOKEN: ' + TOKEN
            });*/

            var documentRequest =
                https.post({
                    url: _url,
                    body: bodyString,
                    headers: soapHeaders
                });

            var authCode = documentRequest.code;
            var documentResponse = documentRequest.body;
            log.error("documentResponse", authCode + ' - ' + documentResponse);
            documentResponse = replaceInXML(documentResponse);

            if (authCode == '200') {
                var _xmlSection = documentResponse.split('xmlResult>')[1];
                if (_xmlSection != null && _xmlSection != '') {

                    //xmlFileSignUrl
                    _xmlFileSignUrl = _xmlSection.split('xmlFileSignUrl>')[1];
                    if (_xmlFileSignUrl != null && _xmlFileSignUrl != '') {
                        _xmlFileSignUrl = _xmlFileSignUrl.substring(0, _xmlFileSignUrl.length - 2);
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
                        doc_status = 'EXITOSO';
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
                }
            } else {
                mensajeError = documentResponse;
                doc_status = "Error";
            }

            return documentResponse;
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

        function myError(message) {
            this.name = 'ERROR_SCHDL';
            this.message = message;
            this.stack = (new Error()).stack;
        }

        function getEnableFeatures(subsiTransac) {
            try {
                var busqEnabFeat = search.create({
                    type: 'customrecord_ns_ei_pe_enab_feat',
                    columns: ['custrecord_ns_ei_pe_url_ws_bz', 'custrecord_ns_ei_pe_user_bz', 'custrecord_ns_ei_pe_password_bz',
                        'custrecord_ns_ei_pe_emplo_copy'],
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
                        myError.prototype = Object.create(Error.prototype);
                        myError.prototype.constructor = myError;
                        throw new myError("Los campos 'NS EI PE URL WS' o 'NS EI PE User' o 'NS EI PE Password' o 'NS EI PE Folder ID' en 'NS EI PE Enable Features' están vacíos.");
                    } else {
                        return true;
                    }
                } else {
                    myError.prototype = Object.create(Error.prototype);
                    myError.prototype.constructor = myError;
                    throw new myError("El record 'NS EI PE Enable Features' no ha sido configurado para la actual subsidiaria.");
                }
            } catch (e) {
                myError.prototype = Object.create(Error.prototype);
                myError.prototype.constructor = myError;
                throw new myError("La subsidiaria no se ha asignado.");
            }
        }

        function getEntityFields(_subsiTransac, _subsi) {

            if (_subsi) {
                var busqAddressEmis = search.lookupFields({
                    type: 'subsidiary',
                    id: _subsiTransac,
                    columns: ['taxidnum', 'legalname', 'email']
                });
                EMIS_RUC = busqAddressEmis["taxidnum"];
                EMIS_NAME = busqAddressEmis["legalname"];
                EMIS_EMAIL = busqAddressEmis["email"] != '' ? busqAddressEmis["email"] : "-";
            } else {

                var configCompany = config.load({
                    type: config.Type.COMPANY_INFORMATION
                });

                EMIS_RUC = configCompany.getValue('employerid');
                EMIS_NAME = configCompany.getValue('legalname');
                EMIS_EMAIL = configCompany.getValue('email') != '' ? configCompany.getValue('email') : "-";
            }
            if (EMIS_RUC == null || EMIS_RUC == '') {
                myError.prototype = Object.create(Error.prototype);
                myError.prototype.constructor = myError;
                throw new myError("El valor del campo 'VAT REGISTRATION NO.' no está presente en el Emisor.");
            }

            return true;
        }

        function sendMail(WSAuthentication, WSInvoicing) {

            var fileXML = new Array();

            var body = '';
            if (exito) {
                body += '<p>Este es un mensaje automático de NuFocus Latinoamerica.</p>';
                body += '<p>Se han descargado los adjuntos: XML firmado del Resumen Diario de Reversiones del Comprobante de Retención <b>' + tranID + '</b> con estado <b> EXITOSO</b>.</p>';
            } else {
                body += '<p>Este es un mensaje de error automático de NuFocus Latinoamerica .</p>';
                body += '<p>Se produjo un error al descargar los adjuntos del Resumen Diario de Reversiones del Comprobante de Retención <b>' + tranID + '</b> con estado <b>' + doc_status + '</b>.</p>';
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

            if (WSInvoicing != null && WSInvoicing != '') {
                fileXML[i] = file.create({
                    name: "Response Invoicing.txt",
                    fileType: file.Type.PLAINTEXT,
                    contents: WSInvoicing
                });
                i++;
            }

            log.error("_xmlFileSignUrl", _xmlFileSignUrl);
            if (_xmlFileSignUrl != null && _xmlFileSignUrl != '') {
                var WSResponse_get = http.get({
                    url: _xmlFileSignUrl
                });
                log.error("body", WSResponse_get.body);
                var WSResponse = DecodificarBASE64(WSResponse_get.body);
                fileXML[i] = file.create({
                    name: FileName + " - RECEIVE.xml",
                    fileType: file.Type.XMLDOC,
                    contents: WSResponse
                });
                i++;
            }

            log.error("_xmlFileSunatUrl", _xmlFileSunatUrl);
            if (_xmlFileSunatUrl != null && _xmlFileSunatUrl != '') {
                var WSResponse_get = http.get({
                    url: _xmlFileSunatUrl
                });
                log.error("body", WSResponse_get.body);
                var WSResponse = DecodificarBASE64(WSResponse_get.body);
                fileXML[i] = file.create({
                    name: FileName + " - SIGNED.xml",
                    fileType: file.Type.XMLDOC,
                    contents: WSResponse
                });
                i++;
            }

            var subject = '';
            if (exito) {
                subject = EMIS_NAME + " - Resumen Diario de Reversión del Comprobante de Retención PE " + tranID + ": " + "Descarga de XML Firmado";
            } else {
                subject = EMIS_NAME + " - Resumen Diario de Reversión del Comprobante de Retención PE " + tranID + ": Error";
            }

            if (COPIED_EMPLOYEE != '') {
                email.send({
                    author: user_emp,
                    recipients: [emailUser, COPIED_EMPLOYEE],
                    subject: subject,
                    body: body,
                    attachments: fileXML
                });
            } else {
                email.send({
                    author: user_emp,
                    recipients: emailUser,
                    subject: subject,
                    body: body,
                    attachments: fileXML
                });
            }
        }

        function WSAuthentication() {

            var InputString = USER + ':' + PASSWORD;
            var _token = CodificarXML(InputString);
            _token = 'Basic ' + _token;

            return _token;
        }

        function CodificarXML(stringInput) {

            var hexEncodedString = encode.convert({
                string: stringInput,
                inputEncoding: encode.Encoding.UTF_8,
                outputEncoding: encode.Encoding.BASE_64
            });

            return hexEncodedString;
        }

        function FormatoYYYYMMDD(date) {

            var fullDate = format.parse({
                value: date,
                type: format.Type.DATE
            });
            var day = fullDate.getDate();
            var month = fullDate.getMonth() + 1;
            var year = fullDate.getFullYear();
            month = month + '';
            if (month.length == 1) {
                month = '0' + month;
            }
            day = day + '';
            if (day.length == 1) {
                day = '0' + day;
            }

            var formattedDate = year + '-' + month + '-' + day;

            return formattedDate;
        }

        function DecodificarBASE64(stringInput) {

            var hexEncodedString = encode.convert({
                string: stringInput,
                inputEncoding: encode.Encoding.BASE_64,
                outputEncoding: encode.Encoding.UTF_8
            });

            return hexEncodedString;
        }

        return {
            execute: execute
        };

    });