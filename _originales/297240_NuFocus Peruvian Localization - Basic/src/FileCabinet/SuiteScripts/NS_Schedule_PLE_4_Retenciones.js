/**
 *@NApiVersion 2.x
 *@NScriptType ScheduledScript
 */
define(['N/search', 'N/record', 'N/email', 'N/runtime', 'N/log', 'N/file', 'N/task'],
	function (search, record, email, runtime, log, file, task) {
		function execute(context) {
			/*if (context.type >== context.InvocationType.ON_DEMAND){
				return;
			}*/
			var searchId = 'customsearch_ns_pe_comp_retencion';
			var scriptObj = runtime.getCurrentScript();
			var filterPostingPeriod = scriptObj.getParameter({ name: 'custscript_ns_period_ple_4' }); //112;
			var filterSubsidiary = scriptObj.getParameter({ name: 'custscript_ns_subsidiary_ple_4' }); //2;
			var filterPage = scriptObj.getParameter({ name: 'custscript_ns_page_ple_14' }); //2;
			filterPage = parseInt(filterPage, 10);
			var filterArchivosGen = scriptObj.getParameter({ name: 'custscript_ns_archivos_gen_ple_14' });
			var filterFormat = scriptObj.getParameter({ name: 'custscript_ns_formato_ple_14' });
			var fileIdLog = scriptObj.getParameter({ name: 'custscript_ns_id_log_3' });

			var recordIdAux = null;
			if (fileIdLog == null || fileIdLog == '') {
				var customRecordAux = record.create({
					type: 'customrecord_ns_custrec_gen_logs',
					isDynamic: true
				});
				var nameDataAux = {
					custrecord_ns_subsidiary_log: filterSubsidiary,
					custrecord_ns_periodo_log: filterPostingPeriod,
					custrecord_ns_report_log: "Procesando...",
					custrecord_ns_status_log: "Procesando...",
					custrecord_ns_file_cabinet_log: "",
					custrecord_ns_book_log: "Libro de Retenciones 4.1"
				};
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
			} else {
				recordIdAux = fileIdLog;
			}
			var tipoFormato = file.Type.PLAINTEXT;
			var terminacionFile = '.txt'
			var cambiaCSV = false;
			if (filterFormat == 'CSV') {
				tipoFormato = file.Type.CSV;
				terminacionFile = '.csv';
				cambiaCSV = true;
			}
			var corteRegistros = 25;
			/*var subLookup = search.lookupFields({
				type: search.Type.SUBSIDIARY,
				id: filterSubsidiary,
				columns: ['taxregistrationnumber']
			});*/
			var perLookup = search.lookupFields({
				type: search.Type.ACCOUNTING_PERIOD,
				id: filterPostingPeriod,
				columns: ['periodname', 'startdate']
			});
			log.debug({
				title: 'filterPostingPeriod',
				details: filterPostingPeriod
			});
			var fedIdNumb = getTaxRegistrationNumber(filterSubsidiary);
			var startPeriod = perLookup.startdate;
			startPeriod = startPeriod.split('/')[2] + startPeriod.split('/')[1] + '00';
			perLookup = perLookup.periodname;
			log.audit('perLookup', perLookup)
			var fileCabinetId = scriptObj.getParameter({ name: 'custscript_ns_filecabinet_id' }); //223
			var tieneInfo = 0;
			try {
				log.debug({
					title: 'myObj',
					details: 'INICIANDO SCHEDULED RETENCIONES' + fedIdNumb
				});
				//var cuentaRegistro = 0 ;
				var searchLoad = search.load({
					id: searchId
				});
				var filters = searchLoad.filters; //reference Search.filters object to a new variable
				var filterOne = search.createFilter({ //create new filter
					name: 'postingperiod',
					operator: search.Operator.ANYOF,
					values: filterPostingPeriod
				});
				var filterTwo = search.createFilter({ //create new filter
					name: 'subsidiary',
					operator: search.Operator.ANYOF,
					values: filterSubsidiary
				});
				filters.push(filterOne); //add the filter using .push() method
				filters.push(filterTwo); //add the filter using .push() method
				var stringContentReport = '';
				var periodString = '';
				var folderReportGenerated = fileCabinetId;
				//searchLoad.columns[0]
				//var searchResult = mySearch.run().getRange({start: 0,end: 100});
				if (filterPage == undefined) { filterPage = 0; }
				log.debug({
					title: 'filterPage',
					details: filterPage
				});
				filterPage = 0;
				var result = searchLoad.run().getRange({ start: filterPage * 1000, end: filterPage * 1000 + 1000 }); //.each(function(result) {
				var i = 0;
				log.debug({
					title: 'CANTIDAD REGISTROS',
					details: result.length
				});
				for (i; i < result.length; i++) {
					tieneInfo = '1';
					/*log.debug({
						title: 'myObj',
						details: 'Registro ' + result.getValue(searchLoad.columns[0])
					});*/
					var campoRegistro00 = result[i].getValue(searchLoad.columns[0]);
					var campoRegistro01 = result[i].getValue(searchLoad.columns[1]);

					var campoRegistro02 = result[i].getValue(searchLoad.columns[2]);
					var campoRegistro03 = result[i].getValue(searchLoad.columns[3]);
					var campoRegistro04 = result[i].getValue(searchLoad.columns[4]);
					var campoRegistro05 = result[i].getValue(searchLoad.columns[5]);
					var vendorVar = record.load({
						type: record.Type.VENDOR,
						id: campoRegistro05
					});
					var companyNameVendor = vendorVar.getValue({ fieldId: 'companyname' })
					var vatregnumberVendor = getVendorTaxRegistrationNumberFromRecord(vendorVar)//vendorVar.getValue({ fieldId: 'defaulttaxreg' })
					log.audit('vatregnumberVendor', vatregnumberVendor)
					var tipodoc = vendorVar.getValue({ fieldId: 'custentity_ns_code_type_person' })
					var campoRegistro06 = result[i].getValue(searchLoad.columns[6]);
					if (campoRegistro06 == '14') {
						campoRegistro05 = '';
					}
					//var campoRegistro07 = result[i].getValue(searchLoad.columns[7]);
					var campoRegistro07 = parseFloat((result[i].getValue(searchLoad.columns[7])).replace(',', '')).toFixed(2)
					/*if(campoRegistro06=='01'||campoRegistro06=='03'||campoRegistro06=='04'||campoRegistro06=='06'||
					   campoRegistro06=='07'||campoRegistro06=='08'||campoRegistro06=='23'||campoRegistro06=='25'||
					   campoRegistro06=='34'||campoRegistro06=='35'||campoRegistro06=='36'||campoRegistro06=='48'||
					   campoRegistro06=='56'){
						campoRegistro07 = corregirLongitud(campoRegistro07, "0000", -4);
					}*/
					//var campoRegistro08 = result[i].getValue(searchLoad.columns[8]);
					var campoRegistro08 = parseFloat((result[i].getValue(searchLoad.columns[8])).replace(',', '')).toFixed(2)
					/*if(campoRegistro06=='01'||campoRegistro06=='03'||campoRegistro06=='04'||campoRegistro06=='06'||
					   campoRegistro06=='07'||campoRegistro06=='08'||campoRegistro06=='36'){
						campoRegistro08 = corregirLongitud(campoRegistro08, "00000000", -8);
					}*/
					var campoRegistro09 = result[i].getValue(searchLoad.columns[9]);
					if (campoRegistro09 == '- None -') { campoRegistro09 = ''; }
					var campoRegistro10 = result[i].getValue(searchLoad.columns[12]);

					log.debug({
						title: 'CAMPOS: ',
						details: filterPostingPeriod + '-' + campoRegistro01 + '-' + campoRegistro02
					});
					if (filterPostingPeriod == campoRegistro02) {
						stringContentReport =
							stringContentReport + startPeriod + '|' + campoRegistro01 + '|' + 'M' + campoRegistro01 + campoRegistro10 + '|' +
							campoRegistro04 + '|6|' + vatregnumberVendor + '|' + companyNameVendor + '|' + campoRegistro07 + '|' + campoRegistro08 + '|' + campoRegistro09 + '|\n';
					}
					//return true;
				};
				var nameReportGenerated = 'LE' + fedIdNumb + retornaPeriodoString(perLookup) + '040100' + '00' + '1' + tieneInfo + '11_' + filterPage;
				if (cambiaCSV) {
					stringContentReport = stringContentReport.replace(/\|/g, ',');
				}
				var fileObj = file.create({
					name: nameReportGenerated + terminacionFile,
					fileType: tipoFormato,
					contents: stringContentReport,
					encoding: file.Encoding.UTF8,
					folder: folderReportGenerated,
					isOnline: true
				});
				var fileId = fileObj.save();
				fileObj.url
				log.debug({
					title: 'myObj',
					details: 'FINALIZANDO SCHEDULED RETENCIONES, FILE GENERADO ' + fileId
				});
				var cadenaFileGen = '';
				if (filterPage == 0) {
					filterArchivosGen = fileId;
				} else {
					filterArchivosGen = filterArchivosGen + ';' + fileId;
				}
				if (i == 1000) {
					//ESTE RELLAMADO DEBE HACERSE AL MISMO SCRIPT, SE DEBE CORREGIR LOGICA.
					var scriptTask = task.create({
						taskType: task.TaskType.SCHEDULED_SCRIPT,
						scriptId: 'customscript_ns_schedule_ple_14',
						deploymentId: 'customdeploy_ns_schedule_ple_14',
						params: {
							custscript_ns_subsidiary_ple_14: filterSubsidiary,
							custscript_ns_period_ple_14: filterPostingPeriod,
							custscript_ns_page_ple_14: filterPage + 1,
							custscript_ns_archivos_gen_ple_14: filterArchivosGen,
							custscript_ns_formato_ple_14: filterFormat,
							custscript_ns_id_log_3: recordIdAux
						}
					});
					var scriptTaskId = scriptTask.submit();
				} else {
					var cabeceraCSV = 'Periodo,' +
						'Numero correlativo del mes o Codigo unico de la Operacion (CUO),' +
						'Numero correlativo del asiento contable,' +
						'Fecha de pago o Fecha de retencion,' +
						'Tipo de Documento de Identidad de la persona que presto el servicio,' +
						'Numero de Documento de Identidad de la persona que presto el servicio,' +
						'Apellidos y Nombres de la persona que presto el servicio,' +
						'Monto Bruto,' +
						'Retencion efectuada,' +
						'Estado,\n';
					if (filterArchivosGen == fileId) {
						//Se generĂ³ un solo archivo menor a 1000 registros
						log.debug({
							title: 'myObj',
							details: 'CADENA DE ARCHIVOS GENERADOS ' + filterArchivosGen
						});
						var fileLoad = file.load({
							id: filterArchivosGen
						});
						var contentFile = '';
						if (fileLoad.size < 10485760) {
							contentFile = fileLoad.getContents();
						}
						var nameReportGenerated_N = 'LE' + fedIdNumb + retornaPeriodoString(perLookup) + '040100' + '00' + '1' + tieneInfo + '11_' + fileId;
						if (filterFormat == 'CSV') {
							contentFile = contentFile.replace(/\|/g, ',');
							contentFile = cabeceraCSV + contentFile;
						}
						var fileFinal = file.create({
							name: nameReportGenerated_N + terminacionFile,
							fileType: tipoFormato,
							contents: contentFile,
							encoding: file.Encoding.UTF8,
							folder: folderReportGenerated,
							isOnline: true
						});
						var fileId = fileFinal.save();
						var fileAux = file.load({
							id: fileId
						});
						log.debug({
							title: 'myObj',
							details: 'URL DESCARGA DE ARCHIVO FINAL ' + fileAux.url
						});
						/*var customRecord = record.create({
							type: 'customrecord_ns_custrec_gen_logs',
							isDynamic: true
						});*/
						var customRecord = record.load({
							type: 'customrecord_ns_custrec_gen_logs',
							id: recordIdAux
						});
						var nameData = {
							custrecord_ns_subsidiary_log: filterSubsidiary,
							custrecord_ns_periodo_log: filterPostingPeriod,
							custrecord_ns_report_log: nameReportGenerated_N + terminacionFile,
							custrecord_ns_status_log: 'Generated',
							custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
							custrecord_ns_book_log: 'Libro de Retenciones 4.1'
						};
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

						/*var featureRecord = record.delete({
						 type: 'customrecord_ns_custrec_gen_logs',
						 id: recordIdAux,
						});*/

					} else {
						//Se generaron mas de un archivo de 1000 registros
						log.debug({
							title: 'myObj',
							details: 'CADENA DE ARCHIVOS GENERADOS ' + filterArchivosGen
						});
						var filesCreados = filterArchivosGen.split(';');
						var correlativoFile = '';
						if (filesCreados.length <= corteRegistros) {
							var contentFile = '';
							for (var i = 0; i < filesCreados.length; i++) {
								var fileLoad = file.load({
									id: filesCreados[i]
								});
								if (fileLoad.size < 10485760) {
									contentFile = contentFile + fileLoad.getContents();
								}
								if (i == 0) {
									correlativoFile = filesCreados[i]
								}
							}
							var nameReportGenerated_N = 'LE' + fedIdNumb + retornaPeriodoString(perLookup) + '040100' + '00' + '1' + tieneInfo + '11_' + correlativoFile;
							if (filterFormat == 'CSV') {
								contentFile = contentFile.replace(/\|/g, ',');
								contentFile = cabeceraCSV + contentFile;
							}
							var fileFinal = file.create({
								name: nameReportGenerated_N + terminacionFile,
								fileType: tipoFormato,
								contents: contentFile,
								encoding: file.Encoding.UTF8,
								folder: folderReportGenerated,
								isOnline: true
							});
							var fileId = fileFinal.save();
							var fileAux = file.load({
								id: fileId
							});
							log.debug({
								title: 'myObj',
								details: 'URL DESCARGA DE ARCHIVO FINAL ' + fileAux.url + '&_xd=T'
							});
							/*var customRecord = record.create({
								type: 'customrecord_ns_custrec_gen_logs',
								isDynamic: true
							});*/
							var customRecord = record.load({
								type: 'customrecord_ns_custrec_gen_logs',
								id: recordIdAux
							});
							var nameData = {
								custrecord_ns_subsidiary_log: filterSubsidiary,
								custrecord_ns_periodo_log: filterPostingPeriod,
								custrecord_ns_report_log: nameReportGenerated_N + terminacionFile,
								custrecord_ns_status_log: 'Generated',
								custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
								custrecord_ns_book_log: 'Libro de Retenciones 4.1'
							};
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
							/*var featureRecord = record.delete({
						 type: 'customrecord_ns_custrec_gen_logs',
						 id: recordIdAux,
						});*/
						} else {
							var cuentaRegistroCreado = 1;
							var contentFile = '';

							for (var i = 0; i < filesCreados.length; i++) {
								var fileLoad = file.load({
									id: filesCreados[i]
								});
								if (i == 0) {
									correlativoFile = filesCreados[i]
								}
								if (fileLoad.size < 10485760) {
									contentFile = contentFile + fileLoad.getContents();
								}
								if ((i + 1) % corteRegistros == 0 || (i + 1) == filesCreados.length) {
									var nameReportGenerated_N = 'LE' + fedIdNumb + retornaPeriodoString(perLookup) + '040100' + '00' + '1111_' + correlativoFile + '(' + cuentaRegistroCreado + ')';
									if (filterFormat == 'CSV') {
										contentFile = contentFile.replace(/\|/g, ',');
										contentFile = cabeceraCSV + contentFile;
									}
									var fileFinal = file.create({
										name: nameReportGenerated_N + terminacionFile,
										fileType: tipoFormato,
										contents: contentFile,
										encoding: file.Encoding.UTF8,
										folder: folderReportGenerated,
										isOnline: true
									});
									var fileId = fileFinal.save();
									var fileAux = file.load({
										id: fileId
									});
									log.debug({
										title: 'myObj',
										details: 'URL DESCARGA DE ARCHIVO FINAL ' + cuentaRegistroCreado + ': ' + fileAux.url
									});
									contentFile = '';
									var customRecord = null;
									if (cuentaRegistroCreado == 1) {
										customRecord = record.load({
											type: 'customrecord_ns_custrec_gen_logs',
											id: recordIdAux
										});
									} else {
										customRecord = record.create({
											type: 'customrecord_ns_custrec_gen_logs',
											isDynamic: true
										});
									}
									/*var customRecord = record.create({
										type: 'customrecord_ns_custrec_gen_logs',
										isDynamic: true
									});*/
									var nameData = {
										custrecord_ns_subsidiary_log: filterSubsidiary,
										custrecord_ns_periodo_log: filterPostingPeriod,
										custrecord_ns_report_log: nameReportGenerated_N + terminacionFile,
										custrecord_ns_status_log: 'Generated',
										custrecord_ns_file_cabinet_log: fileAux.url + '&_xd=T',
										custrecord_ns_book_log: 'Libro de Retenciones 4.1'
									};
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

									cuentaRegistroCreado++;

								}
							}
						}
					}
				}
			} catch (e) {
				log.debug({
					title: 'ERROR ENCONTRADO',
					details: e
				});
			}
		}
		function getTaxRegistrationNumber(subsidiaryId) {
			var suitetaxFeature = runtime.isFeatureInEffect({
				feature: 'TAX_OVERHAULING'
			});
			log.audit('suitetaxFeature', suitetaxFeature)

			var taxNumber = '';

			if (suitetaxFeature) {
				// ====== SUITETAX ======
				// Opción 1: usando lookupFields (más liviano que load)
				try {
					var subLookup = search.lookupFields({
						type: search.Type.SUBSIDIARY,
						id: subsidiaryId,
						columns: ['taxregistrationnumber']
					});

					// lookupFields puede devolver string o array; lo cubrimos:
					var lookupValue = subLookup.taxregistrationnumber;
					if (lookupValue) {
						if (Array.isArray(lookupValue) && lookupValue.length > 0) {
							taxNumber = lookupValue[0].value || lookupValue[0].text || '';
						} else if (typeof lookupValue === 'string') {
							taxNumber = lookupValue;
						}
					}
				} catch (e) {
					// Fallback: usamos la lógica original con record.load y sublista
					var subsidiary = record.load({
						type: record.Type.SUBSIDIARY,
						id: subsidiaryId
					});

					var lineCount = subsidiary.getLineCount({
						sublistId: 'taxregistration'
					});

					for (var i = 0; i < lineCount; i++) {
						var number = subsidiary.getSublistValue({
							sublistId: 'taxregistration',
							fieldId: 'taxregistrationnumber',
							line: i
						});

						if (number) {
							taxNumber = number;
							break;
						}
					}
				}

			} else {
				// ====== LEGACY TAX ======
				// Puedes usar taxidnum (como en tu snippet) o federalidnumber
				var subLookupLegacy = search.lookupFields({
					type: search.Type.SUBSIDIARY,
					id: subsidiaryId,
					columns: ['taxidnum']
				});

				taxNumber = subLookupLegacy.taxidnum || '';
			}

			return taxNumber || '';
		}
		function getVendorTaxRegistrationNumberFromRecord(vendorRecord) {
			var suitetaxFeature = runtime.isFeatureInEffect({
				feature: 'TAX_OVERHAULING'
			});

			if (suitetaxFeature) {
				// ====== SUITETAX ======
				var lineCount = vendorRecord.getLineCount({
					sublistId: 'taxregistration'
				});

				for (var i = 0; i < lineCount; i++) {
					var number = vendorRecord.getSublistValue({
						sublistId: 'taxregistration',
						fieldId: 'taxregistrationnumber',
						line: i
					});

					if (number) {
						return number; // primer número encontrado
					}
				}

				return '';

			} else {
				// ====== LEGACY TAX ======
				// En proveedores legacy típicamente:
				// - vatregnumber = RUC / NIF / VAT
				// - taxidnum también se usa en algunas localizaciones
				var number = vendorRecord.getValue({ fieldId: 'vatregnumber' }) ||
					vendorRecord.getValue({ fieldId: 'taxidnum' });

				return number || '';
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
		function retornaPeriodoString(campoRegistro01) {
			if (!campoRegistro01) {
				return '';
			}
			log.audit('campoRegistro01', campoRegistro01)
			var partes = campoRegistro01.trim().split(/\s+/);
			var valorMesTexto = partes[0].substring(0, 3).toLowerCase();
			var valorAnio = partes[1];

			var mapaMeses = {
				'ene': '01',
				'jan': '01',
				'feb': '02',
				'mar': '03',
				'abr': '04',
				'apr': '04',
				'may': '05',
				'jun': '06',
				'jul': '07',
				'ago': '08',
				'aug': '08',
				'set': '09',
				'sep': '09',
				'oct': '10',
				'nov': '11',
				'dic': '12'
			};

			var valorMes = mapaMeses[valorMesTexto] || '00';

			return valorAnio + valorMes + '00';
		}

		return {
			execute: execute
		};
	});
