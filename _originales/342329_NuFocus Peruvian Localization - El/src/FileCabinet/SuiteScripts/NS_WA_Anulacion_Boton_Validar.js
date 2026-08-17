/**
 * @NApiVersion 2.1
 * @NScriptType WorkflowActionScript
 */
define(['N/search','N/log','N/encode','N/https','N/runtime'],
    
    (search,log,encode,https,runtime) => {
        var URL_WS = '';
        var PROV_WS = false;
        var USER = '';
        var PASSWORD = '';
        var COPIED_EMPLOYEE = '';
        var EMIS_RUC = ''
        var EMIS_NAME = ''
      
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
           try {
               var current = scriptContext.newRecord
               var form = scriptContext.form
               var type = scriptContext.type
               var button = form.getButton('custpageworkflow526')
               var applybutton = form.getButton('custpageworkflow535')
               if(applybutton != '' && applybutton != null){
                 applybutton.isHidden = true;
               }
               var buttonActualizar = form.getButton('custpage_btnActualizarCorrelativo')
               var subsidiaria = current.getValue('subsidiary');
               var estado = current.getValue('status');
               var anulado = current.getValue('voided')
               var tipoDocumento = current.getValue('custbody_ns_document_type');
               var ns_serie
               var pagosRalacionados = pagosRelacionados(scriptContext.newRecord.id)
               var subsi = runtime.isFeatureInEffect({
                    feature: "SUBSIDIARIES"
              });
               getEntityFields(subsidiaria, subsi);
               //buttonAply.isHidden = true;
               if(current.getText('custbody_ns_serie_cxc_location') != ''){
                  ns_serie = current.getText('custbody_ns_serie_cxc_location');
               }else if(current.getText('custbody_ns_series_cxc') != ''){
                  ns_serie = current.getText('custbody_ns_series_cxc');
               }
             
               var ns_correlativo = current.getValue('custbody_ns_num_correlativo');
    
               if (buttonActualizar != '' && buttonActualizar != null){
                   //buttonActualizar.isHidden = true;
               }
               if (button != '' && button != null){
                 var checkAnulacion = docVoid(tipoDocumento);
                 getEnableFeatures(subsidiaria);
                 var estadoSunat = getDocumentBizz(tipoDocumento,ns_serie,ns_correlativo);
                 log.debug('estadoSunat',estadoSunat)
                 var fechaDoc = new Date(current.getValue('trandate'));
                 var today = new Date();
                 var difDias = (today.getTime() - fechaDoc.getTime())/1000/60/60
                 log.debug('fechaDoc',difDias)
                 if(!checkAnulacion){
                   button.isHidden = true;
                 }else{
                   if(!estadoSunat[0] || estadoSunat[0] == null){
                    button.isHidden = true;
                   }else{
                     if(estadoSunat[1] != 'AC_03'){
                       button.isHidden = true;
                     } else {
                       if(difDias > getDias(tipoDocumento)){
                         button.isHidden = true;
                       }
                       if(pagosRalacionados == 'True'){
                         if(current.type == 'creditmemo'){
                           applybutton.isHidden = false;
                         }
                         button.isHidden = true;
                        }
                     }
                    /*if( && estadoSunat[1] == 'AC_03'){
                       button.isHidden = true;
                     }
                     if(pagosRalacionados == 'True'){
                       button.isHidden = true;
                     }*/
                     
                   }
                 }
                 
               }
               log.debug('buttonActualizar', buttonActualizar)
               log.debug('Inicio', 'anulado: '+anulado+' subsidiaria: '+subsidiaria)
               var searchDoc = search.create({
                   type: 'customrecord_ns_ei_document_status',
                   columns: ['custrecord_ns_ei_ds_doc_status','custrecord_ns_ei_ds_id_resu_baja'],
                   filters: ["custrecord_ns_ei_ds_doc", "is", current.id]
               });
               var docResult = searchDoc.run().getRange(0, 1);
             log.debug('docResult', docResult);
             if (anulado == false || anulado == 'F'){
               if(docResult != null && docResult != ''){
               var docStatus = docResult[0].getValue('custrecord_ns_ei_ds_doc_status');
               log.debug('Estado', docStatus);
               if(docResult[0].getValue('custrecord_ns_ei_ds_id_resu_baja') != '' && docResult[0].getValue('custrecord_ns_ei_ds_id_resu_baja') != null ){
                 form.removeButton('return')
                 form.removeButton('refund')
                 button.isHidden = true;
               }
               if(docStatus != '' && docStatus != 'ERROR' && docStatus != null && docStatus != 'Error - 200' && docStatus != 'RECHAZADO' && docStatus != 'Error - 404' && docStatus != 'Error - 500'){
                  log.debug('Entra IF type', type)
                 if (type =='view') {
                   var buttonGenerateDoc = form.getButton('custpage_generate_ei_button')
                   var buttonsentDoc = form.getButton('custpage_send_ei_button')
                   //applybutton.isHidden = true;
                   form.removeButton('edit');
                   buttonGenerateDoc.isHidden = true
                 if (buttonsentDoc != '' && buttonsentDoc != null){
                 buttonsentDoc.isHidden = true;
                 } 
                 }
                 else if (type =='edit') {
                   form.removeButton('submitter');
                 }
               }
               if (docStatus == 'RECHAZADO' || docStatus == 'ANULADO'){
                 log.debug('Entra RECHAZADO')
                 if (type =='view') {
                   button.isHidden = true;
                   /*if(current.type == 'creditmemo'){
                     applybutton.isHidden = false;
                   }*/
                   var buttonGenerateDoc = form.getButton('custpage_generate_ei_button')
                   var buttonsentDoc = form.getButton('custpage_send_ei_button')
                   form.removeButton('edit');
                   form.removeButton('acceptpayment')
                   form.removeButton('credit')
                   buttonGenerateDoc.isHidden = true
                 if (buttonsentDoc != '' && buttonsentDoc != null){
                 buttonsentDoc.isHidden = true;
                 } }
                 else if (type =='edit') {
                   button.isHidden = true;
                   form.removeButton('submitter');
                // form.removeButton('resetter');
                 }
               } else if (docStatus == 'ACEPTADO SUNAT'){
                 log.debug('Entra ACEPTADO SUNAT')
                 if (type =='view') {
                   var buttonGenerateDoc = form.getButton('custpage_generate_ei_button')
                   var buttonsentDoc = form.getButton('custpage_send_ei_button')
                   form.removeButton('edit');
                   buttonGenerateDoc.isHidden = true
                 if (buttonsentDoc != '' && buttonsentDoc != null){
                 buttonsentDoc.isHidden = true;
                 } }
                 else if (type =='edit') {
                   button.isHidden = true;
                   form.removeButton('submitter');
                // form.removeButton('resetter');
                 }
               }
               }

            }else{
              var buttonGenerateDoc = form.getButton('custpage_generate_ei_button')
              var buttonsentDoc = form.getButton('custpage_send_ei_button')
              var buttonDownload = form.getButton('custpage_ns_consult_response_files')
              if (buttonsentDoc != '' && buttonsentDoc != null){
                buttonsentDoc.isHidden = true;
              }
              if (buttonGenerateDoc != '' && buttonGenerateDoc != null){
                buttonGenerateDoc.isHidden = true;
              }
              /*if (buttonDownload != '' && buttonDownload != null){
                buttonDownload.isHidden = true;
              }*/
              form.removeButton('edit');
              button.isHidden = true;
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

        function getDocumentBizz(tipoDoc,serie,correlativo){
            var isValid = false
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
                if (_xmlstatusSunat == 'AC_03' || _xmlstatusSunat == 'RC_05') {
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

        function docVoid(tipoDoc) {
          var searchDoc = search.create({
              type: 'customrecord_ns_tipo_documento',
              columns: ['custrecord_ns_anular_sunat'],
              filters: ["internalId", "is", tipoDoc]
          });
          var docResult = searchDoc.run().getRange(0, 1);
          return docResult[0].getValue('custrecord_ns_anular_sunat')
        }

        function pagosRelacionados(idtransaccion) {
          var resultPagos
          log.debug('idtransaccion',idtransaccion)
          var transactionSearchObj = search.create({
            type: "transaction",
            filters:
            [
               ["type","anyof","CustCred","CustInvc"], 
               "AND", 
               ["mainline","is","T"], 
               /*"AND", 
               ["status","anyof","CustInvc:A","CustCred:A"],*/
               "AND", 
               ["internalid","is",idtransaccion]
            ],
            columns:
            [
               search.createColumn({name: "internalid", label: "Internal ID"}),
               search.createColumn({name: "type", label: "Type"}),
               search.createColumn({name: "total", label: "Amount (Transaction Total)"}),
               search.createColumn({name: "amountremaining", label: "Amount Remaining"}),
               search.createColumn({
                  name: "formulatext",
                  formula: "CASE WHEN ABS(NVL({totalamount},0))-NVL({amountremaining},0)=0 THEN 'False' ELSE 'True' END",
                  label: "Tiene Pagos?"
               })
            ]
         });
         var searchResultCount = transactionSearchObj.run().getRange(0,1);
          log.debug('searchResultCount',searchResultCount)
         resultPagos = searchResultCount[0].getValue('formulatext')
          log.debug('resultPagos',resultPagos)
         return resultPagos;
        }

        function getDias(tipoDoc) {
          var searchDoc = search.create({
              type: 'customrecord_ns_tipo_documento',
              columns: ['custrecord_ns_doc_vigencia_void'],
              filters: ["internalId", "is", tipoDoc]
          });
          var docResult = searchDoc.run().getRange(0, 1);
          var horas = docResult[0].getValue('custrecord_ns_doc_vigencia_void')*24
          return horas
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

        return {onAction};
    });