/**
 *@NApiVersion 2.x
 *@NScriptType UserEventScript
 */
define(['N/record', 'N/log', 'N/ui/serverWidget', 'N/task', 'N/search', 'N/runtime'],
    function(record, log, serverWidget, task, search, runtime) {
		function beforeLoadPaymentWTH(context) {
			if (context.type == context.UserEventType.VIEW){
				var mode = "";
				var currentRecord = context.newRecord;
				var subsidiary = currentRecord.getValue({
					fieldId: 'subsidiary'
				});
				if (validarFeature(subsidiary, 7)) {

					var userObj = runtime.getCurrentUser();
					var language = userObj.getPreference({
					name: "LANGUAGE"
					});
					var labelButton = '';
					var language = language.substring(0, 2);
					if (language == 'es') {
						labelButton = 'Imprimir Retencion';
					}else{
						labelButton = 'Print WHT Voucher';
					}
					var formContext = context.form;
					var memoField = formContext.getField({
						id: 'custbody_ns_pe_det_detracc'
					});
					if(memoField.defaultValue=='Ejecutado con Retencion'){
						formContext.addButton({
							id : 'custpage_btnProcesaDetr',
							label : labelButton,
							functionName : 'printRetentionReceipt'
						});
						formContext.clientScriptModulePath = './NS_Client_Detracciones_Journal.js';
					}
				}
			}
		}
		function beforeSubmitPaymentWTH(context) {
			log.debug({
				title: 'context.type',
				details: context.type
			});
			if (context.type == context.UserEventType.CREATE){
				var vendorPaymentRecord = context.newRecord;
				var subsidiary = vendorPaymentRecord.getValue({
					fieldId: 'subsidiary'
				});

				if (validarFeature(subsidiary, 7)) {

					log.debug({
						title: 'PASO 1',
						details: 'PASO 1'
					});
					var montoLimite  = 700;
					var vendorID     = vendorPaymentRecord.getValue('entity'); //Obteniendo Vendor ID
					var subsidiaryID = vendorPaymentRecord.getValue('subsidiary'); //Obteniendo Subsidiary ID
					var exchangerate = vendorPaymentRecord.getValue('exchangerate'); //Obteniendo tipo de cambio
						exchangerate = parseFloat(exchangerate,10);
					var total		 = vendorPaymentRecord.getValue('total'); //Obteniendo monto total
						total		 = parseFloat(total,10);
					var isPeruvian 	  = false;
					var subsidiaryRet = false;
					var isAgentRetent = false;
					var isAgentPercep = false;
					var isGoodContrib = false;
					/**/
					var taxCodeCustom = 0;
					var mySearchTaxCode = search.create({
						type: 'customrecord_ns_pe_wht',
						columns: ['custrecord_ns_taxcode_wht'],
					});
					mySearchTaxCode.run().each(function(result){
						taxCodeCustom = result.getValue({
							name: 'custrecord_ns_taxcode_wht'
						});
						return true;
					});
	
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
					if(isPeruvian&&(subsidiaryRet=='T'||subsidiaryRet||subsidiaryRet=='True')){
						log.debug({
							title: 'PASO 2',
							details: 'PASO 2'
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
						if(isAgentRetent||isAgentRetent=='T'||isAgentPercep||isAgentPercep=='T'||isGoodContrib||isGoodContrib=='T'){
							vendorPaymentRecord.setValue('custbody_ns_pe_det_detracc', 'No ejecuta Retencion porque Proveedor es Agente Ret o Perc o Buen Contribuyente');
						}else{
							log.debug({
								title: 'PASO 3',
								details: 'PASO 3'
							});
							var localAmount = total * exchangerate;
							var arrayTipoDoc = new Array();
							//if(localAmount>=montoLimite){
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
								var sublistApplies = vendorPaymentRecord.getSublist({
									sublistId : 'apply'
								});
								var numApplies = vendorPaymentRecord.getLineCount({
									sublistId: 'apply'
								});
								var countTransactionNoWHT = 0;
								var countTransactionWHT = 0;
								var allTransactionWHT = true;
								var arrayTransactionApply = new Array();
								log.debug({
									title: 'PASO 4',
									details: 'PASO 4'
								});
								for(var countApply = 0; countApply<numApplies; countApply++){
									var sublistApplyApply = vendorPaymentRecord.getSublistValue({
										sublistId: 'apply',
										fieldId: 'apply',
										line: countApply
									});
									var sublistApplyInternalId = vendorPaymentRecord.getSublistValue({
										sublistId: 'apply',
										fieldId: 'internalid',
										line: countApply
									});
									var sublistApplyTranType = vendorPaymentRecord.getSublistValue({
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
											//var taxtotalTransaction = transactionApply.getValue({fieldId: 'taxtotal'});
											//if(conceptDetracc==1&&((localAmount>=montoLimite)||(totalTransaction>=montoLimite))&&arrayTipoDoc.indexOf(documentType)!=1&&taxtotalTransaction!=0){ //REPLACE WITH PREFERENCES DETAILS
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
								log.debug({
									title: 'PASO 5',
									details: 'PASO 5'
								});
								if(countTransactionWHT>0){
									if(countTransactionNoWHT>0){
										vendorPaymentRecord.setValue('custbody_ns_pe_det_detracc', 'Para proseguir con el pago, todas las transacciones deben ser afectas a retención o viceversa, no deben estar ambos tipos en el mismo pago.');
										return false;
									}else{
										log.debug({
											title: 'arrayTransactionApply.length',
											details: arrayTransactionApply.length
										});
										for(var recorreTransaction = 0; recorreTransaction<arrayTransactionApply.length; recorreTransaction++){
											var recordWHT = arrayTransactionApply[recorreTransaction];
											var amountTransaction = recordWHT.getValue({
												fieldId: 'total'
											});
											var idTransaction = recordWHT.getValue({
												fieldId: 'id'
											});
											/*CAMPOS CABECERA*/
											recordWHT.setValue({
												fieldId: 'custbody_4601_appliesto',
												value: true
											});
											recordWHT.setValue({
												fieldId: 'custbody_ph4014_wtax_applied',
												value: true
											});
											recordWHT.setValue({
												fieldId: 'custbody_4601_entitydefaultwitaxcode',
												value: taxCodeCustom
											});
											recordWHT.setValue({
												fieldId: 'custbody_ph4014_wtax_bamt',
												value: amountTransaction
											});
											recordWHT.setValue({
												fieldId: 'custbody_ph4014_wtax_rate',
												value: 3
											});
											recordWHT.setValue({
												fieldId: 'custbody_ph4014_wtax_wamt',
												value: amountTransaction*(-0.03)
											});
											recordWHT.setValue({
												fieldId: 'custbody_4601_doc_ref_id',
												value: idTransaction
											});
											/*CAMPOS CABECERA*/
											var itemCount = recordWHT.getLineCount({
												sublistId: 'item'
											});
											var expenseCount = recordWHT.getLineCount({
												sublistId: 'expense'
											});
											log.debug({
												title: 'itemCount',
												details: itemCount
											});
											log.debug({
												title: 'expenseCount',
												details: expenseCount
											});
											if(itemCount>0){
												for(var cuentaItemCount=0;cuentaItemCount<itemCount;cuentaItemCount++){
													recordWHT.selectLine({
														sublistId: 'item',
														line: cuentaItemCount
													});
													recordWHT.setCurrentSublistValue({
														sublistId: 'item',
														fieldId: 'custcol_4601_witaxapplies',
														value: true
													});
													var gross_amount = recordWHT.getCurrentSublistValue({
														sublistId: 'item',
														fieldId: 'grossamt'
													});
													recordWHT.setCurrentSublistValue({
														sublistId: 'item',
														fieldId: 'custcol_4601_witaxbaseamount',
														value: gross_amount
													});
													recordWHT.setCurrentSublistValue({
														sublistId: 'item',
														fieldId: 'custcol_4601_witaxamount',
														value: gross_amount*(-0.03)
													});
													recordWHT.setCurrentSublistValue({
														sublistId: 'item',
														fieldId: 'custcol_4601_witaxcode',
														value: taxCodeCustom
													});
													recordWHT.setCurrentSublistValue({
														sublistId: 'item',
														fieldId: 'custcol_4601_witaxrate',
														value: 3
													});
													recordWHT.commitLine({
														sublistId: 'item'
													});
												}
											}
											if(expenseCount>0){
												for(var cuentaExpenseCount=0;cuentaExpenseCount<expenseCount;cuentaExpenseCount++){
													recordWHT.selectLine({
														sublistId: 'expense',
														line: cuentaExpenseCount
													});
													recordWHT.setCurrentSublistValue({
														sublistId: 'expense',
														fieldId: 'custcol_4601_witaxapplies',
														value: true
													});
													var gross_amount = recordWHT.getCurrentSublistValue({
														sublistId: 'expense',
														fieldId: 'grossamt'
													});
													recordWHT.setCurrentSublistValue({
														sublistId: 'expense',
														fieldId: 'custcol_4601_witaxamount',
														value: gross_amount*(-0.03)
													});
													recordWHT.setCurrentSublistValue({
														sublistId: 'expense',
														fieldId: 'custcol_4601_witaxbaseamount',
														value: gross_amount
													});
													recordWHT.setCurrentSublistValue({
														sublistId: 'expense',
														fieldId: 'custcol_4601_witaxbamt_exp',
														value: gross_amount
													});
													recordWHT.setCurrentSublistValue({
														sublistId: 'expense',
														fieldId: 'custcol_4601_witaxcode',
														value: taxCodeCustom
													});
													recordWHT.setCurrentSublistValue({
														sublistId: 'expense',
														fieldId: 'custcol_4601_witaxcode_exp',
														value: taxCodeCustom
													});
													recordWHT.setCurrentSublistValue({
														sublistId: 'expense',
														fieldId: 'custcol_4601_witaxrate',
														value: 3
													});
													recordWHT.setCurrentSublistValue({
														sublistId: 'expense',
														fieldId: 'custcol_4601_witaxrate_exp',
														value: 3
													});
													recordWHT.setCurrentSublistValue({
														sublistId: 'expense',
														fieldId: 'custcol_4601_witaxamt_exp',
														value: gross_amount*(-0.03)
													});
													recordWHT.commitLine({
														sublistId: 'expense'
													});
												}
											}
											var recordId = recordWHT.save({
												enableSourcing: true,
												ignoreMandatoryFields: true
											});
											for(var countApplyInt = 0; countApplyInt<numApplies; countApplyInt++){
												var sublistApplyApplyInt = vendorPaymentRecord.getSublistValue({
													sublistId: 'apply',
													fieldId: 'internalid',
													line: countApplyInt
												});
												if(sublistApplyApplyInt==idTransaction){
													vendorPaymentRecord.setSublistValue({
														sublistId: 'apply',
														fieldId: 'apply',
														line: countApplyInt,
														value: false
													});
													vendorPaymentRecord.setSublistValue({
														sublistId: 'apply',
														fieldId: 'apply',
														line: countApplyInt,
														value: true
													});
													vendorPaymentRecord.setSublistValue({
														sublistId: 'apply',
														fieldId: 'userenteredamount',
														line: countApplyInt,
														value: amountTransaction*(0.97)
													});
												}
											}
										}
										vendorPaymentRecord.setValue('custbody_ns_pe_det_detracc', 'Ejecutado con Retencion ');
									}
								}else{
									vendorPaymentRecord.setValue('custbody_ns_pe_det_detracc', 'No ejecuta Retencion porque las transacciones tienen DETRACCION');
								}
							//}else{
								//vendorPaymentRecord.setValue('memo', 'No ejecuta Retencion porque monto local no supera los 700');
							//}
						}
					}else{
						vendorPaymentRecord.setValue('custbody_ns_pe_det_detracc', 'No ejecuta Retencion porque Subsidiaria no es Peruana O Agente de Retención');
					}

				}
			}
			if ((context.oldRecord!=null&&(context.type == context.UserEventType.DELETE))){
				//Get the internal ID of the newly created record
				var oldRecord = context.oldRecord;
				var subsidiary = oldRecord.getValue({
					fieldId: 'subsidiary'
				});

				if (validarFeature(subsidiary, 7)) {
					
					log.debug({
						title: 'DELETE',
						details: oldRecord
					});			
					if(oldRecord==null){
						return true;
					}
					var idTransaction = oldRecord.getValue({
						fieldId: 'id'
					});
					
					var vendorPaymentRecord = record.load({
						type: record.Type.VENDOR_PAYMENT,
						id: idTransaction,
						isDynamic: true
					});
					var memoField = vendorPaymentRecord.getValue({
						fieldId: 'custbody_ns_pe_det_detracc'
					});
					
					if(memoField=='Ejecutado con Retencion'){
						/**/
						var sublistApplies = vendorPaymentRecord.getSublist({
							sublistId : 'apply'
						});
						var numApplies = vendorPaymentRecord.getLineCount({
							sublistId: 'apply'
						});
						var countTransactionNoWHT = 0;
						var countTransactionWHT = 0;
						var allTransactionWHT = true;
						var arrayTransactionApply = new Array();
						for(var countApply = 0; countApply<numApplies; countApply++){
							var sublistApplyApply = vendorPaymentRecord.getSublistValue({
								sublistId: 'apply',
								fieldId: 'apply',
								line: countApply
							});
							var sublistApplyInternalId = vendorPaymentRecord.getSublistValue({
								sublistId: 'apply',
								fieldId: 'internalid',
								line: countApply
							});
							var sublistApplyTranType = vendorPaymentRecord.getSublistValue({
								sublistId: 'apply',
								fieldId: 'trantype',
								line: countApply
							});
							/*log.debug({
								title: 'sublistApplyApply',
								details: (sublistApplyApply=='T') + ' ' + (sublistApplyApply)
							});
							*/
							var fil1 = search.createFilter({
								name: 'createdfrom',
								operator: search.Operator.IS,
								values: sublistApplyInternalId
							});
							var fil2 = search.createFilter({
								name: 'mainline',
								operator: search.Operator.IS,
								values: true
							});
							var col1 = search.createColumn({
								name: 'internalid'
							});
							var col2 = search.createColumn({
								name: 'type'
							});
							var sea = search.create({
								type: search.Type.VENDOR_CREDIT,
								filters: [fil1, fil2],
								columns: [col1, col2]
							});
							var cuentaRelacionales = 0;
							sea.run().each(function(result){
								cuentaRelacionales++;
								return true;
							});
							if(sublistApplyApply=='T'||sublistApplyApply&&cuentaRelacionales<=1){
								//abc = abc + sublistApplyInternalId + sublistApplyTranType;
								if(sublistApplyTranType=='VendBill'){
									//sublistApplyTranType='VENDOR_BILL';
									sublistApplyTranType=record.Type.VENDOR_BILL
									var transactionApply = record.load({
									type: sublistApplyTranType,
									id: sublistApplyInternalId,
									isDynamic: true
								});
								/*CAMPOS CABECERA*/
								transactionApply.setValue({
									fieldId: 'custbody_ph4014_wtax_applied',
									value: false
								});
								transactionApply.setValue({
									fieldId: 'custbody_ph4014_wtax_rate',
									value: null
								});
								transactionApply.setValue({
									fieldId: 'custbody_ph4014_wtax_wamt',
									value: null
								});
								transactionApply.setValue({
									fieldId: 'custbody_ph4014_wtax_bamt',
									value: null
								});
								transactionApply.setValue({
									fieldId: 'custbody_4601_entitydefaultwitaxcode',
									value: null
								});
								transactionApply.setValue({
									fieldId: 'custbody_4601_doc_ref_id',
									value: null
								});
								transactionApply.setValue({
									fieldId: 'custbody_4601_appliesto',
									value: false
								});
								/*CAMPOS CABECERA*/
								
								var itemCount = transactionApply.getLineCount({
									sublistId: 'item'
								});
								var expenseCount = transactionApply.getLineCount({
									sublistId: 'expense'
								});
								
								for(var cuentaItemCount=0;cuentaItemCount<itemCount;cuentaItemCount++){
									transactionApply.selectLine({
										sublistId: 'item',
										line: cuentaItemCount
									});
									var amountLine = transactionApply.getCurrentSublistValue({
										sublistId: 'item',
										fieldId: 'custcol_4601_witaxapplies',
										value: false
									});
									transactionApply.setCurrentSublistValue({
										sublistId: 'item',
										fieldId: 'custcol_4601_witaxapplies',
										value: false
									});
									transactionApply.setCurrentSublistValue({
										sublistId: 'item',
										fieldId: 'custcol_4601_witaxbaseamount',
										value: null
									});
									transactionApply.setCurrentSublistValue({
										sublistId: 'item',
										fieldId: 'custcol_4601_witaxamount',
										value: null
									});
									transactionApply.setCurrentSublistValue({
										sublistId: 'item',
										fieldId: 'custcol_4601_witaxcode',
										value: null
									});
									transactionApply.setCurrentSublistValue({
										sublistId: 'item',
										fieldId: 'custcol_4601_witaxrate',
										value: null
									});
									transactionApply.commitLine({
										sublistId: 'item'
									});
								}
								for(var cuentaExpenseCount=0;cuentaExpenseCount<expenseCount;cuentaExpenseCount++){
									transactionApply.selectLine({
										sublistId: 'expense',
										line: cuentaExpenseCount
									});
									transactionApply.setCurrentSublistValue({
										sublistId: 'expense',
										fieldId: 'custcol_4601_witaxapplies',
										value: false
									});
									transactionApply.setCurrentSublistValue({
										sublistId: 'expense',
										fieldId: 'custcol_4601_witaxbaseamount',
										value: null
									});
									transactionApply.setCurrentSublistValue({
										sublistId: 'expense',
										fieldId: 'custcol_4601_witaxamount',
										value: null
									});
									transactionApply.setCurrentSublistValue({
										sublistId: 'expense',
										fieldId: 'custcol_4601_witaxcode',
										value: null
									});
									transactionApply.setCurrentSublistValue({
										sublistId: 'expense',
										fieldId: 'custcol_4601_witaxrate',
										value: null
									});
									transactionApply.setCurrentSublistValue({
										sublistId: 'expense',
										fieldId: 'custcol_4601_witaxbamt_exp',
										value: null
									});
									transactionApply.setCurrentSublistValue({
										sublistId: 'expense',
										fieldId: 'custcol_4601_witaxamt_exp',
										value: null
									});
									transactionApply.setCurrentSublistValue({
										sublistId: 'expense',
										fieldId: 'custcol_4601_witaxcode_exp',
										value: null
									});
									transactionApply.setCurrentSublistValue({
										sublistId: 'expense',
										fieldId: 'custcol_4601_witaxrate_exp',
										value: null
									});
									transactionApply.commitLine({
										sublistId: 'expense'
									});
								}							
								var recordId = transactionApply.save({
									enableSourcing: false,
									ignoreMandatoryFields: true
								});
								/**/
								}						
							}
						}
						/**/
					}
				}
			}
			
        }
		function afterSubmitPaymentWTH(scriptContext) {
			if (scriptContext.type == scriptContext.UserEventType.CREATE){
				//Get the internal ID of the newly created record
				var recId = scriptContext.newRecord.id
				//Load the record
				try{
					var vendorPaymentRecord = record.load({
						type: record.Type.VENDOR_PAYMENT, 
						id: recId,
						isDynamic: true,
					});
					
					var memoField = vendorPaymentRecord.getValue({
						fieldId: 'custbody_ns_pe_det_detracc'
					});
					var subsidiary = vendorPaymentRecord.getValue({
						fieldId: 'subsidiary'
					});
					if(memoField=='Ejecutado con Retencion'){
						if (validarFeature(subsidiary, 7)) {
							var numApplies = vendorPaymentRecord.getLineCount({
								sublistId: 'apply'
							});
							var countTransactionNoWHT = 0;
							var countTransactionWHT = 0;
							var allTransactionWHT = true;
							var arrayTransactionApply = new Array();
							var numberWHT = '';
							var firstApply = 0;
							for(var countApply = 0; countApply<numApplies; countApply++){
								var sublistApplyApply = vendorPaymentRecord.getSublistValue({
									sublistId: 'apply',
									fieldId: 'apply',
									line: countApply
								});
								var sublistApplyTranType = vendorPaymentRecord.getSublistValue({
									sublistId: 'apply',
									fieldId: 'trantype',
									line: countApply
								});
								if(sublistApplyApply=='T'||sublistApplyApply&&sublistApplyTranType=='VendBill'){
									/*CREATE NEW RECORD*/
									var idTransaction = vendorPaymentRecord.getSublistValue({
										sublistId: 'apply',
										fieldId: 'internalid',
										line: countApply
									});
									var amountTransaction = vendorPaymentRecord.getSublistValue({
										sublistId: 'apply',
										fieldId: 'amount',
										line: countApply
									});
									if(firstApply==0){
										firstApply++;
										//OBTENER ID DE SERIE
										/*var serieWHT = record.load({
											type: 'customrecord_ns_serie_cxc', 
											id: 560,
											isDynamic: true,
										});*/
										var internalIDSerie = 560;
										var serieWHT = record.load({
											type: 'customrecord_ns_serie_cxc', 
											id: internalIDSerie,
											isDynamic: true,
										});
										numberWHT = serieWHT.getValue({
											fieldId: 'custrecord_ns_serie_inicio'
										});
										serieWHT.setValue({
											fieldId: 'custrecord_ns_serie_inicio',
											value: (numberWHT+1)
										});
										var recordId = serieWHT.save({
											enableSourcing: false,
											ignoreMandatoryFields: false
										});
									}
									var nameData = {
										custrecord_ns_transaction_payment_wht:		recId,
										custrecord_ns_transaction_bill_wht: 		idTransaction,
										custrecord_ns_transaction_amount_payment: 	amountTransaction,
										custrecord_ns_transaction_amount_wht: 		amountTransaction*(3)/97,
										custrecord_ns_transactions_status_wht:		'RET',
										custrecord_ns_transactions_serie_wht:		internalIDSerie,
										custrecord_ns_transactions_number_wht:		numberWHT
									};
									var objRecord = record.create({
										type: 'customrecord_ns_transactions_wht_pe',
										isDynamic: true
									});
									for ( var key in nameData) {
										if (nameData.hasOwnProperty(key)) {
											objRecord.setValue({
												fieldId: key,
												value: nameData[key]
											});
										}
									}
									var recordId = objRecord.save({
										enableSourcing: false,
										ignoreMandatoryFields: false
									});
								}
							}
						}
					}
				}catch(e){
					log.debug({
						title: 'ERROR ENCONTRADO',
						details: JSON.stringify(e)
					});
				}
			}else{
				log.debug({
					title: 'scriptContext.newRecord AfterSubmit:',
					details: scriptContext.newRecord.id
				});
				var voidValue = scriptContext.newRecord.getValue({fieldId: 'memo'});
				log.debug({
					title: 'voidValue AfterSubmit:',
					details: voidValue
				});
				if(scriptContext.newRecord.id!=null&&scriptContext.newRecord.id!=undefined){
					var vendorPaymentRecord = record.load({
							type: record.Type.VENDOR_PAYMENT, 
							id: scriptContext.newRecord.id,
							isDynamic: true,
					});
						
					var memoField = vendorPaymentRecord.getValue({
						fieldId: 'memo'
					});
					log.debug({
						title: 'memoField AfterSubmit:',
						details: memoField
					});
					
					var detalleDetraccion = vendorPaymentRecord.getValue({
						fieldId: 'custbody_ns_pe_det_detracc'
					});
					
					if(memoField=='VOID'&&detalleDetraccion=='Ejecutado con Retencion'){
						/**/
						var myFilter = search.createFilter({
							name: 'custrecord_ns_transaction_payment_wht',
							operator: search.Operator.IS,
							values: scriptContext.newRecord.id
						});
						var mySearchTransactions = search.create({
							type: 'customrecord_ns_transactions_wht_pe',
							columns: ['internalId', 
									  'custrecord_ns_transaction_bill_wht'],
							filters: myFilter
						});
						mySearchTransactions.run().each(function(result){
							var transactionId = result.getValue({
								name: 'custrecord_ns_transaction_bill_wht'
							});						
								var transactionApply = record.load({
									type: record.Type.VENDOR_BILL,
									id: transactionId,
									isDynamic: true
								});
								/*CAMPOS CABECERA*/
								transactionApply.setValue({
									fieldId: 'custbody_ph4014_wtax_applied',
									value: false
								});
								transactionApply.setValue({
									fieldId: 'custbody_ph4014_wtax_rate',
									value: null
								});
								transactionApply.setValue({
									fieldId: 'custbody_ph4014_wtax_wamt',
									value: null
								});
								transactionApply.setValue({
									fieldId: 'custbody_ph4014_wtax_bamt',
									value: null
								});
								transactionApply.setValue({
									fieldId: 'custbody_4601_entitydefaultwitaxcode',
									value: null
								});
								/*transactionApply.setValue({
									fieldId: 'custbody_4601_doc_ref_id',
									value: null
								});
								transactionApply.setValue({
									fieldId: 'custbody_4601_appliesto',
									value: false
								});*/
								/*CAMPOS CABECERA*/
								
								var itemCount = transactionApply.getLineCount({
									sublistId: 'item'
								});
								var expenseCount = transactionApply.getLineCount({
									sublistId: 'expense'
								});
								
								for(var cuentaItemCount=0;cuentaItemCount<itemCount;cuentaItemCount++){
									transactionApply.selectLine({
										sublistId: 'item',
										line: cuentaItemCount
									});
									var amountLine = transactionApply.getCurrentSublistValue({
										sublistId: 'item',
										fieldId: 'custcol_4601_witaxapplies',
										value: false
									});
									transactionApply.setCurrentSublistValue({
										sublistId: 'item',
										fieldId: 'custcol_4601_witaxapplies',
										value: false
									});
									transactionApply.setCurrentSublistValue({
										sublistId: 'item',
										fieldId: 'custcol_4601_witaxbaseamount',
										value: null
									});
									transactionApply.setCurrentSublistValue({
										sublistId: 'item',
										fieldId: 'custcol_4601_witaxamount',
										value: null
									});
									transactionApply.setCurrentSublistValue({
										sublistId: 'item',
										fieldId: 'custcol_4601_witaxcode',
										value: null
									});
									transactionApply.setCurrentSublistValue({
										sublistId: 'item',
										fieldId: 'custcol_4601_witaxrate',
										value: null
									});
									transactionApply.commitLine({
										sublistId: 'item'
									});
								}
								for(var cuentaExpenseCount=0;cuentaExpenseCount<expenseCount;cuentaExpenseCount++){
									transactionApply.selectLine({
										sublistId: 'expense',
										line: cuentaExpenseCount
									});
									transactionApply.setCurrentSublistValue({
										sublistId: 'expense',
										fieldId: 'custcol_4601_witaxapplies',
										value: false
									});
									transactionApply.setCurrentSublistValue({
										sublistId: 'expense',
										fieldId: 'custcol_4601_witaxbaseamount',
										value: null
									});
									transactionApply.setCurrentSublistValue({
										sublistId: 'expense',
										fieldId: 'custcol_4601_witaxamount',
										value: null
									});
									transactionApply.setCurrentSublistValue({
										sublistId: 'expense',
										fieldId: 'custcol_4601_witaxcode',
										value: null
									});
									transactionApply.setCurrentSublistValue({
										sublistId: 'expense',
										fieldId: 'custcol_4601_witaxrate',
										value: null
									});
									transactionApply.setCurrentSublistValue({
										sublistId: 'expense',
										fieldId: 'custcol_4601_witaxbamt_exp',
										value: null
									});
									transactionApply.setCurrentSublistValue({
										sublistId: 'expense',
										fieldId: 'custcol_4601_witaxamt_exp',
										value: null
									});
									transactionApply.setCurrentSublistValue({
										sublistId: 'expense',
										fieldId: 'custcol_4601_witaxcode_exp',
										value: null
									});
									transactionApply.setCurrentSublistValue({
										sublistId: 'expense',
										fieldId: 'custcol_4601_witaxrate_exp',
										value: null
									});
									transactionApply.commitLine({
										sublistId: 'expense'
									});
								}							
								var recordId = transactionApply.save({
									enableSourcing: false,
									ignoreMandatoryFields: true
								});
							
							return true;
						});
						/**/
					}
				}
			}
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
			beforeLoad: beforeLoadPaymentWTH,
            afterSubmit: afterSubmitPaymentWTH,
			beforeSubmit: beforeSubmitPaymentWTH
        };
    }
);