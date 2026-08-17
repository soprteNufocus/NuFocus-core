/**
 *@NApiVersion 2.x
 *@NScriptType ScheduledScript
 */
define(['N/record','N/runtime', 'N/log','N/search','N/format'],
    function (record, runtime, log, search, format) {

        function execute(context) {
            try {
                var featureSubsidiary = runtime.isFeatureInEffect({
                feature: "SUBSIDIARIES"
            });

            var scriptObj = runtime.getCurrentScript();
            var filterPostingPeriod = scriptObj.getParameter({
                name: 'custscript_ns_period_ple_24'
            }); //112;
            var filterSubsidiary = scriptObj.getParameter({
                name: 'custscript_ns_subsidiary_ple_24'
            }); //2;
            var filterPage = scriptObj.getParameter({
                name: 'custscript_ns_page_ple_24'
            }); //2;
            filterPage = parseInt(filterPage, 10);
            var filterPage2 = scriptObj.getParameter({
                name: 'custscript_ns_page2_ple_24'
            }); //2;
            filterPage2 = parseInt(filterPage2, 10);
            var filterArchivosGen = scriptObj.getParameter({
                name: 'custscript_ns_archivos_gen_ple_24'
            });
            var filterFormat = scriptObj.getParameter({
                name: 'custscript_ns_formato_ple_24'
            });
            var fileIdLog = scriptObj.getParameter({
                name: 'custscript_ns_id_log_4'
            });
            var incluirDocs = scriptObj.getParameter({
                name: 'custscript_ns_incluir_ple_24'
            });
            var reporte = scriptObj.getParameter({
                name: 'custscript_ns_reporte_ple_24'
            });
          log.error("filterPostingPeriod", filterPostingPeriod);
          var Year = getPeriodRecord(filterPostingPeriod);
          log.error("Year", Year);
          var nombreReporte = search.lookupFields({
                  type: 'customrecord_ns_custrec_electr_books',
                  id: reporte,
                  columns: ['name']
            });
          
            /*var nombreReporte = search.create({
                type: 'customrecord_ns_custrec_electr_books',
                columns: ['name'],
                filters: [
                  {
          name: 'internalid',
          operator: 'is',
          values: [reporte]
        }]
            });
            var resultsNombreReporte = nombreReporte.run().getRange(0, 1);*/
            var json = {
                "filterPostingPeriod": filterPostingPeriod,
                "filterSubsidiary": filterSubsidiary,
                "filterPage": filterPage,
                "filterPage2": filterPage2,
                "filterArchivosGen": filterArchivosGen,
                "filterFormat": filterFormat,
                "fileIdLog": fileIdLog,
                "incluirDocs": incluirDocs
            }
            log.error("json", json);

            log.error('incluirDocs', incluirDocs);

            var recordIdAux = null;
            if (fileIdLog == null || fileIdLog == '') {

                var customRecordAux = record.create({
                    type: 'customrecord_ns_custrec_gen_logs',
                    isDynamic: true
                });
                if (featureSubsidiary || featureSubsidiary == 'T') {
                    var nameDataAux = {
                        custrecord_ns_subsidiary_log: filterSubsidiary,
                        custrecord_ns_periodo_log: Year.periodIdForLog,
                        custrecord_ns_report_log: "No se encontro informacion con los filtros asignados",
                        custrecord_ns_status_log: "No Data",
                        custrecord_ns_file_cabinet_log: "",
                        custrecord_ns_book_log: nombreReporte.name
                    };
                } else {
                    var nameDataAux = {
                        custrecord_ns_periodo_log: Year.periodIdForLog,
                        custrecord_ns_report_log: "No se encontro informacion con los filtros asignados",
                        custrecord_ns_status_log: "No Data",
                        custrecord_ns_file_cabinet_log: "",
                        custrecord_ns_book_log: nombreReporte.name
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
             log.debug('recordIdAux',recordIdAux);

            }
            
            } catch (error) {
                log.error("error", error);
            }
            
        }
        function getPeriodRecord(periodId){
            var periodRecord = {
                endDate: "",
                periodYear: "",
                periodIdForLog: "" 
            };
            try {
                var periodSearch = search.lookupFields({
                    type: search.Type.ACCOUNTING_PERIOD,
                    id: periodId,
                    columns: ['startdate']
                });
                var startDate = format.parse({
                    value: periodSearch.startdate,
                    type: format.Type.DATE
                });
                var periodYear = startDate.getFullYear();
                var periodEndDate = new Date(periodYear, 11, 31);
                periodRecord.periodYear = periodYear;
                periodRecord.endDate = format.format({
                    value: periodEndDate,
                    type: format.Type.DATE
                });
                periodRecord.periodIdForLog = getPeriodForLog(periodRecord.endDate);
            } catch (error) {
                log.error("An error was found in [getPeriodRecord]", error);
            }
            return periodRecord;
        }
      function getPeriodForLog(periodEndDate) {
            log.error("periodEndDate", periodEndDate);
            var resultSearch = search.create({
                type: "accountingperiod",
                filters: [
                    ["enddate", "on", periodEndDate]
                ],
                columns: [
                    search.createColumn({
                        name: "internalid",
                        sort: search.Sort.DESC,
                        label: "Internal ID"
                    })
                ]
            }).run().getRange(0, 10);
            var periodId = resultSearch[0].getValue(resultSearch[0].columns[0]);
            log.error("periodId", periodId);
            return periodId;
        }

        return {
            execute: execute
        };
    });