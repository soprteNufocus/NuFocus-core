/**
 *@NApiVersion 2.x
 *@NScriptType ClientScript
 */
define(['N/runtime', 'N/record', 'N/search'],
	function(runtime, record, search) {
		var mode = "";
		var oldNumCorrelativo = '';
		var oldSerie = '';

		function pageInitVendorPayment(context) {
			mode = context.mode;
			return true;
		}

		function validateFieldVendorPayment(context) {
			return true;
		}

		function saveRecordVendorPayment(context) {
			//try {
				var currentRecord = context.currentRecord;
				if (mode == 'create'){
					var subsidiaryID = currentRecord.getValue('subsidiary'); //Obteniendo Subsidiary ID

					if (validarFeature(subsidiaryID, 7)) {
						var montoLimite  = 700;
						var vendorID     = currentRecord.getValue('entity'); //Obteniendo Vendor ID
						var exchangerate = currentRecord.getValue('exchangerate'); //Obteniendo tipo de cambio
							exchangerate = parseFloat(exchangerate,10);
						var total		 = currentRecord.getValue('total'); //Obteniendo monto total
							total		 = parseFloat(total,10);
						var isPeruvian 	  = false;
						var subsidiaryRet = false;
						var isAgentRetent = false;
						var isAgentPercep = false;
						var isGoodContrib = false;
						
						var taxCodeCustom = 0;

						var myFilter = search.createFilter({
							name: 'country',
							operator: search.Operator.IS,
							values: 'PE'
						});
						var mySearchSubs = search.create({
							type: search.Type.SUBSIDIARY,
							columns: ['internalId', 'custrecord_ns_is_wht_agent'],
							filters: myFilter
						});
						mySearchSubs.run().each(function(result){
							var subId = result.getValue({
								name: 'internalId'
							});
							var isSubsidiaryRet = result.getValue({
								name: 'custrecord_ns_is_wht_agent'
							});
							if(subId==subsidiaryID){
								isPeruvian = true;
								subsidiaryRet = isSubsidiaryRet; 
							}
							return true;
						});
						
						var myFilterVendor = search.createFilter({
							name: 'internalId',
							operator: search.Operator.IS,
							values: vendorID
						});
						var mySearchVendor = search.create({
							type: search.Type.VENDOR,
							columns: ['custentity_ns_agen_reten', 'custentity_ns_agent_percepc', 'custentity_ns_buen_contri'],
							filters: myFilterVendor
						});
						mySearchVendor.run().each(function(result){
							isAgentRetent = result.getValue({
								name: 'custentity_ns_agen_reten'
							});
							isAgentPercep = result.getValue({
								name: 'custentity_ns_agent_percepc'
							});
							isGoodContrib = result.getValue({
								name: 'custentity_ns_buen_contri'
							});
							return true;
						});
						if(subsidiaryRet||subsidiaryRet=='T'){
							if(isAgentRetent||isAgentRetent=='T'||isAgentPercep||isAgentPercep=='T'||isGoodContrib||isGoodContrib=='T'){
								currentRecord.setValue('custbody_ns_pe_det_detracc', 'No ejecuta Retencion porque Proveedor es Agente Ret o Perc o Buen Contribuyente');
								//vendorPaymentRecord.setValue('memo', 'No ejecuta Retencion porque Proveedor es Agente Ret o Perc o Buen Contribuyente');
							}else{
								var localAmount = total * exchangerate;
								var arrayTipoDoc = new Array();
								var mySearchTipoDoc = search.create({
									type: 'customrecord_ns_inclu_doc_wht',
									columns: ['custrecord_ns_inclu_doc_type']
								});
								var cuentaTipoDoc = 0;
								mySearchTipoDoc.run().each(function(result){
									arrayTipoDoc[cuentaTipoDoc] = result.getValue({
										name: 'custrecord_ns_inclu_doc_type'
									});
									cuentaTipoDoc++;
									return true;
								});
								var sublistApplies = currentRecord.getSublist({
									sublistId : 'apply'
								});
								var numApplies = currentRecord.getLineCount({
									sublistId: 'apply'
								});
								var countTransactionNoWHT = 0;
								var countTransactionWHT = 0;
								var allTransactionWHT = true;
								var arrayTransactionApply = new Array();
								for(var countApply = 0; countApply<numApplies; countApply++){
									var sublistApplyApply = currentRecord.getSublistValue({
										sublistId: 'apply',
										fieldId: 'apply',
										line: countApply
									});
									var sublistApplyInternalId = currentRecord.getSublistValue({
										sublistId: 'apply',
										fieldId: 'internalid',
										line: countApply
									});
									var sublistApplyTranType = currentRecord.getSublistValue({
										sublistId: 'apply',
										fieldId: 'trantype',
										line: countApply
									});
									log.debug({
										title: 'sublistApplyApply',
										details: (sublistApplyApply=='T') + ' ' + (sublistApplyApply)
									});
									if(sublistApplyApply=='T'||sublistApplyApply){
										//abc = abc + sublistApplyInternalId + sublistApplyTranType;
										if(sublistApplyTranType=='VendBill'){
											//sublistApplyTranType='VENDOR_BILL';
											sublistApplyTranType=record.Type.VENDOR_BILL
											var transactionApply = record.load({
												type: sublistApplyTranType,
												id: sublistApplyInternalId,
												isDynamic: true
											});
											arrayTransactionApply[countTransactionWHT]=transactionApply;
											var conceptDetracc   = transactionApply.getValue({fieldId: 'custbody_ns_concept_detracc'});
											var documentType     = transactionApply.getValue({fieldId: 'custbody_ns_document_type'});
											var totalTransaction = transactionApply.getValue({fieldId: 'total'});
											var openBalance      = transactionApply.getValue({fieldId: 'custbody_ns_ope_balance'});
											if(openBalance==null){
												openBalance='F';
											}
											if(openBalance=='T'||openBalance||openBalance=='Yes'||openBalance=='Si'||openBalance=='True'){
												openBalance='T';
											}
											log.debug({
												title: 'DATOS BILL',
												details: conceptDetracc + ' ' + localAmount + ' ' +  montoLimite + ' ' +  totalTransaction + ' ' +  openBalance
											});
											log.debug({
												title: 'VALIDACIONES BILL',
												details: (conceptDetracc==1) + ' ' + ((localAmount>=montoLimite)||(totalTransaction>=montoLimite)) + ' ' + (arrayTipoDoc.indexOf(documentType)!=-1) + ' ' + (openBalance!='T')
											});
											//var taxtotalTransaction = transactionApply.getValue({fieldId: 'taxtotal'});
											//if(conceptDetracc==1&&((localAmount>=montoLimite)||(totalTransaction>=montoLimite))&&arrayTipoDoc.indexOf(documentType)!=1&&taxtotalTransaction!=0){ //REPLACE WITH PREFERENCES DETAILS
											if(conceptDetracc==1&&((localAmount>=montoLimite)||(totalTransaction>=montoLimite))&&arrayTipoDoc.indexOf(documentType)!=-1&&openBalance!='T'){ //REPLACE WITH PREFERENCES DETAILS
												countTransactionWHT++;
											}else{
												countTransactionNoWHT++;
											}
											//countTransactionWHT++;
										}
										
									}
								}
								if(countTransactionWHT>0){
									if(countTransactionNoWHT>0){
										currentRecord.setValue('custbody_ns_pe_det_detracc', 'Para proseguir con el pago, todas las transacciones deben ser afectas a retención o viceversa, no deben estar ambos tipos en el mismo pago.');
										return false;
									}else{
										for(var countApply = 0; countApply<numApplies; countApply++){
											var sublistApplyApply = currentRecord.getSublistValue({
												sublistId: 'apply',
												fieldId: 'apply',
												line: countApply
											});
											var sublistApplyInternalId = currentRecord.getSublistValue({
												sublistId: 'apply',
												fieldId: 'internalid',
												line: countApply
											});
											var sublistApplyTranType = currentRecord.getSublistValue({
												sublistId: 'apply',
												fieldId: 'trantype',
												line: countApply
											});
											var sublistApplyPayment = currentRecord.getSublistValue({
												sublistId: 'apply',
												fieldId: 'amount',
												line: countApply
											});
											log.debug({
												title: 'sublistApplyApply',
												details: (sublistApplyApply=='T') + ' ' + (sublistApplyApply)
											});
											if(sublistApplyApply=='T'||sublistApplyApply && sublistApplyTranType=='VendBill'){
												currentRecord.selectLine({
													sublistId: 'apply',
													line: countApply
												});											
												currentRecord.setCurrentSublistValue({
													sublistId: 'apply',
													fieldId: 'amount',
													value: sublistApplyPayment*0.97,
													ignoreFieldChange: false
												});											
												currentRecord.commitLine({
													sublistId: 'apply'
												});
											}
											currentRecord.setValue('custbody_ns_pe_det_detracc', 'Ejecutado con Retencion ' + sublistApplyPayment);
										}
									}
								}else{
									currentRecord.setValue('custbody_ns_pe_det_detracc', 'No ejecuta Retencion porque las transacciones afectas contienen 0% DETRACCION');
								}
							}
						}
					}
				}
			/*} catch (e) {
				log.error('NS - Error - saveRecord', e);
			}*/
			return true;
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
			pageInit: pageInitVendorPayment,
			validateField: validateFieldVendorPayment,
			saveRecord: saveRecordVendorPayment
		};
	}
);