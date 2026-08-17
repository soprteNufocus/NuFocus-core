/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 * @NModuleScope Public
 */
define(['N'],

    function (N) {

        const { record, search, runtime, file, log, format } = N;


        /**
         * Feature
         * @description Get the Netsuite Features using Runtime module, for this script
         * only get the subsiciary and suitetax feature.
         */
        const Feature = {
            data: {
                subsidiary: 'SUBSIDIARIES',
                suitetax: 'TAX_OVERHAULING'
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
                period: 'custscript_period_mayor_mprd',
                subsidiary: 'custscript_subsi_mayor_mprd',
                format: 'custscript_format_mayor_mprd',
                includeColumns: 'custscript_ini_mayor_mprd',
                formatSire: 'custscript_formato_sire_mayor_mprd',
                folder: 'custscript_ns_filecabinet_id'
            },
            get: (name) => {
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
                let recordlog = record.create({ type: Static.LOG_RECORD_TYPE });

                recordlog.setValue('custrecord_ns_subsidiary_log', Input.get('subsidiary'));

                recordlog.setValue('custrecord_ns_periodo_log', Input.get('period'));
                recordlog.setValue('custrecord_ns_status_log', "Procesando...");
                recordlog.setValue('custrecord_ns_report_log', "Procesando...");
                recordlog.setValue('custrecord_ns_book_log', "Libro Mayor 6.1");

                recordlog.setValue('custrecord_ns_recent_created', true);

                let id_log = recordlog.save();
                log.debug('Log Report Created :', id_log)
                return id_log;

            },

            __getLast() {
                let currentId = null;
                search.create({
                    type: Static.LOG_RECORD_TYPE,
                    columns: ['internalid'],
                    filters: [
                        ["custrecord_ns_recent_created", "is", 'T'],
                        'AND',
                        ["custrecord_ns_book_log", "IS", "Libro Mayor 6.1"]
                    ]
                }).run().each(node => {
                    currentId = node.id;
                    return false;
                })
                return currentId;
            },
            end(downloadInfo) {

                let currentId = ReportLog.__getLast();

                let recordLog = record.load({ type: 'customrecord_ns_custrec_gen_logs', id: currentId });

                recordLog.setValue('custrecord_ns_report_log', downloadInfo.download.name);
                recordLog.setValue('custrecord_ns_file_cabinet_log', downloadInfo.download.url);
                recordLog.setValue('custrecord_ns_status_log', 'Generated');
                recordLog.setValue('custrecord_ns_recent_created', false);

                recordLog.save();

            },

            endWithError(err) {
                let currentId = ReportLog.__getLast();

                let recordLog = record.load({ type: 'customrecord_ns_custrec_gen_logs', id: currentId });

                recordLog.setValue('custrecord_ns_report_log', typeof err == 'object' ? err.message : err);
                recordLog.setValue('custrecord_ns_file_cabinet_log', '');
                recordLog.setValue('custrecord_ns_status_log', 'Failed');
                recordLog.setValue('custrecord_ns_recent_created', false);

                recordLog.save();
            }
        }

        /**
         *  ExecuteSearch
         *  @description Execute a search, the execute function has as input data a
         *  function that is executed per line
         */
        class ExecuteSearch {

            constructor(input) {

                this.searchContext = null;
                this.size = input.size ? input.size : 1000;
                if (input.isLoaded) {
                    this.searchContext = input.search;
                } else {
                    this.searchContext = search.create(input.search);
                }
            }

            runPages(ftn) {
                let currentSearch = this.searchContext;
                let size = this.size

                let pagedData = currentSearch.runPaged({ pageSize: size });

                log.debug('ExecuteSearch.Pages', pagedData.pageRanges.length + " (Pages)");

                pagedData.pageRanges.forEach(function (pageRange) {

                    let currentPage = pagedData.fetch({ index: pageRange.index });

                    ftn(currentPage);

                });
            }

            run(ftn) {

                let currentSearch = this.searchContext;
                let size = this.size

                let pagedData = currentSearch.runPaged({ pageSize: size });

                log.debug('ExecuteSearch.Pages', pagedData.pageRanges.length + " (Pages)");

                pagedData.pageRanges.forEach(function (pageRange) {

                    let currentPage = pagedData.fetch({ index: pageRange.index });

                    currentPage.data.forEach(ftn);
                });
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
        function __createTransactionSearch() {

            let searchContext = {
                type: "transaction",
                filters:
                    [
                        ["memorized", "is", "F"],
                        "AND",
                        ["formulanumeric: NVL({debitamount},0)+NVL({creditamount},0)", "greaterthan", "0"],
                        "AND",
                        ["posting", "is", "T"],
                        "AND",
                        ["formulatext: NVL({account},'X')", "isnot", "X"]
                    ],
                columns:
                    [
                        { name: "internalid", summary: "GROUP", sort: search.Sort.ASC },
                        { name: "linesequencenumber", summary: "COUNT", sort: search.Sort.ASC }
                    ]
            };

            searchContext.filters.push('AND');
            searchContext.filters.push(['postingperiod', 'anyof', Input.get('period')]);

            if (Feature.isEnabled('subsidiary')) {
                searchContext.filters.push('AND');
                searchContext.filters.push(['subsidiary', 'anyof', Input.get('subsidiary')]);
            }

            return search.create(searchContext)
        }

        /**
         * @description Run a saved search, use an array of transaction ids as a filter
         * @param {array} ids
         * @returns {array} Search Result
         */
        function __getTemportalReportInArray(ids) {
            var searchLoad = search.load({
                id: 'customsearch_ns_pe_libro_diario_mayor'
            });

            var filterOne = search.createFilter({
                name: 'internalid',
                operator: search.Operator.ANYOF,
                values: ids
            });
            searchLoad.filters.push(filterOne);
            if (Feature.isEnabled('subsidiary')) {
               var filterTwo = search.createFilter({
                 name: 'subsidiary',
                 operator: search.Operator.ANYOF,
                 values: Input.get('subsidiary')
               });
              searchLoad.filters.push(filterTwo);
            }
            if (Feature.isEnabled('suitetax')) {
                var Columna9SuiteTax = search.createColumn({
                    name: "formulatext",
                    formula: "CASE WHEN {abbrev} in ('RCPT','INV','CREDMEM') THEN {subsidiary.taxregistrationnumber} WHEN {abbrev} in ('BILL','BILLCRED','BILLPMT','VPREP','VPREPAPP') THEN {vendor.defaulttaxreg} WHEN {abbrev} in ('EXPREPT') THEN {custcol_ns_vendor.defaulttaxreg} END",
                    label: "9 SuiteTax"
                });
                searchLoad.columns.push(Columna9SuiteTax);
            }

            let temporalReport = [];

            var myPagedData = searchLoad.runPaged({ pageSize: 1000 });

            myPagedData.pageRanges.forEach(function (pageRange) {

                var myPage = myPagedData.fetch({ index: pageRange.index });

                myPage.data.forEach(function (node) {

                    var row = [];
                    let columns = node.columns;
                    for (var col = 0; col < columns.length; col++) {
                        row.push(node.getValue(columns[col]));
                    }
                    temporalReport.push(row);

                });

            });

            return temporalReport;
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
         * @description Fix the length of a value
         * @param {Number} valorCampo
         * @param {String} formatoCampo
         * @param {Number} longitudCampo
         * @returns {String}
         */
        function __fixLength(valorCampo, formatoCampo, longitudCampo) {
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


        /**
         * @description Get the Ruc of the Subsidiary selected
         * @returns {String}
         */
        function _getRucEmisor() {

            let fedIdNumb = null;

            if (Feature.isEnabled('suitetax')) {
                let subLookup = search.lookupFields({
                    type: search.Type.SUBSIDIARY,
                    id: Input.get('subsidiary'),
                    columns: ['taxregistrationnumber']
                });
                fedIdNumb = subLookup.taxregistrationnumber;
            }
            else {
                let subLookup = search.lookupFields({
                    type: search.Type.SUBSIDIARY,
                    id: Input.get('subsidiary'),
                    columns: ['taxidnum']
                });
                fedIdNumb = subLookup.taxidnum;
            }
            return fedIdNumb;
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
         * @description Return the size of a string
         * @param {String} s
         * @returns {Number}
         */
        function __validateSpecialCharacters(s) {
            var AccChars = "ŠŽšžŸÀÁÂÃÄÅÇÈÉÊËÌÍÎÏÐÑÒÓÔÕÖÙÚÛÜÝàáâãäåçèéêëìíîïðñòóôõöùúûüýÿ°–—-ªº·&/\,";
            var RegChars = "SZszYAAAAAACEEEEIIIIDNOOOOOUUUUYaaaaaaceeeeiiiidnooooouuuuyyo   ao.y   ";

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
                    id: Input.get('subsidiary'),
                    columns: [_taxInformationColumn]
                })
                fedIdNumb = fedIdNumb[_taxInformationColumn]
            } else {
                fedIdNumb = config.load({ type: config.Type.COMPANY_INFORMATION }).getValue('employerid');
            }

            let { files, _format, hasInfo } = input;

            let parentFolder = Input.get('folder');

            let nameReport = `LE${fedIdNumb}${periodMap[Input.get('period')]}060100001${hasInfo}11`;

            let headerCsvFile = [
                'Periodo',
                'CUO',
                'Numero correlativo del asiento',
                'Codigo de la cuenta contable',
                'Codigo de la Unidad de Operacion',
                'Codigo del Centro de Costos',
                'Tipo de Moneda de origen',
                'Tipo de documento de identidad del emisor',
                'Tipo de documento de identidad del emisor',
                'Tipo de Comprobante de Pago',
                'Numero de serie del comprobante de pago',
                'Numero del comprobante de pago',
                'Fecha contable',
                'Fecha de vencimiento',
                'Fecha de la operacion o emision',
                'Glosa o descripcion de la naturaleza de la operacion registrada',
                'Glosa referencial',
                'Movimientos Debe',
                'Movimientos Haber',
                'Dato Estructurado',
                'Indica el estado de la operacion'
            ]


            if (_format == 'CSV') {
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


        /*******************************************************************************/

        /**
         *
         * @returns
         */
        function getInputData() {
            try {

                let matrixTransactions = [];

                log.debug('getInputData.Debug', '----- Start Get Input Data -----');

                new Perfomance({
                    ftn: () => {

                        ReportLog.create();

                        var searchTransaction = __createTransactionSearch();

                        new ExecuteSearch({
                            search: searchTransaction,
                            isLoaded: true,
                            size: 500
                        }).runPages((currentPage) => {

                            let rowPageIds = [];

                            currentPage.data.forEach(node => {
                                rowPageIds.push(Number(node.getValue(node.columns[0])));
                            });

                            matrixTransactions.push(rowPageIds);

                            let min = 88817;
                            let max = 88842;

                            if (rowPageIds.indexOf(min) > -1) {
                                log.debug('Min ' + min, matrixTransactions.length);
                            }

                            if (rowPageIds.indexOf(max) > -1) {
                                log.debug('Max ' + max, matrixTransactions.length);
                            }

                            min = 103980;
                            max = 106650;

                            if (rowPageIds.indexOf(min) > -1) {
                                log.debug('Min ' + min, matrixTransactions.length);
                            }

                            if (rowPageIds.indexOf(max) > -1) {
                                log.debug('Max ' + max, matrixTransactions.length);
                            }

                            min = 305134;
                            max = 396453;

                            if (rowPageIds.indexOf(min) > -1) {
                                log.debug('Min ' + min, matrixTransactions.length);
                            }

                            if (rowPageIds.indexOf(max) > -1) {
                                log.debug('Max ' + max, matrixTransactions.length);
                            }

                            min = 401011;
                            max = 500352;

                            if (rowPageIds.indexOf(min) > -1) {
                                log.debug('Min ' + min, matrixTransactions.length);
                            }

                            if (rowPageIds.indexOf(max) > -1) {
                                log.debug('Max ' + max, matrixTransactions.length);
                            }


                        });

                    }
                }).execute();

                log.debug('getInputData.Debug', '----- End Get Input Data -----');

                return matrixTransactions;

            } catch (err) {
                log.error('getInputData.err', err);
            }
        }

        function map(context) {

            try {

                let resultReportLines = [];

                //   log.debug('Map.Debug ' + context.key, '----- Start Map -----')

                let perfomanceName = "" + context.key;

                while (perfomanceName.length < 4) {
                    perfomanceName = "0" + perfomanceName;
                }

                new Perfomance({

                    ftn: () => {

                        let transactionIds = JSON.parse(context.value);

                        // log.debug('Transactions', transactionIds.length);

                        let reportLines = __getTemportalReportInArray(transactionIds);

                        let periodMap = __getPeriodMap();

                        let rucEmisor = _getRucEmisor();

                        reportLines.forEach(ArrTemp => {

                            let stringContentReport = '';

                            let campoRegistro01 = periodMap[Input.get('period')];
                            let campoRegistro02 = ArrTemp[1];
                            let campoRegistro03 = ArrTemp[2];
                            let campoRegistro04 = ArrTemp[3];
                            let campoRegistro05 = ArrTemp[4];
                            let campoRegistro06 = ArrTemp[5];
                            let campoRegistro07 = ArrTemp[6];
                            let campoRegistro08 = ArrTemp[7];
                            let campoRegistro09 = ArrTemp[8];

                            if (Feature.isEnabled('suitetax')) {
                                campoRegistro09 = ArrTemp[30];
                            }
                            let campoRegistro10 = ArrTemp[9];
                            let campoRegistro11 = ArrTemp[10];
                            if (campoRegistro10 == '01' || campoRegistro10 == '03' || campoRegistro10 == '04' || campoRegistro10 == '06' ||
                                campoRegistro10 == '07' || campoRegistro10 == '08' || campoRegistro10 == '23' || campoRegistro10 == '25' ||
                                campoRegistro10 == '34' || campoRegistro10 == '35' || campoRegistro10 == '36' || campoRegistro10 == '48' ||
                                campoRegistro10 == '56') {
                                campoRegistro11 = __fixLength(campoRegistro11, "0000", -4);
                            }

                            let campoRegistro12 = ArrTemp[11];
                            if (campoRegistro10 == '01' || campoRegistro10 == '03' || campoRegistro10 == '04' || campoRegistro10 == '06' ||
                                campoRegistro10 == '07' || campoRegistro10 == '08' || campoRegistro10 == '36') {
                                campoRegistro12 = __fixLength(campoRegistro12, "00000000", -8);
                            }

                            let campoRegistro13 = ArrTemp[12];
                            let mesLinea = campoRegistro13.substring(3, 5);

                            let campoRegistro14 = ArrTemp[13];
                            let campoRegistro15 = ArrTemp[14];
                            let campoRegistro16 = ArrTemp[15];
                            campoRegistro16 = campoRegistro16.replace('|', '').replace(/\r/g, ' ').replace(/\n/g, ' ').replace(/"/g, '');

                            let campoRegistro17 = ArrTemp[16];
                            campoRegistro17 = campoRegistro17.replace('|', '').replace(/\r/g, ' ').replace(/\n/g, ' ');

                            let campoRegistro18 = Number(ArrTemp[17]);
                            if (campoRegistro18 == '.00') {
                                campoRegistro18 = '0.00';
                            }

                            let campoRegistro19 = Number(ArrTemp[18]);
                            if (campoRegistro19 == '.00') {
                                campoRegistro19 = '0.00';
                            }

                            let campoRegistro20_1 = ArrTemp[19];
                            let campoRegistro20_2 = ArrTemp[20];
                            campoRegistro20_2 = periodMap[campoRegistro20_2];
                            let mesPeriodo = campoRegistro20_2.substring(4, 6);

                            let campoRegistro20_3 = ArrTemp[21];
                            let campoRegistro20_4 = ArrTemp[22];

                            //FORMATO SIRE
                            if (Input.get('formatSire') == 'T' && campoRegistro11 != '') {
                                //SE REEMPLAZA 'CUO' ´POR 'CAR'
                                let CAR_RUC = rucEmisor; //(11)
                                let CAR_TIPODOC = campoRegistro10; //(2) - (10)
                                let CAR_SERDOC = campoRegistro11; //(4) - (11)
                                let CAR_NRODOC = __fixLength(campoRegistro12, "0000000000", -10); //(10) - (12)
                                campoRegistro20 = CAR_RUC + CAR_TIPODOC + CAR_SERDOC + CAR_NRODOC;
                            } else {
                                if (campoRegistro20_1 == '') {
                                    var campoRegistro20 = '';
                                } else {
                                    var campoRegistro20 = campoRegistro20_1 + '&' + campoRegistro20_2 + '&' + campoRegistro20_3 + '&' + campoRegistro20_4;
                                }
                            }
                            let campoRegistro21 = '';
                            if (mesLinea == mesPeriodo) {
                                campoRegistro21 = '1';
                            } else {
                                campoRegistro21 = '1';
                            }

                                stringContentReport =
                                    stringContentReport + campoRegistro01 + '|' + campoRegistro02 + '|' + campoRegistro03 + '|' +
                                    campoRegistro04 + '|' + campoRegistro05 + '|' + campoRegistro06 + '|' + campoRegistro07 + '|' +
                                    campoRegistro08 + '|' + campoRegistro09 + '|' + campoRegistro10 + '|' + campoRegistro11 + '|' +
                                    campoRegistro12 + '|' + campoRegistro13 + '|' + campoRegistro14 + '|' + campoRegistro15 + '|' +
                                    campoRegistro16 + '|' + campoRegistro17 + '|' + campoRegistro18 + '|' + campoRegistro19 + '|' +
                                    campoRegistro20 + '|' + campoRegistro21 + '|\n';


                            resultReportLines.push(stringContentReport);
                        })

                    }
                }).execute("Page " + perfomanceName + "");

                /********************************************************/

                // log.debug('Map.Debug ' + context.key, '----- End Map -----');

                context.write({
                    key: context.key,
                    value: {
                        lines: resultReportLines
                    }
                });
            } catch (error) {
                log.error("error", error);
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

                    log.debug('Summarize.debug ' + key, 'Size : ' + reportLines.length);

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

                if (contentToPrintArray.length == 0 && strLibroDiario == '') {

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
                        _format: Input.get('format')
                    });

                    ReportLog.end(downloadInfo)

                }

            } catch (err) {
                log.error('Summarize.Error', err);
                ReportLog.endWithError(err);
            }
        }



        return {
            getInputData: getInputData,
            map: map,
            summarize: summarize
        };
    }
);