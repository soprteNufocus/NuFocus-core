/** *@NApiVersion 2.x
 *@NScriptType Suitelet
 */
define(['N/ui/serverWidget', 'N/email', 'N/runtime', 'N/search', 'N/redirect', 'N/task', 'N/log', 'N/file', 'N/encode', 'N/record'],
    function(ui, email, runtime, search, redirect, task, log, file, encode, record) {
        function onRequest(context){
			if (context.request.method === 'GET') {
				var serverResponse = context.response;
				var internalIdVendorPayment = context.request.parameters.journalId;
				/*VENDORPAYMENT*/
				var tranVendorPayment = record.load({
					type: record.Type.VENDOR_PAYMENT,
					id: internalIdVendorPayment
				});
				var entityValue   = tranVendorPayment.getValue({fieldId: 'entity'});
				var tranDate	  = tranVendorPayment.getValue({fieldId: 'trandate'});
					tranDate      = tranDate.getDate()  + "/" + (tranDate.getMonth()+1) + "/" + tranDate.getFullYear();

				var tranMemo	  = tranVendorPayment.getValue({fieldId: 'memo'});
				if(tranMemo!='VOID'){
					tranMemo = '';
				}else{
					tranMemo = 'ANULADO';
				}
				var currencyVar	  = tranVendorPayment.getText({fieldId: 'currency'});
				/*VENDOR*/
				var vendorVar = record.load({
					type: record.Type.VENDOR,
					id: entityValue
				});
				/*SUBSIDIARY*/
				var subsidiaryVP  = tranVendorPayment.getValue({fieldId: 'subsidiary'});
				var subsidiaryVar = record.load({
					type: record.Type.SUBSIDIARY,
					id: subsidiaryVP
				});
				var nameSubsidiary = subsidiaryVar.getValue({fieldId: 'name'});
				var rucSubsidiary  = subsidiaryVar.getValue({fieldId: 'federalidnumber'});
				var pageLogoSubsidiary  = subsidiaryVar.getValue({fieldId: 'pagelogo'});
				log.debug({
					title: 'pageLogoSubsidiary',
					details: pageLogoSubsidiary
				});
				var fileObj = file.load({
					id: pageLogoSubsidiary
				});
				log.debug({
					title: 'fileUrl',
					details: 'https://5741899-sb1.app.netsuite.com'+fileObj.url
				});
				var urlLogo = 'https://5741899-sb1.app.netsuite.com'+fileObj.url;
				urlLogo = urlLogo.replace(/&/g, '&amp;');				
				var subRecSubsidiary = subsidiaryVar.getSubrecord({
					fieldId: 'mainaddress'
				});				
				var addSubsidiary  = subRecSubsidiary.getValue({
					fieldId: 'addr1'
				});
				var addSubsidiary2  = subRecSubsidiary.getValue({
					fieldId: 'addr2'
				});
				var addSubsidiary3  = subRecSubsidiary.getValue({
					fieldId: 'city'
				});
				var addSubsidiary4  = subRecSubsidiary.getValue({
					fieldId: 'country'
				});
				if(addSubsidiary4=='PE'){addSubsidiary4='Perú';}
				/*SEARCHING VENDORBILL BY VENDORPAYMENT*/
				var myFilter = search.createFilter({
					name: 'custrecord_ns_transaction_payment_wht',
					operator: search.Operator.IS,
					values: internalIdVendorPayment
				});
				var mySearchTransactions = search.create({
					type: 'customrecord_ns_transactions_wht_pe',
					columns: ['internalId', 
							  'custrecord_ns_transaction_bill_wht',
							  'custrecord_ns_transactions_serie_wht',
							  'custrecord_ns_transactions_number_wht',
							  'custrecord_ns_transaction_amount_payment',
							  'custrecord_ns_transaction_amount_wht'],
					filters: myFilter
				});
				var serieRetention = null;
				var numberRetention = null;
				var rowsVendorBill = '';
				var maxLines = 10;
				var countLines = 0;
				
				var amountPayment = 0;//tranVendorPayment.getValue({fieldId: 'total'});
				var amountWHT     = 0;//tranVendorPayment.getValue({fieldId: 'custbody_ph4014_wtax_wamt'});
				
				mySearchTransactions.run().each(function(result){
					var transactionId = result.getValue({
						name: 'custrecord_ns_transaction_bill_wht'
					});
					serieRetention = result.getText({
						name: 'custrecord_ns_transactions_serie_wht'
					});
					var trAmountPayment = result.getValue({
						name: 'custrecord_ns_transaction_amount_payment'
					});
					amountPayment = parseFloat(amountPayment) + parseFloat(trAmountPayment);
					var trAmountWHT = result.getValue({
						name: 'custrecord_ns_transaction_amount_wht'
					});
					amountWHT = parseFloat(amountWHT) + parseFloat(trAmountWHT);
					numberRetention = result.getValue({
						name: 'custrecord_ns_transactions_number_wht'
					});
					
					var myFilterBill = search.createFilter({
						name: 'internalId',
						operator: search.Operator.IS,
						values: transactionId
					});
					var mySearchBill = search.create({
						type: record.Type.VENDOR_BILL,
						columns: ['internalId', 
								  'custbody_ns_document_type',
								  'custbody_ns_serie_cxp',
								  'custbody_ns_num_correlativo',
								  'trandate'],
						filters: myFilterBill
					});
					/*var vendorBillVar = record.load({
						type: record.Type.VENDOR_BILL,
						id: transactionId,
						isDynamic: false
					});*/
					var typeTransaction = '';
					var serieTransaction = '';
					var numberTransaction = '';
					var dateTransaction = '';
					mySearchBill.run().each(function(result){
						typeTransaction = result.getValue({
							name: 'custbody_ns_document_type'
						});
						if(typeTransaction=='2'){typeTransaction='Factura';}
						if(typeTransaction=='4'){typeTransaction='Boleta';}
						serieTransaction = result.getValue({
							name: 'custbody_ns_serie_cxp'
						});
						numberTransaction = result.getValue({
							name: 'custbody_ns_num_correlativo'
						});
						dateTransaction = result.getValue({
							name: 'trandate'
						});
						return true;
					});
					rowsVendorBill = rowsVendorBill+'<tr>';
					rowsVendorBill = rowsVendorBill + 
						'<td align="center" border-right="1px" border-left="1px" style="width:15%">'+typeTransaction+'</td>'+
						'<td align="center" border-right="1px" border-left="1px" style="width:10%">'+serieTransaction+'</td>'+
						'<td align="center" border-right="1px" border-left="1px" style="width:20%">'+numberTransaction+'</td>'+
						'<td align="center" border-right="1px" border-left="1px" style="width:15%">'+dateTransaction+'</td>'+
						'<td align="center" border-right="1px" border-left="1px" style="width:20%">'+parseFloat(trAmountPayment).toFixed(2)+'</td>'+
						'<td align="center" border-right="1px" border-left="1px" style="width:20%">'+parseFloat(trAmountWHT).toFixed(2)+'</td>';
					rowsVendorBill = rowsVendorBill+'</tr>';
					countLines++;
					return true;
				});
				for(var countPrint=0; countPrint<(maxLines-countLines); countPrint++){
					rowsVendorBill = rowsVendorBill+'<tr>';
					rowsVendorBill = rowsVendorBill + 
						'<td border-right="1px" border-left="1px">&nbsp;</td>'+
						'<td border-right="1px" border-left="1px">&nbsp;</td>'+
						'<td border-right="1px" border-left="1px">&nbsp;</td>'+
						'<td border-right="1px" border-left="1px">&nbsp;</td>'+
						'<td border-right="1px" border-left="1px">&nbsp;</td>'+
						'<td border-right="1px" border-left="1px">&nbsp;</td>';
					rowsVendorBill = rowsVendorBill+'</tr>';
				}
				numberRetention = numberRetention.toString().replace('.0','');
				numberRetention = ('0000000'+numberRetention).slice(-7);
				
				log.debug({
					title: 'MONEDA TEXTO',
					details: montoLetras(amountWHT,'NUEVOS SOLES')
				});
				if(currencyVar!='Soles'){
					currencyVar = 'DOLARES AMERICANOS'
				}
				var montoTexto = montoLetras(amountWHT,currencyVar);
				
				var testData = 
					'<?xml version="1.0"?>'+
					'<!DOCTYPE pdf PUBLIC "-//big.faceless.org//report" "report-1.1.dtd">'+
					'<pdf><head>TEST</head>'+
					'<body header="nlheader" header-height="10%" footer="nlfooter" footer-height="20pt" padding="0.5in 0.5in 0.5in 0.5in" size="Letter">'+
						'<table style="width:100%">'+
							'<tr>'+
								'<td align="center" style="width:20%">'+
									'<img height="35%" width="35%" src="'+urlLogo+'"></img>'+
								'</td>'+
								'<td style="width:40%">'+
									'<table style="width:100%">'+
										'<tr><td align="center"> ' + nameSubsidiary + ' </td></tr>'+
										'<tr><td align="center"> ' + addSubsidiary  + ' </td></tr>'+
										'<tr><td align="center"> ' + addSubsidiary2 + ' </td></tr>'+
										'<tr><td align="center"> ' + addSubsidiary3 + ' - ' + addSubsidiary4 + ' </td></tr>'+
									'</table>'+
								'</td>'+
								'<td style="width:40%;border=1">'+
									'<table style="width:100%" border="1">'+
										'<tr><td align="center">R.U.C. '+ rucSubsidiary +'</td></tr>'+
										'<tr><td align="center">COMPROBANTE DE RETENCION</td></tr>'+
										'<tr><td align="center">'+serieRetention+' NRO '+numberRetention+'</td></tr>'+
									'</table>'+
								'</td>'+
							'</tr>'+
						'</table>'+
						'<table style="width:100%">'+
							'<tr><td style="width:10%"></td><td style="width:25%">SEÑOR(ES)</td><td style="width:5%">:</td><td style="width:60%">' + vendorVar.getValue({fieldId: 'companyname'}) + '</td></tr>'+
							'<tr><td style="width:10%"></td><td style="width:25%">RUC</td><td style="width:5%">:</td><td style="width:60%">' + vendorVar.getValue({fieldId: 'vatregnumber'}) + '</td></tr>'+
							'<tr><td style="width:10%"></td><td style="width:25%">FECHA EMISION</td><td style="width:5%">:</td><td style="width:60%">'+ tranDate + '</td></tr>'+
						'</table>'+
						'<br></br>'+
						'<table style="width:100%" border="1">'+
							'<tr>'+
								'<th border="1" align="center" style="width:15%">Tipo</th>'+
								'<th border="1" align="center" style="width:10%">Serie</th>'+
								'<th border="1" align="center" style="width:20%">Correlativo</th>'+
								'<th border="1" align="center" style="width:15%">Fecha</th>'+
								'<th border="1" align="center" style="width:20%">Monto del Pago</th>'+
								'<th border="1" align="center" style="width:20%">Importe Retenido</th>'+
    						'</tr>'+
							rowsVendorBill +
							'<tr>'+
								'<td border="1" align="center" colspan="4">TOTALES</td>'+
								'<td border="1" align="center">'+parseFloat(amountPayment).toFixed(2)+'</td>'+
								'<td border="1" align="center">'+parseFloat(amountWHT).toFixed(2)+'</td>'+
							'</tr>'+
						'</table>'+
						'<br></br>'+
						'<table style="width:100%">'+
							'<tr><td>SON: '+montoTexto+'</td></tr>'+
						'</table>'+
						'<br></br>'+
						'<table style="width:100%">'+
							'<tr><td align="center" font-size="30pt">'+tranMemo+'</td></tr>'+
						'</table>'+
					'</body></pdf>';
				var filename = 'PurchaseOrder_123456.pdf';
				serverResponse.setHeader({
					name: 'Content-disposition',
					value: 'filename="' + filename + '"',
				});
				serverResponse.renderPdf({
					xmlString: testData
				});
            }else{
				var filterPagePOST = context.request.parameters.journalId;
            }
        }
		function montoLetras(total, currencyTxt) {
		  try {
			total = total + '';
			var montoEntero = '';
			var montoDecimal = '';
			var unidades = new Array('MIL', 'MILLONES', 'MIL', 'BILLONES', 'MIL', 'TRILLONES', 'MIL', 'CUATRILLONES');
			var isDecimal = false;

			// Separación de Monto Entero y Monto Decimal
			for (var i = 0; i < total.length; i++) {
			  var caracterTotal = total.substr(i, 1);
			  if (caracterTotal == '.') {
				isDecimal = true;
			  } else {
				if (!isDecimal) {
				  montoEntero = montoEntero + caracterTotal;
				} else {
				  montoDecimal = montoDecimal + caracterTotal;
				}
			  }
			}

			// Monto Decimal
			switch (montoDecimal.length) {
			  case 0: // No hay decimales
				montoDecimal = '00';
				break;
			  case 1: // Un decimal
				montoDecimal = montoDecimal + '0';
			}

			//log.error('montoDecimal', montoDecimal);

			// Monto Entero
			var grupo = new Array();
			var nGrupos = parseInt(montoEntero.length / 3);

			// nGrupos: Contiene el Monto Entero en grupos de 3 de derecha a izquierda
			if (nGrupos > 0) {
			  for (var j = 1; j <= nGrupos; j++) {
				grupo[j - 1] = montoEntero.substr((montoEntero.length - 3 * j), 3);
			  }
			}
			if (montoEntero.length % 3 != 0) {
			  grupo[grupo.length] = montoEntero.substr(0, montoEntero.length % 3);
			}

			var txtGrupo = new Array();
			for (var k = 0; k < grupo.length; k++) {
			  if (grupo[k].length == 3) {
				txtGrupo[k] = '';
				var txt3 = '';
				var txt2 = '';
				var txt1 = '';
				var flag0 = '';

				// Tercer digito del k grupo
				switch (parseInt(grupo[k].substr(2, 1))) {
				  case 0:
					flag0 = '1';
					break;
				  case 1:
					txt3 = 'UN';
					break;
				  case 2:
					txt3 = 'DOS';
					break;
				  case 3:
					txt3 = 'TRES';
					break;
				  case 4:
					txt3 = 'CUATRO';
					break;
				  case 5:
					txt3 = 'CINCO';
					break;
				  case 6:
					txt3 = 'SEIS';
					break;
				  case 7:
					txt3 = 'SIETE';
					break;
				  case 8:
					txt3 = 'OCHO';
					break;
				  case 9:
					txt3 = 'NUEVE';
					break;
				}

				// Segundo y Tercer digito del k grupo
				switch (parseInt(grupo[k].substr(1, 2))) {
				  case 10:
					txt3 = 'DIEZ';
					break;
				  case 11:
					txt3 = 'ONCE';
					break;
				  case 12:
					txt3 = 'DOCE';
					break;
				  case 13:
					txt3 = 'TRECE';
					break;
				  case 14:
					txt3 = 'CATORCE';
					break;
				  case 15:
					txt3 = 'QUINCE';
					break;
				  case 16:
					txt3 = 'DIECISEIS';
					break;
				  case 17:
					txt3 = 'DIECISIETE';
					break;
				  case 18:
					txt3 = 'DIECIOCHO';
					break;
				  case 19:
					txt3 = 'DIECINUEVE';
					break;
				  case 20:
					txt3 = 'VEINTE';
					break;
				  case 21:
					txt3 = 'VEINTIUN';
					break;
				  case 22:
					txt3 = 'VEINTIDOS';
					break;
				  case 23:
					txt3 = 'VEINTITRES';
					break;
				  case 24:
					txt3 = 'VEINTICUATRO';
					break;
				  case 25:
					txt3 = 'VEINTICINCO';
					break;
				  case 26:
					txt3 = 'VEINTISEIS';
					break;
				  case 27:
					txt3 = 'VEINTISIETE';
					break;
				  case 28:
					txt3 = 'VEINTIOCHO';
					break;
				  case 29:
					txt3 = 'VEINTINUEVE';
					break;
				}

				// Segundo digito del k grupo
				switch (parseInt(grupo[k].substr(1, 1))) {
				  case 3:
					txt2 = 'TREINTA';
					break;
				  case 4:
					txt2 = 'CUARENTA';
					break;
				  case 5:
					txt2 = 'CINCUENTA';
					break;
				  case 6:
					txt2 = 'SESENTA';
					break;
				  case 7:
					txt2 = 'SETENTA';
					break;
				  case 8:
					txt2 = 'OCHENTA';
					break;
				  case 9:
					txt2 = 'NOVENTA';
					break;
				}
				// Si el segundo digito del k grupo es mayor a 3, se le agrega la Y
				if (parseInt(grupo[k].substr(2, 1)) != 0 && txt2 != '') {
				  txt2 = txt2 + ' Y ';
				}
				// Primero, Segundo y Tercer digito del k grupo
				if (parseInt(grupo[k].substr(0, 3)) == 100) {
				  txt3 = 'CIEN';
				} else {
				  // Primer digito del k grupo
				  switch (parseInt(grupo[k].substr(0, 1))) {
					case 1:
					  txt1 = 'CIENTO';
					  break;
					case 2:
					  txt1 = 'DOSCIENTOS';
					  break;
					case 3:
					  txt1 = 'TRESCIENTOS';
					  break;
					case 4:
					  txt1 = 'CUATROCIENTOS';
					  break;
					case 5:
					  txt1 = 'QUINIENTOS';
					  break;
					case 6:
					  txt1 = 'SEISCIENTOS';
					  break;
					case 7:
					  txt1 = 'SETECIENTOS';
					  break;
					case 8:
					  txt1 = 'OCHOCIENTOS';
					  break;
					case 9:
					  txt1 = 'NOVECIENTOS';
					  break;
				  }
				}
				txtGrupo[k] = txt1 + ' ' + txt2 + txt3;
			  } else {
				txtGrupo[k] = '';
				var txt3 = '';
				var txt2 = '';
				var flag0 = '';

				// Si el k grupo tiene UN digito
				if (grupo[k].length == 1) {
				  switch (parseInt(grupo[k].substr(0, 1))) {
					case 0:
					  flag0 = '1';
					  break;
					case 1:
					  txt3 = 'UN';
					  break;
					case 2:
					  txt3 = 'DOS';
					  break;
					case 3:
					  txt3 = 'TRES';
					  break;
					case 4:
					  txt3 = 'CUATRO';
					  break;
					case 5:
					  txt3 = 'CINCO';
					  break;
					case 6:
					  txt3 = 'SEIS';
					  break;
					case 7:
					  txt3 = 'SIETE';
					  break;
					case 8:
					  txt3 = 'OCHO';
					  break;
					case 9:
					  txt3 = 'NUEVE';
					  break;
				  }
				  txtGrupo[k] = txt3;
				} else { // Si el k grupo DOS digitos
				  //Segundo digito del k grupo
				  switch (parseInt(grupo[k].substr(1, 1))) {
					case 0:
					  flag0 = '1';
					  break;
					case 1:
					  txt3 = 'UN';
					  break;
					case 2:
					  txt3 = 'DOS';
					  break;
					case 3:
					  txt3 = 'TRES';
					  break;
					case 4:
					  txt3 = 'CUATRO';
					  break;
					case 5:
					  txt3 = 'CINCO';
					  break;
					case 6:
					  txt3 = 'SEIS';
					  break;
					case 7:
					  txt3 = 'SIETE';
					  break;
					case 8:
					  txt3 = 'OCHO';
					  break;
					case 9:
					  txt3 = 'NUEVE';
					  break;
				  }
				  //Primer y segundo digito del k grupo
				  switch (parseInt(grupo[k].substr(0, 2))) {
					case 10:
					  txt3 = 'DIEZ';
					  break;
					case 11:
					  txt3 = 'ONCE';
					  break;
					case 12:
					  txt3 = 'DOCE';
					  break;
					case 13:
					  txt3 = 'TRECE';
					  break;
					case 14:
					  txt3 = 'CATORCE';
					  break;
					case 15:
					  txt3 = 'QUINCE';
					  break;
					case 16:
					  txt3 = 'DIECISEIS';
					  break;
					case 17:
					  txt3 = 'DIECISIETE';
					  break;
					case 18:
					  txt3 = 'DIECIOCHO';
					  break;
					case 19:
					  txt3 = 'DIECINUEVE';
					  break;
					case 20:
					  txt3 = 'VEINTE';
					  break;
					case 21:
					  txt3 = 'VEINTIUN';
					  break;
					case 22:
					  txt3 = 'VEINTIDOS';
					  break;
					case 23:
					  txt3 = 'VEINTITRES';
					  break;
					case 24:
					  txt3 = 'VEINTICUATRO';
					  break;
					case 25:
					  txt3 = 'VEINTICINCO';
					  break;
					case 26:
					  txt3 = 'VEINTISEIS';
					  break;
					case 27:
					  txt3 = 'VEINTISIETE';
					  break;
					case 28:
					  txt3 = 'VEINTIOCHO';
					  break;
					case 29:
					  txt3 = 'VEINTINUEVE';
					  break;
				  }
				  // Primer Digito del k grupo
				  switch (parseInt(grupo[k].substr(0, 1))) {
					case 3:
					  txt2 = 'TREINTA';
					  break;
					case 4:
					  txt2 = 'CUARENTA';
					  break;
					case 5:
					  txt2 = 'CINCUENTA';
					  break;
					case 6:
					  txt2 = 'SESENTA';
					  break;
					case 7:
					  txt2 = 'SETENTA';
					  break;
					case 8:
					  txt2 = 'OCHENTA';
					  break;
					case 9:
					  txt2 = 'NOVENTA';
					  break;
				  }
				  if (flag0 != '1' && txt2 != '') {
					txt2 = txt2 + ' Y ';
				  }
				  txtGrupo[k] = txt2 + txt3;
				}
			  }
			} // Fin For Grupos

			var letras = '';
			for (var m = 0; m < txtGrupo.length; m++) {
			  if (m == 0) {
				letras = txtGrupo[m] + letras;
			  } else {
				if (txtGrupo[m] == 'UN' && unidades[m - 1] == 'MILLONES') {
				  letras = txtGrupo[m] + ' MILLON ' + letras;
				} else {
				  if (txtGrupo[m] == 'UN' && unidades[m - 1] == 'BILLONES') {
					letras = txtGrupo[m] + ' BILLON ' + letras;
				  } else {
					if (txtGrupo[m] == 'UN' && unidades[m - 1] == 'TRILLONES') {
					  letras = txtGrupo[m] + ' TRILLON ' + letras;
					} else {
					  if (txtGrupo[m] == 'UN' && unidades[m - 1] == 'CUATRILLONES') {
						letras = txtGrupo[m] + ' CUATRILLON ' + letras;
					  } else {
						if (txtGrupo[m] == ' ') {
						  letras = '' + letras;
						} else {
						  letras = txtGrupo[m] + ' ' + unidades[m - 1] + ' ' + letras;
						}
					  }
					}
				  }
				}
			  }
			}
			letras = letras + ' CON ' + montoDecimal + '/100 ' + currencyTxt.toUpperCase();

			return letras;

		  } catch (e) {
			log.error('NS - Error - montoLetras', e);
		  }
		}
        return {
            onRequest: onRequest
        };
    });