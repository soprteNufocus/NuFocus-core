/**
 *@NApiVersion 2.x
 *@NScriptType ScheduledScript
 */
define(['N/search', 'N/record', 'N/email', 'N/runtime', 'N/log', 'N/file', 'N/task', "N/encode", "N/format", "N/config"],
	function (search, record, email, runtime, log, file, task, encode, format, config) {
		var paramSubsidi = null;
		var subsidi = '';
		var NroRuc = '';
		var paramPeriodo = null;
		var filterFormat = null;
		var periodstartdate = '';
		var periodenddate = '';
		var periodname = '';
		var periodForLog;
		var anioperiodoend = '';
		var mesperiodo = '';
		//var featuresubs = objContext.getFeature('SUBSIDIARIES');
		var FolderId = '';
		var scriptObj = runtime.getCurrentScript();
		var TituloReporteXLS = '';
		var intMinDatosInicialesSearch = 0;
		var intMaxDatosInicialesSearch = 1000;
		var intMinDatosMovimientoSearch = 0;
		var intMaxDatosMovimientoSearch = 1000;
		// Modificado 13/06/2016
		var strNameDatosInic = '';
		var strNameDatosMov = '';
		var strNameDatosMovID = '';
		// Arreglos Globales
		var arrdatosIniciales = '';
		var arrdatosMovimientos = '';
		var ArrayMovimi = '';
		// Cabecera del reporte
		var strTituloReporte = "Periodo|Codigo Unico de la Operacion|Numero correlativo|Codigo de establecimiento|Codigo del catalogo|";
		strTituloReporte += "Tipo de existencia|Codigo propio de la existencia|Codigo de la existencia|Fecha de emision del documento de traslado|";
		strTituloReporte += "Tipo del documento de traslado|Numero de serie del documento de traslado| Numero del documento de traslado|";
		strTituloReporte += "Tipo de operacion efectuada| Descripcion de la existencia|Codigo de la unidad de medida|Codigo del Metodo de valuacion de existencias aplicado|";
		strTituloReporte += "Cantidad de unidades fisicas del bien ingresado|Costo unitario del bien ingresado|Costo total del bien ingresado|";
		strTituloReporte += "Cantidad de unidades fisicas del bien retirado|Costo unitario del bien retirado|Costo total del bien retirado|";
		strTituloReporte += "Cantidad de unidades fisicas del saldo final|Costo unitario del saldo final|Costo total del saldo final|";
		strTituloReporte += "Indica el estado de la operacion|Campos de libre utilizacion\r\n";
		// Excel Cabecera y pie
		//var ExcelCrea = objContext.getSetting('SCRIPT', 'custscript_lmry_pe_2016_kardex_titulo');
		var ExcelCrea = 'T'
		var ExcelHead = '';
		var ExcelFoot = '';
		var resultadoXLS = '';
		var id_log = '';
		var cantLineasExcel = 0;
		var resultadoCSV = '';
		var cantLineasCSV = 0;
		var indeLineasFinal = 0;
		var intFilas = 0;
		var periodo = '';
		var ArrData = new Array();

		var LOGRECORD_ID = 'customrecord_ns_custrec_gen_logs';

		/*****************************************************
		 * Funcion principal la cual llama a demas funciones
		 * para generar los archivos y arreglos necesarios
		 * para armar el reporte de kardex 
		 *************************************************** */
		function execute(context) {
			try {

				//var scriptObj   = runtime.getCurrentScript();
				paramSubsidi = scriptObj.getParameter({ name: 'custscript_ns_subsidiary_balance' }); //112;
				paramPeriodo = scriptObj.getParameter({ name: 'custscript_ns_period_balance' });
				filterFormat = scriptObj.getParameter({ name: 'custscript_ns_format_balance' }); //2;
				if (filterFormat == 'CSV') {
					ExcelCrea = 'T';
				} else {
					ExcelCrea = 'F';
				}
				FolderId = scriptObj.getParameter({ name: 'custscript_ns_filecabinet_id' });
				//var subsidi = paramSubsidi;
				// Valida si es OneWorld 
				var featuresubs = runtime.isFeatureInEffect({ feature: "SUBSIDIARIES" });
				if (featuresubs == false) {
					var company = config.load({ type: config.Type.COMPANY_INFORMATION });

					var namecom = company.getValue('legalname');
					NroRuc = subsidiary.getValue('employerid');
					company = null;
					subsidi = namecom;
				} else {
					if (paramSubsidi != null && paramSubsidi != '') {
						subsidiary = record.load({ type: record.Type.SUBSIDIARY, id: paramSubsidi });

						subsidi = subsidiary.getValue('legalname');
						NroRuc = subsidiary.getValue('federalidnumber');

					}
				}

				if (paramPeriodo != null && paramPeriodo != '') {
					var perLookup = search.lookupFields({
						type: search.Type.ACCOUNTING_PERIOD,
						id: paramPeriodo,
						columns: ['periodname', 'startdate', 'enddate']
					});
					periodo = perLookup.periodname;
					periodstartdate = perLookup.startdate;
					periodenddate = perLookup.enddate;
					periodname = periodo;

					periodForLog = getPeriodForLog(periodenddate);

					log.error('periodForLog', periodForLog);

				}
				recordlog = record.create({ type: LOGRECORD_ID });
				recordlog.setValue('custrecord_ns_subsidiary_log', paramSubsidi);
				/*if(periodname!='FY 2019'){
				recordlog.setValue('custrecord_ns_periodo_log', paramPeriodo);
			}*/
				recordlog.setValue('custrecord_ns_periodo_log', periodForLog);
				recordlog.setValue('custrecord_ns_status_log', "Procesando...");
				recordlog.setValue('custrecord_ns_report_log', "Procesando...");
				recordlog.setValue('custrecord_ns_book_log', "Balance de Comprobacion " + periodname);
				id_log = recordlog.save();
				log.error('id_log', id_log);
				if (true) {
					obtieneResultadosIniciales();
					obtieneResultadosMovimientos();
					obtieneResultadosGeneralBalance();


					// Solo si esta activo para crear XLS
					if (ExcelCrea == 'T') {
						// Crea la cabecera y pie del Excel
						LoadExcelHF();
						resultadoXLS = ExcelHead + Data() + ExcelFoot


					}
					generandoLibroElectronico();

				} else {
					log.error('Error', 'Entro');

					record.submitFields({
						type: LOGRECORD_ID,
						id: id_log,
						values: { custrecord_ns_status_log: 'No existe informacion para los criterios seleccionados.' }
					});
				}

			} catch (e) {
				log.error("ERROR", e);
				record.submitFields({
					type: LOGRECORD_ID,
					id: id_log,
					values: { custrecord_ns_status_log: 'ERROR: ' + e.message }
				});

			}

		}

		function getPeriodForLog(periodEndDate) {
			log.error('periodEndDate function', periodEndDate);

			var datosSearch = search.create({
				type: "accountingperiod",
				filters: [
					["enddate", "on", periodEndDate],
					"AND",
					["isyear", "is", "F"],
					"AND",
					["isquarter", "is", "F"],
					"AND",
					["isinactive", "is", "F"],
					"AND",
					["isadjust", "is", "F"]
				],
				columns: [
					search.createColumn({
						name: "internalid",
						sort: search.Sort.DESC,
						label: "Internal ID"
					})
				]
			});

			datosSearch = datosSearch.run().getRange(0, 10);

			var idReturn;

			if (datosSearch != null && datosSearch != '') {
				var columns = datosSearch[0].columns;
				idReturn = datosSearch[0].getValue(columns[0]);
			}

			return idReturn;
		}
		/*****************************************************
		 * Carga la busqueda de Saldos Iniciales
		 * Name : NuSuite PE - Trial Balance - Opening Balances
		 * ID   : customsearch_ns_pe_trial_balance_si
		 *************************************************** */
		function obtieneResultadosIniciales() {
			//log.error();
			var searchLoad = search.load({
				id: 'customsearch_ns_pe_trial_balance_si'
			});
			var filters = searchLoad.filters;
			var filterOne = search.createFilter({
				name: 'enddate',
				join: 'accountingperiod',
				operator: search.Operator.BEFORE,
				values: periodstartdate
			});

			var filterTwo = search.createFilter({
				name: 'subsidiary',
				operator: search.Operator.ANYOF,
				values: paramSubsidi
			});
			filters.push(filterOne);
			filters.push(filterTwo);
			var initMinDoc = 0;
			var initMaxDoc = 1000;
			var resultSet = searchLoad.run(); //.each(function(result) {
			var busqStop = false;
			var superaMemoria = false;
			var filAuxiliar = 0;
			while (!busqStop) {

				var result = resultSet.getRange({
					start: initMinDoc,
					end: initMaxDoc
				});
				if (result != null && result != '') {
					log.error('rango', initMinDoc + '-' + initMaxDoc);
					var intLength = result.length;
					log.error('tamano', intLength);
					log.error("Remaining governance units Ini: " + scriptObj.getRemainingUsage());
					for (var i = 0; i < intLength; i++) {

						// Cantidad de lienas
						filAuxiliar++;

						// Obtiene los valores de la columna
						// columnsDatosInic = objDatosInicialesSearchResult[filDatosInic].getAllColumns();

						// Descripcion del Articulo

						var ArrTemp = new Array();
						ArrTemp[0] = result[i].getValue(searchLoad.columns[0]);
						ArrTemp[1] = result[i].getValue(searchLoad.columns[1]);

						ArrTemp[2] = 0;
						ArrTemp[3] = 0;

						/*if (result[i].getValue(searchLoad.columns[2]) == '.00') { 
							ArrTemp[2] = 0; 
						} else {
							ArrTemp[2] = result[i].getValue(searchLoad.columns[2]);
						}*/

						/*if (result[i].getValue(searchLoad.columns[3]) == '.00') { 
							ArrTemp[3] = 0; 
						} else {
							ArrTemp[3] = result[i].getValue(searchLoad.columns[3]);
						}*/

						ArrTemp[4] = 0;
						ArrTemp[5] = 0;
						ArrTemp[6] = result[i].getValue(searchLoad.columns[2]);
						ArrTemp[7] = result[i].getValue(searchLoad.columns[3]);

						/*if(ArrTemp[6]>0 && validaCuenta(result[i].getValue(searchLoad.columns[5]))==1){
									  log.error('tipo1');
									  ArrTemp[8]=ArrTemp[6];
									  //ArrTemp[9]='0.00';
								  }
								  if(ArrTemp[6]<=0 && validaCuenta(result[i].getValue(searchLoad.columns[5]))==2){
									log.error('tipo2');
									  //ArrTemp[8]='0.00';
									  ArrTemp[9]=ArrTemp[6];
								  }
								   if(ArrTemp[7]<=0 && validaCuenta(result[i].getValue(searchLoad.columns[5]))==1){
									 log.error('tipo3');
									  ArrTemp[8]=ArrTemp[6];
									  //ArrTemp[9]='0.00';
								  }
								if(ArrTemp[7]>0 && validaCuenta(result[i].getValue(searchLoad.columns[5]))==2){
								  log.error('tipo4');
									  //ArrTemp[8]='0.00';
									  ArrTemp[9]=ArrTemp[6];
								  }
							*/
						var tempMon = parseFloat(ArrTemp[6]) - parseFloat(ArrTemp[7]);
						if (tempMon >= 0) {
							ArrTemp[8] = tempMon.toFixed(2);
							ArrTemp[9] = 0;
						} else {
							ArrTemp[8] = 0;
							ArrTemp[9] = ((-1 * parseFloat(ArrTemp[6])) + parseFloat(ArrTemp[7])).toFixed(2);
						}

						if (result[i].getValue(searchLoad.columns[4]) >= 0) {
							ArrTemp[2] = result[i].getValue(searchLoad.columns[4]);
							ArrTemp[3] = 0;
						} else {
							ArrTemp[2] = 0;
							ArrTemp[3] = Math.abs(result[i].getValue(searchLoad.columns[4]));
						}

						ArrData[i] = ArrTemp;
						//log.error('arrData',ArrData[i][0]);
						//itemName1 = itemName1.replace('\r\n','');
						//var strNameDatosInic=itemName1;
					}
					// Quiebre de 1000 en 1000
					initMinDoc = initMaxDoc;
					initMaxDoc += 1000;
					if (intLength < 1000) {
						log.error('final');
						busqStop = true;
					}
				} else {
					busqStop = true;
				}
			}

			return true;
		}

		/*****************************************************
		 * Carga la busqueda de Saldos MOvimientos
		 * Name : NuSuite PE - Trial Balance - Movements
		 * ID   : customsearch_ns_pe_trial_balance
		 *************************************************** */
		function obtieneResultadosMovimientos() {
			log.error('Empieza', 'obtieneResultadosMovimientos');
			var searchLoad = search.load({
				id: 'customsearch_ns_pe_trial_balance'
			});
			var filters = searchLoad.filters;
			var filterOne = search.createFilter({
				name: 'postingperiod',
				operator: search.Operator.ANYOF,
				values: paramPeriodo
			});

			var filterTwo = search.createFilter({
				name: 'subsidiary',
				operator: search.Operator.ANYOF,
				values: paramSubsidi
			});
			filters.push(filterOne);
			filters.push(filterTwo);
			var initMinDoc = 0;
			var initMaxDoc = 1000;
			var resultSet = searchLoad.run(); //.each(function(result) {
			var busqStop = false;
			var superaMemoria = false;
			var filAuxiliar = 0;

			while (!busqStop) {

				var result = resultSet.getRange({
					start: initMinDoc,
					end: initMaxDoc
				});
				if (result != null && result != '') {
					var intLength = result.length;
					for (var i = 0; i < intLength; i++) {
						// Cantidad de lienas
						filAuxiliar++;
						//var itemName1 = result[i].getValue(searchLoad.columns[0]);
						//log.error('tipoCuenta',result[i].getValue(searchLoad.columns[4]));

						for (var j = 0; j < ArrData.length; j++) {
							var existe = false;
							//log.error('Data Comparar',ArrData[j][0]+' - '+result[i].getValue(searchLoad.columns[0]));
							if (ArrData[j][0] == result[i].getValue(searchLoad.columns[0])) {
								/*
								  if(result[i].getValue(searchLoad.columns[3])>0 && validaCuenta(result[i].getValue(searchLoad.columns[4]))==1){
									log.error('Tipo 1');
									  ArrData[j][4]=result[i].getValue(searchLoad.columns[3]);
									  ArrData[j][5]='0.00';
								  }
								  if(result[i].getValue(searchLoad.columns[3])<=0 && validaCuenta(result[i].getValue(searchLoad.columns[4]))==2){
									log.error('Tipo 2');
									  ArrData[j][4]='0.00';
									  ArrData[j][5]=result[i].getValue(searchLoad.columns[3])*-1;
  
								  }
								  if(result[i].getValue(searchLoad.columns[3])<=0 && validaCuenta(result[i].getValue(searchLoad.columns[4]))==1){
									log.error('Tipo 3');
									  ArrData[j][4]=result[i].getValue(searchLoad.columns[3]);
									  ArrData[j][5]='0.00';
								  }
								  if(result[i].getValue(searchLoad.columns[3])>0 && validaCuenta(result[i].getValue(searchLoad.columns[4]))==2){
									log.error('Tipo 4');
									  ArrData[j][4]='0.00';
									  ArrData[j][5]=result[i].getValue(searchLoad.columns[3])*-1;
  
								  }
								  */
								ArrData[j][4] = result[i].getValue(searchLoad.columns[1]);
								ArrData[j][5] = result[i].getValue(searchLoad.columns[2]);

								//ArrData[j][5]=result[i].getValue(searchLoad.columns[2]);
								ArrData[j][6] = parseFloat(ArrData[j][2]) + parseFloat(ArrData[j][4]);
								ArrData[j][7] = parseFloat(ArrData[j][3]) + parseFloat(ArrData[j][5]);
								/*
																if(ArrData[j][6]>0 && validaCuenta(result[i].getValue(searchLoad.columns[4]))==1){
																	ArrData[j][8]=ArrData[j][6];
																	//ArrData[j][9]='0.00';
																}
																if(ArrData[j][6]<=0 && validaCuenta(result[i].getValue(searchLoad.columns[4]))==2){
																	//ArrData[j][8]='0.00';
																	ArrData[j][9]=ArrData[j][6];		
																}
																 if(ArrData[j][7]<=0 && validaCuenta(result[i].getValue(searchLoad.columns[4]))==1){
																	ArrData[j][8]=ArrData[j][6];
																	//ArrData[j][9]='0.00';
																}
															  if(ArrData[j][7]>0 && validaCuenta(result[i].getValue(searchLoad.columns[4]))==2){
																	//ArrData[j][8]='0.00';
																	ArrData[j][9]=ArrData[j][6];
																}
																*/
								var tempMon = parseFloat(ArrData[j][6]) - parseFloat(ArrData[j][7]);
								if (tempMon >= 0) {
									ArrData[j][8] = tempMon.toFixed(2);
									ArrData[j][9] = 0;
								} else {
									ArrData[j][8] = 0;
									ArrData[j][9] = ((-1 * parseFloat(ArrData[j][6])) + parseFloat(ArrData[j][7])).toFixed(2);
								}
								if (ArrData[j][4] == 0) {
									ArrData[j][4] = 0;
								}
								if (ArrData[j][5] == 0) {
									ArrData[j][5] = 0;
								}
								if (ArrData[j][6] == 0) {
									ArrData[j][6] = 0;
								}
								if (ArrData[j][7] == 0) {
									ArrData[j][7] = 0;
								}

								existe = true;
								break;
							}

						}
						if (!existe) {
							var ca = ArrData.length;
							var ArrTemp = new Array();
							ArrTemp[0] = result[i].getValue(searchLoad.columns[0]);
							ArrTemp[1] = result[i].getValue(searchLoad.columns[5]);
							ArrTemp[2] = 0;
							ArrTemp[3] = 0;
							ArrTemp[4] = result[i].getValue(searchLoad.columns[1]);
							ArrTemp[5] = result[i].getValue(searchLoad.columns[2]);
							ArrTemp[6] = ArrTemp[4];
							ArrTemp[7] = ArrTemp[5];
							var tempMon = parseFloat(ArrTemp[6]) - parseFloat(ArrTemp[7]);
							if (tempMon >= 0) {
								ArrTemp[8] = tempMon.toFixed(2);
								ArrTemp[9] = 0;
							} else {
								ArrTemp[8] = 0;
								ArrTemp[9] = ((-1 * parseFloat(ArrTemp[6])) + parseFloat(ArrTemp[7])).toFixed(2);
							}

							ArrData[ca] = ArrTemp;
						}


					}
					// Quiebre de 1000 en 1000
					initMinDoc = initMaxDoc;
					initMaxDoc += 1000;
					if (intLength < 1000) {
						busqStop = true;
					}
				} else {
					busqStop = true;
				}
			}


			return true;
		}
		/*****************************************************
		 * Carga la busqueda de Saldos MOvimientos
		 * Name : NuSuite PE - Trial Balance - General Balance y PL
		 * ID   : customsearch_ns_pe_trial_balance_si_2
		 *************************************************** */
		function obtieneResultadosGeneralBalance() {
			var searchLoad = search.load({
				id: 'customsearch_ns_pe_trial_balance_si_2'
			});
			var filters = searchLoad.filters;
			var hoy = new Date();
			var f = format.parse({
				value: hoy,
				type: format.Type.DATE
			});
			var filterOne = search.createFilter({
				name: 'enddate',
				join: 'accountingperiod',
				operator: search.Operator.ONORBEFORE,
				values: periodenddate
			});

			var filterTwo = search.createFilter({
				name: 'subsidiary',
				operator: search.Operator.ANYOF,
				values: paramSubsidi
			});
			filters.push(filterOne);
			filters.push(filterTwo);
			var initMinDoc = 0;
			var initMaxDoc = 1000;
			var resultSet = searchLoad.run(); //.each(function(result) {
			var busqStop = false;
			var superaMemoria = false;
			var filAuxiliar = 0;

			var ArrActivo = [10, 11, 12, 13, 14, 15, 16, 17, 18, 20, 21, 22, 23, 24, 25, 26, 27, 28, 30, 31, 32, 33, 34, 35, 36, 37, 38];
			var ArrPasivo = [40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 19, 29, 39];
			var ArrGanancia = [70, 71, 72, 73, 75, 76, 77, 78];
			var ArrPerdida = [60, 61, 62, 63, 64, 65, 66, 67, 68, 74, 88, 85];

			//var existe=false
			while (!busqStop) {

				var result = resultSet.getRange({
					start: initMinDoc,
					end: initMaxDoc
				});
				if (result != null && result != '') {
					var intLength = result.length;
					for (var i = 0; i < intLength; i++) {
						// Cantidad de lienas
						filAuxiliar++;
						//var itemName1 = result[i].getValue(searchLoad.columns[0]);
						var existe = false;
						for (var j = 0; j < ArrData.length; j++) {
							if (ArrData[j][0] == result[i].getValue(searchLoad.columns[0])) {
								if (result[i].getValue(searchLoad.columns[1]) == '.00') { 
									ArrData[j][10] = 0; 
								} else {
									ArrData[j][10] = result[i].getValue(searchLoad.columns[1]);
								}

								if (result[i].getValue(searchLoad.columns[2]) == '.00') { 
									ArrData[j][11] = 0; 
								} else {
									ArrData[j][11] = result[i].getValue(searchLoad.columns[2]);
								}

								if (result[i].getValue(searchLoad.columns[3]) == '.00') { 
									ArrData[j][12] = 0; 
								} else {
									ArrData[j][12] = result[i].getValue(searchLoad.columns[3]);
								}

								if (result[i].getValue(searchLoad.columns[4]) == '.00') { 
									ArrData[j][13] = 0; 
								} else {
									ArrData[j][13] = result[i].getValue(searchLoad.columns[4]);
								}

								/*if(ArrActivo.indexOf(parentAccount) != -1){
									ArrData[j][10] = ArrData[j][8] - ArrData[j][9];
								}else{
									ArrData[j][10] = 0;
								}

								if(ArrPasivo.indexOf(parentAccount) != -1){
									ArrData[j][11] = -(ArrData[j][8] - ArrData[j][9]);
								}else{
									ArrData[j][11] = 0;
								}

								if(ArrGanancia.indexOf(parentAccount) != -1){
									ArrData[j][12] = ArrData[j][8] - ArrData[j][9];
								}else{
									ArrData[j][12] = 0;
								}

								if(ArrPerdida.indexOf(parentAccount) != -1){
									ArrData[j][13] = -(ArrData[j][8] - ArrData[j][9]);
								}else{
									ArrData[j][13] = 0;
								}

								if(parentAccount == 19){
									log.debug('ArrData[j]', ArrData[j]);
								}*/

								existe = true;
								break;
							}

						}

						if (!existe) {
							var ca = ArrData.length;
							var ArrTemp = new Array();
							ArrTemp[0] = result[i].getValue(searchLoad.columns[0]);
							ArrTemp[1] = result[i].getValue(searchLoad.columns[5]);
							ArrTemp[2] = 0;
							ArrTemp[3] = 0;
							ArrTemp[4] = 0;
							ArrTemp[5] = 0;
							ArrTemp[6] = 0;
							ArrTemp[7] = 0;
							ArrTemp[8] = 0;
							ArrTemp[9] = 0;
							/*ArrTemp[10] = result[i].getValue(searchLoad.columns[1]);
							ArrTemp[11] = result[i].getValue(searchLoad.columns[2]);
							ArrTemp[12] = result[i].getValue(searchLoad.columns[3]);
							ArrTemp[13] = result[i].getValue(searchLoad.columns[4]);*/
							ArrTemp[10] = 0;
							ArrTemp[11] = 0;
							ArrTemp[12] = 0;
							ArrTemp[13] = 0;
							ArrData[ca] = ArrTemp;
						}


					}
					// Quiebre de 1000 en 1000
					initMinDoc = initMaxDoc;
					initMaxDoc += 1000;
					if (intLength < 1000) {
						busqStop = true;
					}
				} else {
					busqStop = true;
				}
			}


			return true;
		}

		function Data() {
			/* ************************
			 * Solo si la casilla esta
			 * activa
			 *********************** */
			var filaExcel = '';
			/*for(var e=0;e<ArrData.length;e++){
			  for(var z=0;z<ArrData.length;z++){
				if(ArrData[e][z]=='' || ArrData[e][z]==null || ArrData[e][z]=='0' || ArrData[e][z]=='.00'){
				   ArrData[e][z]='0.00';
				   }
			  }
			}
			for(var a=0;a<ArrData.length;a++){
			  var monto=0;
			  for(var u=0;u<ArrData.length;u++){
				if(ArrData[a][u]=='0.00' ){
				   monto+=0;
				   }else{
					 monto+=ArrData[a][u];
				   }
			  }
			  
			  
			}
			*/

			var ArrActivo = [10, 11, 12, 13, 14, 15, 16, 17, 18, 20, 21, 22, 23, 24, 25, 26, 27, 28, 30, 31, 32, 33, 34, 35, 36, 37, 38];
			var ArrPasivo = [40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 19, 29, 39];
			var ArrGanancia = [70, 71, 72, 73, 75, 76, 77, 78, 61];
			var ArrPerdida = [60, 62, 63, 64, 65, 66, 67, 68, 69, 74, 88, 85];

			for (var i = 0; i < ArrData.length; i++) {
				filaExcel += '<Row>';
				filaExcel += '<Cell><Data ss:Type="String">' + ArrData[i][0] + '</Data></Cell>';
				filaExcel += '<Cell><Data ss:Type="String">' + ArrData[i][1] + '</Data></Cell>';

				filaExcel += '<Cell><Data ss:Type="Number">' + parseFloat(ArrData[i][2]) + '</Data></Cell>';
				filaExcel += '<Cell><Data ss:Type="Number">' + ArrData[i][3] + '</Data></Cell>';

				filaExcel += '<Cell><Data ss:Type="Number">' + ArrData[i][4] + '</Data></Cell>';
				filaExcel += '<Cell><Data ss:Type="Number">' + ArrData[i][5] + '</Data></Cell>';

				filaExcel += '<Cell><Data ss:Type="Number">' + (Number(ArrData[i][2]) + Number(ArrData[i][4])) + '</Data></Cell>';
				filaExcel += '<Cell><Data ss:Type="Number">' + (Number(ArrData[i][3]) + Number(ArrData[i][5])) + '</Data></Cell>';

				filaExcel += '<Cell><Data ss:Type="Number">' + ArrData[i][8] + '</Data></Cell>';
				filaExcel += '<Cell><Data ss:Type="Number">' + ArrData[i][9] + '</Data></Cell>';

				var parentAccount = Number(ArrData[i][0].substring(0, 2));

				if(ArrActivo.indexOf(parentAccount) != -1){
					filaExcel += '<Cell><Data ss:Type="Number">' + (ArrData[i][8] - ArrData[i][9]) + '</Data></Cell>';
				}else{
					filaExcel += '<Cell><Data ss:Type="Number">' + 0 + '</Data></Cell>';
				}

				if(ArrPasivo.indexOf(parentAccount) != -1){
					filaExcel += '<Cell><Data ss:Type="Number">' + (-(ArrData[i][8] - ArrData[i][9])) + '</Data></Cell>';
				}else{
					filaExcel += '<Cell><Data ss:Type="Number">' + 0 + '</Data></Cell>';
				}

				if(ArrGanancia.indexOf(parentAccount) != -1){
					filaExcel += '<Cell><Data ss:Type="Number">' + (-(ArrData[i][8] - ArrData[i][9])) + '</Data></Cell>';
				}else{
					filaExcel += '<Cell><Data ss:Type="Number">' + 0 + '</Data></Cell>';
				}

				if(ArrPerdida.indexOf(parentAccount) != -1){
					filaExcel += '<Cell><Data ss:Type="Number">' + Math.abs(ArrData[i][8] - ArrData[i][9]) + '</Data></Cell>';
				}else{
					filaExcel += '<Cell><Data ss:Type="Number">' + 0 + '</Data></Cell>';
				}

				/*filaExcel += '<Cell><Data ss:Type="Number">' + ArrData[i][11] + '</Data></Cell>';

				filaExcel += '<Cell><Data ss:Type="Number">' + ArrData[i][12] + '</Data></Cell>';
				filaExcel += '<Cell><Data ss:Type="Number">' + ArrData[i][13] + '</Data></Cell>';*/

				filaExcel += '</Row>';
			}
			return filaExcel;
		}
		function validaCuenta(cuentita) {
			if (cuentita == 'Bank' || cuentita == 'AcctRec' || cuentita == 'OthCurrAsset' || cuentita == 'OthAsset' || cuentita == 'COGS' || cuentita == 'Expense' || cuentita == 'OthExpense' || cuentita == 'DeferExpense' || cuentita == 'AcctPay') {

				return 1;
			} else {
				return 2;
			}
		}
		/*****************************************************
		 * Arma la cabecera y el pie del formato excel
		 * Ayuda formato http://wiki.scn.sap.com/wiki/display/Snippets/XML+TAGS+simplifies+Excel+Download
		 *************************************************** */
		function LoadExcelHF() {
			//cabecera de excel
			ExcelHead = '<?xml version="1.0" encoding="UTF-8" ?><?mso-application progid="Excel.Sheet"?>';
			ExcelHead += '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" ';
			ExcelHead += 'xmlns:o="urn:schemas-microsoft-com:office:office" ';
			ExcelHead += 'xmlns:x="urn:schemas-microsoft-com:office:excel" ';
			ExcelHead += 'xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet" ';
			ExcelHead += 'xmlns:html="http://www.w3.org/TR/REC-html40">';
			ExcelHead += '<Styles>';
			ExcelHead += '<Style ss:ID="s21"><Font ss:Bold="1" ss:Size="12" /><Alignment ss:Horizontal="Center" ss:Vertical="Bottom"/></Style>';
			ExcelHead += '<Style ss:ID="s22"><Font ss:Bold="0"/><Alignment ss:Vertical="Bottom"/></Style>';
			ExcelHead += '<Style ss:ID="s23"><Font ss:Bold="1"/><Alignment ss:Vertical="Bottom"/><NumberFormat ss:Format="_(* ###0_);_(* \(###0\);_(@_)"/></Style>';
			ExcelHead += '<Style ss:ID="s24"><NumberFormat ss:Format="_(* ###0_);_(* \(###0\);_(@_)"/></Style>';
			ExcelHead += '<Style ss:ID="s25"><Alignment ss:Horizontal="Right"/><NumberFormat ss:Format="_(* ###0_);_(* \(###0\);_(@_)"/></Style>';
			ExcelHead += '</Styles>';
			ExcelHead += '<Worksheet ss:Name="Sheet1">';
			ExcelHead += '<Table>';
			ExcelHead += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
			ExcelHead += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
			ExcelHead += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
			ExcelHead += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
			ExcelHead += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
			ExcelHead += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
			ExcelHead += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
			ExcelHead += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
			ExcelHead += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
			ExcelHead += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
			ExcelHead += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
			ExcelHead += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
			ExcelHead += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
			ExcelHead += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
			ExcelHead += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
			ExcelHead += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
			ExcelHead += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
			ExcelHead += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
			ExcelHead += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
			ExcelHead += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
			ExcelHead += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
			ExcelHead += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
			ExcelHead += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
			ExcelHead += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';
			ExcelHead += '<Column ss:AutoFitWidth="0" ss:Width="150"/>';

			//Cabecera
			ExcelHead += '<Row>';
			ExcelHead += '<Cell ss:StyleID="s21"><Data ss:Type="String">FORMATO 3.17: "Libro de Inventarios y Balances - Balance de Comprobacion"</Data></Cell>';
			ExcelHead += '</Row>';
			ExcelHead += '<Row></Row>';
			ExcelHead += '<Row>';
			ExcelHead += '<Cell ss:StyleID="s21"><Data ss:Type="String">Ejercicio o Periodo: ' + periodo + ' </Data></Cell>';
			ExcelHead += '</Row>';
			ExcelHead += '<Row>';
			ExcelHead += '<Cell ss:StyleID="s21"><Data ss:Type="String">RUC: ' + NroRuc + ' </Data></Cell>';
			ExcelHead += '</Row>';
			ExcelHead += '<Row>';
			ExcelHead += '<Cell ss:StyleID="s21"><Data ss:Type="String">Apellidos y nombres, Denominacion o razon Social: ' + subsidi + ' </Data></Cell>';
			ExcelHead += '</Row>';

			// Dos Lineas en blanco
			ExcelHead += '<Row></Row>';
			ExcelHead += '<Row></Row>';
			// Titulo de Movimientos 
			ExcelHead += '<Row>';
			ExcelHead += '<Cell ss:StyleID="s21"><Data ss:Type="String"></Data></Cell>';
			ExcelHead += '<Cell ss:StyleID="s21"><Data ss:Type="String">CUENTA Y SUBCUENTA CONTABLE </Data></Cell>';

			ExcelHead += '<Cell ss:StyleID="s21"><Data ss:Type="String">SALDOS INICIALES </Data></Cell>';
			ExcelHead += '<Cell ss:StyleID="s21"><Data ss:Type="String"></Data></Cell>';
			ExcelHead += '<Cell ss:StyleID="s21"><Data ss:Type="String">MOVIMIENTOS </Data></Cell>';
			ExcelHead += '<Cell ss:StyleID="s21"><Data ss:Type="String"></Data></Cell>';
			ExcelHead += '<Cell ss:StyleID="s21"><Data ss:Type="String">SUMAS DEL MAYOR </Data></Cell>';
			ExcelHead += '<Cell ss:StyleID="s21"><Data ss:Type="String"></Data></Cell>';
			ExcelHead += '<Cell ss:StyleID="s21"><Data ss:Type="String">SALDOS FINALES </Data></Cell>';
			ExcelHead += '<Cell ss:StyleID="s21"><Data ss:Type="String"></Data></Cell>';
			ExcelHead += '<Cell ss:StyleID="s21"><Data ss:Type="String">CUENTAS DEL BALANCE GENERAL </Data></Cell>';
			ExcelHead += '<Cell ss:StyleID="s21"><Data ss:Type="String"></Data></Cell>';
			ExcelHead += '<Cell ss:StyleID="s21"><Data ss:Type="String">RESULTADOS POR NATURALEZA </Data></Cell>';
			ExcelHead += '<Cell ss:StyleID="s21"><Data ss:Type="String"></Data></Cell>';
			ExcelHead += '</Row>';
			ExcelHead += '<Row>';
			ExcelHead += '<Cell ss:StyleID="s21"><Data ss:Type="String">CODIGO</Data></Cell>';
			ExcelHead += '<Cell ss:StyleID="s21"><Data ss:Type="String">DENOMINACION </Data></Cell>';

			ExcelHead += '<Cell ss:StyleID="s21"><Data ss:Type="String">DEBE</Data></Cell>';
			ExcelHead += '<Cell ss:StyleID="s21"><Data ss:Type="String">HABER</Data></Cell>';
			ExcelHead += '<Cell ss:StyleID="s21"><Data ss:Type="String">DEBE </Data></Cell>';
			ExcelHead += '<Cell ss:StyleID="s21"><Data ss:Type="String">HABER</Data></Cell>';
			ExcelHead += '<Cell ss:StyleID="s21"><Data ss:Type="String">DEBE</Data></Cell>';
			ExcelHead += '<Cell ss:StyleID="s21"><Data ss:Type="String">HABER</Data></Cell>';
			ExcelHead += '<Cell ss:StyleID="s21"><Data ss:Type="String">DEUDOR</Data></Cell>';
			ExcelHead += '<Cell ss:StyleID="s21"><Data ss:Type="String">ACREEDOR</Data></Cell>';
			ExcelHead += '<Cell ss:StyleID="s21"><Data ss:Type="String">ACTIVO</Data></Cell>';
			ExcelHead += '<Cell ss:StyleID="s21"><Data ss:Type="String">PASIVO</Data></Cell>';
			ExcelHead += '<Cell ss:StyleID="s21"><Data ss:Type="String">GANANCIAS</Data></Cell>';
			ExcelHead += '<Cell ss:StyleID="s21"><Data ss:Type="String">PERDIDAS</Data></Cell>';
			ExcelHead += '</Row>';

			// Cierre de archivo Excel
			ExcelFoot += '</Table>';
			ExcelFoot += '</Worksheet>';
			ExcelFoot += '</Workbook>';
			return true;
		}

		/*****************************************************
		 * Genera el archivo electronico
		 *************************************************** */
		function generandoLibroElectronico() {
			var NamesFiles = '';
			var usuario = 'Esau Usuario';


			//Se arma el archivo EXCEL
			var xlsString = encode.convert({
				string: resultadoXLS,
				inputEncoding: encode.Encoding.UTF_8,
				outputEncoding: encode.Encoding.BASE_64
			});

			var BodyFile = xlsString;
			// Crea el archivo
			var FileName = Name_File() + '.xls';
			var FileFinal = file.create({
				name: FileName,
				fileType: file.Type.EXCEL,
				contents: BodyFile,
				encoding: file.Encoding.UTF8,
				folder: FolderId,
				isOnline: true
			});
			var Fileid = FileFinal.save();



			//Save_File(Fileid, arrData, 'XLS');
			var fileAux = file.load({
				id: Fileid
			});
			record.submitFields({
				type: LOGRECORD_ID,
				id: id_log,
				values: { custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T' }
			});
			record.submitFields({
				type: LOGRECORD_ID,
				id: id_log,
				values: { custrecord_ns_status_log: 'Generated' }
			});
			record.submitFields({
				type: LOGRECORD_ID,
				id: id_log,
				values: { custrecord_ns_report_log: FileName }
			});






			// Envio de correo al usuario
			//sendrptuser('PE 2016 - Kardex de Inventario Electronico', 3, NamesFiles);

			return true;
		}


		/*****************************************************
		 * Devuelve el nombde del archivo
		 *************************************************** */
		function Name_File() {

			var temp_date = new Date();
			//var myTime = nlapiDateToString(temp_date, 'timeofday');
			var GMTtime = calcTime('-6');
			var DateTT = GMTtime.getTime();
			var DateHH = GMTtime.getHours();
			var DateMM = GMTtime.getMinutes();
			var DateSS = GMTtime.getSeconds();

			var NameTime = DateHH.toString() + DateMM.toString();

			// Aï¿½o y Mes
			var fileano = periodenddate.substr((periodenddate.length - 4), periodenddate.length);
			var filemes = Periodo(periodname, 1);

			NameFile = 'Balance de comprobacion ' + fileano + filemes + '_' + NameTime;
			// Return File Name as a string
			return NameFile;
		}

		/*****************************************************
		 * El nombre del perido en numero del mes
		 *************************************************** */
		function Periodo(period_name, opc) {
			// Valida que el perido no este vacio
			if (period_name == '' || period_name == null) {
				return '';
			}
			var auxfech = '';
			var auxanio = '';
			var auxmess = '';

			auxanio = period_name.substring(4);
			switch (period_name.substring(0, 3)) {
				case 'Ene':
					auxmess = '01';
					break;
				case 'ene':
					auxmess = '01';
					break;
				case 'Jan':
					auxmess = '01';
					break;
				case 'jan':
					auxmess = '01';
					break;
				case 'Feb':
					auxmess = '02';
					break;
				case 'feb':
					auxmess = '02';
					break;
				case 'Mar':
					auxmess = '03';
					break;
				case 'mar':
					auxmess = '03';
					break;
				case 'Abr':
					auxmess = '04';
					break;
				case 'abr':
					auxmess = '04';
					break;
				case 'Apr':
					auxmess = '04';
					break;
				case 'apr':
					auxmess = '04';
					break;
				case 'May':
					auxmess = '05';
					break;
				case 'may':
					auxmess = '05';
					break;
				case 'Jun':
					auxmess = '06';
					break;
				case 'jun':
					auxmess = '06';
					break;
				case 'Jul':
					auxmess = '07';
					break;
				case 'jul':
					auxmess = '07';
					break;
				case 'Ago':
					auxmess = '08';
					break;
				case 'ago':
					auxmess = '08';
					break;
				case 'Aug':
					auxmess = '08';
					break;
				case 'aug':
					auxmess = '08';
					break;
				case 'Set':
					auxmess = '09';
					break;
				case 'set':
					auxmess = '09';
					break;
				case 'Sep':
					auxmess = '09';
					break;
				case 'sep':
					auxmess = '09';
					break;
				case 'Oct':
					auxmess = '10';
					break;
				case 'oct':
					auxmess = '10';
					break;
				case 'Nov':
					auxmess = '11';
					break;
				case 'nov':
					auxmess = '11';
					break;
				case 'Dic':
					auxmess = '12';
					break;
				case 'dic':
					auxmess = '12';
					break;
				case 'Dec':
					auxmess = '12';
					break;
				case 'dec':
					auxmess = '12';
					break;
				default:
					auxmess = '00';
					break;
			}
			switch (opc) {
				case 1:
					auxfech = auxmess;
					break;
				case 2:
					auxfech = auxmess + auxanio;
					break;
				default:
					auxfech = auxanio + auxmess + '00';
					break;
			}

			return auxfech;
		}

		/*****************************************************
		 * Devuelve Horas y segundos
		 *************************************************** */
		function calcTime(offset) {
			d = new Date();
			utc = d.getTime() + (d.getTimezoneOffset() * 60000);
			nd = new Date(utc + (3600000 * offset));
			return nd;
		}

		/*****************************************************
		 * Concadena al aux un caracter segun la cantidad indicada
		 *************************************************** */
		function RellenaTexto(aux, TotalDigitos, TipoCaracter) {
			var Numero = aux.toString();
			var mon_len = parseInt(TotalDigitos) - Numero.length;

			if (mon_len < 0) {
				mon_len = mon_len * -1;
			}
			// Solo para el tipo caracter
			if (TipoCaracter == 'C') {
				mon_len = parseInt(mon_len) + 1;
			}

			if (Numero == null || Numero == '') {
				Numero = '';
			}

			var pd = '';
			if (TipoCaracter == 'N') {
				pd = repitechar(TotalDigitos, '0');
			} else {
				pd = repitechar(TotalDigitos, ' ');
			}
			if (TipoCaracter == 'N') {
				Numero = pd.substring(0, mon_len) + Numero;
				return Numero;
			} else {
				Numero = Numero + pd;
				return Numero.substring(0, parseInt(TotalDigitos));
			}
		}


		// 2016.11.04 - Reemplazo de caracteres especiales
		/*****************************************************
		 * Reemplaza caracteres especiales y el - None - por
		 * otros caracteres
		 *************************************************** */
		function ReemplazarCaracter(campo) {
			var _NewCampo = campo.replace(/&/g, 'y').replace(/º/g, ' ').replace(/%/g, '').replace(/'/g, ' ');
			_NewCampo = _NewCampo.replace(/á/g, 'a').replace(/é/g, 'e').replace(/í/g, 'i').replace(/ó/g, 'o').replace(/ú/g, 'u');
			_NewCampo = _NewCampo.replace(/Á/g, 'A').replace(/É/g, 'E').replace(/Í/g, 'I').replace(/Ó/g, 'O').replace(/Ú/g, 'U');
			_NewCampo = _NewCampo.replace(/[(]/g, ' ').replace(/[)]/g, ' ').replace(/[*]/g, '').replace(/[+]/g, '');
			_NewCampo = _NewCampo.replace(/ª/gi, ' ').replace(/,/gi, ' ').replace(/:/gi, ' ').replace(/¨/gi, ' ');
			_NewCampo = _NewCampo.replace(/Ñ/g, 'N').replace(/ñ/g, 'n').replace(/N°/g, 'N');
			_NewCampo = _NewCampo.replace('- None -', '').replace(/\r\n/g, ' ').replace(/ï¿½/g, '').replace(/¨ª/g, ' ');
			return _NewCampo;
		}

		// 2016.11.04 - Nueva funcion
		/*****************************************************
		 * Fucnion para extraer una cadena separada por "|" 
		 *************************************************** */
		function ExtraeCampo(cadTrama, numPos) {
			var cadAuxi = '';
			if (cadTrama != '' && cadTrama != null) {
				var cadData = cadTrama.split('|');
				cadAuxi = cadData[numPos];
			}
			return cadAuxi;
		}

		function ValidarAcentos(s) {
			var AccChars = "ŠŽšžŸÀÁÂÃÄÅÇÈÉÊËÌÍÎÏÐÑÒÓÔÕÖÙÚÛÜÝàáâãäåçèéêëìíîïðñòóôõöùúûüýÿ°–—ªº·";
			var RegChars = "SZszYAAAAAACEEEEIIIIDNOOOOOUUUUYaaaaaaceeeeiiiidnooooouuuuyyo--ao.";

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
		return {
			execute: execute
		};
	});