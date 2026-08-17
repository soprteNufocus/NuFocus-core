/**
 *@NApiVersion 2.x
 *@NScriptType ScheduledScript
 */
define(['N/search', 'N/record', 'N/email', 'N/runtime', 'N/log', 'N/file', 'N/task', "N/config", "N/format"],
    function(search, record, email, runtime, log, file, task, config, format) {
        function execute(context) {
	    	try{
	    		var configpage = config.load({
	                type: config.Type.COMPANY_INFORMATION
	            });

	            var searchId = 'customsearch_ns_pe_inv_bal_det_10';
	            
	            var scriptObj = runtime.getCurrentScript();
	            
	            var filterSubsidiary = scriptObj.getParameter({
	                name: 'custscript_ns_ple_10_subsidiary'
	            });
	            
	            var filterYearAcc = scriptObj.getParameter({
	                name: 'custscript_ns_ple_10_year_acc'
	            });
	            
	            var filterFormat = scriptObj.getParameter({
	                name: 'custscript_ns_ple_10_format'
	            });

	            var filterPage = scriptObj.getParameter({
	                name: 'custscript_ns_ple_10_page'
	            });

	            if(filterPage == null || filterPage == ''){
	            	filterPage = 0;
	            }
	            
	            log.debug({
	                title: 'FILTROS INGRESADOS',
	                details: 'filterSubsidiary: ' + filterSubsidiary + ' - filterYearAcc: ' + filterYearAcc + ' - filterFormat ' + filterFormat + ' - filterPage ' + filterPage
	            });

	            var periodLookUp = search.lookupFields({
	                type: search.Type.ACCOUNTING_PERIOD,
	                id: filterYearAcc,
	                columns: ['startdate']
	            });

	            var ArrCurrencies = ObtenerMonedas();

	            var startdatePeriod_temp = periodLookUp.startdate;

	            startdatePeriod_temp = format.parse({
			    	value : startdatePeriod_temp,
			        type  : format.Type.DATE
			    });

			    var periodYear = startdatePeriod_temp.getFullYear();

	            var periodStartDate = new Date(periodYear, 0, 1);
			    
			    var periodEndDate = new Date(periodYear, 11, 31);

			    var periodEndDateYearObject = periodEndDate.getFullYear();

			    var periodEndDateMonthObject = periodEndDate.getMonth() + 1;

			    var periodEndDateDayObject = periodEndDate.getDate();

			    periodStartDate = format.format({
			    	value : periodStartDate,
			        type  : format.Type.DATE
			    });

			    periodEndDate = format.format({
			        value : periodEndDate,
			        type  : format.Type.DATE
			    });

	            var featureSubsidiary = runtime.isFeatureInEffect({
	                feature: "SUBSIDIARIES"
	            });

	            var recordIdAux = null;
	            var customRecordAux = record.create({
	                type: 'customrecord_ns_custrec_gen_logs',
	                isDynamic: true
	            });

	            if (featureSubsidiary) {
	                var nameDataAux = {
	                    custrecord_ns_subsidiary_log: filterSubsidiary,
	                    custrecord_ns_report_log: "Procesando...",
	                    custrecord_ns_status_log: "Procesando...",
	                    custrecord_ns_file_cabinet_log: "",
	                    custrecord_ns_book_log: "Reporte Inv. Balance - Detalle 10"/*,
	                    custrecord_ns_periodo_log: filterYearAcc*/
	                };
	            } else {
	                var nameDataAux = {
	                    custrecord_ns_report_log: "Procesando...",
	                    custrecord_ns_status_log: "Procesando...",
	                    custrecord_ns_file_cabinet_log: "",
	                    custrecord_ns_book_log: "Reporte Inv. Balance - Detalle 10"/*,
	                    custrecord_ns_periodo_log: filterYearAcc*/
	                };
	            }

	            for (var key in nameDataAux) {
	                if (nameDataAux.hasOwnProperty(key)) {
	                    customRecordAux.setValue({
	                        fieldId: key,
	                        value: nameDataAux[key]
	                    });
	                }
	            }
	            recordIdAux = customRecordAux.save({
	                enableSourcing: false,
	                ignoreMandatoryFields: false
	            });

	            var tipoFormato = file.Type.PLAINTEXT;
	            
	            var cambiaCSV = false;
	            
	            if (filterFormat == 'CSV') {
	                tipoFormato = file.Type.CSV;
	            
	                cambiaCSV = true;
	            }

	            var corteRegistros = 25;

	            if (featureSubsidiary) {
	                var subLookup = search.lookupFields({
	                    type: search.Type.SUBSIDIARY,
	                    id: filterSubsidiary,
	                    columns: ['taxidnum']
	                });

	                var fedIdNumb = subLookup.taxidnum;
	            } else {
	                var fedIdNumb = configpage.getValue('employerid');
	            }

	            var fileCabinetId = scriptObj.getParameter({
	                name: 'custscript_ns_filecabinet_id'
	            }); //223
	            var tieneInfo = 0;
	            //try {
	            log.debug({
	                title: 'myObj',
	                details: 'INICIANDO REPORTE INVENTARIO DETALLE 10 - ' + fedIdNumb
	            });
	            //var cuentaRegistro = 0 ;
	            var searchLoad = search.load({
	                id: searchId
	            });
	            var filters = searchLoad.filters; //reference Search.filters object to a new variable
	            
	            var filterOne = search.createFilter({
	        		name: 'startdate',
	        		join: 'accountingperiod',
	        		operator: search.Operator.ONORAFTER,
	        		values: periodStartDate
	        	});

	        	var filterTwo = search.createFilter({
	        		name: 'startdate',
	        		join: 'accountingperiod',
	        		operator: search.Operator.ONORBEFORE,
	        		values: periodEndDate
	        	});

	        	filters.push(filterOne);

	        	filters.push(filterTwo);

	            if(featureSubsidiary){
	            	var filterThree = search.createFilter({
		                name: 'subsidiary',
		                operator: search.Operator.ANYOF,
		                values: filterSubsidiary
		            });

		            filters.push(filterThree);
	            }

	            var stringContentReport = '';
	            
	            var periodString = '';
	            
	            var folderReportGenerated = fileCabinetId;

	            var intDMinReg = (filterPage * 10) * 1000;

	            var intDMaxReg = intDMinReg + 1000;

	            var DbolStop = false;

	            var flag_rellamado = false;

	            var savedsearch = searchLoad.run();

	            while (!DbolStop) {
	                var objResult = savedsearch.getRange(intDMinReg, intDMaxReg);

	                if (objResult != null) {

	                    if (objResult.length != 1000) {
	                        DbolStop = true;
	                    }

	                    for (var i = 0; i < objResult.length; i++) {
	                    	var columns = objResult[i].columns;

	                        tieneInfo = '1';
	                
	                		// 0. Periodo
			                var campoRegistro00 = '' + periodEndDateYearObject + periodEndDateMonthObject + periodEndDateDayObject;
			                
			                // 1. Cod. Cuenta Contable
			                var AccountID = objResult[i].getValue(columns[1]);

			                var currencySymbol = ObtenerCurrency(AccountID);

			                var campoRegistro01 = ValidarCaracteres(objResult[i].getValue(columns[1]));
			                
			                // 2. Cod. Entidad Financiera
			                var campoRegistro02 = ValidarCaracteres(objResult[i].getValue(columns[2]));
			                
			                // 3. Número Cuenta Entidad Financiera
			                if(campoRegistro02 == '99'){
			                	var campoRegistro03 = '-';
			                }else{
			                	if(objResult[i].getValue(columns[3]) != '- None -'){
				                	var campoRegistro03 = ValidarCaracteres(objResult[i].getValue(columns[3]));
				                }else{
				                	var campoRegistro03 = '';
				                }
			                }
			                
			                // 4. Moneda
			                var currencySymbol = ObtenerCurrency(AccountID);

			                var campoRegistro04 = currencySymbol;

			                /*for(var j = 0; j < ArrCurrencies.length; j++){
			                	if(objResult[i].getValue(columns[4]) == ArrCurrencies[j][0]){
			                		var campoRegistro04 = ArrCurrencies[j][1];
			                		break;
			                	}
			                }*/

			                var saldo = objResult[i].getValue(columns[5]);

			                if(saldo > 0){
			                	var campoRegistro05 = Math.abs(saldo);

			                	var campoRegistro06 = '0.00';
			                }else if(saldo < 0){
			                	var campoRegistro05 = '0.00';

			                	var campoRegistro06 = Math.abs(saldo);

			                }else{
			                	var campoRegistro05 = '0.00';

			                	var campoRegistro06 = '0.00';
			                }

			                // 7. Estado de la operación
			                var campoRegistro07;

			                var añoPeriodo = campoRegistro00.substring(0, 4);

			                if(añoPeriodo == periodYear){
			                	campoRegistro07 = '1';
			                }else{
			                	campoRegistro07 = '8';
			                }

			                stringContentReport += 	campoRegistro00 + '|' + campoRegistro01 + '|' + 
			                    					campoRegistro02 + '|' + campoRegistro03 + '|' +
			                    					campoRegistro04 + '|' + campoRegistro05 + '|' + 
			                    					campoRegistro06 + '|' + campoRegistro07 + '|' + '\r\n';
	                    }

	                    if (!DbolStop) {
	                    	// Para el rellamado cada 10000
	                    	if(intDMaxReg == 10000){
	                    		DbolStop = true;
	                    		flag_rellamado = tue;
	                    	}else{
	                    		intDMinReg = intDMaxReg;
		                        intDMaxReg += 1000;
	                    	}
	                    }

	                } else {
	                    DbolStop = true;
	                }
	            }

	            if(flag_rellamado){
	            	var nameReportGenerated = 'LE' + fedIdNumb + periodYear + '12' + '31' + '030200' + '01' + '1' + tieneInfo + '1' + '1_' + filterPage;
	            }else{
	            	var nameReportGenerated = 'LE' + fedIdNumb + periodYear + '12' + '31' + '030200' + '01' + '1' + tieneInfo + '1' + '1';
	            }
	            
	            if (cambiaCSV) {
	            	nameReportGenerated = nameReportGenerated + '.csv';

	            	var cabeceraCSV = 	'Periodo,' + 'Codigo de la cuenta contable,' + 'Codigo de la Entidad financiera,' + 'Numero de la cuenta,' +
					            		'Tipo de moneda,' + 'Saldo deudor,' + 'Saldo acreedor,' + 'Estado de la operación\r\n';
	                
	                stringContentReport = stringContentReport.replace(/\|/g, ',');

	                stringContentReport = cabeceraCSV + stringContentReport;
	            }else{
	            	nameReportGenerated = nameReportGenerated + '.txt';
	            }

	            if(stringContentReport != ''){
	            	var fileObj = file.create({
		                name: nameReportGenerated,
		                fileType: tipoFormato,
		                contents: stringContentReport,
		                encoding: file.Encoding.UTF8,
		                folder: folderReportGenerated,
		                isOnline: true
		            });
		            
		            var fileId = fileObj.save();

		            var fileAux = file.load({
						id: fileId
					});

		            var customRecord = record.load({
	                    type: 'customrecord_ns_custrec_gen_logs',
	                    id: recordIdAux
	                });

		            if(featureSubsidiary){
		            	var nameData = {
		                    custrecord_ns_subsidiary_log: filterSubsidiary,
		                    custrecord_ns_report_log: nameReportGenerated,
		                    custrecord_ns_status_log: 'Generated',
		                    custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
		                    custrecord_ns_book_log: 'Reporte Inv. Balance - Detalle 10'
		                };
		            }else{
		            	var nameData = {
		                    custrecord_ns_report_log: nameReportGenerated,
		                    custrecord_ns_status_log: 'Generated',
		                    custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
		                    custrecord_ns_book_log: 'Reporte Inv. Balance - Detalle 10'
		                };
		            }

	                for (var key in nameData) {
	                    if (nameData.hasOwnProperty(key)) {
	                        customRecord.setValue({
	                            fieldId: key,
	                            value: nameData[key]
	                        });
	                    }
	                }

	                var recordId = customRecord.save({
	                    enableSourcing: false,
	                    ignoreMandatoryFields: false
	                });
	            }else{
	            	var customRecord = record.load({
	                    type: 'customrecord_ns_custrec_gen_logs',
	                    id: recordIdAux
	                });

		            if(featureSubsidiary){
		            	var nameData = {
		                    custrecord_ns_subsidiary_log: filterSubsidiary,
		                    custrecord_ns_report_log: 'No Data',
		                    custrecord_ns_status_log: 'No Data',
		                    custrecord_ns_book_log: 'Reporte Inv. Balance - Detalle 10'
		                };
		            }else{
		            	var nameData = {
		                    custrecord_ns_report_log: 'No Data',
		                    custrecord_ns_status_log: 'No Data',
		                    custrecord_ns_book_log: 'Reporte Inv. Balance - Detalle 10'
		                };
		            }

	                for (var key in nameData) {
	                    if (nameData.hasOwnProperty(key)) {
	                        customRecord.setValue({
	                            fieldId: key,
	                            value: nameData[key]
	                        });
	                    }
	                }
	                
	                var recordId = customRecord.save({
	                    enableSourcing: false,
	                    ignoreMandatoryFields: false
	                });
	            }
	            
	            if (flag_rellamado) {
	                var scriptTask = task.create({
						taskType: task.TaskType.SCHEDULED_SCRIPT,
						scriptId: 'customscript_ns_schedule_ple_10_efectivo',
						deploymentId: 'customdeploy_ns_schedule_ple_10_efectivo',
						params: {
							custscript_ns_ple_10_subsidiary: selectSubs,
	                        custscript_ns_ple_10_year_acc: selectano,
	                        custscript_ns_ple_10_format: selectForm,
	                        custscript_ns_ple_10_page: filterPage + 1
						}
					});

					var scriptTaskId = scriptTask.submit();
	            }
	    	}catch(err){
	    		log.error('err', err);
	    	}
        }

        function corregirLongitud(valorCampo, formatoCampo, longitudCampo) {
            if (valorCampo != '') {
                if (!isNaN(valorCampo)) {
                    if (valorCampo.length <= longitudCampo * -1) {
                        valorCampo = (formatoCampo + valorCampo).slice(longitudCampo);
                    } else {
                        valorCampo = valorCampo.substr(valorCampo.length + longitudCampo);
                    }
                }
                if (isNaN(valorCampo)) {
                    if (valorCampo.length > longitudCampo * -1) {
                        valorCampo = valorCampo.substr(valorCampo.length + longitudCampo);
                    }
                }
            }
            return valorCampo;
        }

        function ObtenerMonedas() {
        	var ArrReturn = [];

        	var savedsearch = search.create({
                type: search.Type.CURRENCY,
                columns: ['internalid', 'symbol']
            });

            var intDMinReg = 0;

            var intDMaxReg = 1000;

            var DbolStop = false;

            var savedsearch = savedsearch.run();

            while (!DbolStop) {
                var objResult = savedsearch.getRange(intDMinReg, intDMaxReg);

                if (objResult != null) {

                    if (objResult.length != 1000) {
                        DbolStop = true;
                    }

                    for (var i = 0; i < objResult.length; i++) {
                    	var columns = objResult[i].columns;

                        var arrTemp = [];
                
                		// 0. Internal Id
		                arrTemp[0] = objResult[i].getValue(columns[0]);

		                // 1. Symbol
		                arrTemp[1] = objResult[i].getValue(columns[1]);
		                
		                ArrReturn.push(arrTemp);
                    }

                    if (!DbolStop) {
                    	intDMinReg = intDMaxReg;
	                    intDMaxReg += 1000;
                    }
                } else {
                    DbolStop = true;
                }
            }

        	return ArrReturn;
        }

        function ValidarCaracteres(s) {
            var AccChars = "ŠŽšžŸÀÁÂÃÄÅÇÈÉÊËÌÍÎÏÐÑÒÓÔÕÖÙÚÛÜÝàáâãäåçèéêëìíîïðñòóôõöùúûüýÿ°–—ªº·@´%!¡.$&¿?Ñ-_";
            var RegChars = "SZszYAAAAAACEEEEIIIIDNOOOOOUUUUYaaaaaaceeeeiiiidnooooouuuuyyo--ao        Y  N";

            s = s.toString();
            for (var c = 0; c < s.length; c++) {
                for (var special = 0; special < AccChars.length; special++) {
                    if (s.charAt(c) == AccChars.charAt(special)) {
                        s = s.substring(0, c) + RegChars.charAt(special) + s.substring(c + 1, s.length);
                    }
                }
            }
            return s;
        }

        function ObtenerCurrency(accountID){
        	var AccountRecord = record.load({
        		type: record.Type.ACCOUNT,
        		id: accountID
        	})

        	var CurrencyID = AccountRecord.getValue({
			    fieldId: 'currency'
			});

        	var currencyLookUp = search.lookupFields({
                type: search.Type.CURRENCY,
                id: CurrencyID,
                columns: ['symbol']
            });

            log.error('currencyLookUp.symbol', currencyLookUp.symbol);

            return currencyLookUp.symbol;
        }

        return {
            execute: execute
        };
    });