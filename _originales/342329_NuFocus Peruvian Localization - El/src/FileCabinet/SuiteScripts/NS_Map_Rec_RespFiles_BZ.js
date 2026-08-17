/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 */
define(['N/http', 'N/https', 'N/log', 'N/record', 'N/search', 'N/config', 'N/runtime', 'N/encode', 'N/query'],

    (http, https, log, record, search, config, runtime, encode, query) => {
        /**
         * Defines the function that is executed at the beginning of the map/reduce process and generates the input data.
         * @param {Object} inputContext
         * @param {boolean} inputContext.isRestarted - Indicates whether the current invocation of this function is the first
         *     invocation (if true, the current invocation is not the first invocation and this function has been restarted)
         * @param {Object} inputContext.ObjectRef - Object that references the input data
         * @typedef {Object} ObjectRef
         * @property {string|number} ObjectRef.id - Internal ID of the record instance that contains the input data
         * @property {string} ObjectRef.type - Type of the record instance that contains the input data
         * @returns {Array|Object|Search|ObjectRef|File|Query} The input data to use in the map/reduce process
         * @since 2015.2
         */
        var URL_WS = '';
        var USER = '';
        var PASSWORD = '';
        var COPIED_EMPLOYEE = '';
        var PROV_WS = false;
        var TOKEN, EMIS_RUC, REC_RUC, EMIS_NAME
        var rec
        var mensajeError, doc_status
        var subsi, subsiTransac, subsiTransactext, exito = false;
        var nTypeRec, idResumenBaja,typeRecord, nameTypeDoc, NUMERO_DOC;
        var _xmlFileSignUrl = '', _pdfFileUrl = '', _xmlFileSunatUrl = '', _xmlstatusSunat = '';
        var scriptObj = runtime.getCurrentScript();

        const getInputData = (inputContext) => {
            try {
                var Busqueda = scriptObj.getParameter({
                    name: 'custscript_id_busqueda_map'
                });
                var documents = search.load({
                    id: Busqueda
                });
                //var searchresult = documents.run()
                var data = []
                var myPagedData = documents.runPaged({ pageSize: 1000 });
                myPagedData.pageRanges.forEach(function (pageRange) {

                    var myPage = myPagedData.fetch({ index: pageRange.index });

                    myPage.data.forEach(function (node) {
                        data.push({
                            id: node.id,
                            nTypeRec: node.getValue(node.columns[6]),
                            idResumenBaja: node.getValue(node.columns[8]),
                            column1: node.getValue(node.columns[1]),
                            column2: node.getText(node.columns[2]),
                            column3: node.getValue(node.columns[3])
                        })
                        log.debug('node EACH',data)

                    });
                });
                /*searchresult.each(function (result) {
                    //log.debug('doc_status EACH',doc_status)
                    data.push({
                        id: result.id,
                        nTypeRec: result.getValue(searchresult.columns[6]),
                        idResumenBaja: result.getValue(searchresult.columns[8]),
                        column1: result.getValue(searchresult.columns[1]),
                        column2: result.getText(searchresult.columns[2]),
                        column3: result.getValue(searchresult.columns[3])
                    })
                    return true;
                });*/
                return data;
            } catch (e) {
                log.error('Error - getInputData', e);
            }

        }

        /**
         * Defines the function that is executed when the map entry point is triggered. This entry point is triggered automatically
         * when the associated getInputData stage is complete. This function is applied to each key-value pair in the provided
         * context.
         * @param {Object} mapContext - Data collection containing the key-value pairs to process in the map stage. This parameter
         *     is provided automatically based on the results of the getInputData stage.
         * @param {Iterator} mapContext.errors - Serialized errors that were thrown during previous attempts to execute the map
         *     function on the current key-value pair
         * @param {number} mapContext.executionNo - Number of times the map function has been executed on the current key-value
         *     pair
         * @param {boolean} mapContext.isRestarted - Indicates whether the current invocation of this function is the first
         *     invocation (if true, the current invocation is not the first invocation and this function has been restarted)
         * @param {string} mapContext.key - Key to be processed during the map stage
         * @param {string} mapContext.value - Value to be processed during the map stage
         * @since 2015.2
         */

        const map = (mapContext) => {
            try {
                var result = JSON.parse(mapContext.value)
                log.debug('values', result)
                nTypeRec = result.nTypeRec;
                idResumenBaja = result.idResumenBaja;
                subsi = runtime.isFeatureInEffect({
                    feature: "SUBSIDIARIES"
                });
                if (getTransactionFields(result.id)) {
                    if (getEnableFeatures()) {
                        if (getEntityFields(subsiTransac, subsi)) {
                            WSAuthentication();
                            if(PROV_WS){
                                WSDownloadResponse(result.column1,
                                    result.column2, result.column3,EMIS_RUC);
                                logStatus(doc_status, result.id);
                            }
                        }
                        if(idResumenBaja != ''){
                            ActualizaStatus(result.id)
                        }
                    }
                }
            }catch (e) {
                log.error('Error - MAP', e);
            }

        }

        function getTransactionFields(internalId) {

            if (nTypeRec == 'invoice' || nTypeRec == 'custinvc' || nTypeRec == 'CustInvc') {
                typeRecord = record.Type.INVOICE;
            } else if (nTypeRec == 'custcred' || nTypeRec == 'creditmemo') {
                typeRecord = record.Type.CREDIT_MEMO;
            } else if (nTypeRec == 'itemfulfillment' || nTypeRec == 'itemship') {
                typeRecord = record.Type.ITEM_FULFILLMENT;
            } else if (nTypeRec == 'customtransaction_ns_comp_ret') {
                typeRecord = 'customtransaction_ns_comp_ret'
            } else if (nTypeRec == 'CashSale' || nTypeRec == 'cashsale' ){
                typeRecord = record.Type.CASH_SALE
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
                log.error({
                    title: "Error",
                    details: "The value of the field 'NS DOCUMENT TYPE' or 'NS TIPO DE DOCUMENTO' was not selected in the transaction."
                });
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
                    log.error({
                        title: "Error",
                        details: "The value of the field 'NS NUMBER' was not filled in the transaction."
                    });
                    return false;
                }

                var serie = rec.getValue('custbody_ns_series_cxc');
                if (serie == null || serie == '') {
                    serie = rec.getValue('custbody_ns_serie_cxc_location');
                    if (serie == null || serie == '') {
                        log.error({
                            title: "Error",
                            details: "The value of the field 'NS SERIE' or 'NS SERIE LOCATION' was not selected in the transaction."
                        });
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

            subsiTransac = rec.getValue('subsidiary');
            subsiTransactext = rec.getText('subsidiary');

            return true;
        }

        function getEnableFeatures() {
            var sql = `SELECT
                           BUILTIN_RESULT.TYPE_STRING(CUSTOMRECORD_NS_EI_PE_ENAB_FEAT.custrecord_ns_ei_pe_url_ws) AS custrecord_ns_ei_pe_url_ws /*{custrecord_ns_ei_pe_url_ws#RAW}*/,
                           BUILTIN_RESULT.TYPE_STRING(CUSTOMRECORD_NS_EI_PE_ENAB_FEAT.custrecord_ns_ei_pe_user) AS custrecord_ns_ei_pe_user /*{custrecord_ns_ei_pe_user#RAW}*/,
                           BUILTIN_RESULT.TYPE_STRING(CUSTOMRECORD_NS_EI_PE_ENAB_FEAT.custrecord_ns_ei_pe_password) AS custrecord_ns_ei_pe_password /*{custrecord_ns_ei_pe_password#RAW}*/,
                           BUILTIN_RESULT.TYPE_INTEGER(CUSTOMRECORD_NS_EI_PE_ENAB_FEAT.custrecord_ns_ei_pe_emplo_copy) AS custrecord_ns_ei_pe_emplo_copy /*{custrecord_ns_ei_pe_emplo_copy#RAW}*/,
                           BUILTIN_RESULT.TYPE_STRING(CUSTOMRECORD_NS_EI_PE_ENAB_FEAT.custrecord_ns_ei_pe_url_ws_bz) AS custrecord_ns_ei_pe_url_ws_bz /*{custrecord_ns_ei_pe_url_ws_bz#RAW}*/,
                           BUILTIN_RESULT.TYPE_STRING(CUSTOMRECORD_NS_EI_PE_ENAB_FEAT.custrecord_ns_ei_pe_user_bz) AS custrecord_ns_ei_pe_user_bz /*{custrecord_ns_ei_pe_user_bz#RAW}*/,
                           BUILTIN_RESULT.TYPE_STRING(CUSTOMRECORD_NS_EI_PE_ENAB_FEAT.custrecord_ns_ei_pe_password_bz) AS custrecord_ns_ei_pe_password_bz /*{custrecord_ns_ei_pe_password_bz#RAW}*/
                       FROM
                           CUSTOMRECORD_NS_EI_PE_ENAB_FEAT,
                           Subsidiary
                       WHERE
                           CUSTOMRECORD_NS_EI_PE_ENAB_FEAT.custrecord_ns_ei_pe_subsidiary = Subsidiary."ID"(+)
                         AND Subsidiary."ID" = ?`
            const results = query.runSuiteQL({
                query: sql,
                params: [subsiTransac]
            }).asMappedResults();
            //log.error("query", results)

            if (results != null && results.length != 0) {

                if (results[0].custrecord_ns_ei_pe_url_ws) {
                    URL_WS = results[0].custrecord_ns_ei_pe_url_ws;
                    USER = results[0].custrecord_ns_ei_pe_user;
                    PASSWORD = custrecord_ns_ei_pe_password;
                } else if (results[0].custrecord_ns_ei_pe_url_ws_bz) {
                    URL_WS = results[0].custrecord_ns_ei_pe_url_ws_bz;
                    USER = results[0].custrecord_ns_ei_pe_user_bz;
                    PASSWORD = results[0].custrecord_ns_ei_pe_password_bz;
                }
                COPIED_EMPLOYEE = results[0].custrecord_ns_ei_pe_emplo_copy;

                if (URL_WS == null || URL_WS == '' || USER == null || USER == '' || PASSWORD == null || PASSWORD == '') {
                    log.error({
                        title: "Error",
                        details: "The field 'NS EI PE URL WS' or 'NS EI PE User' or 'NS EI PE Password' in 'NS EI PE Enable Features' is empty."
                    });
                    return false;
                } else {
                    if (URL_WS.indexOf('bizlinks') > 0) {
                        PROV_WS = true;
                    }
                    return true;
                }
            } else {
                log.error({
                    title: "Error",
                    details: "The record 'NS EI PE Enable Features' was not configured for this subsidiary."
                });
                return false;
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

                log.debug("tokenResponse", tokenResponse);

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
                    log.error({title: doc_status, details: mensajeError})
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

        function getEntityFields(_subsiTransac, _subsi) {

            var isSuiteTax = runtime.isFeatureInEffect({
                feature: 'tax_overhauling'
            });

            if (_subsi) {
                if (isSuiteTax) {
                    var busqRUCEmis = search.lookupFields({
                        type: 'subsidiary',
                        id: _subsiTransac,
                        columns: ['taxregistrationnumber', 'legalname']
                    });

                    EMIS_RUC = busqRUCEmis.taxregistrationnumber;
                    EMIS_NAME = busqRUCEmis.legalname;

                } else {
                    var busqAddressEmis = search.lookupFields({
                        type: 'subsidiary',
                        id: _subsiTransac,
                        columns: ['taxidnum', 'legalname']
                    });
                    EMIS_RUC = busqAddressEmis["taxidnum"];
                    EMIS_NAME = busqAddressEmis["legalname"];

                }

            } else {
                if (isSuiteTax) {
                    var configCompany = config.load({
                        type: config.Type.COMPANY_INFORMATION
                    });

                    EMIS_RUC = configCompany.getValue('taxregistrationnumber');
                    EMIS_RUC = !isSuiteTax ? configCompany.getValue('taxregistrationnumber') : "";
                    EMIS_NAME = configCompany.getValue('legalname');
                } else{
                    var configCompany = config.load({
                        type: config.Type.COMPANY_INFORMATION
                    });

                    EMIS_RUC = configCompany.getValue('employerid');
                    EMIS_RUC = !isSuiteTax ? configCompany.getValue('employerid') : "";
                    EMIS_NAME = configCompany.getValue('legalname');
                }
            }



            if (EMIS_RUC == null || EMIS_RUC == '') {
                log.error({title: "Error", details: "The value of the field 'VAT REGISTRATION NO.' was not filled in the transaction."});
                return false;
            }

            return true;
        }

        function WSDownloadResponse(TIPO_DOC,SERIE_DOC,NUMERO_DOC,EMIS_RUC) {

            doc_status = ''

            //log.debug('URL_WS',URL_WS)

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
                '<parameter value="' + SERIE_DOC + '" name="serieGrupoDocumento"/>' +
                '<parameter value="' + NUMERO_DOC+ '" name="numeroCorrelativoInicio"/>' +
                '<parameter value="' + NUMERO_DOC+ '" name="numeroCorrelativoFin"/>' +
                '</ConsultCmd>';

            var bodyString =
                '<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:ws="http://ws.ce.ebiz.com/">' +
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
            log.debug("bodyString", bodyString);

            var documentRequest =
                https.post({
                    url: _url,
                    body: bodyString,
                    headers: soapHeaders
                });

            var authCode = documentRequest.code;
            var documentResponse = documentRequest.body;
            log.debug("documentResponse", documentResponse);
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
                log.debug("_xmlSection", _xmlSection);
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
                    log.debug("_xmlFileSunatUrl", _xmlFileSunatUrl);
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
                        exito = true;
                        _xmlstatusSunat = _xmlSection.split('statusSunat>')[1];
                        log.debug('_xmlstatusSunat',_xmlstatusSunat)
                        if ((_xmlstatusSunat != null && _xmlstatusSunat != '')) {
                            _xmlstatusSunat = _xmlstatusSunat.substring(0, _xmlstatusSunat.length - 2);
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
                        }else{
                            doc_status = 'ERROR'
                        }
                    }
                    else {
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
                    }
                }else{
                    doc_status = 'ERROR'
                }
            } else {
                doc_status = 'ERROR'
                mensajeError = documentResponse;
            }
            logMigo(bodyString,documentResponse)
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

        function logMigo(request, response) {
            var LOG_INFORMATION = {
                type: 'customrecord_nf_migo_request_log',
                fields: {
                    'request': 'custrecord_nf_migo_request_log_input',
                    'response': 'custrecord_nf_migo_request_log_output',
                    'created': 'created',
                    'user': 'custrecord_nf_migo_request_log_user',
                    'operation': 'custrecord_nf_migo_request_log_op'
                }
            }
            var logRecord = record.create({ type: LOG_INFORMATION.type });

            if (runtime.getCurrentUser().id > 0) {
                logRecord.setValue(LOG_INFORMATION.fields.user, runtime.getCurrentUser().id);
            }
            logRecord.setValue(LOG_INFORMATION.fields.operation, 'BIZLINK');
            logRecord.setValue(LOG_INFORMATION.fields.request, typeof request == 'object' ? JSON.stringify(request) : request);
            logRecord.setValue(LOG_INFORMATION.fields.response, typeof response == 'object' ? JSON.stringify(response) : response);

            logRecord.save();

            return true;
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
                }
            }

        }

        function WSResponseBaja(resumenID) {
            doc_status = ''
            var _url = URL_WS;
            log.debug('0_url',_url)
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
                '<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:ws="http://ws.ce.ebiz.com/">' +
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
            log.debug('bodyString WSR',bodyString)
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
                            log.debug("_xmlstatusSunat", _xmlstatusSunat);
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
                        log.error('ERROR documentResponse', mensajeError)
                        doc_status = 'Error';
                    }
                    //log.error("_xmlFileSunatUrl", _xmlFileSunatUrl);
                }
            } else {
                mensajeError = documentResponse;
                log.error('ERROR documentResponse', mensajeError)
                doc_status = "Error";
            }

            return doc_status;
        }

        /**
         * Defines the function that is executed when the summarize entry point is triggered. This entry point is triggered
         * automatically when the associated reduce stage is complete. This function is applied to the entire result set.
         * @param {Object} summaryContext - Statistics about the execution of a map/reduce script
         * @param {number} summaryContext.concurrency - Maximum concurrency number when executing parallel tasks for the map/reduce
         *     script
         * @param {Date} summaryContext.dateCreated - The date and time when the map/reduce script began running
         * @param {boolean} summaryContext.isRestarted - Indicates whether the current invocation of this function is the first
         *     invocation (if true, the current invocation is not the first invocation and this function has been restarted)
         * @param {Iterator} summaryContext.output - Serialized keys and values that were saved as output during the reduce stage
         * @param {number} summaryContext.seconds - Total seconds elapsed when running the map/reduce script
         * @param {number} summaryContext.usage - Total number of governance usage units consumed when running the map/reduce
         *     script
         * @param {number} summaryContext.yields - Total number of yields when running the map/reduce script
         * @param {Object} summaryContext.inputSummary - Statistics about the input stage
         * @param {Object} summaryContext.mapSummary - Statistics about the map stage
         * @param {Object} summaryContext.reduceSummary - Statistics about the reduce stage
         * @since 2015.2
         */
        const summarize = (summaryContext) => {

        }

        return {getInputData, map, summarize}

    });