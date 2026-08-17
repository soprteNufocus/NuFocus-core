/**
 * @NApiVersion 2.1
 * @NScriptType WorkflowActionScript
 */
define(['N/transaction','N/log','N/config','N/search','N/https','N/encode','N/format','N/runtime','N/record'],
    
    (transaction,log,config,search,https,encode,format,runtime,record) => {
        var URL_WS = '';
        var PROV_WS = false;
        var USER = '';
        var PASSWORD = '';
        var COPIED_EMPLOYEE = '';
        var EMIS_NAME
        var EMIS_RUC
        var EMIS_CODIGO_UBIGEO
        var EMIS_DIRECCION
        var EMIS_DEPARTAMENTO
        var EMIS_PROVINCIA
        var EMIS_DISTRITO
        var EMIS_EMAIL
        var isSuiteTax
        var internalId
        var subsiTransac
        var userId
        /**
         * Defines the WorkflowAction script trigger point.
         * @param {Object} scriptContext
         * @param {Record} scriptContext.newRecord - New record
         * @param {Record} scriptContext.oldRecord - Old record
         * @param {string} scriptContext.workflowId - Internal ID of workflow which triggered this action
         * @param {string} scriptContext.type - Event type
         * @param {Form} scriptContext.form - Current form that the script uses to interact with the record
         * @since 2016.1
         */
        const onAction = (scriptContext) => {
            //log.debug('scriptContext.newRecord.type',scriptContext.newRecord.type)
            //log.debug('scriptContext.newRecord.id',scriptContext.newRecord.id)
            userId = runtime.getCurrentUser();
            var current = scriptContext.newRecord
            var transaccion = scriptContext.newRecord.type;
            var idTransaccion = scriptContext.newRecord.id;
            internalId = idTransaccion
            var tipoDocumento = current.getValue('custbody_ns_document_type');
            var tipoDocumentoRef = current.getValue('custbody_ns_doc_ref_type');
            var ns_correlativo = current.getValue('custbody_ns_num_correlativo');
            var tranID = current.getValue('tranid');
            var fecha = current.getValue('trandate');
            var subsidiaria = current.getValue('subsidiary');
            subsiTransac = subsidiaria
            var ns_serie

            if(current.getText('custbody_ns_serie_cxc_location') != ''){
               ns_serie = current.getText('custbody_ns_serie_cxc_location');
            }else if(current.getText('custbody_ns_series_cxc') != ''){
               ns_serie = current.getText('custbody_ns_series_cxc');
            }
            try{
                var accountingConfig = config.load({
                    type: config.Type.ACCOUNTING_PREFERENCES
                });
                var configValue = accountingConfig.getValue({
                    fieldId: 'REVERSALVOIDING'
                });
              isSuiteTax = runtime.isFeatureInEffect({
                    feature: 'tax_overhauling'
              });
              getEnableFeatures(subsidiaria);
              getOtherFields(subsidiaria);
              var estadoDoc = getDocumentBizz(tipoDocumento,ns_serie,ns_correlativo);
              log.debug('estadoDoc',estadoDoc)
              var estadoSunat = voidBizz(tipoDocumento,ns_serie,ns_correlativo,fecha,estadoDoc[0],transaccion,tipoDocumentoRef,tranID);
              log.debug('estadoSunat',estadoSunat)
              if(estadoSunat[0]){
                 var docStatus = search.create({
                        type: 'customrecord_ns_ei_document_status',
                        columns: ['internalid'],
                        filters: ['custrecord_ns_ei_ds_doc','is',current.id]
                    });
                 var docStatusResult = docStatus.run().getRange(0,1)
                if(estadoSunat[2] == 'AC_03'){
                  record.submitFields({
                     type: 'customrecord_ns_ei_document_status',
                     id: docStatusResult[0].getValue('internalid'),
                     values: {
                         custrecord_ns_ei_ds_id_resu_baja: estadoSunat[1],
                         custrecord_ns_ei_ds_status_resu_baja: 'ACEPTADO SUNAT'
                     },
                     options: {
                         enableSourcing: false,
                         ignoreMandatoryFields: true
                     }
                 });
                }else if(estadoSunat[2] == 'PE_02'){
                record.submitFields({
                     type: 'customrecord_ns_ei_document_status',
                     id: docStatusResult[0].getValue('internalid'),
                     values: {
                         custrecord_ns_ei_ds_id_resu_baja: estadoSunat[1],
                         custrecord_ns_ei_ds_status_resu_baja: 'EMITIDO'
                     },
                     options: {
                         enableSourcing: false,
                         ignoreMandatoryFields: true
                     }
                 });
                }
              }

            }catch (e) {
                log.debug('ERROR EN SCRIPT',e)
            }

        }

        function getEnableFeatures(subsiTransac) {
            var doc_status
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
                COPIED_EMPLOYEE = resultEnabFeat[0].getValue(row[1]);

                if (URL_WS == null || URL_WS == '' || USER == null || USER == '' || PASSWORD == null || PASSWORD == '') {
                    mensajeError = "The field 'NS EI PE URL WS' or 'NS EI PE User' or 'NS EI PE Password' in 'NS EI PE Enable Features' is empty.";
                    doc_status = "Error";
                    log.error(doc_status, mensajeError);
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
                log.error(doc_status, mensajeError);
                return false;
            }
        }

        function voidBizz(tipoDoc,serie,correlativo,fecha,estadoDoc,transaccion,tipoDocRef,tranID){
          if(estadoDoc){
               var isValid
               var _url = URL_WS;
               var token = getToken()
               var docu_type_search = search.lookupFields({
                   type: 'customrecord_ns_tipo_documento',
                   id: tipoDoc,
                   columns: ['custrecord_ns_prefix_tipo_documento','custrecord_ns_cod_tipo_documento']
               });
               var PRE_TIPO_DOC = docu_type_search.custrecord_ns_prefix_tipo_documento;
               var COD_TIPO_DOC = docu_type_search.custrecord_ns_cod_tipo_documento;
               //log.debug('GetDocument', 'tipoDoc: '+TIPO_DOC+' serie: '+serie+' correlativo: '+correlativo);
               var today = new Date();
               var todayString = today.getTime()
               var resumenID 
               var soapHeaders = {
                   "Content-Type": "text/xml",
                   "Authorization": token
               };
               //getXmlEnvio(tipoDoc, transaccion,COPIED_EMPLOYEE, resumenID,FormatoYYYYMMDD(fecha),EMIS_NAME,EMIS_EMAIL,COD_TIPO_DOC,serie,correlativo)
               /*var xmlEnvio =
                   '<SignOnLineSummaryCmd declare-sunat="1" declare-direct-sunat="1" publish="1" output="PDF">'+
                   '<parameter value="'+COPIED_EMPLOYEE+'" name="idEmisor"/>'+
                   '<parameter value="RA" name="tipoDocumento"/> '+
                   '<documento>'+
                   '<numeroDocumentoEmisor>'+COPIED_EMPLOYEE+'</numeroDocumentoEmisor>'+
                   '<tipoDocumentoEmisor>6</tipoDocumentoEmisor>'+
                   '<resumenId>'+resumenID+'</resumenId>'+
                   '<fechaEmisionComprobante>'+FormatoYYYYMMDD(fecha)+'</fechaEmisionComprobante>'+
                   '<fechaGeneracionResumen>'+FormatoYYYYMMDD(fecha)+'</fechaGeneracionResumen>'+
                   '<razonSocialEmisor>'+EMIS_NAME+'</razonSocialEmisor>'+
                   '<correoEmisor>'+EMIS_EMAIL+'</correoEmisor>'+
                   '<resumenTipo>RA</resumenTipo>'+
                   '<ResumenItem>'+
                   '<numeroFila>1</numeroFila>'+
                   '<tipoDocumento>'+COD_TIPO_DOC+'</tipoDocumento>'+
                   '<serieDocumentoBaja>'+serie+'</serieDocumentoBaja>'+
                   '<numeroDocumentoBaja>'+correlativo+'</numeroDocumentoBaja>'+
                   '<motivoBaja>Baja de documento</motivoBaja>'+
                   '</ResumenItem>'+
                   '</documento>'+
                   '</SignOnLineSummaryCmd>'*/
               if(tipoDoc == 2 || (tipoDoc == 8 && tipoDocRef == 2)){
                  resumenID = 'RA'+'-'+formatDate(fecha)+'-'+todayString.toString().slice(9,12)
                  log.debug('resumenID',resumenID)
                  xmlEnvio = 
                          '<SignOnLineSummaryCmd declare-sunat="1" declare-direct-sunat="1" publish="1" output="PDF">'+
                          '<parameter value="'+EMIS_RUC+'" name="idEmisor"/>'+
                          '<parameter value="RA" name="tipoDocumento"/> '+
                          '<documento>'+
                          '<numeroDocumentoEmisor>'+EMIS_RUC+'</numeroDocumentoEmisor>'+
                          '<tipoDocumentoEmisor>6</tipoDocumentoEmisor>'+
                          '<resumenId>'+resumenID+'</resumenId>'+
                          '<fechaEmisionComprobante>'+FormatoYYYYMMDD(fecha)+'</fechaEmisionComprobante>'+
                          '<fechaGeneracionResumen>'+FormatoYYYYMMDD(fecha)+'</fechaGeneracionResumen>'+
                          '<razonSocialEmisor>'+EMIS_NAME+'</razonSocialEmisor>'+
                          '<correoEmisor>'+EMIS_EMAIL+'</correoEmisor>'+
                          '<resumenTipo>RA</resumenTipo>'+
                          '<ResumenItem>'+
                          '<numeroFila>1</numeroFila>'+
                          '<tipoDocumento>'+COD_TIPO_DOC+'</tipoDocumento>'+
                          '<serieDocumentoBaja>'+serie+'</serieDocumentoBaja>'+
                          '<numeroDocumentoBaja>'+correlativo+'</numeroDocumentoBaja>'+
                          '<motivoBaja>Baja de documento</motivoBaja>'+
                          '</ResumenItem>'+
                          '</documento>'+
                          '</SignOnLineSummaryCmd>'
                }else if(tipoDoc == 4 || (tipoDoc == 8 && tipoDocRef == 4)){
                   resumenID = 'RC'+'-'+formatDate(fecha)+'-'+todayString.toString().slice(9,12)
                   log.debug('resumenID',resumenID)
                   xmlEnvio = 
                         '<SignOnLineSummaryCmd declare-direct-sunat="1" declare-sunat="1" publish="1" output="">'+
                             '<parametros/>'+
                             '<parameter value="'+EMIS_RUC+'" name="idEmisor"/>'+
                             '<parameter value="RC" name="tipoDocumento"/>'+
                             '<resumen>'+
                                 '<indicador>C</indicador>'+
                                 '<tipoDocumentoEmisor>6</tipoDocumentoEmisor>'+
                                 '<numeroDocumentoEmisor>'+EMIS_RUC+'</numeroDocumentoEmisor>'+
                                 '<resumenId>'+resumenID+'</resumenId>'+
                                 '<fechaEmisionComprobante>'+FormatoYYYYMMDD(fecha)+'</fechaEmisionComprobante>'+
                                 '<fechaGeneracionResumen>'+FormatoYYYYMMDD(fecha)+'</fechaGeneracionResumen>'+
                                 '<razonSocialEmisor>'+EMIS_NAME+'</razonSocialEmisor>'+
                                 '<correoEmisor>'+EMIS_EMAIL+'</correoEmisor>'+
                                 '<resumenTipo>RC</resumenTipo>'+
                                 '<SummaryItem>'+
                                     '<indicador>D</indicador>'+
                                     '<numeroFila>1</numeroFila>'+
                                 '<tipoDocumento>'+COD_TIPO_DOC+'</tipoDocumento>'+
                                 '<tipoMoneda>PEN</tipoMoneda>'+
                                 '<totalValorVentaOpGravadasConIgv>25.70</totalValorVentaOpGravadasConIgv>'+
                                 '<totalIsc>0</totalIsc>'+
                                 '<totalIgv>4.63</totalIgv>'+
                                 '<totalVenta>30.33</totalVenta>'+
                                 '<numeroCorrelativo>'+tranID.split(' ')[1]+'</numeroCorrelativo>'+
                                 '<numeroDocumentoAdquiriente>760715638</numeroDocumentoAdquiriente>'+
                                 '<tipoDocumentoAdquiriente>0</tipoDocumentoAdquiriente>'+
                                 '<estadoItem>3</estadoItem>'+
                                 '<totalICBPER>0.00</totalICBPER>'+
                                 '</SummaryItem>'+
                             '</resumen>'+
                         '</SignOnLineSummaryCmd>'
                }
               log.debug('xmlEnvio',xmlEnvio)
           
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
             log.debug("_url", _url); 
             log.debug("bodyString", bodyString);
             log.debug("soapHeaders", soapHeaders);
             log.debug("documentRequest", documentRequest);
             var authCode = documentRequest.code;
             var documentResponse = documentRequest.body;
             documentResponse = replaceInXML(documentResponse);
             if (authCode == '200') {
               var _xmlSection = documentResponse.split('xmlResult>')[1];
               if (_xmlSection != null && _xmlSection != '') {
               var _xmlstatusSunat = _xmlSection.split('statusSunat>')[1];
               var _xmldescriptionStatus = _xmlSection.split('descriptionStatus>')[1];
               log.debug('_xmlSection',_xmlSection)
               log.debug('_xmlstatusSunat',_xmlstatusSunat)
               if (_xmlstatusSunat != null && _xmlstatusSunat != '') {
                   _xmlstatusSunat = _xmlstatusSunat.substring(0, _xmlstatusSunat.length - 2);
                  // log.error("_xmlstatusSunat", _xmlstatusSunat);
                   if (_xmlstatusSunat == 'AC_03' || _xmlstatusSunat == 'PE_02') {
                       isValid = true;
                   }
               }
              }else{
                 isValid = false
              }
             }
             else{
               var _xmlSection = documentResponse.split('xmlResult>')[1];
               if (_xmlSection != null && _xmlSection != '') {
               var _xmlstatusSunat = _xmlSection.split('status>')[1];
               var _xmldescriptionStatus = _xmlSection.split('descriptionStatus>')[1];
               logError(_xmlstatusSunat,_xmldescriptionStatus )
               }
               isValid = false
               logError('Error: '+authCode, documentResponse)
             }
          }else{
            isValid = false
            log.error('ESTADO DOCSUNAT', 'EL ESTADO DEL DOCUMENTO ES DISTINTO DE ACEPTADO SUNAT')
          }

          //logError('Error: '+authCode,documentResponse )
          return [isValid,resumenID,_xmlstatusSunat]
        }

        function getDocumentBizz(tipoDoc,serie,correlativo){
            var isValid
            var _url = URL_WS;
            var token = getToken()
            var docu_type_search = search.lookupFields({
                type: 'customrecord_ns_tipo_documento',
                id: tipoDoc,
                columns: ['custrecord_ns_cod_tipo_documento']
            });
            var TIPO_DOC = docu_type_search.custrecord_ns_cod_tipo_documento;
            //log.debug('GetDocument', 'tipoDoc: '+TIPO_DOC+' serie: '+serie+' correlativo: '+correlativo);
            var soapHeaders = {
                "Content-Type": "text/xml",
                "Authorization": token
            };

            var xmlEnvio =
                '<ConsultCmd output="PDF">' +
                '<parametros/>' +
                '<parameter value="' + EMIS_RUC + '" name="idEmisor"/>' +
                '<parameter value="' + TIPO_DOC + '" name="tipoDocumento"/>' +
                '<parameter value="' + serie + '" name="serieGrupoDocumento"/>' +
                '<parameter value="' + correlativo + '" name="numeroCorrelativoInicio"/>' +
                '<parameter value="' + correlativo + '" name="numeroCorrelativoFin"/>' +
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
          log.debug("_url", _url); 
          log.debug("bodyString", bodyString);
          log.debug("soapHeaders", soapHeaders);
          log.debug("documentRequest", documentRequest);
          var authCode = documentRequest.code;
          var documentResponse = documentRequest.body;
          documentResponse = replaceInXML(documentResponse);
          if (authCode == '200') {
            var _xmlSection = documentResponse.split('xmlResult>')[1];
            if (_xmlSection != null && _xmlSection != '') {
            var _xmlstatusSunat = _xmlSection.split('statusSunat>')[1];
            log.debug('_xmlSection',_xmlSection)
            if (_xmlstatusSunat != null && _xmlstatusSunat != '') {
                _xmlstatusSunat = _xmlstatusSunat.substring(0, _xmlstatusSunat.length - 2);
               // log.error("_xmlstatusSunat", _xmlstatusSunat);
                if (_xmlstatusSunat == 'AC_03') {
                    isValid = true;
                }
            }
           }else{
              isValid = false
           }
          }else{
            isValid = false
            log.error('Error: '+authCode, documentResponse)
          }
          return [isValid,_xmlstatusSunat]
        }

        function getToken() {
           var InputString = USER + ':' + PASSWORD;
           var hexEncodedString = encode.convert({
               string: InputString,
               inputEncoding: encode.Encoding.UTF_8,
               outputEncoding: encode.Encoding.BASE_64
           });
           var _token = hexEncodedString;
           _token = 'Basic ' + _token;

           return _token;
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

        function formatDate(MyDate){
             var f = format.parse({
                value: MyDate,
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
            var fechaOrden = y+m+ d;

            return fechaOrden;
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

        function getOtherFields(_subsiTransac) {
          
                var col_addr = ['address.custrecord_ns_pe_codubigeo', 'address.address1',
                    'address.state', 'address.city', 'address.address3', 'country',
                    'taxidnum', 'legalname','email'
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
                EMIS_EMAIL = busqAddressEmis["email"]
                if (isSuiteTax) {
                    var busqRUCSubsi = search.lookupFields({
                       type: 'subsidiary',
                       id: _subsiTransac,
                       columns: 'taxregistrationnumber'
                   });
                   EMIS_RUC = busqRUCSubsi["taxregistrationnumber"];
                }
                return true;
        }

        function logError(doc_status, resp) {
            var logRecord = record.create({
                type: 'customrecord_ns_ei_log_documents'
            });
          log.debug('userId.id',userId.id)
            logRecord.setValue('custrecord_ns_ei_log_rel_trans', internalId);
            logRecord.setValue('custrecord_ns_ei_log_subsidiary', subsiTransac);
            logRecord.setValue('custrecord_ns_ei_log_employee', userId.id);
            logRecord.setValue('custrecord_ns_ei_log_status', doc_status);
            logRecord.setValue('custrecord_ns_ei_log_response', resp);
            logRecord.save();
        }

        function getXmlEnvio(tipoDoc, transaccion,EMIS_RUC, resumenID,fechaEmis,EMIS_NAME,EMIS_EMAIL,COD_TIPO_DOC,serie,correlativo) {
          var xmlEnvio
          if(tipoDoc == 2){
            xmlEnvio = 
                   '<SignOnLineSummaryCmd declare-sunat="1" declare-direct-sunat="1" publish="1" output="PDF">'+
                   '<parameter value="'+EMIS_RUC+'" name="idEmisor"/>'+
                   '<parameter value="RA" name="tipoDocumento"/> '+
                   '<documento>'+
                   '<numeroDocumentoEmisor>'+EMIS_RUC+'</numeroDocumentoEmisor>'+
                   '<tipoDocumentoEmisor>6</tipoDocumentoEmisor>'+
                   '<resumenId>'+resumenID+'</resumenId>'+
                   '<fechaEmisionComprobante>'+fechaEmis+'</fechaEmisionComprobante>'+
                   '<fechaGeneracionResumen>'+fechaEmis+'</fechaGeneracionResumen>'+
                   '<razonSocialEmisor>'+EMIS_NAME+'</razonSocialEmisor>'+
                   '<correoEmisor>'+EMIS_EMAIL+'</correoEmisor>'+
                   '<resumenTipo>RA</resumenTipo>'+
                   '<ResumenItem>'+
                   '<numeroFila>1</numeroFila>'+
                   '<tipoDocumento>'+COD_TIPO_DOC+'</tipoDocumento>'+
                   '<serieDocumentoBaja>'+serie+'</serieDocumentoBaja>'+
                   '<numeroDocumentoBaja>'+correlativo+'</numeroDocumentoBaja>'+
                   '<motivoBaja>Baja de documento</motivoBaja>'+
                   '</ResumenItem>'+
                   '</documento>'+
                   '</SignOnLineSummaryCmd>'
          }else if(tipoDoc == 4){
             xmlEnvio = 
                   '<SignOnLineSummaryCmd declare-direct-sunat="1" declare-sunat="1" publish="1" output="">'+
                       '<parametros/>'+
                       '<parameter value="20451770501" name="idEmisor"/>'+
                       '<parameter value="RC" name="tipoDocumento"/>'+
                       '<resumen>'+
                           '<indicador>C</indicador>'+
                           '<tipoDocumentoEmisor>6</tipoDocumentoEmisor>'+
                           '<numeroDocumentoEmisor>20451770501</numeroDocumentoEmisor>'+
                           '<resumenId>RC-20200707-011</resumenId>'+
                           '<fechaEmisionComprobante>2020-06-30T00:00:00-05:00</fechaEmisionComprobante>'+
                           '<fechaGeneracionResumen>2020-07-07T12:01:12.484-05:00</fechaGeneracionResumen>'+
                           '<razonSocialEmisor>PAGOSONLINE PERU SAC</razonSocialEmisor>'+
                           '<correoEmisor>acceso@payu.com</correoEmisor>'+
                           '<resumenTipo>RC</resumenTipo>'+
                           '<SummaryItem>'+
                               '<indicador>D</indicador>'+
                               '<numeroFila>1</numeroFila>'+
                           '<tipoDocumento>03</tipoDocumento>'+
                           '<tipoMoneda>PEN</tipoMoneda>'+
                           '<totalValorVentaOpGravadasConIgv>25.70</totalValorVentaOpGravadasConIgv>'+
                           '<totalIsc>0</totalIsc>'+
                           '<totalIgv>4.63</totalIgv>'+
                           '<totalVenta>30.33</totalVenta>'+
                           '<numeroCorrelativo>B001-00002732</numeroCorrelativo>'+
                           '<numeroDocumentoAdquiriente>760715638</numeroDocumentoAdquiriente>'+
                           '<tipoDocumentoAdquiriente>0</tipoDocumentoAdquiriente>'+
                           '<estadoItem>3</estadoItem>'+
                           '<totalICBPER>0.00</totalICBPER>'+
                           '</SummaryItem>'+
                       '</resumen>'+
                   '</SignOnLineSummaryCmd>'
          }
           
        }

        return {onAction};
    });
