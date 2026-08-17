/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 * @NModuleScope Public
 */
define(['N'],

    function (N) {

        const { record, search, runtime, file, log, format, config } = N;

        /**
         * Feature
         * @description Get the Netsuite Features using Runtime module, for this script 
         * only get the subsiciary and suitetax feature.
         */

        const Feature = {
            data: {
                subsidiary: 'SUBSIDIARIES',
                suitetax: 'TAX_OVERHAULING',
                multibook: 'MULTIBOOK'
            },
            isEnabled: (type) => {
                let value = runtime.isFeatureInEffect(Feature.data[type]);
                return value == true || value == 'T' ? true : false;
            }
        }

        /**
         *  Input
         * @description Get the input parameters of the Script in execution
         */
        const Input = {
            data: {
                filterSubsidiary: 'custscript_ns_ple_12_subsidiary_mprd',
                filterYearAcc: 'custscript_ns_ple_12_year_acc_mprd',
                filterFormat: 'custscript_ns_ple_12_format_mprd',
                filterPage: 'custscript_ns_ple_12_page_mprd',
                filterAcc: 'custscript_ns_ple_12_page_acc',
                filterContext: 'custscript_ns_ple_14_context',
                folder: 'custscript_ns_filecabinet_id'
            },
            get: (name) => {
                //log.debug(Input.data[name]);
                return runtime.getCurrentScript().getParameter(Input.data[name])
            }

        }

        /**
         * Static
         * @description The general information is stored in this Object
         */
        const Static = {
            LOG_RECORD_TYPE: 'customrecord_ns_custrec_gen_logs',
            MAX_FILE_SIZE: 9200000,
            LIST_DATA: ["847564", "847674", "847675", "847678", "847683"]
        }

        /**
         * ReportLog
         * @description The Object allow to manage a Log in the Report Generator 
         */
        const ReportLog = {

            create() {

                var periodLookUp = search.lookupFields({
                    type: search.Type.ACCOUNTING_PERIOD,
                    id: Input.get('filterYearAcc'),
                    columns: ['startdate']
                });

                //var ArrCurrencies = ObtenerMonedas();

                var startdatePeriod_temp = periodLookUp.startdate;

                startdatePeriod_temp = format.parse({
                    value: startdatePeriod_temp,
                    type: format.Type.DATE
                });

                var periodYear = startdatePeriod_temp.getFullYear();

                var periodStartDate = new Date(periodYear, 0, 1);

                var periodEndDate = new Date(periodYear, 11, 31);

                var periodEndDateYearObject = periodEndDate.getFullYear();

                var periodEndDateMonthObject = periodEndDate.getMonth() + 1;

                var periodEndDateDayObject = periodEndDate.getDate();

                periodStartDate = format.format({
                    value: periodStartDate,
                    type: format.Type.DATE
                });

                periodEndDate = format.format({
                    value: periodEndDate,
                    type: format.Type.DATE
                });

                var periodForLog = getPeriodForLog(periodEndDate);


                let recordlog = record.create({ type: Static.LOG_RECORD_TYPE });


                recordlog.setValue('custrecord_ns_subsidiary_log', Input.get('filterSubsidiary'));
                recordlog.setValue('custrecord_ns_periodo_log', periodForLog);
                recordlog.setValue('custrecord_ns_status_log', "Procesando...");
                recordlog.setValue('custrecord_ns_report_log', "Procesando...");
                recordlog.setValue('custrecord_ns_book_log', "Reporte Inv. Balance - Detalle 12");

                recordlog.setValue('custrecord_ns_recent_created', true);


                let id_log = recordlog.save();
                log.debug('Log Report Created :', id_log)
                return id_log;

            },

            __getLast() {
  const filters = [
    ["custrecord_ns_recent_created","is","T"],
    "AND", ["custrecord_ns_book_log","is","Reporte Inv. Balance - Detalle 12"],
    "AND", ["owner","anyof", runtime.getCurrentUser().id]
  ];

  // Opcional: acotar aún más por parámetros del proceso
            const subId = Input.get('filterSubsidiary');
            if (subId) { filters.push("AND", ["custrecord_ns_subsidiary_log", "anyof", subId]); }

            const periodId = getPeriodForLog(format.format({
              value: new Date(format.parse({
                value: search.lookupFields({
                  type: search.Type.ACCOUNTING_PERIOD,
                  id: Input.get('filterYearAcc'),
                  columns: ['startdate']
                }).startdate,
                type: format.Type.DATE
              }).getFullYear(), 11, 31),
              type: format.Type.DATE
            }));
            if (periodId) { filters.push("AND", ["custrecord_ns_periodo_log", "anyof", periodId]); }

            let currentId = null;
            search.create({
              type: Static.LOG_RECORD_TYPE,
              filters,
              columns: [
                search.createColumn({ name: 'internalid', sort: search.Sort.DESC })
              ]
            }).run().each(r => { currentId = r.id; return false; });
            return currentId;
          },
          end(downloadInfo) {
            const currentId = ReportLog.__getLast();
            log.audit('ReportLog.end.currentId', currentId);

            if (!currentId) {
              throw new Error('No se encontró el log “reciente” para cerrar.');
            }

            try {
  const rec = record.load({
    type: Static.LOG_RECORD_TYPE,
    id: currentId,
    isDynamic: false
  });

  rec.setValue({ fieldId: 'custrecord_ns_report_log',        value: downloadInfo.download.name });
  rec.setValue({ fieldId: 'custrecord_ns_file_cabinet_log',  value: downloadInfo.download.url });
  rec.setValue({ fieldId: 'custrecord_ns_status_log',        value: 'Generated' });
  rec.setValue({ fieldId: 'custrecord_ns_recent_created',    value: false });

  const savedId = rec.save({
    enableSourcing: false,
    ignoreMandatoryFields: true
  });
  log.debug('Log actualizado (load/save)', { savedId, currentId });

} catch (e) {
  log.error('Error actualizando log con record.load', e);
}

            return currentId;
          },

          endWithError(err) {
            let currentId = ReportLog.__getLast();

            let recordLog = record.load({ type: 'customrecord_ns_custrec_gen_logs', id: currentId });

                recordLog.setValue('custrecord_ns_report_log', typeof err == 'object' ? err.message : err);
                recordLog.setValue('custrecord_ns_file_cabinet_log', '');
                recordLog.setValue('custrecord_ns_status_log', 'Failed');
                recordLog.setValue('custrecord_ns_recent_created', false);

                recordLog.save();
                log.error('recordLog', recordLog);
            }
        }



        /**
         * Perfomance
         * @description Auxtiliar Class, it allow to check the total time and memory used.
         */
        class Perfomance {

            constructor(input) {

                this.script = runtime.getCurrentScript();
                this.context = {
                    time: {
                        start: null,
                        end: null
                    },
                    memory: {
                        start: null,
                        end: null
                    }
                };
                this.ftn = input.ftn;
            }

            start() {
                // log.debug('Perfmance.Class', '---- Start ----');
                this.context.time.start = new Date().getTime();
                this.context.memory.start = this.script.getRemainingUsage();
            }

            stop() {
                this.context.time.end = new Date().getTime();
                this.context.memory.end = this.script.getRemainingUsage();
                //  log.debug('Perfmance.Class', '---- End ----');
            }

            _getTotalTime() {
                return ((Number(this.context.time.end) - Number(this.context.time.start)) / 1000) + "(s)";
            }

            _getTotalMemory() {
                return Number(this.context.memory.start) - Number(this.context.memory.end);
            }

            execute(title) {

                let _title = title ? title : 'Summary';

                this.start();

                try {
                    this.ftn();

                } catch (err) {
                    log.debug(_title, err);

                }

                this.stop();

                log.debug('Perfomance (' + _title + ')', `Time : ${this._getTotalTime()} | Memory Used : ${this._getTotalMemory()}`)

            }

        }

        /**
         * @description Create a transaction search which results in returning the ids of the
         * transactions that will be used for this report.
         * @returns Search Instance
         */
function __createTransactionSearch () {
  // 1) Cargar la saved search base
  var savedSearch = search.load({ id: 'customsearch_ns_pe_inv_bal_det_12_13_v1' });

  // --- Helpers para logging (opcional) ---
  function _safe(v){ try { return JSON.stringify(v); } catch(_) { return String(v); } }

  // 2) Subsidiaria (parámetro)  -> va en .filters (AND)
  var subId = Input.get('filterSubsidiary');
  if (Feature.isEnabled('subsidiary') && subId) {
    savedSearch.filters.push(search.createFilter({
      name: 'subsidiary',
      operator: search.Operator.ANYOF,
      values: subId
    }));
  }

  // 3) Periodo → fin de año 31/12/yyyy (dinámico)  -> va en .filters (AND)
  var yearPeriodId = Input.get('filterYearAcc');
  var endDateStr = null;
  if (yearPeriodId) {
    var periodLookUp = search.lookupFields({
      type: search.Type.ACCOUNTING_PERIOD,
      id: yearPeriodId,
      columns: ['startdate']
    });
    var startDate  = format.parse({ value: periodLookUp.startdate, type: format.Type.DATE });
    var endDate    = new Date(startDate.getFullYear(), 11, 31);
    endDateStr     = format.format({ value: endDate, type: format.Type.DATE }); // DD/MM/YYYY

    // filtro contable por periodo (<= fin de año)
    savedSearch.filters.push(search.createFilter({
      name: 'enddate',
      join: 'accountingperiod',
      operator: search.Operator.ONORBEFORE,
      values: endDateStr
    }));
  }

  // 4) Bloque base (AND) exactamente como en tu búsqueda UI:
  //    memorized=F, posting=T, voided=F, excluir asiento cierre/apertura,
  //    type=CustInvc, mainline=T, cuenta 12/13, abs(debit-credit)>0
  var baseAndBlock = [
    ["memorized", "is", "F"],
    "AND", ["posting", "is", "T"],
    "AND", ["voided", "is", "F"],
    "AND",
      ["formulatext: CASE WHEN {custbody_ns_closing_journal}='T' AND TO_CHAR({trandate},'DD/MM')='31/12' THEN 0 " +
                         "WHEN {custbody_ns_opening_journal}='T' AND TO_CHAR({trandate},'DD/MM')='01/01' THEN 0 " +
                         "ELSE 1 END",
       "is", "1"
      ],
    "AND", ["type", "anyof", "CustInvc"],
    "AND", ["mainline", "is", "T"],
    "AND",
      ["formulatext: CASE WHEN SUBSTR({account.number},1,2)='12' THEN 1 " +
                         "WHEN SUBSTR({account.number},1,2)='13' THEN 1 " +
                         "ELSE 0 END",
       "is", "1"
      ],
    "AND", ["formulanumeric: ABS(NVL({debitamount},0) - NVL({creditamount},0))", "greaterthan", "0"]
  ];

  // 5) Fórmula numérica del MONTO (la “grande”), con fecha dinámica
  //    (si no hubo yearPeriodId, por seguridad usamos '31/12/9999' para que no filtre demás)
  var _end = endDateStr || '31/12/9999';
  var fmlNumMonto =
    "ABS( NVL({debitamount},0) - NVL({creditamount},0) - " +
    "  CASE " +
    "    WHEN TO_DATE(NVL({applyingtransaction.trandate},{trandate}),'DD/MM/YYYY') <= TO_DATE('" + _end + "','DD/MM/YYYY') " +
    "    THEN CASE " +
    "           WHEN LENGTH(NVL({applyinglinktype},'')) > 0 AND ABS(NVL({applyinglinkamount},0)) > 0 THEN NVL({applyinglinkamount},0) " +
    "           WHEN LENGTH(NVL({applyinglinktype},'')) > 0 AND NVL({applyinglinkamount},0) = 0 THEN NVL({debitamount},0) - NVL({creditamount},0) " +
    "           WHEN LENGTH(NVL({applyinglinktype},'')) = 0 AND NVL({applyinglinkamount},0) = 0 THEN 0 " +
    "           ELSE 0 " +
    "         END " +
    "    ELSE 0 " +
    "  END )";

  // 6) Grupo final EXACTO a tu UI:
  //    ( applyingtransaction.posting = T AND fmlNumMonto > 0 )
  //      OR
  //    ( status = Factura Abierta AND amountpaid = 0.00 AND applyingtransaction.posting = F )
  var finalGroup = [
    [
      ["applyingtransaction.posting", "is", "T"],
      "AND",
      ["formulanumeric: " + fmlNumMonto, "greaterthan", "0"]
    ],
    "OR",
    [
      ["status", "anyof", "CustInvc:A"],  // ajusta si tu cuenta usa otro ID para “Abierta”
      "AND", ["amountpaid", "equalto", "0.00"],
      "AND", ["applyingtransaction.posting", "is", "F"]
    ]
  ];

  // 7) Construimos filterExpression: baseAndBlock AND (finalGroup)
  var expr = savedSearch.filterExpression || [];
  if (expr.length) expr = expr.concat(["AND"]);
  expr = expr.concat([ baseAndBlock, "AND", finalGroup ]);
  savedSearch.filterExpression = expr;

  // 8) LOGS para inspección (cómo quedó todo)
  //try {
    //log.audit('SS.filters (simple AND list)', _safe(savedSearch.filters));
    //log.audit('SS.filterExpression (árbol)',  _safe(savedSearch.filterExpression));
  //} catch (e) {
    //log.debug('SS.log.build.error', e);
  //}

  return savedSearch;
}













        /**
         * @description Get the Object key/value with the key is the internal ID of a posting period and value
         * is the end date with a specific format
         * @returns {Object}
         */
        function __getPeriodMap() {

            let _map = {};
            search.create({
                type: search.Type.ACCOUNTING_PERIOD,
                columns: ['internalid', 'enddate']
            }).run().each(node => {

                let id = node.id;
                let endDate = node.getValue(node.columns[1])

                endDate = format.parse({ type: format.Type.DATE, value: endDate });

                let _year = endDate.getFullYear();
                let _month = Number(endDate.getMonth()) + 1;
                _month = _month < 10 ? "0" + _month : _month;

                _map[id] = `${_year}${_month}00`;

                return true;
            })
            return _map
        }


        /**
         * @description "Encode input text"
         * @param {String} string 
         * @returns {String}
         */
        function __lengthInUtf8Bytes(string) {
            var utf8String = encodeURIComponent(string).match(/%[89ABab]/g);
            return string.length + (utf8String ? utf8String.length : 0);
        }





        /**
         * @description Create a set of files and zip using a folder when te quantity of files
         * is more than 1.
         * @param {Array} input 
         * @returns {Object} url, name
         */
        function __generateFileOrZipReport(input) {

            let fedIdNumb = '';

            let periodMap = __getPeriodMap();

            if (Feature.isEnabled('subsidiary')) {

                let _taxInformationColumn = Feature.isEnabled('suitetax') ?
                    'taxregistrationnumber' : 'taxidnum';

                fedIdNumb = search.lookupFields({
                    type: 'subsidiary',
                    id: Input.get('filterSubsidiary'),
                    columns: [_taxInformationColumn]
                })
                fedIdNumb = fedIdNumb[_taxInformationColumn]
            } else {
                fedIdNumb = config.load({ type: config.Type.COMPANY_INFORMATION }).getValue('employerid');
            }

            let { files, _format, hasInfo } = input;

            let parentFolder = Input.get('folder');
            var periodLookUp = search.lookupFields({
                type: search.Type.ACCOUNTING_PERIOD,
                id: Input.get('filterYearAcc'),
                columns: ['startdate']
            });

            //var ArrCurrencies = ObtenerMonedas();

            var startdatePeriod_temp = periodLookUp.startdate;

            startdatePeriod_temp = format.parse({
                value: startdatePeriod_temp,
                type: format.Type.DATE
            });

            var periodYear = startdatePeriod_temp.getFullYear();
            let year = Input.get('filterYearAcc');
            var fecha = new Date
            var fechaHoraGen = '' + fecha.getHours() + '' + fecha.getMinutes() + '' + fecha.getSeconds();
            let nameReport = 'LE' + fedIdNumb + periodYear + '12' + '31' + '030300' + '01' + '1' + hasInfo + '11' + '_' + fechaHoraGen;
            //let nameReport = `LE${fedIdNumb}${periodMap[Input.get('period')]}050100001${hasInfo}11`;

            let headerCsvFile = [
                'Periodo',
                'Codigo de la cuenta contable',
                'Codigo de la Entidad financiera',
                'Numero de la cuenta',
                'Tipo de moneda',
                'Saldo deudor',
                'Saldo acreedor',
                'Estado de la operación'
            ]
            /*
                    let headerCsvExtraFile = [
                    'Codigo Entidad Financiera',
                    'Codigo Cuenta Bancaria',
                    'Medio de Pago Utilizado',
                    'Apellidos, Nombres Denomicacion o Razon Social',
                    'Numero Transaccion Bancaria, numero de documento o numero de Control'
                    ]*/

            if (_format == 'CSV') {
                /*if (Input.get('includeColumns') == 'T' || Input.get('includeColumns') == true) {
                    headerCsvFile = headerCsvFile.concat(headerCsvExtraFile);
                }*/
                headerCsvFile = headerCsvFile.join('|') + "|\n";
            }

            let downloadUri = '';
            let downloadName = '';

            if (files.length <= 1) {

                let fileGenerated = null;

                let bodyFile = files[0];

                if (_format == 'CSV') {

                    bodyFile = headerCsvFile + bodyFile;
                    bodyFile = bodyFile.replace(/[,]/gi, ' ');
                    bodyFile = bodyFile.replace(/[|]/gi, ',');

                    fileGenerated = file.create({
                        name: nameReport + ".csv",
                        fileType: file.Type.CSV,
                        contents: bodyFile,
                        encoding: file.Encoding.UTF8,
                        folder: parentFolder,
                        isOnline: true
                    });

                } else {
                    fileGenerated = file.create({
                        name: nameReport + ".txt",
                        fileType: file.Type.PLAINTEXT,
                        contents: bodyFile,
                        encoding: file.Encoding.UTF8,
                        folder: parentFolder,
                        isOnline: true
                    });
                }
                fileGenerated = fileGenerated.save();
                log.debug('Unique File', `ID : ${fileGenerated}| ${nameReport}`);
                downloadUri = file.load(fileGenerated).url + '&_xd=T';
                downloadName = nameReport + (_format == 'CSV' ? '.csv' : '.txt');

            } else {

                let folderRecord = record.create({ type: 'folder' });
                folderRecord.setValue('name', nameReport + "_" + new Date().getTime());
                folderRecord.setValue('parent', parentFolder);

                let folderZip = folderRecord.save();

                for (let i = 0; i < files.length; i++) {

                    let bodyFile = files[i];

                    if (_format == 'CSV') {

                        bodyFile = headerCsvFile + bodyFile;
                        bodyFile = bodyFile.replace(/[,]/gi, ' ');
                        bodyFile = bodyFile.replace(/[|]/gi, ',');

                        fileGenerated = file.create({
                            name: nameReport + "_" + i + ".csv",
                            fileType: file.Type.CSV,
                            contents: bodyFile,
                            encoding: file.Encoding.UTF8,
                            folder: folderZip,
                            isOnline: true
                        });

                    } else {
                        fileGenerated = file.create({
                            name: nameReport + "_" + i + ".txt",
                            fileType: file.Type.PLAINTEXT,
                            contents: bodyFile,
                            encoding: file.Encoding.UTF8,
                            folder: folderZip,
                            isOnline: true
                        });
                    }
                    fileGenerated.save();
                }

                log.debug('Folder Created', `ID : ${folderZip}| ${nameReport}`)
                downloadUri = '/core/media/downloadfolder.nl?id=' + folderZip;
                downloadName = nameReport + '_' + _format + '.zip';
            }

            return {
                download: {
                    url: downloadUri, name: downloadName
                }
            }
        }

        /**
         * 
         * @returns 
         */
function getInputData() {
  try {
    const items = [];
    log.debug('getInputData', 'Start (by page index, sin escanear filas)');

    new Perfomance({
      ftn: () => {
        // 1) Log
        ReportLog.create();

        // 2) Saved search con filtros
        const saved = __createTransactionSearch();

        // 3) SOLO calcular páginas (chunk = 1000 para que cada map procese 1000 filas)
        const CHUNK = 1000;
        const paged = saved.runPaged({ pageSize: CHUNK });

        if (paged && paged.pageRanges && paged.pageRanges.length) {
          paged.pageRanges.forEach((pr) => {
            // un item por página (no leemos filas aquí)
            items.push({ pageIndex: pr.index, pageSize: CHUNK });
          });
        }

        log.debug('getInputData', 'Total pages: ' + (paged ? paged.pageRanges.length : 0));
      }
    }).execute('getInputData');

    return items;

  } catch (err) {
    log.error('getInputData.err', err);
  }
}





function map(context) {
  try {
    const perfName = String(context.key).padStart(4, '0');

    // === Watch / depuración ===


const WATCH_CUOS = new Set([
    '12320382','12371297'
]);

    const ONLY_WATCHED = false;        // true => procesa solo los CUO listados
    const INSPECT_SAMPLE_LIMIT = 500;  // muestra de depuración por página

    new Perfomance({
      ftn: () => {
        // 1) Payload {pageIndex, pageSize}
        let payload;
        try { payload = JSON.parse(context.value); } catch { payload = context.value; }
        if (!payload || typeof payload !== 'object' || !payload.hasOwnProperty('pageIndex')) {
          log.audit('map.skip', 'input sin formato esperado: ' + context.value);
          return;
        }

        // 2) Page size
        let pageSize = 1000;
        if (Number.isFinite(Number(payload.pageSize))) pageSize = Number(payload.pageSize);

        // 3) Página a traer
        const pageIndex = Number(payload.pageIndex);
        const saved = __createTransactionSearch();

        if (ONLY_WATCHED && WATCH_CUOS.size) {
          saved.filters.push(search.createFilter({
            name: 'internalid',
            operator: search.Operator.ANYOF,
            values: Array.from(WATCH_CUOS)
          }));
        }

        const paged = saved.runPaged({ pageSize });
        if (!paged || !paged.pageRanges || pageIndex < 0 || pageIndex >= paged.pageRanges.length) {
          log.audit('map.skip', 'pageIndex fuera de rango: ' + pageIndex);
          return;
        }
        const page = paged.fetch({ index: pageIndex });

        // 4) Arreglo de filas de la página (col 8 = getText)
        const reportLines = [];
        page.data.forEach((node) => {
          const cols = node.columns;
          const row = [];
          for (let i = 0; i < cols.length; i++) {
  if (i === 7 || i === 8 || i === 14 ) {
    // 7 = Tipo (texto), 8 = Año aplica (texto)
    row.push(node.getText(cols[i]) || node.getValue(cols[i]));
  } else {
    row.push(node.getValue(cols[i]));
  }
}
          
          reportLines.push(row);
        });

        // 5) Año del periodo destino
        const filterYearAcc = Input.get('filterYearAcc');
        const periodLookUp = search.lookupFields({
          type: search.Type.ACCOUNTING_PERIOD,
          id: filterYearAcc,
          columns: ['startdate']
        });
        let startdatePeriod = format.parse({ value: periodLookUp.startdate, type: format.Type.DATE });
        const periodYear = startdatePeriod.getFullYear();

        // 6) Emitir UNA entrada por fila con key=CUO (reduce agregará globalmente)
        const totalRows = reportLines.length;
        let watchInspect = [];

        reportLines.forEach((ArrTemp) => {
          const cuo  = String(ArrTemp[0] || '');
          if (ONLY_WATCHED && !WATCH_CUOS.has(cuo)) return;

          const base = Number(ArrTemp[5]) || 0;

          const periodTxt = String(ArrTemp[8] || '').trim();
          const match = periodTxt.match(/(\d{4})$/);
          const yearNum = match ? parseInt(match[1], 10) : NaN;
          if (WATCH_CUOS.has(cuo)) {
         log.debug('Año fila', { cuo, periodTxt, yearNum, periodYear });
         } 
          // applied condicional: solo si el año de la "aplicación" <= periodo de reporte
          const applied = (Number.isFinite(yearNum) && yearNum > periodYear) ? 0 : (Number(ArrTemp[9]) || 0);

          // Campos necesarios para armar la línea final en reduce (usa la fila de menor base)
          const payloadForReduce = {
            base: base,
            applied: applied,
            c01: ArrTemp[0], // CUO
            c03: ArrTemp[1],
            c04: ArrTemp[2],
            c05: ArrTemp[3],
            c06: ArrTemp[4], // fecha texto
            yearNum: yearNum,
            t07: String(ArrTemp[7]  || ''),
            t14: String(ArrTemp[14] || ''),
            t15: String(ArrTemp[15] || '') 
          };

          // Emite al reduce (clave global = CUO)
          context.write({
            key: cuo,
            value: payloadForReduce
          });

          // Depuración: muestra de los vigilados
          if (WATCH_CUOS.has(cuo) && watchInspect.length < INSPECT_SAMPLE_LIMIT) {
            watchInspect.push({
              cuo, base, applied, yearFila: yearNum, periodYear,
              campos: { c01: ArrTemp[0], c03: ArrTemp[1], c04: ArrTemp[2], c05: ArrTemp[3], c06: ArrTemp[4] }
            });
          }
        });

        // Log por página
        //log.audit('map.pageStats - key[' + context.key + ']', {
          //pageIndex, pageSize, totalRows,
          //emittedRows: context.getRemainingUsage ? undefined : undefined, // (placeholder)
          //watchCountInPage: watchInspect.length,
          //watchSample: watchInspect
        //});

      }
    }).execute('Map ' + perfName);

  } catch (error) {
    log.error('map.error', error);
  }
}





function reduce(context) {
  try {
    // context.key = CUO
    const cuo = String(context.key);
    const periodLookUp = search.lookupFields({
      type: search.Type.ACCOUNTING_PERIOD,
      id: Input.get('filterYearAcc'),
      columns: ['startdate']
    });
    let startdatePeriod = format.parse({ value: periodLookUp.startdate, type: format.Type.DATE });
    const periodYear = startdatePeriod.getFullYear();

    // Acumuladores globales por CUO
    let minBase = Number.POSITIVE_INFINITY;
    let minRowFields = null;      // para imprimir (c01..c06 de la fila con menor base)
    let totalApplied = 0;

    // Recorremos TODAS las filas emitidas en map para este CUO
    context.values.forEach((valStr) => {
      const v = (typeof valStr === 'string') ? JSON.parse(valStr) : valStr;

      const base = Number(v.base) || 0;
      const applied = Number(v.applied) || 0;

      totalApplied += applied;

      if (Number.isFinite(base) && base < minBase) {
        minBase = base;
        minRowFields = v; // guardamos los campos c01..c06 de esta fila
      }
    });

    if (!minRowFields || !isFinite(minBase)) {
      // Nada útil que emitir para este CUO
      return;
    }

    // Calcular monto final
    const calculoMonto = minBase - totalApplied;
    const montoRedondeado = Math.round(calculoMonto * 100) / 100;
    if (!Number.isFinite(montoRedondeado) || montoRedondeado <= 0) {
      // descartado (queda en 0 o negativo)
      return;
    }

    // Armar línea final (usando la fila de menor base para los campos)
    const campoRegistro00 = periodYear + '1231';
    const campoRegistro01 = minRowFields.c01;
    const campoRegistro02 = 'M' + minRowFields.c01;
    const campoRegistro03 = minRowFields.c03;
    const campoRegistro04 = minRowFields.c04;
    const campoRegistro05 = minRowFields.c05;
    const campoRegistro06 = minRowFields.c06;

    const campoRegistro07 = montoRedondeado.toFixed(2);
    const anioTX = (campoRegistro06 || '').substring(6, 10);
    const campoRegistro08 = (anioTX == periodYear) ? '1' : '8';

    const campoRegistro09Raw = String((minRowFields.t07 || '') + ' ' + (minRowFields.t15 || '')).trim();
    const campoRegistro09 = campoRegistro09Raw.replace(/[|\r\n]+/g, ' ').substring(0, 200);

    const campoRegistro10Raw = String(minRowFields.t14 || '');
    const campoRegistro10 = campoRegistro10Raw.replace(/[|\r\n]+/g, ' ').substring(0, 200);

    const line =
      campoRegistro00 + '|' + campoRegistro01 + '|' + campoRegistro02 + '|' + campoRegistro03 + '|' +
      campoRegistro04 + '|' + campoRegistro05 + '|' + campoRegistro06 + '|' + campoRegistro07 + '|' + campoRegistro08 + '| ' + campoRegistro09 + '|' + campoRegistro10 + '|\n';

    // Entregamos al summarize igual que antes, pero desde reduce
    context.write({
      key: cuo,
      value: { lines: [line] }
    });

  } catch (e) {
    log.error('reduce.error', { cuo: context.key, err: e });
  }
}



        function summarize(context) {
            try {
                log.debug('summarize', 'summarize');

                let arrayFilesPages = [{
                    file: 0,
                    pages: []
                }];

                let strLibroDiario = '';

                let fileContentSize = 0;

                let contentToPrintArray = [];

                let count = 0;

                let currentFile = 0;

                context.output.iterator().each(function (key, value) {

                    let mapResult = typeof value == 'string' ? JSON.parse(value) : value;

                    let reportLines = mapResult.lines

                    //log.debug('Summarize.debug ' + key, 'Size : ' + reportLines.length);

                    arrayFilesPages[currentFile].pages.push(key);

                    reportLines.forEach(line => {

                        count++;
                        strLibroDiario += line;
                        fileContentSize += __lengthInUtf8Bytes(line);

                        if (fileContentSize > Static.MAX_FILE_SIZE) {
                            contentToPrintArray.push(strLibroDiario);
                            strLibroDiario = "";
                            fileContentSize = 0;
                            currentFile = currentFile + 1;
                            arrayFilesPages.push({ file: currentFile, pages: [] });
                        }

                    });
                    return true;
                });

                arrayFilesPages.forEach(line => {
                    log.debug('Pages in File summary', line);
                })

                log.debug('total Lines', count);
                log.debug('contentToPrintArray.length', contentToPrintArray.length);
                log.debug('strLibroDiario', strLibroDiario);
                if (contentToPrintArray.length == 0 && strLibroDiario == '') {
                    log.debug('end', 'ENTRO == 0');
                    ReportLog.end({
                        download: {
                            name: 'No se encontro información',
                            url: '-'
                        }
                    })

                } else {

                    contentToPrintArray.push(strLibroDiario);

                    let hasInfo = '1';

                    let downloadInfo = __generateFileOrZipReport({
                        files: contentToPrintArray,
                        hasInfo: hasInfo,
                        _format: Input.get('filterFormat')
                    });

                    let logId = ReportLog.end(downloadInfo)

                }


                //log.error('fileGeneratedd', fileGenerated);
                /*const myScriptTask = task.create({
                    taskType: task.TaskType.SCHEDULED_SCRIPT,
                    scriptId: 'customscript_ns_ple_12_schdl_ap',
                    deploymentId: 'customdeploy_ns_ple_12_schdl_ap',
                    params: {
                        // custscript_ns_ple_12_ap_subsidiary: Input.get('filterSubsidiary'),
                        // custscript_ns_ple_12_ap_period_sc: Input.get('filterYearAcc'),
                        custscript_ns_ple_12_ap_subsidiary_2_2: Input.get('filterSubsidiary'),
                        custscript_ns_ple_12_ap_period_sc_2_2: Input.get('filterYearAcc'),
                        custscript_ns_ple_12_ap_format_2_2: Input.get('filterFormat'),
                        custscript_ns_ple_12_logid_ap_sch_2_2: logId,
                        custscript_ns_ple_12_ap_auxintid_2_2 : fileGenerated,
                        auxiliaryInternalId: Input.get('filterPage'),
                        accbook: Input.get('filterAcc'),
                        //context: Input.get('filterContext'),
                        folderId: Input.get('folder')
                    }
                });
                const taskId = myScriptTask.submit();
                
                log.debug('Script programado enviado', taskId);*/

            } catch (err) {
                log.error('Summarize.Error', err);
                ReportLog.endWithError(err);
            }
        }

        function getPeriodForLog(periodEndDate) {
            log.error('periodEndDate function', periodEndDate);

            var datosSearch = search.create({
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
            });

            datosSearch = datosSearch.run().getRange(0, 10);

            var idReturn;

            if (datosSearch != null && datosSearch != '') {
                var columns = datosSearch[0].columns;
                idReturn = datosSearch[0].getValue(columns[0]);
            }

            return idReturn;
        }



        return {
            getInputData: getInputData,
            map: map,
            reduce: reduce,
            summarize: summarize
        };
    });